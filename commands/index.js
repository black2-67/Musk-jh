// commands/index.js — the command router.
//
// HOW IT WORKS
// Every file in this folder (except this one) is one command. Each file
// exports an object like:
//   { name: 'ping', aliases: ['p'], category: 'General',
//     description: 'Check if the bot is alive', run: async (ctx) => {...} }
//
// The router loads them all at startup, so adding a new command is just
// adding a new file — no other file needs to change. See BUILD-PLAN.md
// ("How to add a new command") for a copy-paste template.
//
// The `ctx` object every command receives:
//   sock, msg, chatId, sender, args, text, isGroup, isAdmin, isOwner,
//   groupMetadata, reply(text), state, prefix, botName

const fs = require('fs');
const path = require('path');

let loaded = null;

function loadCommands() {
  if (loaded) return loaded;
  loaded = [];
  for (const file of fs.readdirSync(__dirname)) {
    if (!file.endsWith('.js') || file === 'index.js') continue;
    const command = require(path.join(__dirname, file));
    if (!command.name || typeof command.run !== 'function') {
      console.log(`Skipping ${file}: it needs a "name" and a "run" function.`);
      continue;
    }
    loaded.push(command);
  }
  return loaded;
}

function findCommand(name) {
  return loadCommands().find(
    (c) => c.name === name || (c.aliases || []).includes(name)
  );
}

module.exports = { loadCommands, findCommand };
