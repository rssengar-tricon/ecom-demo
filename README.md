# OneInforma BX – Monorepo

This repository contains the full source for the e-commerce application in a single monorepo.

## Structure

```
/
├── ecom-backend/    # Node/Express API (cart, orders, payment, auth, Commercetools)
├── ecom-frontend/   # React SPA (checkout, cart, product list, shared basket)
└── README.md
```

- **ecom-backend** – Middleware and API (TypeScript/Express). Handles cart, orders, payment intents, auth (Ping), Commercetools integration, tax, and email (e.g. share basket).
- **ecom-frontend** – React app (Create React App). Event/product listing, cart, checkout, order confirmation, shared basket, auth flows.

## Prerequisites

- Node.js (see each package for supported version)
- Environment variables – each app has its own `.env` (see `ecom-frontend/.env.example` and backend config); do not commit `.env` files.

## Run locally

**Backend**

```bash
cd ecom-backend
npm install
# Configure .env (Commercetools, Stripe, Ping, etc.)
npm run dev
```

**Frontend**

```bash
cd ecom-frontend
npm install
# Configure .env (REACT_APP_* for API URL, Stripe key, Ping, etc.)
npm start
```

Use the backend URL in the frontend env (e.g. `REACT_APP_BACKEND_API_URL`) so the SPA talks to your local API.

## Scripts

- **ecom-backend:** `npm run dev`, `npm test`
- **ecom-frontend:** `npm start`, `npm run build`, `npm run storybook`

Each package is independent: install and run from its own directory. There is no root-level `package.json` workspace; both apps are complete inside this monorepo.
