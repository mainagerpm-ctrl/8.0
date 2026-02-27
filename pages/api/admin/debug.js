import { requireAdmin } from '../../../lib/auth';
import { MongoClient } from 'mongodb';

export default async function handler(req, res) {
  const ok = await requireAdmin(req, res);
  if (!ok) return;

  const envCheck = {
    MONGODB_URI: !!process.env.MONGODB_URI,
    MONGODB_URI_preview: process.env.MONGODB_URI
      ? process.env.MONGODB_URI.substring(0, 40) + '...'
      : 'NOT SET',
  };

  let connectionStatus = 'not attempted';
  let writeResult = null;
  let readResult = null;

  if (process.env.MONGODB_URI) {
    try {
      const client = new MongoClient(process.env.MONGODB_URI);
      await client.connect();
      connectionStatus = 'connected';
      const db = client.db('mainager');
      await db.collection('debug').updateOne(
        { _id: 'test' },
        { $set: { ts: Date.now() } },
        { upsert: true }
      );
      writeResult = 'success';
      const doc = await db.collection('debug').findOne({ _id: 'test' });
      readResult = doc ? 'success' : 'empty';
      await client.close();
    } catch (e) {
      connectionStatus = 'failed: ' + e.message;
    }
  }

  return res.status(200).json({ envCheck, connectionStatus, writeResult, readResult });
}
