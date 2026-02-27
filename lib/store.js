/**
 * Persistent storage using MongoDB.
 * Uses MONGODB_URI environment variable automatically set by Vercel.
 */
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let client;
let clientPromise;

if (!uri) {
  console.error('MONGODB_URI environment variable not set');
} else {
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

async function getDb() {
  if (!clientPromise) throw new Error('MONGODB_URI not configured');
  await clientPromise;
  return client.db('mainager');
}

// ── Settings ─────────────────────────────────────────────────────────────────
export async function getSettings() {
  try {
    const db = await getDb();
    const doc = await db.collection('settings').findOne({ _id: 'main' });
    if (!doc) return {};
    const { _id, ...rest } = doc;
    return rest;
  } catch (e) {
    console.error('getSettings error:', e.message);
    return {};
  }
}

export async function saveSettings(updates) {
  try {
    const db = await getDb();
    await db.collection('settings').updateOne(
      { _id: 'main' },
      { $set: updates },
      { upsert: true }
    );
  } catch (e) {
    console.error('saveSettings error:', e.message);
    throw e;
  }
}

// ── Sessions ──────────────────────────────────────────────────────────────────
export async function getSessions() {
  try {
    const db = await getDb();
    return db.collection('sessions')
      .find({})
      .sort({ updatedAt: -1 })
      .limit(200)
      .toArray()
      .then(docs => docs.map(({ _id, ...d }) => d));
  } catch { return []; }
}

export async function getSession(sessionId) {
  try {
    const db = await getDb();
    const doc = await db.collection('sessions').findOne({ id: sessionId });
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  } catch { return null; }
}

export async function createOrUpdateSession(sessionId, data) {
  try {
    const db = await getDb();
    const now = new Date().toISOString();
    await db.collection('sessions').updateOne(
      { id: sessionId },
      {
        $set: { ...data, updatedAt: now },
        $setOnInsert: { id: sessionId, createdAt: now, messageCount: 0 },
      },
      { upsert: true }
    );
  } catch (e) { console.error('createOrUpdateSession error:', e); }
}

export async function deleteSession(sessionId) {
  try {
    const db = await getDb();
    await db.collection('sessions').deleteOne({ id: sessionId });
    await db.collection('messages').deleteMany({ sessionId });
  } catch (e) { console.error('deleteSession error:', e); }
}

// ── Messages ──────────────────────────────────────────────────────────────────
export async function getMessages(sessionId) {
  try {
    const db = await getDb();
    return db.collection('messages')
      .find({ sessionId })
      .sort({ createdAt: 1 })
      .limit(200)
      .toArray()
      .then(docs => docs.map(({ _id, ...d }) => d));
  } catch { return []; }
}

export async function addMessage(sessionId, role, content) {
  try {
    const db = await getDb();
    const msg = {
      id: Date.now() + Math.random(),
      sessionId, role, content,
      createdAt: new Date().toISOString(),
    };
    await db.collection('messages').insertOne(msg);
    const count = await db.collection('messages').countDocuments({ sessionId });
    await createOrUpdateSession(sessionId, {
      messageCount: count,
      lastMessage: content.substring(0, 100),
    });
    return msg;
  } catch (e) { console.error('addMessage error:', e); }
}

// ── Knowledge Files ───────────────────────────────────────────────────────────
export async function getKnowledgeFiles() {
  try {
    const db = await getDb();
    return db.collection('knowledge')
      .find({})
      .toArray()
      .then(docs => docs.map(({ _id, ...d }) => d));
  } catch { return []; }
}

export async function addKnowledgeFile(file) {
  try {
    const db = await getDb();
    await db.collection('knowledge').insertOne({
      ...file,
      id: Date.now().toString(),
      uploadedAt: new Date().toISOString(),
    });
  } catch (e) { console.error('addKnowledgeFile error:', e); }
}

export async function deleteKnowledgeFile(id) {
  try {
    const db = await getDb();
    await db.collection('knowledge').deleteOne({ id });
  } catch (e) { console.error('deleteKnowledgeFile error:', e); }
}

export async function getKnowledgeText() {
  try {
    const files = await getKnowledgeFiles();
    return files.map(f => f.content || '').join('\n\n---\n\n');
  } catch { return ''; }
}
