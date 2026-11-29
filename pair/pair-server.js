// pair/pair-server.js — AXO pairing website (Jawad-MD style).
//
// HOW IT WORKS
//   1. Run:  npm install && npm run pair
//   2. Open: http://localhost:3000
//   3. The user types their WhatsApp number (with country code, no +)
//      and clicks "Get Pairing Code".
//   4. The server creates a Baileys socket with a per-number session
//      folder (sessions/<number>/) and asks WhatsApp for an 8-character
//      pairing code, which the page shows.
//   5. The user enters the code in WhatsApp > Settings > Linked devices
//      > Link a device > Link with phone number instead.
//   6. Once linked, this server IS the bot for that number: it keeps the
//      socket open and answers / commands with the same router as
//      index.js, so the bot starts working with the / prefix right away.
//
// DEPLOYED (Railway + Vercel) — read DEPLOY-GUIDE.md:
//   This same file is the persistent process on Railway:
//   `node pair/pair-server.js` (see railway.json / Procfile).
//   Railway sets PORT automatically — do not hard-code 3000.
//   The pairing page can also be hosted on Vercel (static only, see
//   pair-site-vercel/); it calls this server's /api/* routes, so set
//   FRONTEND_URL on Railway to your Vercel URL for CORS, or leave it
//   unset to allow any origin (fine for a test bot, not for production).
//   Sessions live under SESSIONS_DIR (default sessions/). On Railway the
//   filesystem is ephemeral on redeploy, so mount a Railway Volume at
//   that folder or you will have to re-pair after every redeploy —
//   exact steps are in DEPLOY-GUIDE.md.
//
// SAFETY — read this first:
//   This uses Baileys, an unofficial library. WhatsApp can ban numbers
//   that use unofficial automation. ONLY pair a spare test number, never
//   your main WhatsApp number. Each number gets its own session folder
//   under sessions/ — never share those folders, and never commit them
//   (they are git-ignored). One session folder per number: hosting many
//   users needs one process (or pm2 instance) per session — see README.

const express = require('express');
const path = require('path');
const pino = require('pino');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
} = require('@whiskeysockets/baileys');

const config = require('../config');
const { loadCommands, findCommand } = require('../commands');

// Railway sets PORT automatically. Locally it defaults to 3000.
// OWNER_NUMBER is read in config.js (process.env.OWNER_NUMBER).
// SESSIONS_DIR lets Railway mount a persistent Volume at the sessions
// folder, e.g. SESSIONS_DIR=/app/sessions — see DEPLOY-GUIDE.md.
const PORT = process.env.PORT || 3000;
const SESSIONS_DIR = process.env.SESSIONS_DIR || path.join(__dirname, '..', 'sessions');
const FRONTEND_URL = process.env.FRONTEND_URL || '';
const app = express();
app.use(express.json());
// CORS for the Vercel-hosted pairing page. If FRONTEND_URL is set
// (your Vercel URL), only that origin is allowed; otherwise any
// origin is allowed so local testing keeps working.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', FRONTEND_URL || '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

// Health check for Railway (railway.json healthcheckPath: /api/health).
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, bot: config.botName, prefix: config.prefix, sessions: sessions.size });
});

// One live session per number, kept in memory while the server runs.
// { phone: { sock, status: 'waiting' | 'connected', code, createdAt } }
const sessions = new Map();

// Shared bot state (same idea as index.js — resets on restart).
const state = { mode: config.mode };

// ---- Number validation / normalisation ----
// Accepts: 923001234567, +92 300 1234567, 92-300-1234567
// Rejects: a leading 0 (e.g. 03001234567) — the 0 is the trunk prefix,
// not part of the international number. The user must drop it and
// include the country code instead, e.g. 92 for Pakistan.
function normalizePhone(raw) {
  if (raw === undefined || raw === null) {
    return { ok: false, error: 'Enter your WhatsApp number, with country code.' };
  }
  const cleaned = String(raw).replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(cleaned)) {
    return { ok: false, error: 'Use digits only, e.g. 923001234567 (no + or letters).' };
  }
  if (cleaned.startsWith('0')) {
    return {
      ok: false,
      error: 'Remove the leading 0 and include your country code, e.g. 923001234567 instead of 03001234567.',
    };
  }
  if (cleaned.length < 10 || cleaned.length > 15) {
    return { ok: false, error: 'That number looks too short or too long. Use the full international number, e.g. 923001234567.' };
  }
  return { ok: true, phone: cleaned };
}

function jidToNumber(jid) {
  return (jid || '').split('@')[0].split(':')[0];
}

function getText(msg) {
  const m = msg.message || {};
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  );
}

