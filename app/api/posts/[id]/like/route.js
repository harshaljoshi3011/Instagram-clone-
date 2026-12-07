import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { updateDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';

const DEFAULT_USER_ID = '11111111-1111-1111-1111-111111111111';

// POST /api/posts/[id]/like - Toggle like on a post
export async function POST(request, { params }) {
  if (!isDatabaseConfigured) {
    const user = userFromRequest(request);
    if (!user) return NextResponse.json({ error: 'Please log in to like posts' }, { status: 401 });
    const forceLike = Boolean((await request.json().catch(() => ({}))).forceLike);
    try {
      const result = await updateDemoState((state) => {
        if (!state.posts.some((post) => post.id === params.id)) return { error: 'Post not found' };
        const index = state.likes.findIndex(
          (like) => like.postId === params.id && like.username === user.username
        );
        if (index >= 0 && !forceLike) {
          state.likes.splice(index, 1);
        } else if (index < 0) {
          state.likes.push({ postId: params.id, username: user.username });
        }
        const post = state.posts.find((item) => item.id === params.id);
        return {
          liked: state.likes.some((like) => like.postId === params.id && like.username === user.username),
          likes: (post.baseLikes || 0) + state.likes.filter((like) => like.postId === params.id).length,
        };
      });
      if (result.error) return NextResponse.json({ error: result.error }, { status: 404 });
      return NextResponse.json(result);
    } catch (error) {
      console.error('Local like error:', error);
      return NextResponse.json({ error: 'Unable to update like' }, { status: 500 });
    }
  }

  try {
    const postId = params.id;
    const body = await request.json().catch(() => ({}));
    const user = userFromRequest(request);
    const demoIds = {
      'riya.sharma': DEFAULT_USER_ID,
      'maya_travels': '22222222-2222-2222-2222-222222222222',
      'alex.codes': '33333333-3333-3333-3333-333333333333',
    };
    const userId = user?.id || demoIds[user?.username] || DEFAULT_USER_ID;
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
