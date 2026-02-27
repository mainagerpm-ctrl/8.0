/**
 * Mainager Chat Widget
 * Embed on any website with:
 *   <script src="https://YOUR-APP.vercel.app/widget.js" async></script>
 */
(function () {
  'use strict';

  if (window.__mainagerLoaded) return;
  window.__mainagerLoaded = true;

  const scripts = document.querySelectorAll('script[src*="widget.js"]');
  const scriptSrc = scripts[scripts.length - 1]?.src || '';
  const ORIGIN = scriptSrc ? new URL(scriptSrc).origin : window.location.origin;

  // ── Session ID ─────────────────────────────────────────────────────────────
  function getSessionId() {
    try {
      let id = localStorage.getItem('_mainager_sid');
      if (!id) {
        id = 'sess_' + Math.random().toString(36).slice(2) + '_' + Date.now();
        localStorage.setItem('_mainager_sid', id);
      }
      return id;
    } catch {
      return 'sess_' + Math.random().toString(36).slice(2);
    }
  }
  const SESSION_ID = getSessionId();

  // ── Fetch config ───────────────────────────────────────────────────────────
  async function loadConfig() {
    try {
      const res = await fetch(`${ORIGIN}/api/widget-config`);
      if (!res.ok) throw new Error();
      return res.json();
    } catch {
      return {
        assistantName: 'Assistant',
        welcomeMessage: 'Hi! How can I help you today?',
        widgetColor: '#6366f1',
        widgetPosition: 'bottom-right',
        avatarDataUrl: '',
        autoOpenDelay: 0,
        enabled: true,
        popupMessage: '',
        popupDelay: 3000,
      };
    }
  }

  // ── Inject CSS ─────────────────────────────────────────────────────────────
  function injectCSS(color, position) {
    const isLeft = position?.includes('left');
    const isTop = position?.includes('top');

    const pos = isLeft
      ? (isTop ? 'top:20px;left:20px;' : 'bottom:20px;left:20px;')
      : (isTop ? 'top:20px;right:20px;' : 'bottom:20px;right:20px;');

    const panelH = isTop ? 'top:72px;' : 'bottom:72px;';
    const panelSide = isLeft ? 'left:0;' : 'right:0;';

    const style = document.createElement('style');
    style.id = '__mainager-styles';
    style.textContent = `
      #__mg-toggle{position:fixed;${pos}z-index:2147483647;width:60px;height:60px;border-radius:50%;background:${color};border:none;cursor:pointer;box-shadow:0 4px 20px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;transition:transform .2s,box-shadow .2s;outline:none;padding:0;overflow:hidden;}
      #__mg-toggle:hover{transform:scale(1.08);box-shadow:0 6px 24px rgba(0,0,0,0.25);}
      #__mg-toggle:active{transform:scale(0.95);}
      #__mg-toggle-img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:none;}
      #__mg-toggle-ico{width:26px;height:26px;fill:white;transition:all .25s;display:block;}
      #__mg-toggle-ico-close{width:26px;height:26px;fill:white;display:none;}
      #__mg-badge{position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;border-radius:50%;width:20px;height:20px;font-size:11px;font-weight:700;display:none;align-items:center;justify-content:center;animation:mg-pulse 2s infinite;}
      #__mg-badge.mg-show{display:flex;}
      @keyframes mg-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
      /* Popup bubble */
      #__mg-popup{position:fixed;${pos}z-index:2147483646;margin-bottom:${isTop ? '' : '72px'};margin-top:${isTop ? '72px' : ''};${isLeft ? '' : ''}background:#fff;border-radius:12px;padding:12px 16px;box-shadow:0 4px 20px rgba(0,0,0,0.15);font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;color:#111;max-width:240px;line-height:1.4;opacity:0;pointer-events:none;transform:translateY(8px);transition:opacity .3s,transform .3s;border:1px solid #f0f0f0;}
      #__mg-popup.mg-show{opacity:1;pointer-events:all;transform:none;}
      #__mg-popup::after{content:'';position:absolute;${isLeft ? 'left:20px;' : 'right:20px;'}${isTop ? 'top:-8px;border-bottom:8px solid #fff;border-top:none;' : 'bottom:-8px;border-top:8px solid #fff;border-bottom:none;'}border-left:8px solid transparent;border-right:8px solid transparent;}
      #__mg-popup-close{position:absolute;top:6px;right:8px;background:none;border:none;cursor:pointer;color:#9ca3af;font-size:16px;line-height:1;padding:2px;}
      #__mg-popup-close:hover{color:#374151;}
      /* Panel */
      #__mg-panel{position:fixed;${pos}${panelH}${panelSide}width:380px;height:560px;background:#fff;border-radius:18px;box-shadow:0 16px 56px rgba(0,0,0,0.16);display:flex;flex-direction:column;overflow:hidden;opacity:0;pointer-events:none;transform:translateY(18px) scale(0.95);transition:opacity .28s,transform .28s cubic-bezier(.34,1.56,.64,1);z-index:2147483647;}
      #__mg-panel.mg-open{opacity:1;pointer-events:all;transform:none;}
      #__mg-header{background:${color};color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0;}
      #__mg-avatar{width:44px;height:44px;border-radius:10px;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden;flex-shrink:0;}
      #__mg-avatar img{width:100%;height:100%;object-fit:cover;}
      #__mg-hinfo{flex:1;min-width:0;}
      #__mg-hname{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      #__mg-hstatus{font-size:12px;opacity:.85;display:flex;align-items:center;gap:5px;margin-top:2px;}
      #__mg-hstatus::before{content:'';width:7px;height:7px;background:#4ade80;border-radius:50%;animation:mg-blink 2s infinite;}
      @keyframes mg-blink{0%,100%{opacity:1}50%{opacity:.3}}
      #__mg-hclose{background:rgba(255,255,255,.2);border:none;color:#fff;width:32px;height:32px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
      #__mg-hclose:hover{background:rgba(255,255,255,.35);}
      #__mg-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;scroll-behavior:smooth;}
      #__mg-msgs::-webkit-scrollbar{width:4px;}
      #__mg-msgs::-webkit-scrollbar-thumb{background:#ddd;border-radius:4px;}
      .mg-msg{display:flex;gap:8px;max-width:86%;animation:mg-up .2s ease;}
      @keyframes mg-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      .mg-msg.mg-user{align-self:flex-end;flex-direction:row-reverse;}
      .mg-msg.mg-ai{align-self:flex-start;}
      .mg-msg .mg-av{width:30px;height:30px;border-radius:50%;background:#e8e8e8;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:14px;overflow:hidden;}
      .mg-msg.mg-user .mg-av{background:${color};font-size:11px;color:#fff;font-weight:700;}
      .mg-av img{width:100%;height:100%;object-fit:cover;border-radius:50%;}
      .mg-bubble{padding:10px 14px;border-radius:14px;line-height:1.55;font-size:14px;max-width:100%;word-break:break-word;}
      .mg-msg.mg-ai .mg-bubble{background:#f3f4f6;color:#111;border-radius:14px 14px 14px 4px;}
      .mg-msg.mg-user .mg-bubble{background:${color};color:#fff;border-radius:14px 14px 4px 14px;}
      .mg-msg.mg-error .mg-bubble{background:#fef2f2;color:#dc2626;border:1px solid #fecaca;}
      #__mg-typing-row{display:none;align-items:flex-start;gap:8px;}
      #__mg-typing-row.mg-show{display:flex;}
      #__mg-typing{display:flex;gap:5px;padding:12px 14px;background:#f3f4f6;border-radius:14px 14px 14px 4px;align-items:center;}
      #__mg-typing span{width:7px;height:7px;border-radius:50%;background:${color};animation:mg-bounce 1.2s infinite;}
      #__mg-typing span:nth-child(2){animation-delay:.2s;}
      #__mg-typing span:nth-child(3){animation-delay:.4s;}
      @keyframes mg-bounce{0%,60%,100%{transform:none;opacity:.4}30%{transform:translateY(-6px);opacity:1}}
      #__mg-input-area{padding:12px 14px 10px;border-top:1px solid #f0f0f0;background:#fff;flex-shrink:0;}
      #__mg-row{display:flex;gap:8px;align-items:flex-end;}
      #__mg-input{flex:1;padding:10px 14px;border:1.5px solid #e0e0e0;border-radius:22px;resize:none;outline:none;font-size:14px;font-family:inherit;line-height:1.5;max-height:100px;overflow-y:auto;transition:border-color .2s;background:#fafafa;}
      #__mg-input:focus{border-color:${color};background:#fff;}
      #__mg-input::placeholder{color:#aaa;}
      #__mg-send{width:40px;height:40px;border-radius:50%;flex-shrink:0;background:${color};border:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:filter .15s,transform .15s;}
      #__mg-send:hover{filter:brightness(.9);transform:scale(1.05);}
      #__mg-send:disabled{opacity:.45;cursor:not-allowed;transform:none;}
      #__mg-footer{text-align:center;font-size:11px;color:#ccc;padding:0 14px 10px;}
      #__mg-footer a{color:#bbb;text-decoration:none;}
      @media(max-width:480px){#__mg-panel{width:calc(100vw - 24px) !important;right:12px !important;left:12px !important;}}
    `;
    document.head.appendChild(style);
  }

  // ── Build DOM ──────────────────────────────────────────────────────────────
  function buildWidget(cfg) {
    const hasAvatar = !!cfg.avatarDataUrl;

    // ── Toggle button ──────────────────────────────────────────────────────
    const toggle = document.createElement('button');
    toggle.id = '__mg-toggle';
    toggle.setAttribute('aria-label', 'Open chat');
    toggle.innerHTML = hasAvatar
      ? `<img id="__mg-toggle-img" src="${cfg.avatarDataUrl}" alt="${cfg.assistantName}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">
         <span id="__mg-badge"></span>`
      : `<svg id="__mg-toggle-ico" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
         <svg id="__mg-toggle-ico-close" viewBox="0 0 24 24" style="display:none;"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
         <span id="__mg-badge"></span>`;

    // ── Popup bubble ───────────────────────────────────────────────────────
    let popup = null;
    if (cfg.popupMessage) {
      popup = document.createElement('div');
      popup.id = '__mg-popup';
      popup.innerHTML = `
        <button id="__mg-popup-close" aria-label="Dismiss">×</button>
        <span>${cfg.popupMessage}</span>`;
      document.body.appendChild(popup);
    }

    // ── Chat panel ─────────────────────────────────────────────────────────
    const avatarHeaderInner = hasAvatar
      ? `<img src="${cfg.avatarDataUrl}" alt="${cfg.assistantName}">`
      : '';

    const panel = document.createElement('div');
    panel.id = '__mg-panel';
    panel.setAttribute('role', 'dialog');
    panel.innerHTML = `
      <div id="__mg-header">
        <div id="__mg-avatar">${avatarHeaderInner}</div>
        <div id="__mg-hinfo">
          <div id="__mg-hname">${cfg.assistantName}</div>
          <div id="__mg-hstatus">Online — ready to help</div>
        </div>
        <button id="__mg-hclose" aria-label="Close chat">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
      </div>
      <div id="__mg-msgs" role="log" aria-live="polite"></div>
      <div id="__mg-input-area">
        <div id="__mg-row">
          <textarea id="__mg-input" placeholder="Type a message…" rows="1" aria-label="Your message"></textarea>
          <button id="__mg-send" aria-label="Send">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="white"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        </div>
      </div>
      <div id="__mg-footer">Powered by <a href="https://mainager.io" target="_blank" rel="noopener">Mainager AI</a></div>`;

    document.body.appendChild(toggle);
    document.body.appendChild(panel);

    return {
      toggle, panel, popup,
      hasAvatar,
      msgs: panel.querySelector('#__mg-msgs'),
      input: panel.querySelector('#__mg-input'),
      send: panel.querySelector('#__mg-send'),
      badge: toggle.querySelector('#__mg-badge'),
      hclose: panel.querySelector('#__mg-hclose'),
      toggleIco: toggle.querySelector('#__mg-toggle-ico'),
      toggleIcoClose: toggle.querySelector('#__mg-toggle-ico-close'),
      toggleImg: toggle.querySelector('#__mg-toggle-img'),
    };
  }

  // ── Widget class ───────────────────────────────────────────────────────────
  class MainagerWidget {
    constructor(cfg, els) {
      this.cfg = cfg;
      this.els = els;
      this.isOpen = false;
      this.disabled = false;
      this.popupDismissed = false;

      // Typing indicator row
      const typingRow = document.createElement('div');
      typingRow.id = '__mg-typing-row';
      const typingAv = document.createElement('div');
      typingAv.className = 'mg-msg mg-ai';
      typingAv.style.maxWidth = '100%';
      const avInner = cfg.avatarDataUrl
        ? `<div class="mg-av"><img src="${cfg.avatarDataUrl}" alt=""></div>`
        : `<div class="mg-av" style="background:#e8e8e8;"></div>`;
      typingAv.innerHTML = `${avInner}<div id="__mg-typing"><span></span><span></span><span></span></div>`;
      els.msgs.appendChild(typingAv);
      this.typingEl = typingAv;

      this.bind();
      this.loadHistory();

      if (cfg.autoOpenDelay > 0) {
        setTimeout(() => this.open(), cfg.autoOpenDelay);
      }

      // Popup message
      if (cfg.popupMessage && els.popup) {
        setTimeout(() => {
          if (!this.isOpen && !this.popupDismissed) {
            els.popup.classList.add('mg-show');
          }
        }, cfg.popupDelay || 3000);
      }
    }

    bind() {
      this.els.toggle.addEventListener('click', () => {
        this.dismissPopup();
        this.toggle();
      });
      this.els.hclose.addEventListener('click', () => this.close());
      this.els.send.addEventListener('click', () => this.send());
      this.els.input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
      });
      this.els.input.addEventListener('input', () => {
        this.els.input.style.height = 'auto';
        this.els.input.style.height = Math.min(this.els.input.scrollHeight, 100) + 'px';
      });
      // Popup dismiss button
      if (this.els.popup) {
        const closeBtn = this.els.popup.querySelector('#__mg-popup-close');
        if (closeBtn) closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.dismissPopup();
        });
        // Clicking popup opens chat
        this.els.popup.addEventListener('click', () => {
          this.dismissPopup();
          this.open();
        });
      }
    }

    dismissPopup() {
      this.popupDismissed = true;
      if (this.els.popup) {
        this.els.popup.classList.remove('mg-show');
      }
    }

    toggle() { this.isOpen ? this.close() : this.open(); }

    open() {
      this.isOpen = true;
      document.getElementById('__mg-panel').classList.add('mg-open');
      this.els.badge.classList.remove('mg-show');
      // Swap toggle icon → X (only if no custom avatar)
      if (!this.els.hasAvatar) {
        if (this.els.toggleIco) this.els.toggleIco.style.display = 'none';
        if (this.els.toggleIcoClose) this.els.toggleIcoClose.style.display = 'block';
      }
      this.scrollBottom();
      setTimeout(() => this.els.input.focus(), 300);
    }

    close() {
      this.isOpen = false;
      document.getElementById('__mg-panel').classList.remove('mg-open');
      // Restore toggle icon
      if (!this.els.hasAvatar) {
        if (this.els.toggleIco) this.els.toggleIco.style.display = 'block';
        if (this.els.toggleIcoClose) this.els.toggleIcoClose.style.display = 'none';
      }
    }

    addMsg(content, type = 'ai') {
      const isUser = type === 'user';
      const isError = type === 'error';
      const div = document.createElement('div');
      div.className = `mg-msg ${isUser ? 'mg-user' : isError ? 'mg-error mg-ai' : 'mg-ai'}`;

      const avInner = isUser
        ? `<div class="mg-av" style="background:${this.cfg.widgetColor || '#6366f1'};color:#fff;font-size:11px;font-weight:700;">You</div>`
        : this.cfg.avatarDataUrl
          ? `<div class="mg-av"><img src="${this.cfg.avatarDataUrl}" alt=""></div>`
          : `<div class="mg-av" style="background:#e8e8e8;"></div>`;

      div.innerHTML = `${avInner}<div class="mg-bubble">${this.sanitize(content)}</div>`;
      this.els.msgs.insertBefore(div, this.typingEl);
      this.scrollBottom();

      if (!this.isOpen) {
        this.els.badge.textContent = '!';
        this.els.badge.classList.add('mg-show');
      }
    }

    sanitize(text) {
      const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return esc
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;">$1</a>')
        .replace(/\n/g, '<br>');
    }

    showTyping() { this.typingEl.style.display = 'flex'; this.scrollBottom(); }
    hideTyping() { this.typingEl.style.display = 'none'; }
    scrollBottom() { setTimeout(() => { this.els.msgs.scrollTop = this.els.msgs.scrollHeight; }, 40); }

    async send() {
      const text = this.els.input.value.trim();
      if (!text || this.disabled) return;
      this.els.input.value = '';
      this.els.input.style.height = 'auto';
      this.els.send.disabled = true;
      this.disabled = true;
      this.addMsg(text, 'user');
      this.showTyping();
      try {
        const res = await fetch(`${ORIGIN}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, sessionId: SESSION_ID }),
        });
        const data = await res.json();
        this.hideTyping();
        this.addMsg(data.reply || data.error || 'Something went wrong.', data.reply ? 'ai' : 'error');
      } catch {
        this.hideTyping();
        this.addMsg('Connection error. Please try again.', 'error');
      } finally {
        this.els.send.disabled = false;
        this.disabled = false;
        this.els.input.focus();
      }
    }

    async loadHistory() {
      try {
        const res = await fetch(`${ORIGIN}/api/history?sessionId=${encodeURIComponent(SESSION_ID)}`);
        const data = await res.json();
        if (data.messages?.length) {
          data.messages.slice(-30).forEach(m => {
            this.addMsg(m.content, m.role === 'user' ? 'user' : 'ai');
          });
        } else {
          this.addMsg(this.cfg.welcomeMessage || 'Hi! How can I help you today?', 'ai');
        }
      } catch {
        this.addMsg(this.cfg.welcomeMessage || 'Hi! How can I help you today?', 'ai');
      }
    }
  }

  // ── Bootstrap ──────────────────────────────────────────────────────────────
  async function init() {
    const cfg = await loadConfig();
    if (!cfg.enabled) return;
    injectCSS(cfg.widgetColor, cfg.widgetPosition);
    const els = buildWidget(cfg);
    new MainagerWidget(cfg, els);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
