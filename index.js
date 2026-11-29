// index.js — AXO starter bot: connect to WhatsApp with Baileys.
//
// HOW TO RUN (full steps are in BUILD-PLAN.md next to this folder):
//   1. npm install
//   2. Edit config.js — set your owner number.
//   3. npm start
//   4. Scan the QR code in this terminal with WhatsApp > Linked devices,
//      OR set USE_PAIRING=1 and PAIRING_NUMBER=<test number> for a code.
//
// SAFETY — read this first:
//   This bot uses Baileys, an unofficial library. WhatsApp can ban numbers
//   that use unofficial automation. ONLY test with a spare number, never
//   your main WhatsApp number, and never share the `session/` folder.

const pino = require('pino');
const qrcode = require('qrcode-terminal');
const readline = require('readline');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
} = require('@whiskeysockets/baileys');

const config = require('./config');
const { loadCommands, findCommand } = require('./commands');
const { startGroupPfp } = require('./group-pfp');

// In-memory state shared with commands (resets on restart — that is fine
// for a starter; a database comes later, once you need saved settings).
const state = { mode: config.mode };

// Counts failed connection attempts so reconnects back off instead of
// hammering WhatsApp. Reset when a connection succeeds.
let reconnectAttempts = 0;
let groupPfpStarted = false;

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => { rl/close(); resolve(answer); }));
}

// Pull the text out of a message, whatever type it is.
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

// Turn a WhatsApp ID like '92300...@s.whatsapp.net' into '92300...'.
function jidToNumber(jid) {
  return (jid || '').split('@')[0].split(':')[0];
}

async function startBot() {
  const { state: authState, saveCreds } = await useMultiFileAuthState(config.sessionFolder);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: authState,
    logger: pino({ level: 'silent' }), // set to 'info' if you need debug logs
    browser: Browsers.ubuntu('AXO'), // the name shown under Linked devices
  });

  // Save the session every time Baileys updates it, so you stay logged in.
  sock.ev.on('creds.update', saveCreds);

  // ---- Linking with a pairing code (alternative to the QR code) ----
  if (config.usePairing && !sock.authState.creds.registered) {
    const number = config.pairingNumber || (await ask('Enter your TEST WhatsApp number (no +), e.g. 923001234567: '));
    const code = await sock.requestPairingCode(number/trim());
    console.log('\nYour pairing code is:', code);
    console.log('In WhatsApp go to Settings > Linked devices > Link with phone number, and enter it.\n');
  }

  // ---- Connection status + reconnect logic ----
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    // Baileys hands us the QR code here (printQRInTerminal is deprecated
    // in 6.7, so we print it ourselves). Scan it quickly — it expires,
    // and a fresh one is issued when the bot reconnects.
    if (qr && !config.usePairing) {
      console.log('\nScan this QR code with WhatsApp > Linked devices > Link a device:\n');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'connecting') console.log('Connecting to WhatsApp...');
    if (connection === 'open') {
      reconnectAttempts = 0;
      console.log(`✅ ${config.botName} is connected! Send ${config.prefix}menu in WhatsApp to try it.`);
      // Auto group picture: day 6am / night 6pm PKT, Members count on join/leave.
      if (!groupPfpStarted) {
        groupPfpStarted = true;
        try { startGroupPfp(sock, config); } catch (e) { console.log('[group-pfp] Could not start:', e.message); }
      }
    }
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      const detail = lastDisconnect?.error?.message ? ` (${lastDisconnect.error.message})` : '';
      console.log('Connection closed.' + detail, loggedOut ? 'Logged out — delete the session/ folder and link again.' : '');
      // Reconnect automatically unless WhatsApp logged the session out,
      // waiting a little longer after each failure (max 30s).
      if (!loggedOut) {
        reconnectAttempts += 1;
        const delay = Math.min(3000 * reconnectAttempts, 30000);
        console.log(`Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts})...`);
        setTimeout(startBot, delay);
      }
    }
  });

  const commands = loadCommands();
  console.log(`Loaded ${commands.length} commands.`);

  // ---- Incoming messages: find the command and run it ----
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    // Ignore our own messages, status broadcasts, and messages with no text.
    if (!msg.message || msg.key.fromMe || msg.key.remoteJid === 'status@broadcast') return;

    const text = getText(msg)/trim();
    if (!text.startsWith(config.prefix)) return;

    const [rawName, ...args] = text.slice(config.prefix.length)/trim().split(/\s+/);
    const command = findCommand((rawName || '').toLowerCase());
    if (!command) return; // unknown command: stay quiet (menu lists the real ones)

    const chatId = msg.key.remoteJid;
    const sender = jidToNumber(msg.key.participant || msg.key.remoteJid);
    const isGroup = chatId.endsWith('@g.us');
    const isOwner = config.ownerNumbers.includes(sender);

    // In 'self' mode only the owner may use the bot.
    if (state.mode === 'self' && !isOwner) return;

    const reply = (message) => sock.sendMessage(chatId, { text: message }, { quoted: msg });

    // Work out whether the sender is a group admin (used by /tagall etc.).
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

startBot().catch((err) => {
  console.error('Failed to start the bot:', err.message);
  process.exit(1);
});
