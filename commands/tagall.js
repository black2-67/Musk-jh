// /tagall — mention every member of the group.
// Usage: /tagall [optional message]
// Group only, and only group admins can use it — the bot checks this
// before mentioning anyone, so regular members cannot spam the group.
module.exports = {
  name: 'tagall',
  aliases: ['tag'],
  category: 'Group',
  description: 'Mention all group members (group admins only)',
  async run({ sock, msg, chatId, isGroup, isAdmin, text, groupMetadata }) {
    if (!isGroup) return sock.sendMessage(chatId, { text: 'This command only works in a group.' }, { quoted: msg });
    if (!isAdmin) return sock.sendMessage(chatId, { text: 'Only a group admin can use /tagall.' }, { quoted: msg });

    const members = groupMetadata?.participants || [];
    const mentions = members.map((p) => p.id);
    const message = text ? `\n${text}` : '';
    await sock.sendMessage(
      chatId,
      { text: `📣 Attention everyone!${message}`, mentions },
      { quoted: msg }
    );
  },
};
