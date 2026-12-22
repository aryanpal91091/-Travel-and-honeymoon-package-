# WanderWise AI – Smart Travel Package Management System

A complete full-stack travel discovery, comparison, booking, PayzoPlus payment verification, OYO & Hotel stay voucher management, AI concierge, and admin management platform built with **React + Vite + TypeScript + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB + Mongoose**.

---

## Project Structure

```text
travel-package/
├── client/
│   ├── src/
│   │   ├── assets/          # Brand SVG assets
│   │   ├── components/      # Navbar, Footer, Cards, AIAssistantWidget, CompareBar, ErrorBoundary
│   │   ├── context/         # AuthContext, ToastContext, CompareContext
│   │   ├── hooks/           # Custom hooks (useDebounce)
│   │   ├── layouts/         # MainLayout
│   │   ├── pages/           # Home, Login, Register, Destinations, Packages, Details, Compare, Booking, MyBookings, Wishlist, Admin, About, Contact, 404
│   │   ├── routes/          # ProtectedRoute & AdminRoute guards
│   │   ├── services/        # Axios API client & error normalization
│   │   ├── test/            # Vitest + React Testing Library suite
│   │   ├── types/           # Shared TypeScript interfaces
│   │   └── utils/           # Formatting, password strength, image fallbacks
│   └── ...
├── server/
│   ├── config/              # env.js, db.js
│   ├── controllers/         # auth, destination, package, booking, payment, ai, admin, public, userFeature
│   ├── middleware/          # auth (JWT + cookies), errorHandler, rateLimiters, sanitize (NoSQL/XSS)
│   ├── models/              # User, Destination, Package, Booking, Payment, Review, Coupon, Wishlist, ChatHistory, ContactMessage, NewsletterSubscriber
│   ├── routes/              # Modular Express REST routers
│   ├── services/            # aiAssistantService (database-grounded LLM + fallback)
│   ├── tests/               # Supertest + Vitest + MongoMemoryServer integration suite
│   ├── utils/               # helpers & seed/seedData scripts
│   ├── app.js               # Express app factory
│   └── server.js            # Entry point
├── .env.example
└── package.json
```

---

## Setup Instructions

### 1. Prerequisites
- **Node.js** v20+ and **npm** v10+
- **MongoDB** (Local MongoDB Community Server OR MongoDB Atlas cluster)

### 2. Install Dependencies
```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 3. Environment Configuration
Copy `.env.example` to `.env` in the project root (and optionally `client/.env` if deploying frontend separately):
```bash
cp .env.example .env
```

Required variables:
- `MONGODB_URI`: MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/wanderwise_ai` or Atlas SRV URI)
- `JWT_SECRET`: Strong random string for signing JWTs
- `CLIENT_URL`: Frontend origin (default `http://localhost:5173`)
- `PAYZOPLUS_MERCHANT_ID`, `PAYZOPLUS_API_KEY` & `PAYZOPLUS_SECRET_KEY`: PayzoPlus Test Mode credentials
- `GEMINI_API_KEY` (or `OPENAI_API_KEY` with `AI_PROVIDER=openai`): LLM API key for AI Travel Assistant
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: Initial admin credentials used by the seed script

### 4. Seed Sample Destinations, Packages, Coupons & Admin Account
```bash
npm run seed
```
This creates:
- 10 curated Indian destinations (Manali, Goa, Jaipur, Kashmir, Kerala, Shimla, Rishikesh, Ladakh, Udaipur, Andaman)
- 11 detailed travel packages with hotels, transport, itineraries, and future departure dates
- 3 active promotional coupons (`WANDER15`, `HIMALAYA2000`, `EARLYBIRD10`)
- Verified sample reviews
- Admin account (`admin@wanderwise.ai` / `Admin@WanderWise123` unless overridden in `.env`) and demo traveler (`traveler@wanderwise.ai` / `Traveler@123`)

### 5. Run in Development
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

---

## AI Travel Assistant Setup
1. Obtain a **Gemini API Key** from Google AI Studio (`https://aistudio.google.com/`) or an **OpenAI API Key**.
2. Set `AI_PROVIDER=gemini` and `GEMINI_API_KEY=...` in `.env` (never in `client/`).
3. If the external LLM API is unconfigured or unavailable, the backend automatically switches to a deterministic, database-grounded fallback engine so users still get accurate live prices, comparisons, and clickable links without hallucination.

## PayzoPlus Test Mode Setup
1. Sign in to your PayzoPlus Merchant Sandbox Dashboard.
2. Generate Merchant ID, API Key, and Secret Key (`pz_test_...`).
3. Set `PAYZOPLUS_MERCHANT_ID`, `PAYZOPLUS_API_KEY`, `PAYZOPLUS_SECRET_KEY`, `PAYZOPLUS_BASE_URL`, and `PAYZOPLUS_CHECKOUT_URL` in `.env`.
4. All orders are created on the backend (`/api/payments/create-order`) and verified server-side via HMAC-SHA256 signature verification (`/api/payments/verify`).

---

## REST API Overview

- `GET /api/health` — Health check
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/destinations`, `GET /api/destinations/:idOrSlug`
- `GET /api/packages`, `GET /api/packages/compare?ids=...`, `GET /api/packages/:idOrSlug`
- `POST /api/packages/:packageId/reviews`
- `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/cancel`
- `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/failure`
- `POST /api/ai/chat`, `GET /api/ai/history/:sessionId`, `DELETE /api/ai/history/:sessionId`
- `GET /api/offers`, `POST /api/coupons/validate`, `POST /api/contact`, `POST /api/newsletter`
- `GET /api/wishlist`, `POST /api/wishlist/:packageId`
- `GET /api/admin/stats`, plus CRUD endpoints for `/api/admin/destinations`, `/api/admin/packages`, `/api/admin/bookings`, `/api/admin/users`, `/api/admin/coupons`, `/api/admin/reviews`

---

## Verification & Testing
```bash
npm run typecheck
npm run lint
npm run build
npm test
```

## Production Deployment

### Backend on Render (using `render.yaml` Blueprint)
1. Push this repository to GitHub (`.env`, `server/.env`, and `client/.env` are excluded by `.gitignore`).
2. In **Render Dashboard**, click **New + → Blueprint**, connect your GitHub repository, and apply [`render.yaml`](render.yaml).
3. Provide the prompted secrets in Render Environment Variables:
   - `MONGODB_URI`: Your MongoDB Atlas `mongodb+srv://...` URI (ensure Atlas Network Access allows `0.0.0.0/0`).
   - `CLIENT_URL`: Your deployed Vercel frontend URL (e.g. `https://wanderwise-ai.vercel.app`).
   - `ADMIN_PASSWORD`: Strong initial admin password.
   - Optional: `PAYZOPLUS_*` and `GEMINI_API_KEY` / `OPENAI_API_KEY`.
4. After the Render service is live, seed your Atlas cluster once from your local terminal (with `MONGODB_URI` set in `server/.env`):
   ```bash
   npm run seed
   ```

### Frontend on Vercel
1. In **Vercel Dashboard**, click **Add New → Project** and import your GitHub repository.
2. Set **Root Directory** to `client` (uses `client/vercel.json` for SPA routing and `npm run build` → `dist`).
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
4. Deploy and update `CLIENT_URL` on Render to match your live Vercel URL (`https://...vercel.app`).
