const { Client, GatewayIntentBits, Collection, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Ensure data directory exists before anything else
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildPresences,
  ],
});

client.commands = new Collection();
client.cooldowns = new Collection();

// Data helpers
function loadJSON(file) {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) { fs.writeFileSync(p, '{}'); return {}; }
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; }
}
function saveJSON(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

client.db = {
  config: loadJSON('config.json'),
  cases: loadJSON('cases.json'),
  warns: loadJSON('warns.json'),
  notes: loadJSON('notes.json'),
  levels: loadJSON('levels.json'),
  antinuke: loadJSON('antinuke.json'),
  antiraid: loadJSON('antiraid.json'),
  filters: loadJSON('filters.json'),
  reactionroles: loadJSON('reactionroles.json'),
  triggers: loadJSON('triggers.json'),
  voicemaster: loadJSON('voicemaster.json'),
  tempvoice: loadJSON('tempvoice.json'),
};

client.save = (key) => saveJSON(`${key}.json`, client.db[key]);

client.getPrefix = (guildId) => client.db.config[guildId]?.prefix || ',';

client.getCaseId = (guildId) => {
  if (!client.db.cases[guildId]) client.db.cases[guildId] = { next: 1, list: [] };
  return client.db.cases[guildId].next;
};

client.addCase = (guildId, data) => {
  if (!client.db.cases[guildId]) client.db.cases[guildId] = { next: 1, list: [] };
  const id = client.db.cases[guildId].next++;
  client.db.cases[guildId].list.push({ id, ...data, timestamp: Date.now() });
  client.save('cases');
  return id;
};

// Load all commands (handles single and array exports)
const loadCommands = require('./loader');
loadCommands(path.join(__dirname, 'commands'), client.commands);

// Anti-spam tracking
const spamTracker = new Map();
// Antinuke action tracking
const nukeTracker = new Map();

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const guildId = message.guild.id;
  const prefix = client.getPrefix(guildId);

  // Auto filter
  const filters = client.db.filters[guildId]?.words || [];
  if (filters.length && filters.some(w => message.content.toLowerCase().includes(w.toLowerCase()))) {
    await message.delete().catch(() => {});
    return message.channel.send(`${message.author}, that word is filtered.`).then(m => setTimeout(() => m.delete().catch(() => {}), 4000));
  }

  // Antispam
  const antispam = client.db.config[guildId]?.antispam;
  if (antispam) {
    const key = `${guildId}-${message.author.id}`;
    const now = Date.now();
    if (!spamTracker.has(key)) spamTracker.set(key, []);
    const timestamps = spamTracker.get(key).filter(t => now - t < 5000);
    timestamps.push(now);
    spamTracker.set(key, timestamps);
    if (timestamps.length >= 6) {
      await message.member.timeout(60000, 'Auto: spam detected').catch(() => {});
      await message.channel.send(`${message.author} has been timed out for spamming.`).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
      spamTracker.set(key, []);
    }
  }

  // Mention spam
  const mentionspam = client.db.config[guildId]?.mentionspam;
  if (mentionspam && message.mentions.users.size >= 5) {
    await message.delete().catch(() => {});
    await message.member.timeout(300000, 'Auto: mention spam').catch(() => {});
    return message.channel.send(`${message.author} timed out for mention spam.`).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
  }

  // Reaction triggers
  const triggers = client.db.triggers[guildId] || [];
  for (const t of triggers) {
    if (message.content.toLowerCase().includes(t.trigger.toLowerCase())) {
      await message.react(t.emoji).catch(() => {});
    }
  }

  // XP
  const lvlData = client.db.levels[guildId] || {};
  if (!lvlData[message.author.id]) lvlData[message.author.id] = { xp: 0, level: 0 };
  const userData = lvlData[message.author.id];
  userData.xp += Math.floor(Math.random() * 10) + 5;
  const xpNeeded = userData.level * 100 + 100;
  if (userData.xp >= xpNeeded) {
    userData.level++;
    userData.xp = 0;
    const lvlChannel = client.db.config[guildId]?.levelChannel;
    const ch = lvlChannel ? message.guild.channels.cache.get(lvlChannel) : message.channel;
    if (ch) ch.send(`${message.author} reached level **${userData.level}**!`).then(m => setTimeout(() => m.delete().catch(() => {}), 10000));
    // Level rewards
    const rewards = client.db.config[guildId]?.levelRewards || [];
    const reward = rewards.find(r => r.level === userData.level);
    if (reward) {
      const role = message.guild.roles.cache.get(reward.roleId);
      if (role) await message.member.roles.add(role).catch(() => {});
    }
  }
  client.db.levels[guildId] = lvlData;
  client.save('levels');

  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();
  const command = client.commands.get(commandName);
  if (!command) return;

  try {
    await command.execute(message, args, client);
  } catch (err) {
    console.error(`[CMD ERROR] ${commandName}:`, err);
    message.reply(`An error occurred: \`${err.message}\``).catch(() => {});
  }
});

