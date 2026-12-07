import { neon } from '@neondatabase/serverless';

export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);

export const sql = isDatabaseConfigured
  ? neon(process.env.DATABASE_URL)
  : () => {
      throw new Error(
        'DATABASE_URL environment variable is not set. Copy .env.example to .env.local and add a Neon connection string.'
      );
    };
