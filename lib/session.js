import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'instagram_session';
const DEVELOPMENT_SECRET = 'local-development-only-secret-change-before-deploy';

function getSecret() {
  const secret = process.env.SESSION_SECRET ||
    (process.env.NODE_ENV !== 'production' ? DEVELOPMENT_SECRET : '');
  if (!secret) throw new Error('SESSION_SECRET must be set in production');
  return secret;
}

function sign(payload) {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export function createSessionCookie(user) {
  const payload = Buffer.from(JSON.stringify(user)).toString('base64url');
  const value = `${payload}.${sign(payload)}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${secure}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function userFromRequest(request) {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)instagram_session=([^;]+)/);
  if (!match) return null;

  const [payload, signature] = match[1].split('.');
  if (!payload || !signature) return null;
  try {
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const user = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!user || typeof user.username !== 'string') return null;
    return user;
  } catch {
    return null;
  }
}
