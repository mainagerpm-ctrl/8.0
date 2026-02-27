# Mainager — AI Chat Widget (Self-Hosted, Chatbase-Style)

Deploy once → embed anywhere with a single `<script>` tag.

---

## 🚀 Deploy to Vercel in 3 minutes

### Step 1 — Upload to GitHub
1. Create a new repo at github.com
2. Upload all these files (drag & drop the folder in GitHub's UI)

### Step 2 — Deploy on Vercel
1. Go to **vercel.com** → **Add New Project**
2. Import your GitHub repo
3. Click **Deploy** (no config needed — it auto-detects Next.js)
4. Your app will be live at `https://your-app.vercel.app`

### Step 3 — Configure your assistant
1. Visit `https://your-app.vercel.app/admin`
2. Login with password: `admin` (**change this immediately in Settings!**)
3. Go to **Assistant Settings** and enter your OpenAI API key
4. Customize the name, personality, colors

### Step 4 — Embed on Wix (or any site)
1. Go to the **Embed Code** tab in the admin
2. Copy the `<script>` tag
3. In Wix Editor → Add Elements → **Embed Code** → **Embed HTML**
4. Paste the script and click Apply
5. Shrink the embed element to 1×1px (the widget floats independently)
6. Publish your site ✅

---

## 📁 Project Structure

```
mainager/
├── pages/
│   ├── index.js              → redirects to /admin
│   ├── _app.js               → Next.js wrapper
│   ├── admin/
│   │   └── index.js          → Full admin dashboard
│   └── api/
│       ├── chat.js           → Chat endpoint (called by widget)
│       ├── history.js        → Load chat history
│       ├── widget-config.js  → Public widget settings
│       └── admin/
│           ├── login.js      → Admin auth
│           ├── settings.js   → Get/save settings
│           ├── sessions.js   → List/delete conversations
│           ├── session-messages.js → View a conversation
│           └── knowledge.js  → Upload/delete knowledge files
├── lib/
│   ├── store.js              → File-based data store
│   ├── auth.js               → JWT auth helpers
│   └── openai.js             → OpenAI API wrapper
├── public/
│   └── widget.js             → The embeddable chat widget
├── package.json
├── next.config.js
└── vercel.json
```

---

## ✨ Features

- **One-line embed** — `<script src="your-app.vercel.app/widget.js" async></script>`
- **Works on any site** — Wix, Squarespace, Webflow, Shopify, plain HTML
- **Admin dashboard** — view all conversations, manage settings
- **Knowledge base** — upload PDF, DOCX, TXT files to train the AI
- **Customizable** — name, color, position, avatar, welcome message
- **Chat history** — conversations persist across page refreshes
- **Secure** — API key never exposed to visitors

---

## 🔧 Optional: Persistent Database

By default, data is stored in `/tmp` (resets on Vercel cold starts). For permanent storage, replace `lib/store.js` with one of:

- **Vercel KV** (Redis) — `npm install @vercel/kv`
- **Supabase** (Postgres) — `npm install @supabase/supabase-js`
- **PlanetScale** (MySQL) — `npm install @planetscale/database`

The `store.js` interface is simple key-value style, making swaps easy.

---

## 💡 Wix Embed Tips

- The widget floats via `position: fixed` so it appears over the Wix layout
- Resize the Wix embed element to very small (1×1px) — the widget manages its own positioning
- Place the embed on the **master page** to show on all pages, or individual pages for selective display
- The widget is fully mobile responsive

---

## 🔒 Security Notes

- Change the default admin password immediately
- Your OpenAI API key is stored server-side and never sent to visitors' browsers
- All widget → server communication uses your Vercel deployment URL
