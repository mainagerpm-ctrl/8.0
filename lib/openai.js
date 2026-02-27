import OpenAI from 'openai';

let _client = null;

export function getOpenAI(apiKey) {
  if (!apiKey) throw new Error('No OpenAI API key configured');
  if (!_client || _client._apiKey !== apiKey) {
    _client = new OpenAI({ apiKey });
    _client._apiKey = apiKey;
  }
  return _client;
}

export async function chatCompletion({ apiKey, model, instructions, messages, knowledgeText, temperature }) {
  const openai = getOpenAI(apiKey);

  const systemPrompt = [
    instructions || 'You are a helpful, friendly AI assistant.',
    knowledgeText ? `\n\n## Knowledge Base\nUse the following information to answer questions:\n\n${knowledgeText}` : '',
  ].join('');

  const response = await openai.chat.completions.create({
    model: model || 'gpt-4o-mini',
    temperature: parseFloat(temperature) || 0.7,
    max_tokens: 1000,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
  });

  return response.choices[0].message.content;
}

export async function transcribeAudio({ apiKey, audioBuffer, mimeType }) {
  const openai = getOpenAI(apiKey);
  const { toFile } = await import('openai');
  const file = await toFile(audioBuffer, 'audio.webm', { type: mimeType || 'audio/webm' });
  const response = await openai.audio.transcriptions.create({
    model: 'whisper-1',
    file,
  });
  return response.text;
}
