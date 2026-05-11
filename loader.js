// This loader is called from index.js
// It handles both single command exports and array exports

const fs = require('fs');
const path = require('path');

function loadCommands(dir, collection) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { loadCommands(full, collection); continue; }
    if (!entry.name.endsWith('.js')) continue;
    const exported = require(full);
    // Handle array of commands
    if (Array.isArray(exported)) {
      for (const cmd of exported) {
        if (cmd.name) collection.set(cmd.name, cmd);
        if (cmd.aliases) cmd.aliases.forEach(a => collection.set(a, cmd));
      }
    } else if (exported.name) {
      collection.set(exported.name, exported);
      if (exported.aliases) exported.aliases.forEach(a => collection.set(a, exported));
    }
  }
}

module.exports = loadCommands;
