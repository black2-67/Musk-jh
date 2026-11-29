// /song — download a song / audio.
// Usage: /song <song name or YouTube link>
//
// ⚠️ STUB — this command does NOT download anything yet. It replies
// explaining that, so it never pretends a download happened.
// To make it real, you need a downloader library or a download API, e.g.:
//   - npm install @distube/ytdl-core, then fetch the audio stream for a
//     YouTube link and send it with sock.sendMessage(chatId, { audio: ... })
//   - or use a download API service and send the returned file URL.
// Only download audio you have the right to share, and respect the
// source site's terms — some downloaders break when YouTube changes.
module.exports = {
  name: 'song',
  aliases: ['play', 'music'],
  category: 'Downloads',
  description: 'Download a song as audio (STUB — needs a downloader library)',
  async run({ text, reply }) {
    if (!text) return reply('Tell me what to download, e.g. `/song Pasoori` or `/song <YouTube link>`.');
    return reply(
      '🎵 The download command is a stub in this starter.\n\n' +
      'To switch it on, add a downloader library (see the comment at the ' +
      'top of commands/song.js) and send the audio file with the bot. ' +
      `You asked for: "${text}"`
    );
  },
};
