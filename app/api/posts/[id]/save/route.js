import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { updateDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/save - Toggle bookmark/save on a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const user = userFromRequest(request);
    if (!user) return NextResponse.json({ error: 'Please log in to save posts' }, { status: 401 });
    try {
      const result = await updateDemoState((state) => {
        if (!state.posts.some((post) => post.id === params.id)) return { error: 'Post not found' };
        const index = state.saves.findIndex(
          (save) => save.postId === params.id && save.username === user.username
        );
        if (index >= 0) state.saves.splice(index, 1);
        else state.saves.push({ postId: params.id, username: user.username });
        return { saved: index < 0 };
      });
      if (result.error) return NextResponse.json({ error: result.error }, { status: 404 });
      return NextResponse.json(result);
    } catch (error) {
      console.error('Local save error:', error);
      return NextResponse.json({ error: 'Unable to update saved post' }, { status: 500 });
    }
  }

  try {
    const postId = params.id;
    const user = userFromRequest(request);
    const demoIds = {
      'riya.sharma': DEFAULT_USER_ID,
      'maya_travels': '22222222-2222-2222-2222-222222222222',
      'alex.codes': '33333333-3333-3333-3333-333333333333',
    };
    const userId = user?.id || demoIds[user?.username] || DEFAULT_USER_ID;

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
