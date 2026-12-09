process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-smf-furnitures-suite';

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import User from '../models/User.js';
import RoomAnalysis from '../models/RoomAnalysis.js';
import { SEED_CATEGORIES, buildSeedProducts } from '../utils/seed.js';
import { retrieveProductsForAssistant } from '../services/ai/productRetrieval.service.js';
import { generateRoomRecommendations } from '../services/ai/roomRecommendations.service.js';
import { validateRoomAnalysisOutput } from '../services/ai/roomAnalysis.service.js';

let mongod;
let customerToken;
let adminToken;
let sampleProductId;
let secondProductId;

describe('SMF Furnitures MERN API Integration Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());

    const categories = await Category.insertMany(SEED_CATEGORIES);
    const catMap = new Map(categories.map((c) => [c.name, c._id]));
    const products = await Product.create(buildSeedProducts(catMap));
    sampleProductId = String(products[0]._id);
    secondProductId = String(products[1]._id);

    await Coupon.create({
      code: 'WELCOME10',
      description: '10% off welcome coupon',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 10000,
      maxDiscountAmount: 5000,
      validUntil: new Date(Date.now() + 30 * 86400000),
    });

    await User.create({
      name: 'Admin Tester',
      email: 'admin@test.smf',
      password: 'Password123!',
      role: 'admin',
    });

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.smf', password: 'Password123!' });
    adminToken = adminRes.body.token;
  });

  after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
  });

  it('registers and logs in a customer, and blocks duplicate emails', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Priya Sharma',
      email: 'priya@test.smf',
      password: 'Password123!',
      phone: '+91 98000 12345',
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    customerToken = reg.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Priya Duplicate',
      email: 'priya@test.smf',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'priya@test.smf');
  });

  it('lists, searches, filters, compares products, and checks delivery pincode', async () => {
    const listRes = await request(app).get('/api/products?category=sofas&maxPrice=30000');
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.products.length >= 1);
    listRes.body.products.forEach((p) => {
      assert.equal(p.categoryName, 'Sofas');
      assert.ok(p.finalPrice <= 30000);
    });

    const compareRes = await request(app).get(
      `/api/products/compare?ids=${sampleProductId},${secondProductId}`
    );
    assert.equal(compareRes.status, 200);
    assert.equal(compareRes.body.products.length, 2);

    const pinRes = await request(app).get('/api/products/delivery-check/560038');
    assert.equal(pinRes.status, 200);
    assert.equal(pinRes.body.serviceable, true);

    const badPin = await request(app).get('/api/products/delivery-check/000000');
    assert.equal(badPin.status, 400);
  });

  it('handles cart, wishlist, coupon, COD order placement, invoice, and cancellation with stock restore', async () => {
    const initialProduct = await Product.findById(sampleProductId);
    const initialStock = initialProduct.stock;

    // Wishlist toggle
    const wishRes = await request(app)
      .post(`/api/wishlist/toggle/${sampleProductId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(wishRes.status, 200);
    assert.equal(wishRes.body.action, 'added');

    // Add to cart
    const addCart = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProductId, quantity: 2 });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.body.cart.items.length, 1);

    // Apply coupon
    const couponRes = await request(app)
      .post('/api/cart/coupon')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'WELCOME10' });
    assert.equal(couponRes.status, 200);
    assert.ok(couponRes.body.cart.discountAmount > 0);

    // Reject unverified Razorpay payment
    const badPay = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          fullName: 'Priya Sharma',
          phone: '9800012345',
          street: '100 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560025',
        },
        paymentMethod: 'RAZORPAY',
        paymentDetails: {
          razorpayOrderId: 'order_fake',
          razorpayPaymentId: 'pay_fake',
          razorpaySignature: 'sig_fake',
        },
      });
    assert.equal(badPay.status, 400);

    // Valid COD order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          fullName: 'Priya Sharma',
          phone: '9800012345',
          street: '100 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560025',
        },
        paymentMethod: 'COD',
      });
    assert.equal(orderRes.status, 201);
    const orderId = orderRes.body.order._id;

    const afterOrderProduct = await Product.findById(sampleProductId);
    assert.equal(afterOrderProduct.stock, initialStock - 2);

    // Invoice
    const invRes = await request(app)
      .get(`/api/orders/${orderId}/invoice`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(invRes.status, 200);
    assert.equal(invRes.body.invoice.orderNumber, orderRes.body.order.orderNumber);

    // Cancel & stock restoration
    const cancelRes = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Changed decor plan' });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.order.orderStatus, 'Cancelled');

    const afterCancelProduct = await Product.findById(sampleProductId);
    assert.equal(afterCancelProduct.stock, initialStock);
  });

  it('enforces admin RBAC and allows admin dashboard & product operations', async () => {
    const blocked = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(blocked.status, 403);

    const allowed = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.ok(allowed.body.stats.totalProducts >= 20);
  });

  it('retrieves verified MongoDB products for AI Shopping Assistant & handles missing OpenAI key safely', async () => {
    const sofaSearch = await retrieveProductsForAssistant('Find a sofa under ₹30,000');
    assert.ok(sofaSearch.intent.categories.includes('Sofas'));
    assert.equal(sofaSearch.intent.maxPrice, 30000);
    assert.ok(sofaSearch.products.length >= 1);
    sofaSearch.products.forEach((p) => assert.ok(p.finalPrice <= 30000));

    const bedroomSearch = await retrieveProductsForAssistant('Show me wooden beds for a small bedroom');
    assert.ok(bedroomSearch.intent.categories.includes('Beds'));
    assert.equal(bedroomSearch.intent.isSmallSpace, true);
    assert.ok(bedroomSearch.products.length >= 1);

    // Context-aware follow-up from Room Studio
    const contextFollowUp = await retrieveProductsForAssistant(
      'Show me similar sofas in darker colours',
      {
        roomType: 'Living Room',
        interiorStyle: 'Contemporary',
        suggestedCategories: ['Sofas'],
        budget: 45000,
      }
    );
    assert.ok(contextFollowUp.products.length >= 1);

    // Without OPENAI_API_KEY, assistant returns 503 with honest unavailability message
    const chatRes = await request(app).post('/api/ai/assistant/chat').send({
      message: 'Find a sofa under ₹30,000',
    });
    assert.equal(chatRes.status, 503);
    assert.equal(chatRes.body.aiUnavailable, true);
  });

  it('validates room image uploads, handles Gemini unavailability, and computes room recommendations from MongoDB', async () => {
    // Missing image
    const missingImg = await request(app).post('/api/ai/room-analysis').field('roomType', 'Living Room');
    assert.equal(missingImg.status, 400);

    // Spoofed/invalid file bytes
    const badMagic = await request(app)
      .post('/api/ai/room-analysis')
      .field('roomType', 'Living Room')
      .attach('image', Buffer.from('not a real png file'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    assert.equal(badMagic.status, 400);

    // Valid PNG magic header but GEMINI_API_KEY unset -> 503
    const validPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const noKeyRes = await request(app)
      .post('/api/ai/room-analysis')
      .field('roomType', 'Living Room')
      .attach('image', validPngHeader, {
        filename: 'room.png',
        contentType: 'image/png',
      });
    assert.equal(noKeyRes.status, 503);

    // Validate Room Analysis JSON sanitizer
    const sanitized = validateRoomAnalysisOutput(
      {
        roomType: 'Living Room',
        interiorStyle: 'Modern',
        dominantColors: [{ name: 'Warm Ivory', hex: '#F5EFE6' }],
        visibleFurniture: ['Linen Sofa'],
        designObservations: ['Natural daylight from large window'],
        approximateSpaceNotes: 'Balanced seating zone',
        suggestedCategories: ['Sofas', 'Coffee Tables', 'NotACategory'],
        summary: 'Warm minimalist space.',
      },
      'Living Room'
    );
    assert.deepEqual(sanitized.suggestedCategories, ['Sofas', 'Coffee Tables']);

    // Create a RoomAnalysis doc and verify /api/ai/room-recommendations
    const analysis = await RoomAnalysis.create({
      analysisId: 'room_test_123',
      roomType: 'Living Room',
      budget: 35000,
      preferredStyle: 'Modern',
      preferredColors: ['Ivory', 'Charcoal'],
      selectedCategories: ['Sofas', 'Coffee Tables'],
      analysisResult: sanitized,
    });

    const recRes = await request(app).post('/api/ai/room-recommendations').send({
      analysisId: analysis.analysisId,
      budget: 35000,
      selectedCategories: ['Sofas', 'Coffee Tables'],
    });
    assert.equal(recRes.status, 200);
    assert.ok(recRes.body.recommendations.length >= 1);
    recRes.body.recommendations.forEach((r) => {
      assert.ok(r.product._id);
      assert.ok(r.product.finalPrice <= 35000);
      assert.ok(r.reason);
    });

    const directRecs = await generateRoomRecommendations({
      roomType: 'Bedroom',
      budget: 45000,
      preferredStyle: 'Minimalist',
      selectedCategories: ['Beds', 'Wardrobes'],
      analysisResult: { dominantColors: [{ name: 'Oak', hex: '#B98D61' }] },
    });
    assert.ok(directRecs.length >= 1);
  });
});
