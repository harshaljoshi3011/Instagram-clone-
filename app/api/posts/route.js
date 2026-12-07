import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

const DEMO_POSTS = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
    caption: 'Golden hour hitting the temples just right ✨ #kyoto #travel',
    location: 'Kyoto, Japan',
    username: 'maya_travels',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    likes: 1284,
    liked: false,
    saved: false,
    time: '2 HOURS AGO',
    comments: [
      { id: 'comment-1', user: 'alex.codes', text: 'Unreal lighting! Which camera did you use?' },
      { id: 'comment-2', user: 'riya.sharma', text: 'Adding this to my travel list 🙌' },
    ],
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
    caption: 'Late night debugging session fueled by espresso ☕💻',
    location: 'Pune, India',
    username: 'alex.codes',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    likes: 842,
    liked: true,
    saved: true,
    time: '5 HOURS AGO',
    comments: [
      { id: 'comment-3', user: 'maya_travels', text: 'The most relatable setup 😄' },
    ],
  },
  {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    caption: 'Building something new. Small details make the biggest difference.',
    location: 'Bengaluru, India',
    username: 'riya.sharma',
    avatar: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
    likes: 2156,
    liked: false,
    saved: false,
    time: '1 DAY AGO',
    comments: [
      { id: 'comment-4', user: 'design.daily', text: 'Clean build. Love the progress!' },
    ],
  },
];

// GET /api/posts - Fetch all posts with user details, like counts, and comments
export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json(DEMO_POSTS);
  }

  try {
    const posts = await sql`
      SELECT 
        p.id,
        p.image_url AS image,
        p.caption,
        p.location,
        p.created_at,
        u.username,
        u.avatar_url AS avatar,
        COALESCE((SELECT COUNT(*)::int FROM likes l WHERE l.post_id = p.id), 0) AS likes,
        EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ${DEFAULT_USER_ID}) AS liked,
        EXISTS(SELECT 1 FROM saved_posts s WHERE s.post_id = p.id AND s.user_id = ${DEFAULT_USER_ID}) AS saved
      FROM posts p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `;

    const allComments = await sql`
      SELECT 
        c.id,
        c.post_id,
        c.content AS text,
        u.username AS user
      FROM comments c
      JOIN users u ON c.user_id = u.id
      ORDER BY c.created_at ASC
    `;

    const commentsByPost = {};
    for (const c of allComments) {
      if (!commentsByPost[c.post_id]) commentsByPost[c.post_id] = [];
      commentsByPost[c.post_id].push({ id: c.id, user: c.user, text: c.text });
    }

    const formatted = posts.map((post) => ({
      ...post,
      time: new Date(post.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      comments: commentsByPost[post.id] || [],
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('GET /api/posts error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/posts - Create a new post in Neon PostgreSQL
export async function POST(request) {
  try {
    const { image_url, caption, location, user_id } = await request.json();

    if (!image_url) {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
    }

    if (!isDatabaseConfigured) {
      return NextResponse.json({
        id: `post-${Date.now()}`,
        image: image_url,
        caption: caption || '',
        location: location || 'Pune, India',
        username: 'riya.sharma',
        avatar: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
        likes: 0,
        liked: false,
        saved: false,
        time: 'JUST NOW',
        comments: [],
      }, { status: 201 });
    }

    const activeUserId = user_id || DEFAULT_USER_ID;

    const inserted = await sql`
      INSERT INTO posts (user_id, image_url, caption, location)
      VALUES (${activeUserId}, ${image_url}, ${caption || ''}, ${location || 'Pune, India'})
      RETURNING id, image_url AS image, caption, location, created_at
    `;

    const userRes = await sql`
      SELECT username, avatar_url AS avatar FROM users WHERE id = ${activeUserId}
    `;

    const newPost = {
      ...inserted[0],
      username: userRes[0]?.username || 'riya.sharma',
      avatar: userRes[0]?.avatar || 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
      likes: 0,
      liked: false,
      saved: false,
      time: 'JUST NOW',
      comments: [],
    };

    return NextResponse.json(newPost, { status: 201 });
  } catch (error) {
    console.error('POST /api/posts error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
