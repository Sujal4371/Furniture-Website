# SMF FURNITURES — AI-Powered MERN Furniture E-Commerce Platform

A full-stack MERN furniture e-commerce platform featuring an **OpenAI-powered AI Furniture Shopping Assistant** and a **Google Gemini Vision AI Room Studio**, built from scratch with React, Vite, Tailwind CSS, Redux Toolkit, Framer Motion, Node.js, Express, and MongoDB.

---

## Architecture

```text
smf-furnitures/
├── client/                  # React + Vite + Tailwind CSS + Redux Toolkit + Framer Motion
│   ├── index.html
│   └── src/
│       ├── components/      # ai/, cart/, common/, layout/, products/
│       ├── hooks/           # useDebounce, useRecentlyViewed
│       ├── pages/           # Home, Products, ProductDetail, AIRoomStudio, Cart, Checkout, Dashboard, Admin, Auth, About, Contact
│       ├── redux/           # authSlice, cartSlice, wishlistSlice, compareSlice, aiSlice, uiSlice
│       ├── routes/          # ProtectedRoute (Customer & Admin RBAC)
│       ├── services/        # Axios instance with JWT interceptor
│       ├── styles/          # Design tokens, light/dark color-scheme, accessibility helpers
│       └── utils/           # INR currency & date formatting
├── server/                  # Node.js + Express + Mongoose
│   ├── config/              # env.js, db.js, cloudinary.js
│   ├── controllers/         # Auth, User, Product, Category, Cart, Wishlist, Order, Payment, Review, Coupon, Contact, Admin, AI Assistant, Room Studio
│   ├── middleware/          # JWT auth/RBAC, Helmet/CORS/rate limiting, Multer + magic-byte upload validation, error handler
│   ├── models/              # User, Category, Product, Cart, Order, Review, Coupon, Conversation, RoomAnalysis, Newsletter, Contact, Banner
│   ├── routes/              # REST API routes under /api/*
│   ├── services/            # ai/ (OpenAI assistant, MongoDB retrieval, Gemini Vision, recommendations), payment/ (Razorpay), email/ (Nodemailer)
│   ├── tests/               # Node test runner + Supertest + mongodb-memory-server suite
│   └── utils/               # seed.js, pricing.js, ApiError.js, asyncHandler.js
├── .env.example
└── package.json
```

---

## Key Features

### E-Commerce & Storefront
- **Editorial Luxury Showroom UI**: Warm ivory, cream, beige, charcoal, and natural wood palette with system-aware + manual Light/Dark mode (`<meta name="color-scheme">` + `light-dark()`).
- **10 Dedicated Furniture Categories**: Sofas, Beds, Wardrobes, Dining Tables, Chairs, Coffee Tables, TV Units, Study Tables, Storage Furniture, and Home Decor.
- **Discovery & Product Experience**: Debounced search with live suggestions & recent searches, multi-facet filtering (price, material, colour, rating, stock), sorting, pagination, quick-view modal, image zoom, colour/fabric/timber customization, delivery PIN code checker, product comparison (up to 3 items), recently viewed products, wishlist, and customer reviews.
- **Persistent Cart & Multi-Step Checkout**: Server-side price, coupon, and delivery verification; Cash on Delivery (COD), UPI reference checkout, and Razorpay test-mode integration with HMAC-SHA256 signature verification; atomic stock decrement & cancellation stock restoration; downloadable/printable invoice summary.
- **Admin Dashboard (`/admin`)**: Role-protected analytics with Recharts revenue chart, KPI cards, product & category CRUD with image upload, order status pipeline, customer management, coupons, banners, review moderation, enquiries, and newsletter subscribers.

### AI Feature A: AI Furniture Shopping Assistant
- Floating chat widget accessible across all customer pages (`client/src/components/ai/AIAssistantWidget.jsx`).
- Powered by OpenAI (`server/services/ai/aiAssistant.service.js`) grounded strictly in live MongoDB queries (`server/services/ai/productRetrieval.service.js`).
- Extracts category, budget, material, colour, style, small-space intent, and comparison queries.
- Never invents prices, stock, discounts, delivery times, or product IDs—every recommended product ID is verified against MongoDB and hydrated with authoritative catalog documents.
- Supports `POST /api/ai/assistant/chat`, `GET /api/ai/assistant/history/:conversationId`, and `DELETE /api/ai/assistant/history/:conversationId`.

