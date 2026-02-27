import { requireAdmin } from '../../../lib/auth';
import { getSessions, getMessages, deleteSession } from '../../../lib/store';

export default async function handler(req, res) {
  const ok = await requireAdmin(req, res);
  if (!ok) return;

  if (req.method === 'GET') {
    const list = await getSessions();
    return res.status(200).json({ sessions: list });
  }

  if (req.method === 'DELETE') {
    let body = '';
    await new Promise((resolve, reject) => {
      req.on('data', c => body += c);
      req.on('end', resolve);
      req.on('error', reject);
    });
    const { sessionId } = JSON.parse(body);
    await deleteSession(sessionId);
    return res.status(200).json({ success: true });
  }

  return res.status(405).end();
}

export const config = { api: { bodyParser: false } };
