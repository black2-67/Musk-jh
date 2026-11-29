// group-pfp.js — auto WhatsApp group profile picture for Azhan Jutt X Evil Angel.
//
// What it does:
//   - 6am PKT: day picture (gold). 6pm PKT: night picture (silver/blue).
//   - When someone joins or leaves the group, it rebuilds the picture
//     with the new Members count at the top and updates the group picture.
//   - The picture is generated with Sharp + SVG, so no image files are
//     needed in the repo. sharp is already a dependency of this bot.
//
// Setup:
//   - Add the bot to the group and make it an admin, or WhatsApp will
//     refuse the picture change.
//   - Set GROUP_PFP_INVITE_CODE (default below) or GROUP_PFP_JID in the
//     Railway variables. The invite code here is for the Azhan Jutt group.
//   - Times are Pakistan time (Asia/Karachi): day 06:00-18:00, night otherwise.

const sharp = require("sharp");

const GROUP_NAME = "Azhan Jutt X Evil Angel";
const OWNER_LINE = "Owner: Choudhry azhan ali JuTt";
const ADMIN_LINES = ["Evil angel, Boggyman, ziddi girl,", "dark angel, heart hacker"];
const TAGLINE = "One Team One Family";

function karachiHour() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }));
  return now.getHours();
}

function isNightNow() {
  const h = karachiHour();
  return h < 6 || h >= 18;
}

function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Build a 1024x1024 JPEG group picture with the current member count.
async function buildPfpBuffer(memberCount, night) {
  const bg1 = night ? "#050a1a" : "#0a0f1e";
  const bg2 = night ? "#0b2a4a" : "#2a1e08";
  const accent = night ? "#c0d6ff" : "#e8c15a";
  const accent2 = night ? "#7fb2ff" : "#b8860b";
  const titleColor = night ? "#eaf2ff" : "#f5d67a";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <circle cx="512" cy="512" r="470" fill="none" stroke="${accent}" stroke-width="6" opacity="0.9"/>
  <circle cx="512" cy="512" r="440" fill="none" stroke="${accent2}" stroke-width="2" opacity="0.6"/>
  <circle cx="512" cy="240" r="90" fill="${accent}" opacity="0.18"/>
  <text x="512" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="44" font-weight="bold" fill="${accent}">Members: ${memberCount}</text>
  <text x="512" y="430" text-anchor="middle" font-family="Georgia, serif" font-size="72" font-weight="bold" fill="${titleColor}">${escapeXml(GROUP_NAME)}</text>
  <line x1="212" y1="470" x2="812" y2="470" stroke="${accent}" stroke-width="2"/>
  <text x="512" y="540" text-anchor="middle" font-family="Georgia, serif" font-size="36" fill="#ffffff">${escapeXml(OWNER_LINE)}</text>
  <text x="512" y="610" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="bold" fill="${accent}">ADMINS</text>
  <text x="512" y="660" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#ffffff">${escapeXml(ADMIN_LINES[0])}</text>
  <text x="512" y="700" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#ffffff">${escapeXml(ADMIN_LINES[1])}</text>
  <rect x="262" y="760" width="500" height="80" rx="12" fill="${night ? "#0b2a4a" : "#7a0e0e"}" stroke="${accent}" stroke-width="3"/>
  <text x="512" y="815" text-anchor="middle" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#ffffff">${escapeXml(TAGLINE)}</text>
  <text x="512" y="920" text-anchor="middle" font-family="sans-serif" font-size="24" fill="${accent}">${night ? "Night" : "Day"} • Azhan Jutt X Evil Angel</text>
</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
}

async function resolveGroupJid(sock, config) {
  const cfg = config || {};
  if (cfg.groupPfpJid) return cfg.groupPfpJid;
  const code = cfg.groupPfpInviteCode || process.env.GROUP_PFP_INVITE_CODE || "JCF9r6lVgOS2vugOHjmv2B";
  const info = await sock.groupGetInviteInfo(code);
  return info.id;
}

function makeUpdater(sock, config) {
  let groupJid = null;
  let last = { count: null, night: null };
  async function update(force) {
    try {
      if (!groupJid) groupJid = await resolveGroupJid(sock, config);
      const meta = await sock.groupMetadata(groupJid);
      const count = meta.participants ? meta.participants.length : 0;
      const night = isNightNow();
      if (!force && last.count === count && last.night === night) return false;
      const buf = await buildPfpBuffer(count, night);
      await sock.updateProfilePicture(groupJid, buf);
      last = { count, night };
      console.log(`[group-pfp] Updated group picture: Members ${count}, ${night ? "night" : "day"}`);
      return true;
    } catch (e) {
      console.log("[group-pfp] Could not update group picture:", e.message);
      return false;
    }
  }
  return { update, getGroupJid: () => groupJid, setGroupJid: (j) => { groupJid = j; } };
}

// Start the auto picture: once on connect, every 5 minutes for the
// 6am / 6pm swap, and on join / leave in the target group.
function startGroupPfp(sock, config) {
  const updater = makeUpdater(sock, config);
  setTimeout(() => updater.update(true), 10000);
  setInterval(() => updater.update(false), 5 * 60 * 1000);
  sock.ev.on("group-participants.update", async ({ id }) => {
    try {
      const jid = updater.getGroupJid() || (await resolveGroupJid(sock, config));
      if (id === jid) setTimeout(() => updater.update(false), 10000);
    } catch (e) { /* resolve on next timer tick */ }
  });
  return updater;
}

module.exports = { startGroupPfp, updateGroupPfp: makeUpdater, buildPfpBuffer, isNightNow, karachiHour };
