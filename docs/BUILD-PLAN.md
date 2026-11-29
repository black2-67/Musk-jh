# Build Plan — WhatsApp MD Bot like Queen Anita (AXO)

Goal: build a WhatsApp multi-device bot that can do all kinds of tasks,
modelled on Queen Anita. The starter code for this plan is in
`whatsapp-md-bot-starter/` next to this file.

> ⚠️ **Warning — read this before anything else.** MD bots use Baileys, an
> unofficial library, not WhatsApp's official API. WhatsApp can ban numbers
> that use unofficial automation, including permanently. **Test only on a
> spare number — never your main WhatsApp number.** Never share the
> `session/` folder: anyone with it can use your WhatsApp account. If a
> test number gets banned, stop, wait, and do not link your main number.

---

## Step 1 — Core feature list

Queen Anita (V3–V6, by David Cyril Tech) is a multi-device WhatsApp bot
with AI commands, downloaders, group moderation, stickers, games and
anti-delete. This list follows that shape, split into what the starter
already does, what to build next, and what to leave for later.

### ✅ Already in the starter

| Group | Commands |
| --- | --- |
| General | `/ping`, `/menu` / `/help` |
| Media / stickers | `/sticker` (photo → sticker) |
| Group admin | `/tagall` (admins only), `/admins` |
| Owner controls | `/mode public` / `/mode self` (owner only) |
| Stubs (marked, not faked) | `/ai`, `/song` |

### 🔨 Build next (one group at a time)

**Group admin**
`/kick`, `/add`, `/promote`, `/demote`, `/open` / `/close` (mute group),
`/welcome` (welcome message for new members), `/antilink` (delete group
invite links from non-admins), `/hidetag` (tag all without a visible list)

**Stickers & media**
`/toimg` (sticker → image), `/tomp3` / `/toaudio` (video → audio),
`/trim`, `/compress`, video stickers (needs ffmpeg — see Step 4)

**Downloads**
`/song` / `/play` (YouTube audio), `/ytmp4` (YouTube video),
`/tiktok`, `/ig` (Instagram reel/photo), `/fb` (Facebook video).
Each needs a downloader library or download API — see the stub comments
in `commands/song.js`. Only download media you have the right to share.

**AI & utilities**
`/ai` (real version: OpenAI or Gemini with your own API key),
`/translate`, `/wiki` (Wikipedia summary), `/weather <city>`,
`/calc`, `/shorturl`, `/qr` (make a QR code), `/ocr` (read text in a photo),
`/tts` (text → voice note)

**Fun**
`/joke`, `/quote`, `/meme`, `/truth` / `/dare`, simple games
(`/tictactoe`, `/quiz`) — build these last; they teach the router well
because they are simple.

**Owner controls**
`/setpp` (change bot profile picture), `/restart`, `/shutdown`,
`/broadcast` (message all groups — use sparingly, it looks like spam),
`/ban` / `/unban` (block a user from the bot)

### ⏳ Leave for later

Anti-delete (recover deleted messages), view-once reveal, auto status
view/saver, auto-update, multi-session support. These are powerful but
risky and fiddly — build them only after the core bot is stable, and
think about the privacy side: recovering someone's deleted message or
view-once photo without them knowing is the kind of thing that gets
numbers reported and banned.

**Rule of thumb:** finish one group, test it, then start the next. A bot
with 10 working commands beats a bot with 100 broken ones.

---

## Step 2 — Tools you need

| Tool | Why | Check it |
| --- | --- | --- |
| Node.js 18+ (20+ recommended) | Runs the bot | `node --version` |
| npm (comes with Node) | Installs Baileys and friends | `npm --version` |
| Git | Save your work, deploy later | `git --version` |
| A code editor | VS Code is the easy pick | — |
| A spare WhatsApp number | The bot's number — **not your main one** | — |

Install Node.js from <https://nodejs.org> (choose the LTS version), then
confirm it in a terminal:

```bash
node --version
npm --version
```

---

## Step 3 — Set up and connect

```bash
cd whatsapp-md-bot-starter
npm install
```

Open `config.js` and set your owner number — international format, no `+`,
no spaces, e.g. `'923001234567'`. That number is the only one that can run
owner commands like `/mode`. (You can also set it with the
`OWNER_NUMBER` environment variable instead of editing the file.)

Start the bot:

```bash
npm start
```

### Link with a QR code (default)

1. The terminal prints a QR code.
2. On the **test phone**, open WhatsApp → Settings → Linked devices →
   Link a device.
3. Scan the code. The terminal prints `✅ AXO is connected!`
4. Send `/menu` to the bot (or in any chat it is in) to check it replies.

### Link with a pairing code (no QR scan)

```bash
USE_PAIRING=1 PAIRING_NUMBER=923001234567 npm start
```

1. The terminal prints an 8-character code.
2. On the test phone: WhatsApp → Settings → Linked devices →
   Link with phone number → enter the code.
3. Same check as above: send `/menu`.

### Session handling — how staying logged in works

