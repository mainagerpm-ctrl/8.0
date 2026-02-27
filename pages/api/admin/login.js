import { signToken } from '../../../lib/auth';
import { getSettings } from '../../../lib/store';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  let body = '';
  await new Promise((resolve, reject) => {
    req.on('data', c => body += c);
    req.on('end', resolve);
    req.on('error', reject);
  });

  const { password } = JSON.parse(body);
  const settings = await getSettings();

  // Default password is "admin" — user should change it on first login
  const storedHash = settings.adminPasswordHash || bcrypt.hashSync('admin', 10);
  const valid = bcrypt.compareSync(password, storedHash);

  if (!valid) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const token = await signToken({ admin: true });

  // Set cookie + return token
  res.setHeader('Set-Cookie', `mainager_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`);
  return res.status(200).json({ token });
}

export const config = { api: { bodyParser: false } };
