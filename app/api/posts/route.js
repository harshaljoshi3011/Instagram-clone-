import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { getDemoState, updateDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';
import { randomUUID } from 'node:crypto';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// GET /api/posts - Fetch all posts with user details, like counts, and comments
export async function GET(request) {
  const searchParams = new URL(request.url).searchParams;
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 30));
  const offset = Math.max(0, Number(searchParams.get('offset')) || 0);
  if (!isDatabaseConfigured) {
    try {
      const state = await getDemoState();
      const user = userFromRequest(request);
      const posts = [...state.posts]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(offset, offset + limit);
      return NextResponse.json(posts.map((post) => {
        const comments = state.comments
          .filter((comment) => comment.postId === post.id)
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          .map(({ id, username, text }) => ({ id, user: username, text }));
        return {
          ...post,
          likes: (post.baseLikes || 0) + state.likes.filter((like) => like.postId === post.id).length,
          liked: Boolean(user && state.likes.some((like) => like.postId === post.id && like.username === user.username)),
          saved: Boolean(user && state.saves.some((save) => save.postId === post.id && save.username === user.username)),
          time: new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          comments,
        };
      }));
    } catch (error) {
      console.error('GET /api/posts local store error:', error);
      return NextResponse.json({ error: 'Unable to load posts' }, { status: 500 });
    }
  }

  try {
    const user = userFromRequest(request);
    const demoIds = {
      'riya.sharma': DEFAULT_USER_ID,
      'maya_travels': '22222222-2222-2222-2222-222222222222',
      'alex.codes': '33333333-3333-3333-3333-333333333333',
    };
    const activeUserId = user?.id || demoIds[user?.username] || DEFAULT_USER_ID;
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
        EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ${activeUserId}) AS liked,
        EXISTS(SELECT 1 FROM saved_posts s WHERE s.post_id = p.id AND s.user_id = ${activeUserId}) AS saved
      FROM posts p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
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
    const { image_url, caption, location } = await request.json();

    if (!image_url) {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
    }

    if (!isDatabaseConfigured) {
      const user = userFromRequest(request);
      if (!user) return NextResponse.json({ error: 'Please log in to create a post' }, { status: 401 });
      const created = {
        id: randomUUID(),
        image: image_url,
        caption: caption || '',
        location: location || '',
        username: user.username,
        avatar: user.avatar,
        baseLikes: 0,
        createdAt: new Date().toISOString(),
      };
      await updateDemoState((state) => state.posts.unshift(created));
      return NextResponse.json({
        ...created,
        likes: 0,
        liked: false,
        saved: false,
        time: 'JUST NOW',
        comments: [],
      }, { status: 201 });
    }

    const user = userFromRequest(request);
    const activeUserId = user?.id || DEFAULT_USER_ID;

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
