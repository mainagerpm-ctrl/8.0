import { getSettings } from '../../lib/store';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const settings = await getSettings();

  // Build avatar data URL from stored base64
  const avatarDataUrl = settings.avatarBase64
    ? `data:${settings.avatarMime || 'image/png'};base64,${settings.avatarBase64}`
    : '';

  return res.status(200).json({
    assistantName: settings.assistantName || 'Assistant',
    welcomeMessage: settings.welcomeMessage || 'Hi! How can I help you today?',
    widgetColor: settings.widgetColor || '#6366f1',
    widgetPosition: settings.widgetPosition || 'bottom-right',
    avatarDataUrl,
    autoOpenDelay: settings.autoOpenDelay || 0,
    enabled: settings.enabled !== false,
    popupMessage: settings.popupMessage || '',
    popupDelay: parseInt(settings.popupDelay) || 3000,
  });
}
