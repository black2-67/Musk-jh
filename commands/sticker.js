// /sticker — turn a photo into a WhatsApp sticker.
// Usage: send a photo with the caption `/sticker`, or reply `/sticker`
// to a photo someone already sent.
// Needs the `sharp` package (in package.json) to convert the photo to
// WebP, the format WhatsApp stickers use. Videos are not supported yet —
// that needs ffmpeg, which is a good next step once this works.
const sharp = require('sharp');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'sticker',
  aliases: ['s'],
  category: 'Media',
  description: 'Turn a photo into a sticker (reply to a photo or send one with this caption)',
  async run({ sock, msg, chatId, reply }) {
    // The photo is either attached to this message or to the message
    // this message is replying to.
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const target = msg.message?.imageMessage ? msg : quoted?.imageMessage ? { message: quoted } : null;
    if (!target) {
      return reply('Send a photo with the caption `/sticker`, or reply `/sticker` to a photo.');
    }
    try {
      const buffer = await downloadMediaMessage(target, 'buffer', {}, {
        logger: sock.logger,
        reuploadRequest: sock.updateMediaMessage,
      });
      const webp = await sharp(buffer).resize(512, 512, { fit: 'inside' }).webp().toBuffer();
      await sock.sendMessage(chatId, { sticker: webp }, { quoted: msg });
    } catch (err) {
      console.log('Sticker failed:', err.message);
      await reply('Could not make that sticker. Try a smaller photo (JPG/PNG).');
    }
  },
};
