import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/like - Toggle like on a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const body = await request.json().catch(() => ({}));
    const liked = body.forceLike ? true : !Boolean(body.currentLiked);
    return NextResponse.json({
      liked,
      likes: Math.max(0, Number(body.currentLikes || 0) + (liked ? 1 : -1)),
    });
  }

  try {
    const postId = params.id;
    const body = await request.json().catch(() => ({}));
    const userId = body.user_id || DEFAULT_USER_ID;
    const forceLike = Boolean(body.forceLike);

    const existing = await sql`
      SELECT 1 FROM likes WHERE user_id = ${userId} AND post_id = ${postId}
    `;

    let liked = false;
    if (existing.length > 0 && !forceLike) {
      await sql`
        DELETE FROM likes WHERE user_id = ${userId} AND post_id = ${postId}
      `;
      liked = false;
    } else if (existing.length === 0) {
      await sql`
        INSERT INTO likes (user_id, post_id) VALUES (${userId}, ${postId})
        ON CONFLICT DO NOTHING
      `;
      liked = true;
    } else {
      liked = true;
    }

    const countRes = await sql`
      SELECT COUNT(*)::int AS likes FROM likes WHERE post_id = ${postId}
    `;

    return NextResponse.json({ liked, likes: countRes[0].likes });
  } catch (error) {
    console.error('POST /api/posts/[id]/like error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