- Baileys saves the login in the `session/` folder (`useMultiFileAuthState`
  in `index.js`). As long as that folder exists, restarting the bot does
  **not** need a new QR scan.
- If WhatsApp logs the session out (the terminal says "Logged out"), delete
  the `session/` folder and link again from scratch.
- `session/` is in `.gitignore` — never commit it, never send it to anyone,
  never upload it to a host's public files.

### If it will not connect

- Check Node is 18+ (`node --version`). Baileys 6.7 needs it.
- Delete `session/` and try linking again — a half-finished login is the
  most common cause of a stuck connection.
- If the terminal keeps printing "Connection closed. Reconnecting..." with
  no QR code, the machine cannot reach WhatsApp Web — check the internet
  connection and any firewall/VPN, then restart the bot. The bot prints
  the QR itself (via the `connection.update` event); if no QR appears at
  all, it never got far enough to ask WhatsApp for one.
- Make sure the test phone has internet and the number is not already
  banned. If WhatsApp refuses to link the number at all, that number may
  already be flagged — use a different spare number.
- The bot reconnects by itself on a dropped connection (`index.js`,
  `connection.update` handler, with a back-off up to 30s); only a logout
  needs you to re-link.

---

## Step 3b — Pairing website (Jawad-MD style)

The terminal QR/pairing flow works, but a Jawad-MD-style website is
easier for users: they type their number, click a button, and enter the
code in WhatsApp — then the bot starts working with the `/` prefix.
The code is in `whatsapp-md-bot-starter/pair/` (`pair-server.js` +
`public/index.html`, no build step, plain HTML/CSS/JS).

### How to run it

```bash
cd whatsapp-md-bot-starter
npm install
npm run pair
# Open http://localhost:3000
```

The server runs on port 3000 (override with `PORT=4000 npm run pair`).
It serves the pairing page and two API routes:

| Route | What it does |
| --- | --- |
| `POST /api/pair` `{ phone }` | Validates/normalises the number, creates a Baileys socket with session folder `sessions/<number>/`, calls `requestPairingCode(phone)`, returns `{ code }` |
| `GET /api/status/<phone>` | `waiting`, `connected`, or `unknown` — the page polls this to show “Connected” |

### How a user pairs

1. Open the site, type their WhatsApp number with country code, e.g.
   `923001234567` (no `+`, no spaces, no leading `0` — `03001234567`
   is rejected with a message explaining to drop the `0`).
2. Click **Get Pairing Code**. The page shows a big 8-character code
   with a Copy button.
3. On the phone: WhatsApp → Settings → Linked devices → Link a device →
   **Link with phone number instead** → enter the code.
4. The page flips to “Connected”, the terminal prints
   `✅ AXO is connected!`, and the bot is live — send `/menu`.

### What happens after pairing

- The pairing server keeps that number's socket open and answers `/`
  commands with the same router as `index.js`, so the bot works
  immediately after linking — no second step.
- The login is saved in `sessions/<number>/` (one folder per number,
  git-ignored, never share it). Restarting the pairing server reconnects
  from that folder without a new code.
- If you would rather run the terminal bot on a paired session, use
  `SESSION_FOLDER=sessions/923001234567 npm start`.
- Errors are shown on the page in plain language: invalid number,
  already paired, rate-limited (wait a few minutes, do not spam the
  button), or a failed code request.
- **The `/` prefix:** every command now starts with `/`, e.g. `/ping`,
  `/menu`, `/sticker`, `/tagall`, `/admins`, `/mode`, `/ai`, `/song`.
  The prefix is a single setting in `config.js` (`prefix: '/'`) — the
  router reads it, and `/menu` lists commands with it automatically.
- Multi-user note: single-session-per-number for now. Hosting many users
  needs one session folder per number and a process manager (one pm2
  instance per session).

> ⚠️ **Ban warning (again, because it matters here most):** the pairing
> site makes linking easy, which also makes it easy to link the wrong
> number. Pair a **spare test number only — never your main WhatsApp
> number.** MD bots use unofficial methods and WhatsApp can ban numbers
> that use them.

---

## Step 4 — Adding commands

The router (`commands/index.js`) loads every `.js` file in `commands/`
automatically. Adding a command is one new file plus a restart.

**Template** — save as `commands/joke.js`:

```js
module.exports = {
  name: 'joke',
  aliases: [],               // other names for the same command
  category: 'Fun',           // where it appears in /menu
  description: 'Tell a joke',
  async run({ reply }) {
    await reply('Why did the developer go broke? He used up all his cache.');
  },
};
```

Then restart:

```bash
# Ctrl+C to stop, then:
npm start
```

`/menu` lists the new command automatically.

**What your command receives** (`ctx` in `run(ctx)`):

