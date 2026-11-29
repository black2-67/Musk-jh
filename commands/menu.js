// /menu / /help — show every command, grouped by category.
// Usage: /menu
module.exports = {
  name: 'menu',
  aliases: ['help', 'commands'],
  category: 'General',
  description: 'Show all commands grouped by category',
  async run({ reply, prefix, botName }) {
    // Loaded here (not at the top of the file) so the router has
    // finished loading all commands before we ask it for the list.
    const { loadCommands } = require('./index');
    const groups = {};
    for (const cmd of loadCommands()) {
      (groups[cmd.category || 'General'] ||= []).push(cmd);
    }
    const lines = [`🤖 *${botName}* — command menu`, ''];
    for (const [category, cmds] of Object.entries(groups)) {
      lines.push(`*${category}*`);
      for (const cmd of cmds) lines.push(`  ${prefix}${cmd.name} — ${cmd.description}`);
      lines.push('');
    }
    lines.push(`Tip: type ${prefix}menu any time to see this list.`);
    await reply(lines.join('\n'));
  },
};
