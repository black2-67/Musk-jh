// /ping — check the bot is alive and how fast it replies.
// Usage: /ping
module.exports = {
  name: 'ping',
  aliases: ['p'],
  category: 'General',
  description: 'Check if the bot is alive and how fast it replies',
  async run({ reply, botName }) {
    const start = Date.now();
    await reply(`🏓 Pong! ${botName} is alive.`);
    // The reply above already went out; this is the round-trip time.
    const ms = Date.now() - start;
    await reply(`Reply took about ${ms} ms.`);
  },
};
