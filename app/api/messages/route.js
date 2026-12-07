import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { isDatabaseConfigured, sql } from '@/lib/db';
import { getDemoState, updateDemoState } from '@/lib/demo-store';
import { userFromRequest } from '@/lib/session';

const DEMO_IDS = {
  'riya.sharma': '11111111-1111-1111-1111-111111111111',
  'maya_travels': '22222222-2222-2222-2222-222222222222',
  'alex.codes': '33333333-3333-3333-3333-333333333333',
};

function getUserId(user) {
  return user?.id || DEMO_IDS[user?.username];
}

export async function GET(request) {
  const user = userFromRequest(request);
  const otherUsername = new URL(request.url).searchParams.get('with');
  if (!user || !otherUsername) {
    return NextResponse.json({ error: 'A logged-in user and conversation are required' }, { status: 400 });
  }

  if (!isDatabaseConfigured) {
    try {
      const state = await getDemoState();
      const messages = state.messages
        .filter((message) =>
          (message.sender === user.username && message.recipient === otherUsername) ||
          (message.sender === otherUsername && message.recipient === user.username)
        )
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map((message) => ({
          id: message.id,
          text: message.text,
          mine: message.sender === user.username,
        }));
      return NextResponse.json(messages);
    } catch (error) {
      console.error('GET /api/messages local error:', error);
      return NextResponse.json({ error: 'Unable to load messages' }, { status: 500 });
    }
  }

  try {
    const senderId = getUserId(user);
    const other = await sql`SELECT id FROM users WHERE username = ${otherUsername} LIMIT 1`;
    if (!senderId || !other.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    const rows = await sql`
      SELECT id, sender_id, body AS text, created_at
      FROM messages
      WHERE (sender_id = ${senderId} AND recipient_id = ${other[0].id})
         OR (sender_id = ${other[0].id} AND recipient_id = ${senderId})
      ORDER BY created_at ASC
    `;
    return NextResponse.json(rows.map((message) => ({
      id: message.id,
      text: message.text,
      mine: message.sender_id === senderId,
    })));
  } catch (error) {
    console.error('GET /api/messages error:', error);
    return NextResponse.json({ error: 'Unable to load messages' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = userFromRequest(request);
  const { to, text } = await request.json().catch(() => ({}));
  const messageText = String(text || '').trim();
  const otherUsername = String(to || '').trim().toLowerCase();
  if (!user || !otherUsername || !messageText) {
    return NextResponse.json({ error: 'A recipient and message are required' }, { status: 400 });
  }

  if (!isDatabaseConfigured) {
    try {
      const message = {
        id: randomUUID(),
        sender: user.username,
        recipient: otherUsername,
        text: messageText,
        createdAt: new Date().toISOString(),
      };
      const created = await updateDemoState((state) => {
        if (!state.users.some((profile) => profile.username === otherUsername) &&
            !Object.prototype.hasOwnProperty.call(DEMO_IDS, otherUsername)) return null;
        state.messages.push(message);
        return message;
      });
      if (!created) return NextResponse.json({ error: 'Recipient not found' }, { status: 404 });
      return NextResponse.json({ id: created.id, text: created.text, mine: true }, { status: 201 });
    } catch (error) {
      console.error('POST /api/messages local error:', error);
      return NextResponse.json({ error: 'Unable to save message' }, { status: 500 });
    }
  }

  try {
    const senderId = getUserId(user);
    const other = await sql`SELECT id FROM users WHERE username = ${otherUsername} LIMIT 1`;
    if (!senderId || !other.length) return NextResponse.json({ error: 'Recipient not found' }, { status: 404 });
    const inserted = await sql`
      INSERT INTO messages (sender_id, recipient_id, body)
      VALUES (${senderId}, ${other[0].id}, ${messageText})
      RETURNING id, body AS text
    `;
    return NextResponse.json({
      id: inserted[0].id,
      text: inserted[0].text,
      mine: true,
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/messages error:', error);
    return NextResponse.json({ error: 'Unable to save message' }, { status: 500 });
  }
}