// VoiceMaster
client.on('voiceStateUpdate', async (oldState, newState) => {
  const guildId = newState.guild.id;
  const vm = client.db.voicemaster[guildId];
  if (!vm) return;

  // User joins creator channel
  if (newState.channelId === vm.creatorChannelId && newState.member) {
    const guild = newState.guild;
    const member = newState.member;
    const category = guild.channels.cache.get(vm.categoryId);
    const ch = await guild.channels.create({
      name: `${member.displayName}'s channel`,
      type: 2,
      parent: category || null,
      permissionOverwrites: [
        { id: member.id, allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers] }
      ],
    }).catch(() => null);
    if (ch) {
      await member.voice.setChannel(ch).catch(() => {});
      if (!client.db.tempvoice[guildId]) client.db.tempvoice[guildId] = {};
      client.db.tempvoice[guildId][ch.id] = member.id;
      client.save('tempvoice');
    }
  }

  // Delete empty temp channels
  if (oldState.channel) {
    const tv = client.db.tempvoice[guildId];
    if (tv && tv[oldState.channelId] && oldState.channel.members.size === 0) {
      await oldState.channel.delete().catch(() => {});
      delete client.db.tempvoice[guildId][oldState.channelId];
      client.save('tempvoice');
    }
  }
});

// Reaction roles
client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => {});
  const guildId = reaction.message.guild?.id;
  if (!guildId) return;
  const rr = client.db.reactionroles[guildId] || [];
  const entry = rr.find(r => r.messageId === reaction.message.id && r.emoji === reaction.emoji.toString());
  if (!entry) return;
  const guild = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;
  const role = guild.roles.cache.get(entry.roleId);
  if (role) await member.roles.add(role).catch(() => {});
});

client.on('messageReactionRemove', async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => {});
  const guildId = reaction.message.guild?.id;
  if (!guildId) return;
  const rr = client.db.reactionroles[guildId] || [];
  const entry = rr.find(r => r.messageId === reaction.message.id && r.emoji === reaction.emoji.toString());
  if (!entry) return;
  const guild = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;
  const role = guild.roles.cache.get(entry.roleId);
  if (role) await member.roles.remove(role).catch(() => {});
});

// Welcome / goodbye / boost
client.on('guildMemberAdd', async (member) => {
  const guildId = member.guild.id;
  const cfg = client.db.config[guildId];

  // Antiraid: avatar check
  const ar = client.db.antiraid[guildId];
  if (ar?.avatar?.enabled && !member.user.avatar) {
    const action = ar.avatar.action || 'kick';
    if (action === 'ban') await member.ban({ reason: 'Antiraid: no avatar' }).catch(() => {});
    else await member.kick('Antiraid: no avatar').catch(() => {});
    return;
  }
  // Antiraid: account age
  if (ar?.age?.enabled) {
    const ageDays = (Date.now() - member.user.createdTimestamp) / 86400000;
    if (ageDays < (ar.age.threshold || 7)) {
      const action = ar.age.action || 'kick';
      if (action === 'ban') await member.ban({ reason: 'Antiraid: account too new' }).catch(() => {});
      else await member.kick('Antiraid: account too new').catch(() => {});
      return;
    }
  }
  // Antiraid: mass join
  if (ar?.massjoin?.enabled) {
    const key = `massjoin-${guildId}`;
    const now = Date.now();
    if (!client._joinTracker) client._joinTracker = new Map();
    const joins = (client._joinTracker.get(key) || []).filter(t => now - t < 10000);
    joins.push(now);
    client._joinTracker.set(key, joins);
    if (joins.length >= (ar.massjoin.threshold || 5)) {
      if (ar.massjoin.lock) {
        member.guild.channels.cache.filter(c => c.isTextBased()).forEach(c => {
          c.permissionOverwrites.edit(member.guild.roles.everyone, { SendMessages: false }).catch(() => {});
        });
      }
      if (ar.massjoin.punish) {
        const action = ar.massjoin.action || 'kick';
        if (action === 'ban') await member.ban({ reason: 'Antiraid: mass join' }).catch(() => {});
        else await member.kick('Antiraid: mass join').catch(() => {});
      }
    }
  }

  // Auto role
  if (cfg?.autoRole) {
    const role = member.guild.roles.cache.get(cfg.autoRole);
    if (role) await member.roles.add(role).catch(() => {});
  }

  // Welcome message
  if (cfg?.welcome?.channelId) {
    const ch = member.guild.channels.cache.get(cfg.welcome.channelId);
    if (ch) {
      const msg = (cfg.welcome.message || 'Welcome {user} to **{server}**!')
        .replace('{user}', member.toString())
        .replace('{server}', member.guild.name)
        .replace('{membercount}', member.guild.memberCount);
      ch.send(msg).catch(() => {});
    }
  }
});

