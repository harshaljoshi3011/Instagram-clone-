import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/save - Toggle bookmark/save on a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const body = await request.json().catch(() => ({}));
    return NextResponse.json({ saved: !Boolean(body.currentSaved) });
  }

  try {
    const postId = params.id;
    const body = await request.json().catch(() => ({}));
    const userId = body.user_id || DEFAULT_USER_ID;

    const existing = await sql`
      SELECT 1 FROM saved_posts WHERE user_id = ${userId} AND post_id = ${postId}
    `;

    let saved = false;
    if (existing.length > 0) {
      await sql`
        DELETE FROM saved_posts WHERE user_id = ${userId} AND post_id = ${postId}
      `;
      saved = false;
    } else {
      await sql`
        INSERT INTO saved_posts (user_id, post_id) VALUES (${userId}, ${postId})
        ON CONFLICT DO NOTHING
      `;
      saved = true;
    }

    return NextResponse.json({ saved });
  } catch (error) {
    console.error('POST /api/posts/[id]/save error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
