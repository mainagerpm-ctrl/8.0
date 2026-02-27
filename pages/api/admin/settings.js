import { requireAdmin } from '../../../lib/auth';
import { getSettings, saveSettings } from '../../../lib/store';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const ok = await requireAdmin(req, res);
    if (!ok) return;
    const s = await getSettings();
    const { apiKey, adminPasswordHash, ...safe } = s;
    return res.status(200).json({ ...safe, hasApiKey: !!apiKey });
  }

  if (req.method === 'POST') {
    const ok = await requireAdmin(req, res);
    if (!ok) return;

    let body = '';
    await new Promise((resolve, reject) => {
      req.on('data', c => body += c);
      req.on('end', resolve);
      req.on('error', reject);
    });
    const updates = JSON.parse(body);

    if (updates.newPassword) {
      updates.adminPasswordHash = bcrypt.hashSync(updates.newPassword, 10);
      delete updates.newPassword;
    }

    await saveSettings(updates);
    return res.status(200).json({ success: true });
  }

  return res.status(405).end();
}

export const config = { api: { bodyParser: false } };
