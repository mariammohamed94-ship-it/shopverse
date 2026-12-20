require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');

/**
 * API Gateway - the single public entry point of the system.
 * /api/<resource>/...  ->  <service>/<resource>/...
 * It also proxies the real-time channels: SSE (inventory), long polling (notifications),
 * WebSockets (cart, socket.io) and the payment webhook endpoint.
 */
const SERVICES = {
  auth:          process.env.AUTH_SERVICE_URL         || 'http://localhost:4000',
  products:      process.env.PRODUCT_SERVICE_URL      || 'http://localhost:4001',
  inventory:     process.env.INVENTORY_SERVICE_URL    || 'http://localhost:4002',
  cart:          process.env.CART_SERVICE_URL         || 'http://localhost:4003',
  wishlist:      process.env.WISHLIST_SERVICE_URL     || 'http://localhost:4004',
  orders:        process.env.ORDER_SERVICE_URL        || 'http://localhost:4005',
  payments:      process.env.PAYMENT_SERVICE_URL      || 'http://localhost:4006',
  notifications: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4007',
  shipments:     process.env.SHIPPING_SERVICE_URL     || 'http://localhost:4008',
};

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(morgan('tiny'));
app.use('/api', rateLimit({ windowMs: 60_000, limit: Number(process.env.RATE_LIMIT || 600), standardHeaders: true, legacyHeaders: false }));

app.get('/', (_req, res) => res.json({ service: 'api-gateway', routes: Object.keys(SERVICES).map((k) => `/api/${k}`) }));

app.get('/api/health', async (_req, res) => {
  const out = {};
  await Promise.all(Object.entries(SERVICES).map(async ([name, base]) => {
    try { const r = await fetch(base + '/health', { signal: AbortSignal.timeout(4000) }); out[name] = r.ok ? 'up' : `http ${r.status}`; }
    catch { out[name] = 'down'; }
  }));
  res.json({ gateway: 'up', services: out });
});

const proxyOpts = (target) => ({
  target, changeOrigin: true, proxyTimeout: 60_000, timeout: 60_000,
  on: {
    proxyRes: (proxyRes) => { proxyRes.headers['x-accel-buffering'] = 'no'; }, // keep SSE unbuffered
    error: (err, _req, res) => { if (res.writeHead) { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ message: 'Upstream service unavailable', error: err.message })); } },
  },
});
for (const [name, target] of Object.entries(SERVICES)) {
  app.use(createProxyMiddleware({ ...proxyOpts(target), pathFilter: `/api/${name}`, pathRewrite: { [`^/api/${name}`]: `/${name}` } }));
}

// WebSocket (socket.io) traffic for the cart goes straight to the Cart Service
const wsProxy = createProxyMiddleware({ target: SERVICES.cart, changeOrigin: true, ws: true, pathFilter: '/socket.io' });
app.use(wsProxy);

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

const port = Number(process.env.PORT) || 3000;
const server = http.createServer(app);
server.on('upgrade', wsProxy.upgrade);
server.listen(port, '0.0.0.0', () => console.log(`[api-gateway] listening on ${port}`));
