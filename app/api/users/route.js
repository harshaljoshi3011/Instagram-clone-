import { NextResponse } from 'next/server';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { getDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';

export async function GET(request) {
  const user = userFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Please log in to find people' }, { status: 401 });

  if (!isDatabaseConfigured) {
    try {
      const state = await getDemoState();
      const users = state.users
        .filter((profile) => profile.username !== user.username)
        .map(({ username, fullName, avatar }) => ({ username, fullName, avatar }));
      return NextResponse.json(users);
    } catch (error) {
      console.error('GET /api/users local error:', error);
      return NextResponse.json({ error: 'Unable to load users' }, { status: 500 });
    }
  }

  try {
    const users = await sql`
      SELECT username, full_name AS "fullName", avatar_url AS avatar
      FROM users
      WHERE username <> ${user.username}
      ORDER BY username
    `;
    return NextResponse.json(users);
  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json({ error: 'Unable to load users' }, { status: 500 });
  }
}
