# Lekha — Digital Wealth Twin

Lekha is an Indian personal finance, wealth management, and behavioral fraud-protection web application powered by a React + Vite frontend and a Node.js + Express + MongoDB backend, featuring **Hisaab** (an AI financial assistant and transaction gatekeeper).

## Key Features
- **Financial Health Score & Analytics**: Tracks savings rate, emergency runway, discretionary spending, investment allocation, debt-to-income ratio, and net worth.
- **Wealth Management**: Lumpsum investments, SIP registration, transfers, redemptions, and live Mutual Fund NAV tracking via AMFI/Kuvera data.
- **Ask Hisaab (AI Advisor & Gatekeeper)**:
  - Runs against **LM Studio** locally (`http://localhost:1234/v1` — automatically uses whichever model you load)
  - Runs against the **Gemini API** (`gemini-2.5-flash`) when deployed in production
- **Behavioral Fraud Protection & Duress Mode**: Risk scoring on transactions, email OTP step-up verification, duress PIN support, and downloadable PDF fraud incident reports.
- **Multilingual UI**: Supports English, Hindi, Bengali, Marathi, Punjabi, and Urdu.

## Repository Structure
- `Backend/` — Express REST API, Mongoose models, OTP/email/AMFI/PDF services
- `Frontend/lekha/` — React 19 + Vite SPA

## Quick Start

### 1. Backend Setup
```bash
cd Backend
cp .env.example .env
# Fill in MONGO_URI, secrets, Gmail OAuth2, STOCK_API_KEY, and GEMINI_API_KEY
npm install
npm run dev
```

### 2. Frontend Setup
```bash
cd Frontend/lekha
cp .env.example .env
npm install
npm run dev
```

### 3. Local AI (LM Studio)
1. Open LM Studio and load any chat/instruct model.
2. Start the Local Server on port `1234` (`http://localhost:1234/v1`).
3. Ensure `AI_PROVIDER=lmstudio` (default in development) is set in `Backend/.env`.
