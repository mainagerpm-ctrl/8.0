import { SignJWT, jwtVerify } from 'jose';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'mainager-change-this-secret-in-production'
);

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(SECRET);
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload;
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req) {
  // Check Authorization header or cookie
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return auth.slice(7);
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/mainager_token=([^;]+)/);
  return match ? match[1] : null;
}

export async function requireAdmin(req, res) {
  const token = getTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }
  const payload = await verifyToken(token);
  if (!payload?.admin) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }
  return true;
}
