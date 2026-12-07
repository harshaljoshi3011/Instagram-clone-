import { NextResponse } from 'next/server';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'crypto';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { getDemoState, updateDemoState } from '@/lib/demo-store';
import { clearSessionCookie, createSessionCookie, userFromRequest } from '@/lib/session';

const DEFAULT_DEMO_ACCOUNTS = [
  { username: 'riya.sharma', password: 'instagram', fullName: 'Vanshika' },
  { username: 'alex.codes', password: 'instagram', fullName: 'Alex Verma' },
  { username: 'maya_travels', password: 'instagram', fullName: 'Maya Sharma' },
];

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, salt, storedHash] = stored.split('$');
  const hash = scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  return expected.length === hash.length && timingSafeEqual(expected, hash);
}

export async function GET(request) {
  return NextResponse.json({ user: userFromRequest(request) });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const action = body.action;

  if (action === 'logout') {
    const response = NextResponse.json({ user: null });
    response.headers.set('Set-Cookie', clearSessionCookie());
    return response;
  }

  const username = String(body.username || '').trim().replace(/^@/, '').toLowerCase();
  const password = String(body.password || '');
  const fullName = String(body.fullName || '').trim();

  if (!username || !password) {
    return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
  }
  if (!/^[a-z0-9._]{3,30}$/.test(username)) {
    return NextResponse.json({ error: 'Username must be 3-30 characters using letters, numbers, dots, or underscores' }, { status: 400 });
  }

  if (action === 'signup') {
    if (fullName.length < 2) {
      return NextResponse.json({ error: 'Full name is required' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    if (!isDatabaseConfigured) {
      try {
        const user = await updateDemoState((state) => {
          if (state.users.some((item) => item.username === username)) {
            return { error: 'This username is already taken' };
          }
          const createdUser = {
            id: randomUUID(),
            username,
            fullName,
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            passwordHash: hashPassword(password),
          };
          state.users.push(createdUser);
          return createdUser;
        });
        if (user.error) return NextResponse.json({ error: user.error }, { status: 409 });
        const sessionUser = {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          avatar: user.avatar,
        };
        const response = NextResponse.json({ user: sessionUser }, { status: 201 });
        response.headers.set('Set-Cookie', createSessionCookie(sessionUser));
        return response;
      } catch (error) {
        console.error('Local signup error:', error);
        return NextResponse.json({ error: 'Unable to save account on this computer' }, { status: 500 });
      }
    }

    try {
      const existing = await sql`SELECT id FROM users WHERE username = ${username} LIMIT 1`;
      if (existing.length) {
        return NextResponse.json({ error: 'This username is already taken' }, { status: 409 });
      }

      const inserted = await sql`
        INSERT INTO users (username, full_name, password_hash)
        VALUES (${username}, ${fullName}, ${hashPassword(password)})
        RETURNING id, username, full_name, avatar_url
      `;
      const user = {
        id: inserted[0].id,
        username: inserted[0].username,
        fullName: inserted[0].full_name,
        avatar: inserted[0].avatar_url,
      };
      const response = NextResponse.json({ user }, { status: 201 });
      response.headers.set('Set-Cookie', createSessionCookie(user));
      return response;
    } catch (error) {
      console.error('Signup error:', error);
      if (error.code === '23505') {
        return NextResponse.json({ error: 'This username is already taken' }, { status: 409 });
      }
      if (error.code === '42703') {
        return NextResponse.json({ error: 'Database schema is outdated. Run schema.sql again in Neon.' }, { status: 503 });
      }
      return NextResponse.json({ error: 'Unable to create account' }, { status: 500 });
    }
  }

  if (!isDatabaseConfigured) {
    const savedAccount = (await getDemoState()).users.find(
      (item) => item.username === username && verifyPassword(password, item.passwordHash)
    );
    const account = savedAccount || DEFAULT_DEMO_ACCOUNTS.find(
      (item) => item.username === username && item.password === password
    );
    if (!account) {
      return NextResponse.json({ error: 'Incorrect username or password' }, { status: 401 });
    }
    const user = {
      ...(savedAccount ? { id: savedAccount.id } : {}),
      username: account.username,
      fullName: account.fullName,
      avatar: savedAccount?.avatar || (account.username === 'riya.sharma'
        ? 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150'
        : account.username === 'maya_travels'
          ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'
          : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'),
    };
    const response = NextResponse.json({ user });
    response.headers.set('Set-Cookie', createSessionCookie(user));
    return response;
  }

  try {
    const found = await sql`
      SELECT id, username, full_name, avatar_url, password_hash
      FROM users
      WHERE username = ${username}
      LIMIT 1
    `;
    if (!found.length || !verifyPassword(password, found[0].password_hash)) {
      return NextResponse.json({ error: 'Incorrect username or password' }, { status: 401 });
    }
    const user = {
      id: found[0].id,
      username: found[0].username,
      fullName: found[0].full_name,
      avatar: found[0].avatar_url,
    };
    const response = NextResponse.json({ user });
    response.headers.set('Set-Cookie', createSessionCookie(user));
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Unable to log in' }, { status: 500 });
  }
}