| Field | What it is |
| --- | --- |
| `sock` | The Baileys connection — use it to send messages, read groups |
| `msg` | The raw incoming message |
| `chatId` | The chat to reply in |
| `sender` | The sender's number (no `@...`) |
| `args` | Words after the command, as a list |
| `text` | Words after the command, as one string |
| `isGroup` | `true` in a group chat |
| `isAdmin` | `true` if the sender is a group admin |
| `isOwner` | `true` if the sender is in `ownerNumbers` |
| `groupMetadata` | Group info (members, subject) or `null` |
| `reply(text)` | Reply to the message that ran the command |
| `state` | Shared in-memory state (e.g. `state/mode`) |
| `prefix`, `botName` | From `config.js` |

**Patterns to copy from the starter:**

- *Admin-only:* check `isAdmin` first, like `commands/tagall.js`.
- *Owner-only:* check `isOwner` first, like `commands/mode.js`.
- *Media:* download with `downloadMediaMessage`, like
  `commands/sticker.js` (photo → WebP with `sharp`).
- *Group info:* use `sock.groupMetadata(chatId)`, like
  `commands/admins.js`.

**Finishing the two stubs:**

- `/ai` (`commands/ai.js`): add an API key as an environment variable
  (never in the code), install the provider's package (`openai` or
  `@google/generative-ai`), and replace the stub reply with a real call.
- `/song` (`commands/song.js`): install a downloader such as
  `@distube/ytdl-core` and send the audio with
  `sock.sendMessage(chatId, { audio: ... })`. Video stickers need
  `ffmpeg` installed on the machine as well.

---

## Step 5 — Testing

Test in this order, on the **spare number only**:

1. **Private chat:** `/ping`, `/menu`, `/sticker` (send a photo with the
   caption `/sticker`).
2. **A test group you control:** add the bot number, make it an admin,
   try `/tagall hello`, `/admins`, and a non-admin trying `/tagall`
   (it should be refused).
3. **Owner commands:** `/mode self` — nobody but the owner should get
   replies; `/mode public` to switch back.
4. **Each new command group** as you add it: one group, test, fix, next.

Keep a note of what breaks — the terminal prints errors like
`Error in /tagall: ...`, which usually tells you exactly what went wrong
(a missing admin right, a bad download, a wrong number format).

---

## Step 6 — Deploying (keeping it online)

Your computer must stay on for `npm start` to keep running. To keep the
bot online 24/7, host it somewhere. Two beginner-friendly options:

### Option A — VPS (most control, recommended for a bot)

1. Rent a small VPS (e.g. Hetzner, DigitalOcean, Contabo — the cheapest
   tier is enough for a starter bot).
2. On the server: install Node.js 20, Git, and `ffmpeg` if you want video
   stickers (`sudo apt install ffmpeg` on Ubuntu).
3. Copy the project up (`git clone` your repo, or `scp` the folder —
   **without** `session/` and `node_modules/`).
4. On the server:
   ```bash
   npm install
   npm start
   ```
   Link with the pairing code (a server has no screen for a QR code):
   `USE_PAIRING=1 PAIRING_NUMBER=923001234567 npm start`.
   To host the pairing website on the VPS instead, run
   `npm run pair` (port 3000) behind a reverse proxy, and open port 3000
   only for the site — the same spare-number-only warning applies.
5. Keep it running after you log out with `pm2`:
   ```bash
   npm install -g pm2
   pm2 start index.js --name axo-bot
   pm2 save
   pm2 startup   # follow the command it prints
   ```
   Useful commands: `pm2 logs axo-bot`, `pm2 restart axo-bot`.

### Option B — Render (no server to manage)

1. Push the project to a GitHub repo (check `session/` is ignored — run
   `git status` and make sure it is not listed).
2. On <https://render.com> → New → Background Worker → connect the repo.
3. Build command: `npm install`. Start command: `node index.js`.
4. Add environment variables: `USE_PAIRING=1`,
   `PAIRING_NUMBER=<test number>`, `OWNER_NUMBER=<your number>`.
5. Deploy, read the pairing code from the logs, link the number in
   WhatsApp, and check `/menu` replies.
6. Note: Render's free tier sleeps and restarts workers, which can drop
   the connection — a VPS stays up more reliably for a bot. Either way,
   the session in `session/` must persist between restarts, so use a
   host with a persistent disk (Render's free tier does not guarantee
   one; a VPS does).

### After deploying

- Send `/ping` and `/menu` from another phone to confirm it works.
- Watch the logs for a day before telling anyone the bot number.
- Add one feature group at a time, redeploy, and re-test — do not deploy
  ten new commands at once.

---

## Checklist

- [ ] Node.js 18+ installed
- [ ] `npm install` runs clean in `whatsapp-md-bot-starter/`
- [ ] Owner number set in `config.js`
- [ ] Bot linked with a **spare** number (QR or pairing code)
- [ ] Pairing website works: `npm run pair`, number in, code out, `/menu` replies
- [ ] `/ping` and `/menu` reply
- [ ] `/sticker` works on a photo
- [ ] `/tagall` works in a test group, and is refused for non-admins
- [ ] First new command added and listed in `/menu`
- [ ] Deployed (VPS or Render) and still replying after a restart
