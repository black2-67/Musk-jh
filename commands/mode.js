// /mode — switch the bot between public and self mode.
// Usage: /mode public  |  /mode self
// Owner only. The owner list is set in config.js (ownerNumbers).
//   public — anyone can use the bot (the default)
//   self   — only the owner can use it; everyone else is ignored
// The setting lives in memory (state.mode), so it resets to config.js
// when the bot restarts. That is fine for a starter.
module.exports = {
  name: 'mode',
  aliases: [],
  category: 'Owner',
  description: 'Switch public / self mode (owner only)',
  async run({ args, state, reply, isOwner }) {
    if (!isOwner) return reply('Only the bot owner can change the mode.');
    const next = (args[0] || '').toLowerCase();
    if (next !== 'public' && next !== 'self') {
      return reply(`Current mode: *${state.mode}*.\nUse \`/mode public\` or \`/mode self\`.`);
    }
    state.mode = next;
    await reply(`Mode set to *${next}*.` + (next === 'self' ? ' Only you can use the bot now.' : ' Anyone can use the bot now.'));
  },
};
