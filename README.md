# AXO — WhatsApp MD Bot Starter

An original, beginner-friendly starter for a WhatsApp multi-device (MD) bot
like Queen Anita, built with Node.js and Baileys (`@whiskeysockets/baileys`).
It connects, replies to commands, and gives you a clean place to add more.

> ⚠️ **Warning — read before you link any number.** This uses Baileys, an
> unofficial library. WhatsApp can ban numbers that use unofficial
> automation. **Test only with a spare number, never your main WhatsApp
> number**, and never share the `session/` folder with anyone.

## Quick start

```bash
node --version   # need Node 18 or newer (20+ recommended)
npm install
# Edit config.js — set your owner number (international format, no +)
npm start
```

Then link the bot:

- **QR code (default):** scan the code printed in the terminal from
  WhatsApp → Settings → Linked devices → Link a device.
- **Pairing code:** run `USE_PAIRING=1 PAIRING_NUMBER=923001234567 npm start`
  (use your *test* number, no `+`), then enter the printed code in
  WhatsApp → Settings → Linked devices → Link with phone number.

Once it prints `✅ AXO is connected!`, send `/menu` to the bot in WhatsApp.

## Pairing website (Jawad-MD style)

Instead of the terminal, users can pair through a web page: type their
number, click **Get Pairing Code**, and enter the code in WhatsApp. The
bot then starts working with the `/` prefix.

```bash
npm install
npm run pair
# Open http://localhost:3000
```

How a user pairs:

1. Open `http://localhost:3000` and type their WhatsApp number with the
   country code, e.g. `923001234567` (no `+`, no leading `0`).
2. Click **Get Pairing Code** — the page shows a big 8-character code
   (with a Copy button).
3. On the phone: WhatsApp → Settings → Linked devices → Link a device →
   **Link with phone number instead** → enter the code.
4. The page flips to “Connected” and the terminal prints
   `✅ AXO is connected!` — send `/menu` in WhatsApp and the bot replies.

What happens after pairing: the pairing server keeps that number's
Baileys socket open and answers `/` commands with the same router as
`index.js`, so the bot is live as soon as it is linked. The login is
saved in `sessions/<number>/` (one folder per number, git-ignored).
To run the *terminal* bot on a session the website created instead, use
`SESSION_FOLDER=sessions/923001234567 npm start`.

Multi-user note: this is single-session-per-number for now. Hosting many
users needs one session folder per number and a process manager (e.g. one
pm2 instance per session) — do not share one server process across
untrusted numbers without that separation.

> ⚠️ Same warning as above: pair a **spare test number only**, never your
> main WhatsApp number — MD bots use unofficial methods and WhatsApp can
> ban numbers that use them.

## Commands included (prefix `/`)

| Command | What it does |
| --- | --- |
| `/ping` | Check the bot is alive |
| `/menu` / `/help` | List all commands, grouped by category |
| `/sticker` | Photo → sticker (send a photo with this caption, or reply to one) |
| `/tagall [message]` | Mention everyone in a group (group admins only) |
| `/admins` | List a group's admins |
| `/ai <question>` | ⚠️ Stub — explains how to wire in OpenAI/Gemini |
| `/song <name or link>` | ⚠️ Stub — explains how to add a downloader |
| `/mode public` / `/mode self` | Owner only — who can use the bot |

`/ai` and `/song` are **clearly marked stubs**: they reply saying they are
not wired up yet, and point at the code you need to change. They never fake
an answer or a download.

## Files

```text
index.js            Connect, log in (QR/pairing), reconnect, route messages
config.js           Bot name, prefix (/), owner number, mode — edit this
pair/
  pair-server.js    Pairing website server (Express, port 3000)
  public/index.html AXO MD pairing page — number in, code out
sessions/           Per-number login sessions from the pairing site
  (auto-created, git-ignored — keep private)
commands/
  index.js          The router — loads every command file automatically
  ping.js menu.js   General commands
  sticker.js        Media
  tagall.js admins.js  Group tools
  ai.js song.js     Stubs to finish later
  mode.js           Owner control
session/            Login session (auto-created, git-ignored — keep private)
```

## How to add a new command

Create `commands/<name>.js`, for example `commands/joke.js`:

```js
module.exports = {
  name: 'joke',
  aliases: [],
  category: 'Fun',
  description: 'Tell a joke',
  async run({ reply }) {
    await reply('Why did the developer go broke? He used up all his cache.');
  },
};
```

Restart the bot (`Ctrl+C`, then `npm start`). No other file needs to change
— the router picks the file up and `/menu` lists it automatically.

## Deploying

For a bot that stays online when your computer is off, deploy it on a VPS
or on Render. The full step-by-step — setup, linking, adding commands,
testing, and both deploy options — is in `../BUILD-PLAN.md`.

**Railway (bot) + Vercel (pairing site):** the phone-only, no-computer
deploy is in `../DEPLOY-GUIDE.md`. In short: Railway runs
`node pair/pair-server.js` (see `railway.json` / `Procfile`, health
check `/api/health`, sessions on a Railway Volume at `SESSIONS_DIR`),
and Vercel hosts only the static pairing page in `pair-site-vercel/`
— set its `config.js` `API_URL` to your Railway URL.

## Notes

- Baileys is pinned to `6.7.24`, the stable line. Version 7 is a release
  candidate with breaking changes; check its migration guide before
  upgrading.
- Queen Anita (by David Cyril Tech) is the inspiration: AI commands,
  downloaders, group moderation, stickers, games and anti-delete are the
  kinds of features bots in this family offer. This starter is original
  code written from scratch — it is not a copy of Queen Anita.
