# Deploy AXO MD Bot — Railway (bot) + Vercel (pairing site)

**No computer needed — all steps work from an Android phone (Chrome + the GitHub app/website).**

What goes where:

| Piece | Host | Why |
| --- | --- | --- |
| Bot + pairing API (`pair/pair-server.js`) | **Railway** | It must stay online 24/7 with a persistent WhatsApp socket. Railway runs it as a long-lived server. |
| Pairing page (`pair-site-vercel/`) | **Vercel** | Static page only. Vercel is serverless — it **cannot** run the bot or generate a pairing code. It just shows the page and calls Railway's API. |

You need three free accounts: **GitHub, Railway, Vercel**. Sign up to all three with the same GitHub account — that makes connecting them easy.

> ⚠️ **Ban warning — read this first.** This bot uses Baileys, an unofficial library, not WhatsApp's official API. WhatsApp can ban numbers that use unofficial automation, including permanently. **Test only on a spare number — never your main WhatsApp number.** Never share the `sessions/` folder: anyone with it can use your WhatsApp account.

> 💰 **Cost warning.** Railway is **not free forever**. New accounts usually get a small trial credit (historically $5) and then it is pay-as-you-go for the time the server runs. A bot that runs 24/7 will use that credit. Check https://railway.app/pricing before you deploy, set a usage limit/alert in Railway if you can, and stop the service if you do not want to keep paying. Vercel's Hobby plan is free for a static page like this one.