client.on('guildMemberRemove', async (member) => {
  const guildId = member.guild.id;
  const cfg = client.db.config[guildId];
  if (cfg?.goodbye?.channelId) {
    const ch = member.guild.channels.cache.get(cfg.goodbye.channelId);
    if (ch) {
      const msg = (cfg.goodbye.message || '**{tag}** has left the server.')
        .replace('{user}', member.toString())
        .replace('{tag}', member.user.tag)
        .replace('{server}', member.guild.name)
        .replace('{membercount}', member.guild.memberCount);
      ch.send(msg).catch(() => {});
    }
  }
});

// Snipe cache
client.on('messageDelete', async (message) => {
  if (!message.author || message.author.bot) return;
  if (!client._snipeCache) client._snipeCache = new Map();
  client._snipeCache.set(message.channel.id, {
    content: message.content,
    author: message.author.tag,
    avatar: message.author.displayAvatarURL(),
    timestamp: Date.now(),
  });
});

// Logging
client.on('messageDelete', async (message) => {
  if (!message.guild || message.author?.bot) return;
  const logCh = client.db.config[message.guild.id]?.logs?.messageDelete;
  if (!logCh) return;
  const ch = message.guild.channels.cache.get(logCh);
  if (!ch) return;
  const { EmbedBuilder } = require('discord.js');
  ch.send({ embeds: [new EmbedBuilder().setColor(0x808080)
    .setTitle('Message Deleted')
    .addFields(
      { name: 'Author', value: message.author?.tag || 'Unknown', inline: true },
      { name: 'Channel', value: `<#${message.channel.id}>`, inline: true },
      { name: 'Content', value: message.content?.slice(0, 1024) || 'No content' },
    ).setTimestamp()] }).catch(() => {});
});

client.on('messageUpdate', async (oldMsg, newMsg) => {
  if (!oldMsg.guild || oldMsg.author?.bot || oldMsg.content === newMsg.content) return;
  const logCh = client.db.config[oldMsg.guild.id]?.logs?.messageEdit;
  if (!logCh) return;
  const ch = oldMsg.guild.channels.cache.get(logCh);
  if (!ch) return;
  const { EmbedBuilder } = require('discord.js');
  ch.send({ embeds: [new EmbedBuilder().setColor(0x808080)
    .setTitle('Message Edited')
    .addFields(
      { name: 'Author', value: oldMsg.author?.tag || 'Unknown', inline: true },
      { name: 'Channel', value: `<#${oldMsg.channel.id}>`, inline: true },
      { name: 'Before', value: oldMsg.content?.slice(0, 512) || '-' },
      { name: 'After', value: newMsg.content?.slice(0, 512) || '-' },
    ).setTimestamp()] }).catch(() => {});
});

client.on('guildBanAdd', async (ban) => {
  const logCh = client.db.config[ban.guild.id]?.logs?.ban;
  if (!logCh) return;
  const ch = ban.guild.channels.cache.get(logCh);
  if (!ch) return;
  const { EmbedBuilder } = require('discord.js');
  ch.send({ embeds: [new EmbedBuilder().setColor(0x808080)
    .setTitle('Member Banned')
    .addFields({ name: 'User', value: ban.user.tag, inline: true })
    .setTimestamp()] }).catch(() => {});
});

client.on('guildMemberAdd', async (member) => {
  const logCh = client.db.config[member.guild.id]?.logs?.join;
  if (!logCh) return;
  const ch = member.guild.channels.cache.get(logCh);
  if (!ch) return;
  const { EmbedBuilder } = require('discord.js');
  ch.send({ embeds: [new EmbedBuilder().setColor(0x808080)
    .setTitle('Member Joined')
    .addFields(
      { name: 'User', value: member.user.tag, inline: true },
      { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
    ).setTimestamp()] }).catch(() => {});
});

client.on('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
  console.log(`Guilds: ${client.guilds.cache.size}`);
});

process.on('unhandledRejection', err => console.error('Unhandled rejection:', err));

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('DISCORD_TOKEN not set.'); process.exit(1); }
client.login(token);