// ---- / command handling (same router as index.js) ----
function attachMessageHandler(sock) {
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe || msg.key.remoteJid === 'status@broadcast') return;

    const text = getText(msg).trim();
    if (!text.startsWith(config.prefix)) return;

    const [rawName, ...args] = text.slice(config.prefix.length).trim().split(/\s+/);
    const command = findCommand((rawName || '').toLowerCase());
    if (!command) return;

    const chatId = msg.key.remoteJid;
    const sender = jidToNumber(msg.key.participant || msg.key.remoteJid);
    const isGroup = chatId.endsWith('@g.us');
    const isOwner = config.ownerNumbers.includes(sender);
    if (state.mode === 'self' && !isOwner) return;

    const reply = (message) => sock.sendMessage(chatId, { text: message }, { quoted: msg });

    let isAdmin = false;
    let groupMetadata = null;
    if (isGroup) {
      try {
        groupMetadata = await sock.groupMetadata(chatId);
        const me = groupMetadata.participants.find((p) => jidToNumber(p.id) === sender);
        isAdmin = me?.admin === 'admin' || me?.admin === 'superadmin';
      } catch (e) {
        console.log('Could not read group info:', e.message);
      }
    }

    try {
      await command.run({
        sock, msg, chatId, sender, args,
        text: args.join(' '),
        isGroup, isAdmin, isOwner, groupMetadata,
        reply, state, prefix: config.prefix, botName: config.botName,
      });
    } catch (err) {
      console.log(`Error in ${config.prefix}${command.name}:`, err.message);
      await reply('Something went wrong running that command. Try again.').catch(() => {});
    }
  });
}

async function createSession(phone) {
  const sessionFolder = path.join(SESSIONS_DIR, phone);
  const { state: authState, saveCreds } = await useMultiFileAuthState(sessionFolder);

  // Already linked earlier (session folder exists and is registered).
  if (authState.creds.registered) {
    return { alreadyPaired: true };
  }

  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({
    version,
    auth: authState,
    logger: pino({ level: 'silent' }),
    browser: Browsers.ubuntu('AXO'),
  });
  sock.ev.on('creds.update', saveCreds);
  attachMessageHandler(sock);

  const entry = { sock, status: 'waiting', code: null, createdAt: Date.now() };
  sessions.set(phone, entry);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') {
      entry.status = 'connected';
      console.log(`✅ ${config.botName} is connected for ${phone}! Send ${config.prefix}menu in WhatsApp — the / commands are live.`);
    }
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        console.log(`Session for ${phone} was logged out. Delete sessions/${phone}/ and pair again.`);
        sessions.delete(phone);
      } else {
        console.log(`Connection for ${phone} closed (${lastDisconnect?.error?.message || 'no detail'}). The pairing code above may still work — if not, request a new one.`);
      }
    }
  });

  return { sock, entry };
}

// ---- API ----

// POST /api/pair { phone } -> { code } | { error, ... }
app.post('/api/pair', async (req, res) => {
  const { ok, phone, error } = normalizePhone(req.body && req.body.phone);
  if (!ok) return res.status(400).json({ error });

  // Already pairing / paired in this server run: reuse the code.
  const existing = sessions.get(phone);
  if (existing) {
    if (existing.status === 'connected') {
      return res.json({ status: 'already-paired', message: 'This number is already paired and connected. Send /menu in WhatsApp.' });
    }
    if (existing.code) return res.json({ code: existing.code, status: 'waiting' });
  }

  try {
    const result = await createSession(phone);
    if (result.alreadyPaired) {
      return res.json({ status: 'already-paired', message: 'This number is already paired (session saved). Restart the pairing server and it will reconnect — or delete sessions/' + phone + '/ to pair fresh.' });
    }

    // Ask WhatsApp for the pairing code. It must be entered on the
    // phone within a few minutes — codes expire, request a new one if so.
    const code = await result.sock.requestPairingCode(phone);
    result.entry.code = code;
    console.log(`Pairing code for ${phone}: ${code}`);
    return res.json({ code, status: 'waiting' });
  } catch (err) {
    sessions.delete(phone);
    const msg = String((err && err.message) || err);
    console.log(`Pairing failed for ${phone}:`, msg);
    if (/429|rate|too many|temporarily/i.test(msg)) {
      return res.status(429).json({ error: 'WhatsApp rate-limited this number. Wait a few minutes, then try again — do not spam the button.' });
    }
    if (/not registered|invalid|bad|401|403/i.test(msg)) {
      return res.status(400).json({ error: 'WhatsApp rejected that number. Check the country code and that the number has WhatsApp installed.' });
    }
    return res.status(500).json({ error: 'Could not get a pairing code right now. Check the server logs and try again.' });
  }
});

// GET /api/status/<phone> -> { status: 'waiting' | 'connected' | 'unknown' }
// The page polls this after showing a code, so it can say "Connected".
app.get('/api/status/:phone', (req, res) => {
  const entry = sessions.get(req.params.phone);
  res.json({ status: entry ? entry.status : 'unknown' });
});

app.get('/api/commands', (_req, res) => {
  res.json({
    prefix: config.prefix,
    commands: loadCommands().map((c) => ({ name: c.name, category: c.category, description: c.description })),
  });
});

app.listen(PORT, () => {
  console.log(`🤖 ${config.botName} pairing site running on port ${PORT}`);
  console.log(`   Sessions folder: ${SESSIONS_DIR}`);
  console.log(`   Commands use the "${config.prefix}" prefix — try ${config.prefix}menu once a number is paired.`);
  console.log('   Pair a SPARE test number only — never your main WhatsApp number.');
});
