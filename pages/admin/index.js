import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';

// ── helpers ──────────────────────────────────────────────────────────────────
function apiFetch(path, opts = {}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('mg_token') : '';
  return fetch(path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(opts.headers || {}),
    },
  });
}

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

function fmtSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// ── Login screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setErr('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('mg_token', data.token);
        onLogin();
      } else {
        setErr(data.error || 'Invalid password');
      }
    } catch {
      setErr('Connection error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.loginWrap}>
      <div style={S.loginCard}>
        <div style={S.loginLogo}>
          <span style={{ fontSize: 36 }}>🤖</span>
          <h1 style={S.loginTitle}>Mainager</h1>
          <p style={S.loginSub}>Admin Dashboard</p>
        </div>
        <form onSubmit={submit}>
          <input
            style={S.input}
            type="password"
            placeholder="Admin password"
            value={pw}
            onChange={e => setPw(e.target.value)}
            required
            autoFocus
          />
          {err && <p style={S.errMsg}>{err}</p>}
          <button style={{ ...S.btn, ...S.btnPrimary, width: '100%', marginTop: 12 }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 12, color: '#9ca3af', textAlign: 'center' }}>
          Default password: <code>admin</code> — change it in Settings
        </p>
      </div>
    </div>
  );
}

// ── Sidebar nav ───────────────────────────────────────────────────────────────
const NAV = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'chats', label: 'Chats', icon: '💬' },
  { id: 'settings', label: 'Assistant', icon: '🤖' },
  { id: 'knowledge', label: 'Knowledge Base', icon: '📚' },
  { id: 'embed', label: 'Embed Code', icon: '🔗' },
];

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState('overview');
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({});
  const [knowledgeFiles, setKnowledgeFiles] = useState([]);
  const [toast, setToast] = useState(null);

  // Check existing token
  useEffect(() => {
    const token = localStorage.getItem('mg_token');
    if (token) {
      apiFetch('/api/admin/settings').then(r => {
        if (r.ok) setAuthed(true);
        setChecking(false);
      }).catch(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadSessions();
    loadSettings();
    loadKnowledge();
  }, [authed]);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function loadSessions() {
    try {
      const r = await apiFetch('/api/admin/sessions');
      const d = await r.json();
      setSessions(d.sessions || []);
    } catch {}
  }

  async function loadSettings() {
    try {
      const r = await apiFetch('/api/admin/settings');
      const d = await r.json();
      setSettings(d);
    } catch {}
  }

  async function loadKnowledge() {
    try {
      const r = await apiFetch('/api/admin/knowledge');
      const d = await r.json();
      setKnowledgeFiles(d.files || []);
    } catch {}
  }

  async function selectSession(sess) {
    setSelectedSession(sess);
    setTab('chats');
    try {
      const r = await apiFetch(`/api/admin/session-messages?sessionId=${sess.id}`);
      const d = await r.json();
      setMessages(d.messages || []);
    } catch {}
  }

  async function deleteSession(id) {
    if (!confirm('Delete this conversation?')) return;
    await apiFetch('/api/admin/sessions', {
      method: 'DELETE',
      body: JSON.stringify({ sessionId: id }),
    });
    if (selectedSession?.id === id) { setSelectedSession(null); setMessages([]); }
    loadSessions();
    showToast('Conversation deleted');
  }

  if (checking) return <div style={S.loading}>Loading…</div>;
  if (!authed) return <LoginScreen onLogin={() => setAuthed(true)} />;

  return (
    <>
      <Head>
        <title>Mainager Admin</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div style={S.shell}>
        {/* Sidebar */}
        <aside style={S.sidebar}>
          <div style={S.sidebarLogo}>
            <span style={{ fontSize: 28 }}>🤖</span>
            <span style={S.sidebarLogoText}>Mainager</span>
          </div>
          <nav style={S.nav}>
            {NAV.map(n => (
              <button
                key={n.id}
                style={{ ...S.navItem, ...(tab === n.id ? S.navItemActive : {}) }}
                onClick={() => { setTab(n.id); if (n.id !== 'chats') setSelectedSession(null); }}
              >
                <span style={{ fontSize: 18 }}>{n.icon}</span>
                <span>{n.label}</span>
              </button>
            ))}
          </nav>
          <button style={S.logoutBtn} onClick={() => { localStorage.removeItem('mg_token'); setAuthed(false); }}>
            Sign out
          </button>
        </aside>

        {/* Main */}
        <main style={S.main}>
          {tab === 'overview' && <OverviewTab sessions={sessions} onSelect={s => selectSession(s)} />}
          {tab === 'chats' && (
            <ChatsTab
              sessions={sessions}
              selected={selectedSession}
              messages={messages}
              onSelect={selectSession}
              onDelete={deleteSession}
              onRefresh={loadSessions}
            />
          )}
          {tab === 'settings' && <SettingsTab settings={settings} showToast={showToast} onSave={async (updates) => {
            await apiFetch('/api/admin/settings', { method: 'POST', body: JSON.stringify(updates) });
            await loadSettings();
            showToast('Settings saved!');
          }} />}
          {tab === 'knowledge' && (
            <KnowledgeTab
              files={knowledgeFiles}
              onUpload={loadKnowledge}
              onDelete={async (id) => {
                await apiFetch('/api/admin/knowledge', { method: 'DELETE', body: JSON.stringify({ id }) });
                loadKnowledge();
                showToast('File deleted');
              }}
              showToast={showToast}
            />
          )}
          {tab === 'embed' && <EmbedTab settings={settings} />}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ ...S.toast, background: toast.type === 'error' ? '#ef4444' : '#22c55e' }}>
          {toast.msg}
        </div>
      )}
    </>
  );
}

// ── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ sessions, onSelect }) {
  const total = sessions.length;
  const today = sessions.filter(s => new Date(s.createdAt) > new Date(Date.now() - 86400000)).length;
  const recent = [...sessions].slice(0, 5);

  return (
    <div style={S.tabContent}>
      <h2 style={S.pageTitle}>Overview</h2>
      <div style={S.statsRow}>
        <StatCard icon="💬" label="Total Conversations" value={total} color="#6366f1" />
        <StatCard icon="📅" label="Today" value={today} color="#10b981" />
        <StatCard icon="📨" label="Total Messages" value={sessions.reduce((a, s) => a + (s.messageCount || 0), 0)} color="#f59e0b" />
      </div>
      <div style={S.card}>
        <h3 style={S.cardTitle}>Recent Conversations</h3>
        {recent.length === 0 ? (
          <p style={S.empty}>No conversations yet. Embed the widget and start chatting!</p>
        ) : (
          <table style={S.table}>
            <thead><tr>
              <Th>Session</Th><Th>Messages</Th><Th>Last Message</Th><Th>Started</Th><Th></Th>
            </tr></thead>
            <tbody>
              {recent.map(s => (
                <tr key={s.id} style={S.tr}>
                  <td style={S.td}><code style={S.code}>{s.id.slice(0, 14)}…</code></td>
                  <td style={S.td}>{s.messageCount || 0}</td>
                  <td style={{ ...S.td, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.lastMessage || '—'}</td>
                  <td style={S.td}>{fmt(s.createdAt)}</td>
                  <td style={S.td}><button style={S.linkBtn} onClick={() => onSelect(s)}>View →</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div style={{ ...S.statCard, borderTop: `3px solid ${color}` }}>
      <div style={{ fontSize: 28 }}>{icon}</div>
      <div style={{ fontSize: 32, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 13, color: '#6b7280' }}>{label}</div>
    </div>
  );
}

// ── Chats Tab ─────────────────────────────────────────────────────────────────
function ChatsTab({ sessions, selected, messages, onSelect, onDelete, onRefresh }) {
  return (
    <div style={{ ...S.tabContent, flexDirection: 'row', gap: 0, padding: 0, height: '100%' }}>
      {/* Session list */}
      <div style={S.sessionList}>
        <div style={S.sessionListHeader}>
          <h2 style={{ ...S.pageTitle, margin: 0 }}>Conversations</h2>
          <button style={S.iconBtn} onClick={onRefresh} title="Refresh">↻</button>
        </div>
        {sessions.length === 0 ? (
          <p style={{ ...S.empty, padding: 20 }}>No conversations yet.</p>
        ) : sessions.map(s => (
          <div
            key={s.id}
            style={{ ...S.sessionItem, ...(selected?.id === s.id ? S.sessionItemActive : {}) }}
            onClick={() => onSelect(s)}
          >
            <div style={{ fontWeight: 600, fontSize: 13 }}>{s.id.slice(0, 16)}…</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{s.messageCount || 0} msgs · {fmt(s.updatedAt)}</div>
            {s.lastMessage && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.lastMessage}</div>}
          </div>
        ))}
      </div>

      {/* Message view */}
      <div style={S.msgView}>
        {!selected ? (
          <div style={S.msgViewEmpty}>
            <span style={{ fontSize: 48 }}>💬</span>
            <p>Select a conversation to view messages</p>
          </div>
        ) : (
          <>
            <div style={S.msgViewHeader}>
              <div>
                <div style={{ fontWeight: 700 }}>{selected.id}</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Started {fmt(selected.createdAt)}</div>
              </div>
              <button style={{ ...S.btn, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                onClick={() => onDelete(selected.id)}>
                Delete
              </button>
            </div>
            <div style={S.msgList}>
              {messages.map(m => (
                <div key={m.id} style={{ ...S.msgBubble, alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 4, textAlign: m.role === 'user' ? 'right' : 'left' }}>
                    {m.role === 'user' ? 'Visitor' : 'AI'} · {fmt(m.createdAt)}
                  </div>
                  <div style={{ ...S.msgBubbleContent, background: m.role === 'user' ? '#6366f1' : '#f3f4f6', color: m.role === 'user' ? '#fff' : '#111' }}>
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Settings Tab ──────────────────────────────────────────────────────────────
function SettingsTab({ settings, onSave, showToast }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarRef = useRef();

  useEffect(() => {
    setForm(settings);
    // Build preview from stored base64
    if (settings.avatarBase64) {
      setAvatarPreview(`data:${settings.avatarMime || 'image/png'};base64,${settings.avatarBase64}`);
    } else {
      setAvatarPreview('');
    }
  }, [settings]);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function uploadAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    const token = localStorage.getItem('mg_token');
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await fetch('/api/admin/avatar', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (data.success) {
        setAvatarPreview(data.avatarDataUrl);
        showToast('Avatar uploaded!');
      } else {
        showToast(data.error || 'Upload failed', 'error');
      }
    } catch {
      showToast('Upload failed', 'error');
    } finally {
      setAvatarUploading(false);
      if (avatarRef.current) avatarRef.current.value = '';
    }
  }

  async function removeAvatar() {
    const token = localStorage.getItem('mg_token');
    await fetch('/api/admin/avatar', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setAvatarPreview('');
    showToast('Avatar removed');
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  }

  return (
    <div style={S.tabContent}>
      <h2 style={S.pageTitle}>Assistant Settings</h2>
      <form onSubmit={save}>
        <div style={S.card}>
          <h3 style={S.cardTitle}>🔑 OpenAI Connection</h3>
          <Field label="OpenAI API Key" hint="Get from platform.openai.com/api-keys">
            <input style={S.input} type="password" placeholder={form.hasApiKey ? '••••••••••••••• (saved)' : 'sk-...'}
              value={form.apiKey || ''} onChange={e => set('apiKey', e.target.value)} />
          </Field>
          <Field label="AI Model">
            <select style={S.input} value={form.model || 'gpt-4o-mini'} onChange={e => set('model', e.target.value)}>
              <option value="gpt-4o-mini">GPT-4o Mini (fast, cheap)</option>
              <option value="gpt-4o">GPT-4o (smarter)</option>
              <option value="gpt-4-turbo">GPT-4 Turbo</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
            </select>
          </Field>
          <Field label={`Temperature: ${form.temperature || 0.7}`} hint="0 = focused, 1 = creative">
            <input type="range" min="0" max="1" step="0.1" value={form.temperature || 0.7}
              onChange={e => set('temperature', parseFloat(e.target.value))} style={{ width: '100%' }} />
          </Field>
        </div>

        <div style={S.card}>
          <h3 style={S.cardTitle}>🤖 Assistant Personality</h3>
          <Field label="Assistant Name">
            <input style={S.input} value={form.assistantName || ''} onChange={e => set('assistantName', e.target.value)} placeholder="Sam" />
          </Field>
          <Field label="Welcome Message">
            <textarea style={{ ...S.input, height: 80, resize: 'vertical' }}
              value={form.welcomeMessage || ''} onChange={e => set('welcomeMessage', e.target.value)}
              placeholder="Hi! How can I help you today?" />
          </Field>
          <Field label="Instructions / System Prompt">
            <textarea style={{ ...S.input, height: 140, resize: 'vertical' }}
              value={form.instructions || ''} onChange={e => set('instructions', e.target.value)}
              placeholder="You are a helpful AI assistant for my business. Be friendly and professional..." />
          </Field>
        </div>

        <div style={S.card}>
          <h3 style={S.cardTitle}>🎨 Widget Appearance</h3>

          {/* Avatar Upload */}
          <Field label="Chat Button Avatar" hint="PNG or JPG, max 2MB. Shown as the chat button icon.">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Preview */}
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: avatarPreview ? 'transparent' : '#f3f4f6',
                border: '2px dashed #e5e7eb',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', flexShrink: 0,
              }}>
                {avatarPreview
                  ? <img src={avatarPreview} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span style={{ fontSize: 24, color: '#9ca3af' }}>?</span>
                }
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button type="button"
                  style={{ ...S.btn, background: '#f3f4f6', color: '#374151', border: '1px solid #e5e7eb' }}
                  onClick={() => avatarRef.current?.click()}
                  disabled={avatarUploading}>
                  {avatarUploading ? '⏳ Uploading…' : '📁 Upload Image'}
                </button>
                {avatarPreview && (
                  <button type="button"
                    style={{ ...S.btn, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', fontSize: 13 }}
                    onClick={removeAvatar}>
                    🗑 Remove Avatar
                  </button>
                )}
              </div>
            </div>
            <input ref={avatarRef} type="file" accept=".png,.jpg,.jpeg,.webp,.gif"
              style={{ display: 'none' }} onChange={uploadAvatar} />
          </Field>

          <Field label="Widget Color">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input type="color" value={form.widgetColor || '#6366f1'} onChange={e => set('widgetColor', e.target.value)}
                style={{ width: 50, height: 40, border: 'none', cursor: 'pointer', borderRadius: 8 }} />
              <input style={{ ...S.input, flex: 1 }} value={form.widgetColor || '#6366f1'} onChange={e => set('widgetColor', e.target.value)} />
            </div>
          </Field>
          <Field label="Widget Position">
            <select style={S.input} value={form.widgetPosition || 'bottom-right'} onChange={e => set('widgetPosition', e.target.value)}>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-right">Top Right</option>
              <option value="top-left">Top Left</option>
            </select>
          </Field>
          <Field label="Auto-open delay (ms)" hint="Automatically opens the chat after this delay. 0 = disabled">
            <input style={S.input} type="number" min="0" step="500" value={form.autoOpenDelay || 0}
              onChange={e => set('autoOpenDelay', parseInt(e.target.value))} />
          </Field>
        </div>

        <div style={S.card}>
          <h3 style={S.cardTitle}>💬 Popup Prompt Message</h3>
          <p style={{ ...S.hint, marginBottom: 16 }}>
            Shows a speech bubble above the chat button to grab visitors' attention. Leave blank to disable.
          </p>
          <Field label="Popup Message" hint='e.g. "👋 Hi! Have a question? Chat with us!"'>
            <input style={S.input}
              value={form.popupMessage || ''}
              onChange={e => set('popupMessage', e.target.value)}
              placeholder="👋 Hi! Have a question? Ask me anything!" />
          </Field>
          <Field label="Popup appears after (ms)" hint="Delay before the popup shows. 3000 = 3 seconds">
            <input style={S.input} type="number" min="0" step="500"
              value={form.popupDelay !== undefined ? form.popupDelay : 3000}
              onChange={e => set('popupDelay', parseInt(e.target.value))} />
          </Field>
        </div>

        <div style={S.card}>
          <h3 style={S.cardTitle}>🔒 Security</h3>
          <Field label="New Admin Password" hint="Leave blank to keep current">
            <input style={S.input} type="password" value={form.newPassword || ''} onChange={e => set('newPassword', e.target.value)} placeholder="New password…" />
          </Field>
        </div>

        <button style={{ ...S.btn, ...S.btnPrimary, marginTop: 8 }} type="submit" disabled={saving}>
          {saving ? 'Saving…' : '💾 Save Settings'}
        </button>
      </form>
    </div>
  );
}

// ── Knowledge Tab ─────────────────────────────────────────────────────────────
function KnowledgeTab({ files, onUpload, onDelete, showToast }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  async function upload(e) {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    setUploading(true);
    const token = localStorage.getItem('mg_token');
    const fd = new FormData();
    selected.forEach(f => fd.append('file', f));
    try {
      const res = await fetch('/api/admin/knowledge', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Uploaded: ${data.uploaded.join(', ')}`);
        onUpload();
      } else {
        showToast(data.error || 'Upload failed', 'error');
      }
    } catch {
      showToast('Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div style={S.tabContent}>
      <h2 style={S.pageTitle}>Knowledge Base</h2>
      <div style={S.card}>
        <h3 style={S.cardTitle}>Upload Files</h3>
        <p style={S.hint}>Upload PDF, DOCX, TXT, or JSON files. The AI will use this content to answer questions.</p>
        <div style={S.uploadBox} onClick={() => fileRef.current?.click()}>
          <span style={{ fontSize: 36 }}>{uploading ? '⏳' : '📎'}</span>
          <p style={{ margin: '8px 0 4px', fontWeight: 600 }}>{uploading ? 'Uploading…' : 'Click to upload files'}</p>
          <p style={S.hint}>PDF, DOCX, TXT, JSON — max 20MB each</p>
        </div>
        <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt,.json,.md" style={{ display: 'none' }} onChange={upload} />
      </div>

      <div style={S.card}>
        <h3 style={S.cardTitle}>Uploaded Files ({files.length})</h3>
        {files.length === 0 ? (
          <p style={S.empty}>No files uploaded yet.</p>
        ) : (
          <table style={S.table}>
            <thead><tr><Th>File</Th><Th>Size</Th><Th>Uploaded</Th><Th></Th></tr></thead>
            <tbody>
              {files.map(f => (
                <tr key={f.id} style={S.tr}>
                  <td style={S.td}>
                    <span style={{ marginRight: 8 }}>{f.name?.endsWith('.pdf') ? '📄' : f.name?.endsWith('.docx') ? '📝' : '📃'}</span>
                    {f.name}
                  </td>
                  <td style={S.td}>{fmtSize(f.size)}</td>
                  <td style={S.td}>{fmt(f.uploadedAt)}</td>
                  <td style={S.td}>
                    <button style={{ ...S.linkBtn, color: '#dc2626' }} onClick={() => onDelete(f.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Embed Tab ─────────────────────────────────────────────────────────────────
function EmbedTab({ settings }) {
  const [copied, setCopied] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  useEffect(() => {
    // Try to get saved production URL, fallback to current origin
    const saved = localStorage.getItem('mg_prod_url');
    if (saved) {
      setCustomUrl(saved);
    } else {
      // Strip out preview URL patterns (contain random hex strings)
      const origin = window.location.origin;
      const isPreview = origin.match(/vercel\.app/) && origin.split('.')[0].includes('-');
      setCustomUrl(isPreview ? '' : origin);
    }
  }, []);

  function saveUrl(url) {
    setCustomUrl(url);
    localStorage.setItem('mg_prod_url', url);
  }

  const origin = customUrl || 'https://YOUR-APP.vercel.app';
  const code = `<script src="${origin}/api/widget.js" async></script>`;

  function copy() {
    if (!customUrl) { alert('Please enter your production URL first!'); return; }
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={S.tabContent}>
      <h2 style={S.pageTitle}>Embed Code</h2>

      <div style={{ ...S.card, borderLeft: '4px solid #f59e0b', background: '#fffbeb' }}>
        <h3 style={{ ...S.cardTitle, color: '#92400e' }}>⚠️ Set Your Production URL First</h3>
        <p style={{ color: '#78350f', fontSize: 14, marginBottom: 12 }}>
          Your production URL is the clean one without random characters — e.g. <code>https://my-app.vercel.app</code>.
          Do NOT use preview URLs (they have random letters like <code>abc123xyz-</code> in them).
        </p>
        <input
          style={{ ...S.input, marginBottom: 8 }}
          value={customUrl}
          onChange={e => saveUrl(e.target.value)}
          placeholder="https://your-app-name.vercel.app"
        />
        <p style={{ fontSize: 12, color: '#9ca3af' }}>Find this in Vercel → your project → Domains tab</p>
      </div>

      <div style={S.card}>
        <h3 style={S.cardTitle}>🔗 Your Embed Script</h3>
        <p style={S.hint}>Paste this single line anywhere in your website's HTML — before the closing <code>&lt;/body&gt;</code> tag.</p>
        <div style={S.codeBlock}>
          <code style={{ fontSize: 13, wordBreak: 'break-all' }}>{code}</code>
        </div>
        <button style={{ ...S.btn, ...S.btnPrimary, marginTop: 12 }} onClick={copy}>
          {copied ? '✅ Copied!' : '📋 Copy Code'}
        </button>
      </div>

      <div style={S.card}>
        <h3 style={S.cardTitle}>📺 How to add to Shopify</h3>
        <ol style={{ paddingLeft: 20, lineHeight: 2, color: '#374151' }}>
          <li>Shopify Admin → <strong>Online Store</strong> → <strong>Themes</strong></li>
          <li>Click <strong>"…"</strong> → <strong>Edit Code</strong></li>
          <li>Open <strong>layout/theme.liquid</strong></li>
          <li>Find <code>&lt;/body&gt;</code> at the bottom</li>
          <li>Paste the script tag on the line just above it</li>
          <li>Click <strong>Save</strong></li>
        </ol>
      </div>

      <div style={S.card}>
        <h3 style={S.cardTitle}>📺 How to add to Wix</h3>
        <ol style={{ paddingLeft: 20, lineHeight: 2, color: '#374151' }}>
          <li>In Wix Editor, click <strong>Add Elements</strong> (+)</li>
          <li>Go to <strong>Embed Code</strong> → <strong>Embed HTML</strong></li>
          <li>Click <strong>"Enter Code"</strong></li>
          <li>Paste the script tag above and click <strong>Apply</strong></li>
          <li>Resize the embed element to <strong>1×1px</strong> and move it off-screen</li>
          <li><strong>Publish</strong> your site</li>
        </ol>
      </div>
    </div>
  );
}

// ── Small shared components ───────────────────────────────────────────────────
function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={S.label}>{label}</label>
      {children}
      {hint && <p style={S.hint}>{hint}</p>}
    </div>
  );
}

function Th({ children }) {
  return <th style={S.th}>{children}</th>;
}

// ── Styles ────────────────────────────────────────────────────────────────────
const S = {
  shell: { display: 'flex', height: '100vh', fontFamily: "'Inter',system-ui,sans-serif", background: '#f9fafb', overflow: 'hidden' },
  sidebar: { width: 220, background: '#111827', display: 'flex', flexDirection: 'column', flexShrink: 0 },
  sidebarLogo: { padding: '24px 20px 20px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #1f2937' },
  sidebarLogoText: { fontWeight: 800, fontSize: 18, color: '#fff' },
  nav: { flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 },
  navItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, border: 'none', background: 'transparent', color: '#9ca3af', cursor: 'pointer', fontSize: 14, fontWeight: 500, textAlign: 'left', width: '100%', transition: 'background .15s,color .15s' },
  navItemActive: { background: '#1f2937', color: '#fff' },
  logoutBtn: { margin: '12px 10px', padding: '10px 12px', background: 'transparent', border: '1px solid #374151', color: '#6b7280', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  main: { flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' },
  tabContent: { padding: 32, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 },
  pageTitle: { fontSize: 22, fontWeight: 800, color: '#111827', margin: '0 0 4px' },
  card: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,.06)', border: '1px solid #f0f0f0' },
  cardTitle: { fontSize: 15, fontWeight: 700, color: '#374151', marginBottom: 18 },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 },
  statCard: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,.06)', display: 'flex', flexDirection: 'column', gap: 6, border: '1px solid #f0f0f0' },
  input: { width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit', background: '#fafafa', transition: 'border-color .2s' },
  label: { display: 'block', fontWeight: 600, fontSize: 13, color: '#374151', marginBottom: 6 },
  hint: { fontSize: 12, color: '#9ca3af', marginTop: 5 },
  btn: { padding: '10px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, transition: 'filter .15s' },
  btnPrimary: { background: '#6366f1', color: '#fff' },
  linkBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', fontWeight: 600, fontSize: 13, padding: 0 },
  iconBtn: { background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '6px 10px', borderRadius: 6, fontSize: 16 },
  errMsg: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '10px 12px', fontSize: 12, fontWeight: 700, color: '#6b7280', borderBottom: '1px solid #f0f0f0', textTransform: 'uppercase', letterSpacing: '.05em' },
  tr: { borderBottom: '1px solid #f9fafb' },
  td: { padding: '12px', fontSize: 13, color: '#374151', verticalAlign: 'middle' },
  code: { background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace' },
  empty: { color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: '24px 0' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 16, color: '#6b7280' },
  loginWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)' },
  loginCard: { background: '#fff', borderRadius: 20, padding: '40px 36px', width: '100%', maxWidth: 400, boxShadow: '0 20px 60px rgba(0,0,0,.2)' },
  loginLogo: { textAlign: 'center', marginBottom: 28 },
  loginTitle: { fontSize: 28, fontWeight: 800, margin: '8px 0 4px', color: '#111827' },
  loginSub: { color: '#6b7280', fontSize: 15 },
  uploadBox: { border: '2px dashed #e5e7eb', borderRadius: 12, padding: '36px 24px', textAlign: 'center', cursor: 'pointer', transition: 'border-color .2s', marginTop: 12 },
  codeBlock: { background: '#1e293b', color: '#e2e8f0', padding: '16px 20px', borderRadius: 10, fontFamily: 'monospace', marginTop: 12, overflow: 'auto' },
  toast: { position: 'fixed', bottom: 24, right: 24, padding: '12px 20px', borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 14, boxShadow: '0 4px 20px rgba(0,0,0,.15)', zIndex: 99999 },
  sessionList: { width: 300, borderRight: '1px solid #f0f0f0', overflow: 'auto', flexShrink: 0 },
  sessionListHeader: { padding: '20px 16px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, background: '#fff', zIndex: 1 },
  sessionItem: { padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid #f9fafb', transition: 'background .12s' },
  sessionItemActive: { background: '#f0f0ff' },
  msgView: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  msgViewEmpty: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', gap: 12 },
  msgViewHeader: { padding: '16px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff' },
  msgList: { flex: 1, overflow: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 },
  msgBubble: { display: 'flex', flexDirection: 'column', maxWidth: '70%' },
  msgBubbleContent: { padding: '10px 14px', borderRadius: 12, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' },
};