> 🧪 **Not tested live.** Live WhatsApp linking could **not** be tested from the sandbox where this code was built (WhatsApp's connection is blocked there). The code follows Baileys' documented pairing flow and the server was tested to start and serve pages, but the first real pairing — code in, `/menu` replies — still has to happen on your Railway deployment, by you.

---

## Step 0 — What you need

- Your Android phone, Chrome, and a stable internet connection.
- The `axo-md-bot.zip` file (the starter, with the new deploy files inside).
- A **spare WhatsApp number** for testing (not your main number).
- Your own WhatsApp number (for `OWNER_NUMBER` — owner commands like `/mode` only work for this number).

---

## Step 1 — Put the code on GitHub (from your phone)

Railway and Vercel both deploy from GitHub, so the code has to live there first.

1. Go to https://github.com in Chrome and sign in (or make an account).
2. Tap **+** (top right) → **New repository**.
   - Name: `axo-md-bot`
   - Set it to **Private** (so your code is not public).
   - Tap **Create repository**.
3. On your phone, unzip `axo-md-bot.zip` first (Files app → tap the ZIP → Extract, or use Termux: `unzip axo-md-bot.zip -d axo-bot`).
4. **Important — what the repo root must be:** Railway looks for `package.json` and `railway.json` at the top of the repo. So upload the **contents of `whatsapp-md-bot-starter/`** as the top level of the repo — not the folder itself, and not the whole ZIP.
   - That means the repo's top level should contain: `package.json`, `railway.json`, `Procfile`, `.env.example`, `index.js`, `config.js`, `commands/`, `pair/`, `pair-site-vercel/`, `README.md`.
   - If you upload the folder itself instead, you must set Railway's **Root Directory** to `whatsapp-md-bot-starter` later (Step 2, note at the end).
5. Upload the files: on the new repo page tap **Add file → Upload files**, then pick the files/folders from `whatsapp-md-bot-starter/`. GitHub's web uploader accepts folders in Chrome. Upload in a few batches if it is slow — the `commands/` and `pair/` folders matter most, plus the files listed above.
   - Do **not** upload `node_modules/` or `sessions/` / `session/` — they are not in the ZIP and are git-ignored anyway.
6. Tap **Commit changes**. Check the repo page: `package.json` and `railway.json` should be visible at the top level.

**If the web upload is painful on your phone (fallback):** in Termux, `pkg install git`, then `git clone https://github.com/YOUR-USERNAME/axo-md-bot.git`, copy the starter files into it, then `git add .`, `git commit -m "AXO bot"`, `git push`. Use your GitHub username and a personal access token as the password when it asks.

---

## Step 2 — Deploy the bot on Railway

1. Go to https://railway.app and sign up / log in **with GitHub**.
2. Tap **New Project → Deploy from GitHub Repo** → pick `axo-md-bot`.
   - If Railway asks for a **Root Directory**, leave it empty *if* your repo root is the starter contents (Step 1). If you uploaded the starter as a subfolder, set Root Directory to `whatsapp-md-bot-starter`.
3. Railway will detect Node.js (Nixpacks) and start building. This takes 1–3 minutes. The start command comes from `railway.json`: `node pair/pair-server.js`.
4. **Add the Volume — do this before you pair, or you will have to re-pair after every redeploy.**
   - Railway's normal filesystem is **ephemeral**: files in `sessions/` disappear on redeploy/restart, and Baileys saves your WhatsApp login there.
   - In your Railway service, go to **Settings → Volumes → New Volume**.
   - Mount path: `/app/sessions`
   - (If your service runs from a different working directory, use the path that matches `SESSIONS_DIR` below.)
5. **Set environment variables** — service → **Variables**:
   - `OWNER_NUMBER` = your own number, e.g. `923001234567` (no `+`, no spaces)
   - `SESSIONS_DIR` = `/app/sessions` (must match the Volume mount path above)
   - `FRONTEND_URL` = leave blank for now — fill it in after Step 3 with your Vercel URL, then redeploy.
   - Do **not** set `PORT` — Railway sets it automatically.
   - Never put a pairing code, password, or session file in Variables.
6. **Get your Railway URL** — service → **Settings → Networking → Generate Domain** (or Domains). Copy it, e.g. `https://axo-md-bot-production.up.railway.app`.
7. **Check it is alive** — open `https://YOUR-RAILWAY-URL/api/health` in Chrome. You should see something like `{"ok":true,"bot":"AXO","prefix":"/"}`. If you see that, the server is running.
   - If the deploy failed, tap **Deployments** → the failed deploy → **View Logs**. The most common causes: Node version (the project needs Node 18+, set by `engines` in `package.json`), or a missing file at the repo root (see Step 1, point 4).

---

## Step 3 — Deploy the pairing site on Vercel

1. Go to https://vercel.com and sign up / log in **with GitHub**.
2. Tap **Add New → Project → Import** the same `axo-md-bot` repo.
3. **Set the Root Directory** — this is the key step:
   - If your repo root is the starter contents: Root Directory = `pair-site-vercel`
   - If your repo root contains the starter as a subfolder: Root Directory = `whatsapp-md-bot-starter/pair-site-vercel`
   - Framework Preset: **Other** (it is plain HTML/CSS/JS, no framework).
   - Leave Build Command and Output Directory empty.
4. Tap **Deploy**. Copy the Vercel URL, e.g. `https://axo-md-pairing.vercel.app`.
5. **Point the page at Railway** — this is the step people forget:
   - In GitHub, open `pair-site-vercel/config.js` in your repo, tap the pencil (Edit), and change `window.AXO_API_URL` from `https://YOUR-RAILWAY-APP.up.railway.app` to your real Railway URL from Step 2 (no trailing slash). Commit the change.
   - Vercel redeploys automatically when you commit. Wait a minute, then open your Vercel URL again.
   - The page will not work until this is done — it will say "Could not reach the server".
6. **Tell Railway about Vercel (CORS)** — back in Railway, set the variable `FRONTEND_URL` to your Vercel URL (e.g. `https://axo-md-pairing.vercel.app`) and redeploy the Railway service. This lets the Vercel page call the Railway API. If you skip this, pairing still works if `FRONTEND_URL` is blank (any origin allowed), but setting it is safer.

---

## Step 4 — Test it end to end

1. Open your **Vercel URL** on your phone.
2. Type your **spare** WhatsApp number with country code, e.g. `923001234567` (no `+`, no leading `0`).
3. Tap **Get Pairing Code**. Copy the 8-character code.
4. On the phone with the spare number: WhatsApp → Settings → Linked Devices → Link a Device → **Link with phone number instead** → enter the code, quickly (codes expire in a few minutes).
5. The Vercel page should flip to **Connected**, and Railway's logs should print `✅ AXO is connected!`
6. In WhatsApp, send `/menu` to the bot (or in any chat it is in). It should reply with the command list. Try `/ping` too.

If `/menu` does not reply: check Railway → Deployments → Logs for errors, check the number is the same spare number you paired, and check the Volume is mounted (Step 2, point 4) — if the session was lost on a redeploy, pair again.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Railway deploy fails / crashes | Check Logs. Check `package.json` + `railway.json` are at repo root. Check Node 18+ (`engines` in `package.json`). |
| `/api/health` does not load | The service may still be building, or the domain was not generated — generate one in Settings → Networking. |
| Vercel page says "Could not reach the server" | `config.js` still has the placeholder Railway URL — set it to your real Railway URL and wait for Vercel to redeploy. Also check the Railway service is running. |
| Pairing code expired / invalid | Codes expire fast. Tap Get Pairing Code again and enter the new code immediately. Do not spam the button — WhatsApp rate-limits (429) after too many tries; wait a few minutes. |
| Bot worked, then stopped after a redeploy | The Volume is missing or mounted at the wrong path. Check `SESSIONS_DIR` matches the Volume mount path (`/app/sessions`), then pair again once. |
| Bot does not reply to `/menu` | Check Railway logs for "Connected". Check you messaged the paired spare number. Check `/mode` — if mode is `self`, only the owner number gets replies. |
| Owner commands (`/mode`) do not work | `OWNER_NUMBER` in Railway Variables must be your own number, no `+`. Redeploy after changing it. |
| Number banned / cannot link | Stop. That number may be flagged for unofficial automation. Use a different spare number and do not link your main number. |

---

## What Abdullah still needs (checklist)

- [ ] GitHub account + `axo-md-bot` repo with the starter contents at the root
- [ ] Railway account (GitHub login) + Volume + `OWNER_NUMBER` + `SESSIONS_DIR=/app/sessions`
- [ ] Railway URL copied, `/api/health` returns `{"ok":true}`
- [ ] Vercel account (GitHub login) + Root Directory `pair-site-vercel`
- [ ] `pair-site-vercel/config.js` set to the real Railway URL
- [ ] `FRONTEND_URL` on Railway set to the Vercel URL
- [ ] Spare test number paired, `/menu` and `/ping` reply

## Files in this deploy

- `whatsapp-md-bot-starter/railway.json` — Railway/Nixpacks config, start `node pair/pair-server.js`, health check `/api/health`
- `whatsapp-md-bot-starter/Procfile` — `web: node pair/pair-server.js`
- `whatsapp-md-bot-starter/.env.example` — variables to set on Railway (`OWNER_NUMBER`, `SESSIONS_DIR`, `FRONTEND_URL`)
- `whatsapp-md-bot-starter/pair/pair-server.js` — now reads `PORT` (Railway), `SESSIONS_DIR` (Volume), `FRONTEND_URL` (CORS), and serves `/api/health`
- `whatsapp-md-bot-starter/pair-site-vercel/` — `index.html` + `config.js` (set `API_URL`) + `vercel.json` (static only, no serverless functions) + `README.md`
- `DEPLOY-GUIDE.md` — this file
