import { createHmac, timingSafeEqual } from 'node:crypto';

export function getCredentials() {
  return {
    username: (process.env.R_Username || '').trim(),
    password: process.env.R_Password ?? '',
  };
}

export function buildToken(username, password) {
  return createHmac('sha256', password).update(`recur:${username}`).digest('hex');
}

export function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function isAuthenticated(req) {
  const { username, password } = getCredentials();
  const header = req.headers.authorization;
  if (!username || !password || typeof header !== 'string' || !header.startsWith('Bearer ')) {
    return false;
  }
  return safeEqual(header.slice(7).trim(), buildToken(username, password));
}