### AI Feature B: AI Room Studio (`/ai-room-studio`)
- Drag-and-drop room photograph upload with preview, replace/remove controls, room type selector (`Living Room`, `Bedroom`, `Dining Room`), budget slider, style, colour, and multi-category selection.
- Powered by Google Gemini Vision (`server/services/ai/roomAnalysis.service.js`) with strict MIME + magic-byte validation (JPEG, PNG, WebP up to 5 MB) and transient processing (raw room photographs are not retained unnecessarily).
- Combines visual room attributes (interior style, dominant colour palette, visible furniture, design observations, non-authoritative visual space notes) with user preferences to rank verified MongoDB products (`server/services/ai/roomRecommendations.service.js`).
- **Cross-Feature Integration**: Users can launch the AI Shopping Assistant directly from Room Studio results (or any recommended product) with full room context attached (e.g., *"I like this sofa—show similar options in a darker colour"*).

---

## Setup & Installation

### 1. Prerequisites
- Node.js `>= 20`
- MongoDB (local instance or MongoDB Atlas URI)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (at the root or inside `server/.env`) and fill in your credentials:
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Strong random secret (`>= 32` characters)
- `OPENAI_API_KEY`: Required for live AI Shopping Assistant responses
- `GEMINI_API_KEY`: Required for live AI Room Studio image analysis
- `CLOUDINARY_*`: Optional; used for admin product image hosting & transient room upload validation (falls back to memory buffer / inline dev URL when unset)
- `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Optional; required only for Razorpay online test checkout (COD and UPI work out of the box)
- `EMAIL_*`: Optional; SMTP credentials for order & password-reset emails (logs preview to console when unset)

### 4. Seed Initial Catalog & Accounts
```bash
npm run seed
```
Seeded demo accounts:
- **Admin**: `admin@smffurnitures.example.com` / `AdminPassword123!`
- **Customer**: `customer@smffurnitures.example.com` / `CustomerPassword123!`
- **Sample Coupons**: `WELCOME10`, `SMFLIVING2500`

### 5. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

---

## API Reference

| Prefix | Endpoints |
| :--- | :--- |
| `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `POST /forgot-password`, `POST /reset-password/:token`, `PUT /update-password` |
| `/api/users` | `PUT /profile`, `POST /addresses`, `PUT /addresses/:addressId`, `DELETE /addresses/:addressId`, `GET /recently-viewed`, `POST /recently-viewed/:productId` |
| `/api/products` | `GET /`, `GET /suggestions`, `GET /compare?ids=`, `GET /delivery-check/:pincode`, `GET /:idOrSlug` |
| `/api/categories` | `GET /`, `GET /:slug` |
| `/api/cart` | `GET /`, `POST /items`, `PUT /items/:itemId`, `DELETE /items/:itemId`, `POST /coupon`, `DELETE /` |
| `/api/wishlist` | `GET /`, `POST /toggle/:productId` |
| `/api/orders` | `POST /`, `GET /my-orders`, `GET /:id`, `POST /:id/cancel`, `GET /:id/invoice` |
| `/api/payments` | `GET /config`, `POST /razorpay/order`, `POST /razorpay/verify` |
| `/api/reviews` | `GET /:productId`, `POST /:productId` |
| `/api/coupons` | `GET /`, `POST /validate` |
| `/api/contact` | `GET /config`, `POST /enquiry`, `POST /newsletter` |
| `/api/admin` | `GET /dashboard`, `POST /upload`, CRUD `/products`, `/categories`, `/orders`, `/customers`, `/coupons`, `/reviews`, `/banners`, `/enquiries`, `/newsletter` |
| `/api/ai/assistant` | `POST /chat`, `GET /history/:conversationId`, `DELETE /history/:conversationId` |
| `/api/ai` | `POST /room-analysis`, `POST /room-recommendations`, `GET /room-analysis/:analysisId` |

---

## Testing & Verification

Run the automated backend integration test suite (uses `mongodb-memory-server` and `supertest`, testing auth, catalog search/filter/compare, cart/coupons/orders/cancellations, admin RBAC, AI product retrieval, invalid image rejection, room recommendation ranking, and AI provider fallback handling):
```bash
npm test
```

Run ESLint & production frontend build:
```bash
npm run lint
npm run build
```

---

## Deployment Notes
1. Set `NODE_ENV=production`, a strong `JWT_SECRET`, production `MONGODB_URI` (Atlas), `CLIENT_URL`, `OPENAI_API_KEY`, and `GEMINI_API_KEY`.
2. Build the React bundle via `npm run build` (`client/dist/`).
3. Deploy `client/dist/` to Vercel/Netlify/Cloudflare Pages (configuring `VITE_API_URL` to your backend API URL) and `server/` to Render/Railway/Fly.io/EC2.
