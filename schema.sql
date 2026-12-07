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
  ('11111111-1111-1111-1111-111111111111', 'riya.sharma', 'vanshika 
  ', 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150', 'Mumbai | Travel & fashion creator ✨'),
  ('22222222-2222-2222-2222-222222222222', 'maya_travels', 'Maya Sharma', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'Exploring the world one frame at a time ✨'),
  ('33333333-3333-3333-3333-333333333333', 'alex.codes', 'Alex Verma', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Coffee, Code & Deployments ☕💻')
ON CONFLICT (username) DO NOTHING;

INSERT INTO posts (id, user_id, image_url, caption, location)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800', 'Golden hour hitting the temples just right ✨ #kyoto #travel', 'Kyoto, Japan'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800', 'Late night debugging session fueled by espresso ☕💻', 'Pune, India')
ON CONFLICT (id) DO NOTHING;

INSERT INTO comments (post_id, user_id, content)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Unreal lighting! Which camera did you use?')
ON CONFLICT DO NOTHING;
