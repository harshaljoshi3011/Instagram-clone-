# Instagram Clone — Full-Stack (Next.js + Neon PostgreSQL + Vercel)

## 1. Setup Neon PostgreSQL Database
1. Go to [Neon Console](https://console.neon.tech) and create a new project.
2. Open the **SQL Editor** in Neon, paste the contents of `schema.sql`, and click **Run**.
3. Go to your Neon **Dashboard**, copy the **Connection String** (`postgresql://...`).

## 2. Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3001`.

Without `DATABASE_URL`, the app uses a local demo data file at `data/local-store.json`.
It creates 100 Indian demo accounts and 1,000 sample posts on first run. Demo accounts
use the password `instagram` (for example, `riya.sharma`). New accounts, posts, likes,
comments, saves, and direct messages persist locally on that computer.
Other sample logins include `aarav.agarwal.01` and `aarav.bansal.02`.

To use Neon instead, copy `.env.example` to `.env.local`, set `DATABASE_URL`, and run
`schema.sql` in the Neon SQL Editor. The SQL script seeds 100 demo users and 1,000 posts.
Set a unique random `SESSION_SECRET` in production; demo passwords are for development only.

## 3. Deploy to Vercel
1. Push this extracted folder to a GitHub repository.
2. Open [Vercel](https://vercel.com) -> **Add New Project** -> Import your repository.
3. Expand **Environment Variables**, add:
   - **Name:** `DATABASE_URL`
   - **Value:** Your Neon PostgreSQL connection string
   - **Name:** `SESSION_SECRET`
   - **Value:** A unique random secret for signing login sessions
4. Click **Deploy**.
