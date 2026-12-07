# Instagram Clone — Full-Stack (Next.js + Neon PostgreSQL + Vercel)

## 1. Setup Neon PostgreSQL Database
1. Go to [Neon Console](https://console.neon.tech) and create a new project.
2. Open the **SQL Editor** in Neon, paste the contents of `schema.sql`, and click **Run**.
3. Go to your Neon **Dashboard**, copy the **Connection String** (`postgresql://...`).

## 2. Run Locally
```bash
npm install
cp .env.example .env.local
# Paste your Neon DATABASE_URL into .env.local
npm run dev
```
Open `http://localhost:3001`.

## 3. Deploy to Vercel
1. Push this extracted folder to a GitHub repository.
2. Open [Vercel](https://vercel.com) -> **Add New Project** -> Import your repository.
3. Expand **Environment Variables**, add:
   - **Name:** `DATABASE_URL`
   - **Value:** Your Neon PostgreSQL connection string
4. Click **Deploy**.
