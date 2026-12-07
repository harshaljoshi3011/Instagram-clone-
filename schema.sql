-- Run this entire script inside your Neon SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
  bio TEXT DEFAULT 'Full-Stack Builder 🚀',
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Posts Table
CREATE TABLE IF NOT EXISTS posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Likes Table
CREATE TABLE IF NOT EXISTS likes (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

-- 4. Comments Table
CREATE TABLE IF NOT EXISTS comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Saved Posts Table
CREATE TABLE IF NOT EXISTS saved_posts (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

-- Seed Default Demo Users & Starter Posts
INSERT INTO users (id, username, full_name, avatar_url, bio)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'riya.sharma', 'Vanshika', 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150', 'Mumbai | Travel & fashion creator ✨'),
  ('22222222-2222-2222-2222-222222222222', 'maya_travels', 'Maya Sharma', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'Exploring the world one frame at a time ✨'),
  ('33333333-3333-3333-3333-333333333333', 'alex.codes', 'Alex Verma', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Coffee, Code & Deployments ☕💻')
ON CONFLICT (username) DO NOTHING;

-- These seed accounts all use the demo password "instagram".
UPDATE users
SET password_hash = 'scrypt$instagram-demo-seed$fa0403feea2d33e1fa86f5d395b642d57ddeaedf8ff1ff96a9c58756adbd1b34224baecba313049c80158abedfc267de331b26236ffcb7ee3b3f50abb8634403'
WHERE username IN ('riya.sharma', 'maya_travels', 'alex.codes')
  AND password_hash IS NULL;

WITH first_names AS (
  SELECT * FROM unnest(ARRAY['Aarav', 'Aditi', 'Ananya', 'Arjun', 'Diya', 'Ishaan', 'Kabir', 'Meera', 'Neha', 'Rohan'])
    WITH ORDINALITY AS names(name, n)
),
last_names AS (
  SELECT * FROM unnest(ARRAY['Agarwal', 'Bansal', 'Desai', 'Gupta', 'Iyer', 'Joshi', 'Kapoor', 'Mehta', 'Nair', 'Shah'])
    WITH ORDINALITY AS names(name, n)
),
seed_users AS (
  SELECT f.name AS first_name, l.name AS last_name, ((f.n - 1) * 10 + l.n) AS seed_number
  FROM first_names f
  CROSS JOIN last_names l
  WHERE ((f.n - 1) * 10 + l.n) <= 97
)
INSERT INTO users (username, full_name, avatar_url, bio, password_hash)
SELECT
  lower(first_name || '.' || last_name || '.' || lpad(seed_number::text, 2, '0')),
  first_name || ' ' || last_name,
  (ARRAY[
    'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
  ])[((seed_number - 1) % 4) + 1],
  'Indian creator ✨',
  'scrypt$instagram-demo-seed$fa0403feea2d33e1fa86f5d395b642d57ddeaedf8ff1ff96a9c58756adbd1b34224baecba313049c80158abedfc267de331b26236ffcb7ee3b3f50abb8634403'
FROM seed_users
ON CONFLICT (username) DO NOTHING;

INSERT INTO posts (id, user_id, image_url, caption, location)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800', 'Golden hour hitting the temples just right ✨ #kyoto #travel', 'Kyoto, Japan'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800', 'Late night debugging session fueled by espresso ☕💻', 'Pune, India')
ON CONFLICT (id) DO NOTHING;

WITH seed_users AS (
  SELECT id, row_number() OVER (ORDER BY username) AS user_number
  FROM users
),
post_numbers AS (
  SELECT generate_series(3, 1000) AS n
)
INSERT INTO posts (id, user_id, image_url, caption, location, created_at)
SELECT
  md5('instagram-demo-post-' || post_numbers.n)::uuid,
  seed_users.id,
  (ARRAY[
    'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
    'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800',
    'https://images.unsplash.com/photo-1558655146-d09347e92766?w=800'
  ])[((post_numbers.n - 1) % 8) + 1],
  (ARRAY[
    'Little moments, big memories ✨',
    'A perfect day to explore India 🇮🇳',
    'Weekend scenes with my favourite people 📸',
    'Finding beauty in the everyday 🌿',
    'Good food, better company 🍜',
    'A little sunshine goes a long way ☀️',
    'Somewhere between plans and adventures ✨',
    'Collecting memories, not things 💛'
  ])[((post_numbers.n - 1) % 8) + 1],
  (ARRAY['Mumbai, India', 'Delhi, India', 'Jaipur, India', 'Pune, India', 'Bengaluru, India', 'Kochi, India', 'Goa, India', 'Hyderabad, India'])
    [((post_numbers.n - 1) % 8) + 1],
  NOW() - ((post_numbers.n % 30) || ' days')::interval
FROM post_numbers
JOIN seed_users ON seed_users.user_number = ((post_numbers.n - 1) % (SELECT COUNT(*) FROM seed_users)) + 1
ON CONFLICT (id) DO NOTHING;

INSERT INTO comments (post_id, user_id, content)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Unreal lighting! Which camera did you use?')
ON CONFLICT DO NOTHING;
