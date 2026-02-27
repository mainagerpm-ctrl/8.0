import formidable from 'formidable';
import fs from 'fs';
import { requireAdmin } from '../../../lib/auth';
import { saveSettings, getSettings } from '../../../lib/store';

export default async function handler(req, res) {
  const ok = await requireAdmin(req, res);
  if (!ok) return;

  if (req.method === 'DELETE') {
    // Remove avatar
    await saveSettings({ avatarBase64: '', avatarMime: '' });
    return res.status(200).json({ success: true });
  }

  if (req.method !== 'POST') return res.status(405).end();

  const form = formidable({
    maxFileSize: 2 * 1024 * 1024, // 2MB max
    uploadDir: '/tmp',
  });

  const [, files] = await form.parse(req);
  const file = Array.isArray(files.avatar) ? files.avatar[0] : files.avatar;

  if (!file) return res.status(400).json({ error: 'No file uploaded' });

  const ext = file.originalFilename?.split('.').pop().toLowerCase();
  if (!['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
    return res.status(400).json({ error: 'Only PNG, JPG, GIF, WEBP allowed' });
  }

  // Convert to base64 and store in KV
  const buffer = fs.readFileSync(file.filepath);
  const base64 = buffer.toString('base64');
  const mime = file.mimetype || `image/${ext}`;

  await saveSettings({
    avatarBase64: base64,
    avatarMime: mime,
  });

  try { fs.unlinkSync(file.filepath); } catch {}

  return res.status(200).json({
    success: true,
    avatarDataUrl: `data:${mime};base64,${base64}`,
  });
}

export const config = { api: { bodyParser: false } };
