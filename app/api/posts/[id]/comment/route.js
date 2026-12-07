import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/comment - Add a comment to a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const { text } = await request.json().catch(() => ({}));
    if (!text?.trim()) {
      return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });
    }
    return NextResponse.json(
      { id: `comment-${Date.now()}`, user: 'riya.sharma', text: text.trim() },
      { status: 201 }
    );
  }

  try {
    const postId = params.id;
    const { text, user_id } = await request.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });
    }

    const activeUserId = user_id || DEFAULT_USER_ID;

    const inserted = await sql`
      INSERT INTO comments (post_id, user_id, content)
      VALUES (${postId}, ${activeUserId}, ${text.trim()})
      RETURNING id, content AS text
    `;

    const userRes = await sql`
      SELECT username FROM users WHERE id = ${activeUserId}
    `;

    return NextResponse.json(
      {
        id: inserted[0].id,
        user: userRes[0]?.username || 'riya.sharma',
        text: inserted[0].text,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/posts/[id]/comment error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
