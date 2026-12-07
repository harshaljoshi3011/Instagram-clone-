import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { updateDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';
import { randomUUID } from 'node:crypto';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/comment - Add a comment to a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const { text } = await request.json().catch(() => ({}));
    if (!text?.trim()) {
      return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });
    }
    const user = userFromRequest(request);
    if (!user) return NextResponse.json({ error: 'Please log in to comment' }, { status: 401 });
    try {
      const comment = {
        id: randomUUID(),
        postId: params.id,
        username: user.username,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      };
      const created = await updateDemoState((state) => {
        if (!state.posts.some((post) => post.id === params.id)) return null;
        state.comments.push(comment);
        return comment;
      });
      if (!created) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      return NextResponse.json({ id: created.id, user: created.username, text: created.text }, { status: 201 });
    } catch (error) {
      console.error('Local comment error:', error);
      return NextResponse.json({ error: 'Unable to save comment' }, { status: 500 });
    }
  }

  try {
    const postId = params.id;
    const { text } = await request.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });
    }

    const user = userFromRequest(request);
    const demoIds = {
      'riya.sharma': DEFAULT_USER_ID,
      'maya_travels': '22222222-2222-2222-2222-222222222222',
      'alex.codes': '33333333-3333-3333-3333-333333333333',
    };
    const activeUserId = user?.id || demoIds[user?.username] || DEFAULT_USER_ID;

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
        user: userRes[0]?.username || user?.username || 'riya.sharma',
        text: inserted[0].text,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/posts/[id]/comment error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
