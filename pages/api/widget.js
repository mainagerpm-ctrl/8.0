import fs from 'fs';
import path from 'path';

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=300');

  // Try to read from public folder
  const publicPath = path.join(process.cwd(), 'public', 'widget.js');
  if (fs.existsSync(publicPath)) {
    const content = fs.readFileSync(publicPath, 'utf8');
    return res.status(200).send(content);
  }

  // Fallback - return a minimal working widget
  return res.status(200).send(`
(function() {
  'use strict';
  if (window.__mainagerLoaded) return;
  window.__mainagerLoaded = true;

  const scripts = document.querySelectorAll('script[src*="widget.js"]');
  const scriptSrc = scripts[scripts.length - 1]?.src || '';
  const ORIGIN = scriptSrc ? new URL(scriptSrc).origin : window.location.origin;

  function getSessionId() {
    try {
      let id = localStorage.getItem('_mainager_sid');
      if (!id) { id = 'sess_' + Math.random().toString(36).slice(2) + '_' + Date.now(); localStorage.setItem('_mainager_sid', id); }
      return id;
    } catch { return 'sess_' + Math.random().toString(36).slice(2); }
  }
  const SESSION_ID = getSessionId();

  async function loadConfig() {
    try {
      const res = await fetch(ORIGIN + '/api/widget-config');
      return res.ok ? res.json() : {};
    } catch { return {}; }
  }

  async function init() {
    const cfg = await loadConfig();
    if (cfg.enabled === false) return;

    const color = cfg.widgetColor || '#6366f1';
    const position = cfg.widgetPosition || 'bottom-right';
    const isLeft = position.includes('left');
    const isTop = position.includes('top');
    const posCSS = (isTop ? 'top:20px;' : 'bottom:20px;') + (isLeft ? 'left:20px;' : 'right:20px;');
    const panelSide = isLeft ? 'left:0;' : 'right:0;';
    const panelV = isTop ? 'top:72px;' : 'bottom:72px;';

    const style = document.createElement('style');
    style.textContent = \`
      #__mg-btn{position:fixed;\${posCSS}z-index:2147483647;width:60px;height:60px;border-radius:50%;background:\${color};border:none;cursor:pointer;box-shadow:0 4px 20px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center;transition:transform .2s;overflow:hidden;}
      #__mg-btn:hover{transform:scale(1.08);}
      #__mg-btn img{width:100%;height:100%;object-fit:cover;border-radius:50%;}
      #__mg-btn svg{fill:white;width:26px;height:26px;}
      #__mg-badge{position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;border-radius:50%;width:20px;height:20px;font-size:11px;font-weight:700;display:none;align-items:center;justify-content:center;}
      #__mg-badge.show{display:flex;}
      #__mg-popup{position:fixed;\${posCSS}z-index:2147483646;\${isTop ? 'top:80px;' : 'bottom:80px;'}background:#fff;border-radius:12px;padding:12px 16px 12px 14px;box-shadow:0 4px 20px rgba(0,0,0,.15);font-family:system-ui,sans-serif;font-size:14px;color:#111;max-width:220px;opacity:0;pointer-events:none;transform:translateY(6px);transition:opacity .3s,transform .3s;border:1px solid #f0f0f0;cursor:pointer;}
      #__mg-popup.show{opacity:1;pointer-events:all;transform:none;}
      #__mg-popup-x{float:right;margin-left:8px;color:#9ca3af;font-size:16px;line-height:1;cursor:pointer;background:none;border:none;padding:0;}
      #__mg-panel{position:fixed;\${posCSS}\${panelV}\${panelSide}width:380px;height:560px;background:#fff;border-radius:18px;box-shadow:0 16px 56px rgba(0,0,0,.16);display:flex;flex-direction:column;overflow:hidden;opacity:0;pointer-events:none;transform:translateY(16px) scale(.96);transition:opacity .28s,transform .28s cubic-bezier(.34,1.56,.64,1);z-index:2147483647;}
      #__mg-panel.open{opacity:1;pointer-events:all;transform:none;}
      #__mg-head{background:\${color};color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0;}
      #__mg-head-av{width:44px;height:44px;border-radius:10px;background:rgba(255,255,255,.2);overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;}
      #__mg-head-av img{width:100%;height:100%;object-fit:cover;}
      #__mg-head-info{flex:1;}
      #__mg-head-name{font-weight:700;font-size:15px;}
      #__mg-head-status{font-size:12px;opacity:.85;}
      #__mg-head-close{background:rgba(255,255,255,.2);border:none;color:#fff;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:18px;display:flex;align-items:center;justify-content:center;}
      #__mg-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;}
      .mg-m{display:flex;gap:8px;max-width:86%;animation:mg-up .2s ease;}
      @keyframes mg-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      .mg-m.u{align-self:flex-end;flex-direction:row-reverse;}
      .mg-m.a{align-self:flex-start;}
      .mg-av{width:30px;height:30px;border-radius:50%;background:#e8e8e8;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;}
      .mg-av img{width:100%;height:100%;object-fit:cover;}
      .mg-bbl{padding:10px 14px;border-radius:14px;font-size:14px;line-height:1.55;word-break:break-word;font-family:system-ui,sans-serif;}
      .mg-m.a .mg-bbl{background:#f3f4f6;color:#111;border-radius:14px 14px 14px 4px;}
      .mg-m.u .mg-bbl{background:\${color};color:#fff;border-radius:14px 14px 4px 14px;}
      .mg-m.e .mg-bbl{background:#fef2f2;color:#dc2626;}
      #__mg-typing{display:none;align-self:flex-start;gap:8px;max-width:86%;}
      #__mg-typing.show{display:flex;}
      #__mg-dots{display:flex;gap:5px;padding:12px 14px;background:#f3f4f6;border-radius:14px 14px 14px 4px;}
      #__mg-dots span{width:7px;height:7px;border-radius:50%;background:\${color};animation:mg-b 1.2s infinite;}
      #__mg-dots span:nth-child(2){animation-delay:.2s;}
      #__mg-dots span:nth-child(3){animation-delay:.4s;}
      @keyframes mg-b{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-5px)}}
      #__mg-foot{padding:12px 14px 10px;border-top:1px solid #f0f0f0;flex-shrink:0;}
      #__mg-row{display:flex;gap:8px;align-items:flex-end;}
      #__mg-inp{flex:1;padding:10px 14px;border:1.5px solid #e0e0e0;border-radius:22px;resize:none;outline:none;font-size:14px;font-family:system-ui,sans-serif;line-height:1.5;max-height:100px;overflow-y:auto;background:#fafafa;}
      #__mg-inp:focus{border-color:\${color};}
      #__mg-send{width:40px;height:40px;border-radius:50%;background:\${color};border:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
      #__mg-send:disabled{opacity:.4;cursor:not-allowed;}
      #__mg-credit{text-align:center;font-size:11px;color:#ccc;padding:0 14px 10px;font-family:system-ui,sans-serif;}
      @media(max-width:480px){#__mg-panel{width:calc(100vw - 20px)!important;right:10px!important;left:10px!important;}}
    \`;
    document.head.appendChild(style);

    const hasAvatar = !!cfg.avatarDataUrl;
    const btnInner = hasAvatar
      ? \`<img src="\${cfg.avatarDataUrl}" alt="">\`
      : \`<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>\`;

    const headAvInner = hasAvatar ? \`<img src="\${cfg.avatarDataUrl}" alt="">\` : '';

    const btn = document.createElement('button');
    btn.id = '__mg-btn';
    btn.innerHTML = btnInner + '<span id="__mg-badge"></span>';
    document.body.appendChild(btn);

    let popup = null;
    if (cfg.popupMessage) {
      popup = document.createElement('div');
      popup.id = '__mg-popup';
      popup.innerHTML = \`<button id="__mg-popup-x">×</button>\${cfg.popupMessage}\`;
      document.body.appendChild(popup);
      setTimeout(() => { if (!isOpen) popup.classList.add('show'); }, cfg.popupDelay || 3000);
      popup.addEventListener('click', () => { popup.classList.remove('show'); open(); });
      popup.querySelector('#__mg-popup-x').addEventListener('click', e => { e.stopPropagation(); popup.classList.remove('show'); });
    }

    const panel = document.createElement('div');
    panel.id = '__mg-panel';
    panel.innerHTML = \`
      <div id="__mg-head">
        <div id="__mg-head-av">\${headAvInner}</div>
        <div id="__mg-head-info">
          <div id="__mg-head-name">\${cfg.assistantName || 'Assistant'}</div>
          <div id="__mg-head-status">● Online</div>
        </div>
        <button id="__mg-head-close">×</button>
      </div>
      <div id="__mg-msgs"></div>
      <div id="__mg-foot">
        <div id="__mg-row">
          <textarea id="__mg-inp" placeholder="Type a message…" rows="1"></textarea>
          <button id="__mg-send"><svg viewBox="0 0 24 24" width="18" height="18" fill="white"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>
        </div>
      </div>
      <div id="__mg-credit">Powered by Mainager AI</div>
    \`;
    document.body.appendChild(panel);

    const msgs = panel.querySelector('#__mg-msgs');
    const inp = panel.querySelector('#__mg-inp');
    const sendBtn = panel.querySelector('#__mg-send');
    const badge = btn.querySelector('#__mg-badge');
    const closeBtn = panel.querySelector('#__mg-head-close');

    const typing = document.createElement('div');
    typing.id = '__mg-typing';
    const typingAv = document.createElement('div');
    typingAv.className = 'mg-av';
    if (hasAvatar) typingAv.innerHTML = \`<img src="\${cfg.avatarDataUrl}" alt="">\`;
    typing.appendChild(typingAv);
    const dots = document.createElement('div');
    dots.id = '__mg-dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    typing.appendChild(dots);
    msgs.appendChild(typing);

    let isOpen = false;
    let busy = false;

    function open() {
      isOpen = true;
      panel.classList.add('open');
      badge.classList.remove('show');
      if (popup) popup.classList.remove('show');
      if (!hasAvatar) btn.innerHTML = \`<svg viewBox="0 0 24 24" fill="white" width="24" height="24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg><span id="__mg-badge"></span>\`;
      setTimeout(() => inp.focus(), 300);
      msgs.scrollTop = msgs.scrollHeight;
    }
    function close() {
      isOpen = false;
      panel.classList.remove('open');
      if (!hasAvatar) btn.innerHTML = \`<svg viewBox="0 0 24 24" fill="white" width="26" height="26"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg><span id="__mg-badge"></span>\`;
    }

    btn.addEventListener('click', () => isOpen ? close() : open());
    closeBtn.addEventListener('click', close);

    function addMsg(content, type) {
      const d = document.createElement('div');
      d.className = 'mg-m ' + (type === 'user' ? 'u' : type === 'error' ? 'a e' : 'a');
      const av = document.createElement('div');
      av.className = 'mg-av';
      if (type === 'user') { av.style.background = color; av.style.color = '#fff'; av.textContent = 'You'; }
      else if (hasAvatar) av.innerHTML = \`<img src="\${cfg.avatarDataUrl}" alt="">\`;
      const bbl = document.createElement('div');
      bbl.className = 'mg-bbl';
      bbl.innerHTML = content.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\\n/g,'<br>');
      d.appendChild(av);
      d.appendChild(bbl);
      msgs.insertBefore(d, typing);
      msgs.scrollTop = msgs.scrollHeight;
      if (!isOpen) { badge.textContent = '!'; badge.classList.add('show'); }
    }

    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 100) + 'px'; });
    sendBtn.addEventListener('click', send);

    async function send() {
      const text = inp.value.trim();
      if (!text || busy) return;
      inp.value = ''; inp.style.height = 'auto';
      busy = true; sendBtn.disabled = true;
      addMsg(text, 'user');
      typing.classList.add('show');
      msgs.scrollTop = msgs.scrollHeight;
      try {
        const res = await fetch(ORIGIN + '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, sessionId: SESSION_ID }),
        });
        const data = await res.json();
        typing.classList.remove('show');
        addMsg(data.reply || data.error || 'Something went wrong.', data.reply ? 'ai' : 'error');
      } catch {
        typing.classList.remove('show');
        addMsg('Connection error. Please try again.', 'error');
      } finally {
        busy = false; sendBtn.disabled = false; inp.focus();
      }
    }

    // Load history
    try {
      const res = await fetch(ORIGIN + '/api/history?sessionId=' + encodeURIComponent(SESSION_ID));
      const data = await res.json();
      if (data.messages?.length) {
        data.messages.slice(-30).forEach(m => addMsg(m.content, m.role === 'user' ? 'user' : 'ai'));
      } else {
        addMsg(cfg.welcomeMessage || 'Hi! How can I help you today?', 'ai');
      }
    } catch { addMsg(cfg.welcomeMessage || 'Hi! How can I help you today?', 'ai'); }

    if (cfg.autoOpenDelay > 0) setTimeout(open, cfg.autoOpenDelay);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
  `);
}
