import OpenAI from 'openai';
import env from '../../config/env.js';
import Product from '../../models/Product.js';

function getOpenAIClient() {
  if (!env.openaiApiKey) return null;
  return new OpenAI({
    apiKey: env.openaiApiKey,
    timeout: 20000,
    maxRetries: 1,
  });
}

function serializeCatalogForPrompt(products) {
  return products.map((p) => ({
    id: String(p._id),
    name: p.name,
    category: p.categoryName,
    actualPriceInr: p.finalPrice,
    originalPriceInr: p.price,
    discountPercent: p.discountPercent,
    stock: p.stock,
    isAvailable: p.isAvailable,
    material: p.material,
    colors: (p.colors || []).map((c) => c.name),
    style: p.style,
    roomTypes: p.roomTypes,
    dimensionsCm: p.dimensions,
    deliveryEstimateDays: p.deliveryEstimateDays,
    rating: p.rating,
    shortDescription: p.shortDescription,
  }));
}

/**
 * Generates an AI shopping assistant reply grounded strictly in verified MongoDB catalog results.
 */
export async function generateAssistantResponse({
  message,
  history = [],
  candidateProducts = [],
  matchQuality = 'exact',
  roomContext = null,
}) {
  const client = getOpenAIClient();
  if (!client) {
    return {
      aiUnavailable: true,
      reply:
        'Our OpenAI Shopping Assistant is currently unavailable because OPENAI_API_KEY is not configured on the server. Please configure OPENAI_API_KEY in your environment, or browse the verified MongoDB catalog matches below.',
      recommendations: [],
      followUpQuestions: [],
    };
  }

  const catalogSlice = serializeCatalogForPrompt(candidateProducts);
  const validIdSet = new Set(catalogSlice.map((p) => p.id));

  const systemPrompt = [
    'You are the SMF Furnitures AI Shopping Concierge.',
    'STRICT GROUNDING RULES:',
    '1. Recommend ONLY products whose exact "id" appears in the VERIFIED_MONGODB_CATALOG JSON below.',
    '2. NEVER invent product IDs, product names, prices, discounts, stock quantities, or delivery dates.',
    '3. If matchQuality is "closest_alternatives" or no exact budget/color match exists, transparently state that and explain why the closest verified alternatives might still work, or ask a clarifying follow-up question.',
    '4. When comparing products, compare only verified attributes from VERIFIED_MONGODB_CATALOG.',
    '5. Keep responses warm, concise, editorial, and helpful. Currency is Indian Rupees (₹).',
    '6. Output valid JSON matching this exact schema:',
    '{',
    '  "reply": "string (helpful conversational response)",',
    '  "recommendations": [{ "productId": "exact MongoDB id from catalog", "reason": "1-2 sentence explanation why it matches" }],',
    '  "followUpQuestions": ["short optional follow-up prompt 1", "short optional follow-up prompt 2"]',
    '}',
  ].join('\n');

  const contextBlock = roomContext
    ? `LINKED_ROOM_STUDIO_CONTEXT:\n${JSON.stringify(roomContext)}\n\n`
    : '';

  const catalogBlock = `MATCH_QUALITY: ${matchQuality}\nVERIFIED_MONGODB_CATALOG:\n${JSON.stringify(catalogSlice)}`;

  const formattedHistory = (history || []).slice(-8).map((msg) => ({
    role: msg.role === 'assistant' ? 'assistant' : 'user',
    content: String(msg.content || '').slice(0, 1500),
  }));

  try {
    const completion = await client.chat.completions.create({
      model: env.openaiModel,
      temperature: 0.4,
      max_tokens: 900,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `${systemPrompt}\n\n${contextBlock}${catalogBlock}` },
        ...formattedHistory,
        { role: 'user', content: String(message).slice(0, 1500) },
      ],
    });

    const rawContent = completion.choices?.[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = { reply: rawContent, recommendations: [], followUpQuestions: [] };
    }

    // Verify every recommended ID against our MongoDB results
    const verifiedRecs = [];
    const seenIds = new Set();
    if (Array.isArray(parsed.recommendations)) {
      for (const rec of parsed.recommendations) {
        const pid = String(rec?.productId || '').trim();
        if (validIdSet.has(pid) && !seenIds.has(pid)) {
          seenIds.add(pid);
          verifiedRecs.push({
            productId: pid,
            reason: String(rec.reason || 'Matches your requirements from our catalog.').slice(0, 300),
          });
        }
      }
    }

    // Hydrate full authoritative product documents from MongoDB
    const productDocs =
      verifiedRecs.length > 0
        ? await Product.find({ _id: { $in: verifiedRecs.map((r) => r.productId) }, isAvailable: true })
            .populate('category', 'name slug')
            .lean()
        : [];

    const docMap = new Map(productDocs.map((doc) => [String(doc._id), doc]));
    const hydratedRecommendations = verifiedRecs
      .map((rec) => {
        const product = docMap.get(rec.productId);
        if (!product) return null;
        return { product, reason: rec.reason };
      })
      .filter(Boolean);

    const followUpQuestions = Array.isArray(parsed.followUpQuestions)
      ? parsed.followUpQuestions.map((q) => String(q).trim()).filter(Boolean).slice(0, 3)
      : [];

    return {
      aiUnavailable: false,
      reply:
        typeof parsed.reply === 'string' && parsed.reply.trim()
          ? parsed.reply.trim()
          : 'Here are furniture pieces from our collection matching your preferences.',
      recommendations: hydratedRecommendations,
      followUpQuestions,
    };
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.error('[OpenAI Assistant Error]', err.message);
    }
    return {
      aiUnavailable: true,
      reply:
        'Our AI Shopping Assistant is temporarily unavailable due to a provider error or timeout. Please try again in a moment.',
      recommendations: [],
      followUpQuestions: [],
    };
  }
}
