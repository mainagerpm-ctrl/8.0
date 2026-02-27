import { getSettings, getMessages, addMessage, getKnowledgeText, createOrUpdateSession } from '../../lib/store';
import { chatCompletion } from '../../lib/openai';

export default async function handler(req, res) {
  // CORS — allow widget to call from any domain
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    let body = '';
    await new Promise((resolve, reject) => {
      req.on('data', chunk => { body += chunk; });
      req.on('end', resolve);
      req.on('error', reject);
    });
    const { message, sessionId } = JSON.parse(body);

    if (!message?.trim() || !sessionId) {
      return res.status(400).json({ error: 'message and sessionId are required' });
    }

    const settings = await getSettings();
    if (!settings.apiKey) {
      return res.status(503).json({ error: 'AI not configured yet. Please check back soon.' });
    }

    // Ensure session exists
    await createOrUpdateSession(sessionId, {});

    // Build message history (last 20 for context)
    const history = (await getMessages(sessionId)).slice(-20).map(m => ({
      role: m.role,
      content: m.content,
    }));
    history.push({ role: 'user', content: message });

    // Get knowledge base context
    const knowledgeText = await getKnowledgeText();

    // Call OpenAI
    const reply = await chatCompletion({
      apiKey: settings.apiKey,
      model: settings.model || 'gpt-4o-mini',
      instructions: settings.instructions,
      temperature: settings.temperature || 0.7,
      messages: history,
      knowledgeText,
    });

    // Save messages
    await addMessage(sessionId, 'user', message);
    await addMessage(sessionId, 'assistant', reply);

    return res.status(200).json({ reply, sessionId });
  } catch (err) {
    console.error('Chat error:', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}

export const config = { api: { bodyParser: false } };
