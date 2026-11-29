// /admins — list the admins of this group.
// Usage: /admins
// Group only. This is the "admin check" half of the group tools: it shows
// who can run admin-only commands like /tagall.
module.exports = {
  name: 'admins',
  aliases: ['adminlist'],
  category: 'Group',
  description: 'List the admins of this group',
  async run({ sock, msg, chatId, isGroup, groupMetadata }) {
    if (!isGroup) return sock.sendMessage(chatId, { text: 'This command only works in a group.' }, { quoted: msg });

    const admins = (groupMetadata?.participants || []).filter(
      (p) => p.admin === 'admin' || p.admin === 'superadmin'
    );
    if (!admins.length) return sock.sendMessage(chatId, { text: 'This group has no admins.' }, { quoted: msg });

    const lines = ['👑 *Group admins*', ''];
    admins.forEach((p, i) => lines.push(`${i + 1}. @${p.id.split('@')[0]}`));
    await sock.sendMessage(
      chatId,
      { text: lines.join('\n'), mentions: admins.map((p) => p.id) },
      { quoted: msg }
    );
  },
};
