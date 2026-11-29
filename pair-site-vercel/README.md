# AXO MD Pairing Site — Vercel (static frontend only)

This folder is a standalone copy of the pairing page for hosting on
Vercel. It is **only the page** — no server, no bot, no pairing code
generation.

## Why Vercel cannot run the bot

Vercel is serverless: it serves static files and short-lived functions,
and it cannot keep a Baileys WhatsApp socket open 24/7. The real work
— generating the pairing code and answering `/` commands — runs on
Railway (`node pair/pair-server.js`, see `../railway.json` and
`DEPLOY-GUIDE.md`). This page just calls that Railway server's API.

## Files

- `index.html` — the pairing page (copy of `../pair/public/index.html`,
  adapted so API calls go to `window.AXO_API_URL` instead of `/api/*`)
- `config.js` — **edit this first**: set `window.AXO_API_URL` to your
  Railway URL, e.g. `https://axo-md-bot-production.up.railway.app`
  (no trailing slash)
- `vercel.json` — static site config, no serverless functions

## Deploy (short version — full phone-only steps in DEPLOY-GUIDE.md)

1. Deploy the bot to Railway first and copy its URL.
2. In this repo, set Vercel's **Root Directory** to
   `whatsapp-md-bot-starter/pair-site-vercel` (or, if your repo root
   *is* `whatsapp-md-bot-starter`, to `pair-site-vercel`).
3. Edit `config.js` in GitHub with your Railway URL, redeploy on Vercel.
4. Open the Vercel URL, enter a spare number, get the code, link it
   in WhatsApp, then send `/menu`.

## Test locally (optional)

```bash
# From this folder, any static server works, e.g.:
npx serve .
# or: python3 -m http.server 8080
```

Pairing will only work if `config.js` points at a running Railway
(or local `npm run pair`) server.
