# ShopVerse – CS425 Service-Oriented E-Commerce System

A service-oriented e-commerce platform: **Next.js** storefront, **API Gateway**, **Authentication Service** (shared)
plus **8 NestJS microservices** (2 per student, each with its own MongoDB database).

```
                       ┌───────────────┐
 Browser ── Next.js ──▶│  API Gateway  │──▶ auth-service ............ shared
 (Vercel)   :3100      │     :3000     │──▶ product-service   :4001 ┐ Lina    (SSE)
                       │ REST·SSE·WS   │──▶ inventory-service :4002 ┘
                       │ long-poll     │──▶ cart-service      :4003 ┐ Nosaiba (WebSocket)
                       │ webhooks      │──▶ wishlist-service  :4004 ┘
                       └───────────────┘──▶ order-service     :4005 ┐ Mariam  (Webhooks)
                                        ──▶ payment-service   :4006 ┘
                                        ──▶ notification-svc  :4007 ┐ Ahmed   (Long polling)
                                        ──▶ shipping-service  :4008 ┘
```

| Student | Microservices | Real-time method | Next.js pages (CSR / SSR / SSG / ISR) |
|---|---|---|---|
| **Lina** | Product, Inventory | **SSE** – live stock | `/admin/inventory` · `/products/[id]` · `/categories` · `/products` |
| **Nosaiba** | Cart, Wishlist | **WebSockets** – live cart sync | `/cart` · `/wishlist` · `/guides/shopping-cart` · `/wishlist/trending` |
| **Mariam** | Order, Payment | **Webhooks** – payment confirmation | `/checkout` · `/orders` · `/payment-methods` · `/store-stats` |
| **Ahmed** | Notification, Shipping | **Long polling** – instant alerts | `/notifications` · `/track/[trackingNumber]` · `/shipping-info` · `/shipping` |

Shared (not graded individually): `frontend/` shell, `gateway/`, `auth-service/`.

Every service contains all NestJS building blocks: **module, controller, service, DTO, pipes, interceptor, guard**
(`src/common/*` + `src/<feature>/*`).

## Run locally

### Option A – Docker (everything + MongoDB)
```bash
docker compose up --build
# storefront  http://localhost:3100      gateway http://localhost:3000/api/health
```

### Option B – without Docker
Requires Node 18+ and a MongoDB on `mongodb://127.0.0.1:27017` (each service uses its own database name).
```bash
./scripts/install-all.sh
./scripts/run-all.sh            # builds and starts everything, logs in ./.logs
```
Demo admin account (seeded automatically): **admin@shopverse.com / Admin123!**

## Quick test of the complete flow
1. Register, open **Products**, add items to the cart, open **/cart** in two tabs (WebSocket sync).
2. **Checkout** → address → pay with `4242 4242 4242 4242` (numbers ending `0000` are declined) → status turns *paid* via webhook.
3. Log in as admin → **Admin ▸ Shipping** → *Create shipment* → advance its status.
4. Watch **/notifications** (long polling) receive the alerts without refreshing; open the tracking page (SSR).
5. As admin open **Admin ▸ Inventory** and change a stock number while a product page is open (SSE).

## Deployment (all services online)
* **Backend (gateway + 9 services)** → Render using `render.yaml` (Blueprint). Render keeps long-lived connections open, so SSE, WebSockets and long polling work.
* **Database** → MongoDB Atlas, one database per service (e.g. `shopverse_products`).
* **Frontend** → Vercel, root directory `frontend`, env vars `NEXT_PUBLIC_API_URL=https://<gateway>/api`, `NEXT_PUBLIC_WS_URL=https://<gateway>`.
* Set the same `JWT_SECRET` and `INTERNAL_KEY` on every service, and `CORS_ORIGIN` on the gateway.
* Free Render instances sleep when idle – open every service URL (or `/api/health`) a few minutes before the discussion.

Environment variable names per service are in each `.env.example` and in the documentation PDFs.

## Repository layout
```
auth-service/   gateway/   frontend/   services/{product,inventory,cart,wishlist,order,payment,notification,shipping}-service/
docker-compose.yml   render.yaml   scripts/
```
