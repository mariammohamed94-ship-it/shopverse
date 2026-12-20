# Deploying ShopVerse online (Atlas + Render + Vercel)

Order matters: **MongoDB Atlas -> Render (backend) -> Vercel (frontend)**.

## 1. MongoDB Atlas (one free cluster, one database per service)
1. Create a free **M0** cluster.
2. *Database Access*: add a user with a simple alphanumeric password (special characters must be URL-encoded).
3. *Network Access*: allow `0.0.0.0/0` (Render free instances have no fixed IP).
4. *Connect -> Drivers*: copy the connection string and **remove the database name**, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Each service picks its own database through the `MONGO_DB` variable (already set in `render.yaml`).

## 2. Render (gateway + auth + 8 services)
1. Push this repository to GitHub.
2. Render dashboard -> **Env Groups -> New Environment Group**, name it exactly `shopverse-shared`, and add:

| Key | Value |
|---|---|
| MONGO_URI | the Atlas connection string from step 1 |
| JWT_SECRET | any long random string |
| INTERNAL_KEY | any long random string |
| PROVIDER_WEBHOOK_SECRET | any long random string |
| ORDER_WEBHOOK_SECRET | any long random string |
| ADMIN_PASSWORD | password of the seeded admin (documented as `Admin123!`) |

3. Render dashboard -> **New -> Blueprint** -> pick the repository (it reads `render.yaml`) -> **Apply**.
   10 web services are created. Their public URLs are `https://<service-name>.onrender.com` (names are in `render.yaml`).
4. Open `https://<gateway-name>.onrender.com/api/health` - every service should say `up` (the first call wakes them up, wait 1-2 minutes).

## 3. Vercel (Next.js frontend)
1. **Add New -> Project** -> import the same repository.
2. **Root Directory:** `frontend` (framework: Next.js).
3. Environment variables:
   - `NEXT_PUBLIC_API_URL` = `https://<gateway-name>.onrender.com/api`
   - `NEXT_PUBLIC_WS_URL` = `https://<gateway-name>.onrender.com`
4. Deploy, then open the Vercel URL and log in as `admin@shopverse.com`.

## Before the discussion
Free Render services sleep after 15 minutes without traffic and need about a minute to wake up. Open `/api/health` of the gateway 3-5 minutes before the discussion and wait until every service says `up`.
