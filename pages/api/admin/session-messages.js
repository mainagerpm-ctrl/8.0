import { requireAdmin } from '../../../lib/auth';
import { getMessages } from '../../../lib/store';

export default async function handler(req, res) {
  const ok = await requireAdmin(req, res);
  if (!ok) return;

  const { sessionId } = req.query;
  if (!sessionId) return res.status(400).json({ error: 'sessionId required' });

  const messages = await getMessages(sessionId);
  return res.status(200).json({ messages });
}
