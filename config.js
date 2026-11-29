// config.js — all the settings you will actually change live here.
// Nothing secret belongs in this file. Your login session is stored
// separately in the `session/` folder (see .gitignore — never share it).

module.exports = {
  // The name the bot uses when it introduces itself in /menu / /ping.
  botName: 'AXO',

  // The character that starts every command, e.g. `/ping`, `/menu`.
  prefix: '/',

  // Owner number(s) in international format WITHOUT the "+" and WITHOUT
  // spaces, e.g. '923001234567'. Owner-only commands (like /mode) only
  // work for these numbers. Leave the placeholder until you set your own.
  // You can also set it with the OWNER_NUMBER environment variable.
  ownerNumbers: process.env.OWNER_NUMBER ? [process.env.OWNER_NUMBER] : ['923000000000'],

  // 'public' = anyone can use the bot. 'self' = only the owner can use it.
  // Change it live with `/mode self` / `/mode public` (owner only).
  mode: 'public',

  // Folder where Baileys saves the login session (created automatically).
  // Override with SESSION_FOLDER, e.g. SESSION_FOLDER=sessions/923001234567
  // to run the main bot on a session created by the pairing website.
  sessionFolder: process.env.SESSION_FOLDER || 'session',

  // Pairing-code login: set USE_PAIRING=1 and PAIRING_NUMBER=<your test
  // number, no +> to link by code instead of scanning a QR code.
  usePairing: process.env.USE_PAIRING === '1',
  pairingNumber: process.env.PAIRING_NUMBER || '',

  // Auto group profile picture (group-pfp.js): day 6am, night 6pm PKT,
  // Members count updates on join/leave. The bot must be an admin in
  // the group. Set GROUP_PFP_JID in Railway to skip the invite lookup,
  // e.g. GROUP_PFP_JID=120363123456789012@g.us
  groupPfpInviteCode: process.env.GROUP_PFP_INVITE_CODE || 'JCF9r6lVgOS2vugOHjmv2B',
  groupPfpJid: process.env.GROUP_PFP_JID || '',
};
