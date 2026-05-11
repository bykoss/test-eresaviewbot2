const { PermissionFlagsBits, EmbedBuilder, ChannelType } = require('discord.js');

function gray() { return 0x808080; }
function adminOnly(message) {
  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    message.reply('You do not have permission to use this command.');
    return false;
  }
  return true;
}

const commands = [
  // PREFIX
  {
    name: 'prefix',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      const newPrefix = args[0];
      if (!newPrefix) return message.reply(`Current prefix: \`${client.getPrefix(guildId)}\``);
      if (newPrefix.length > 5) return message.reply('Prefix cannot be longer than 5 characters.');
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      client.db.config[guildId].prefix = newPrefix;
      client.save('config');
      message.reply(`Prefix updated to \`${newPrefix}\`.`);
    }
  },
  // WELCOME
  {
    name: 'welcome',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply('Mention a channel.');
        if (!client.db.config[guildId].welcome) client.db.config[guildId].welcome = {};
        client.db.config[guildId].welcome.channelId = ch.id;
        client.save('config');
        return message.reply(`Welcome channel set to <#${ch.id}>.`);
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!msg) return message.reply('Provide a message. Variables: `{user}`, `{server}`, `{membercount}`');
        if (!client.db.config[guildId].welcome) client.db.config[guildId].welcome = {};
        client.db.config[guildId].welcome.message = msg;
        client.save('config');
        return message.reply(`Welcome message set.`);
      }
      if (sub === 'disable') {
        if (client.db.config[guildId].welcome) delete client.db.config[guildId].welcome;
        client.save('config');
        return message.reply('Welcome message disabled.');
      }
      message.reply('Usage: `,welcome channel #channel` | `,welcome message <text>` | `,welcome disable`');
    }
  },
  // GOODBYE
  {
    name: 'goodbye',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply('Mention a channel.');
        if (!client.db.config[guildId].goodbye) client.db.config[guildId].goodbye = {};
        client.db.config[guildId].goodbye.channelId = ch.id;
        client.save('config');
        return message.reply(`Goodbye channel set to <#${ch.id}>.`);
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!client.db.config[guildId].goodbye) client.db.config[guildId].goodbye = {};
        client.db.config[guildId].goodbye.message = msg;
        client.save('config');
        return message.reply('Goodbye message set.');
      }
      if (sub === 'disable') {
        if (client.db.config[guildId].goodbye) delete client.db.config[guildId].goodbye;
        client.save('config');
        return message.reply('Goodbye message disabled.');
      }
      message.reply('Usage: `,goodbye channel #channel` | `,goodbye message <text>` | `,goodbye disable`');
    }
  },
  // BOOST
  {
    name: 'boost',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply('Mention a channel.');
        if (!client.db.config[guildId].boost) client.db.config[guildId].boost = {};
        client.db.config[guildId].boost.channelId = ch.id;
        client.save('config');
        return message.reply(`Boost channel set to <#${ch.id}>.`);
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!client.db.config[guildId].boost) client.db.config[guildId].boost = {};
        client.db.config[guildId].boost.message = msg;
        client.save('config');
        return message.reply('Boost message set. Variables: `{user}`, `{server}`');
      }
      message.reply('Usage: `,boost channel #channel` | `,boost message <text>`');
    }
  },
  // AUTOROLE
  {
    name: 'autorole',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'set') {
        const role = message.mentions.roles.first();
        if (!role) return message.reply('Mention a role.');
        client.db.config[guildId].autoRole = role.id;
        client.save('config');
        return message.reply(`Auto role set to **${role.name}**.`);
      }
      if (sub === 'disable') {
        delete client.db.config[guildId].autoRole;
        client.save('config');
        return message.reply('Auto role disabled.');
      }
      message.reply('Usage: `,autorole set @role` | `,autorole disable`');
    }
  },
  // LOGGING
  {
    name: 'logging',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].logs) client.db.config[guildId].logs = {};
      const sub = args[0]?.toLowerCase();
      const ch = message.mentions.channels.first();

      const validTypes = ['messagedelete', 'messageedit', 'ban', 'kick', 'join', 'leave', 'role', 'channel'];
      if (validTypes.includes(sub)) {
        if (!ch) return message.reply('Mention a channel.');
        const keyMap = { messagedelete: 'messageDelete', messageedit: 'messageEdit', ban: 'ban', kick: 'kick', join: 'join', leave: 'leave', role: 'role', channel: 'channel' };
        client.db.config[guildId].logs[keyMap[sub]] = ch.id;
        client.save('config');
        return message.reply(`**${sub}** logs set to <#${ch.id}>.`);
      }
      if (sub === 'disable') {
        client.db.config[guildId].logs = {};
        client.save('config');
        return message.reply('All logging disabled.');
      }
      if (sub === 'view') {
        const logs = client.db.config[guildId].logs;
        const embed = new EmbedBuilder().setColor(gray()).setTitle('Logging Configuration');
        Object.entries(logs).forEach(([type, chId]) => embed.addFields({ name: type, value: `<#${chId}>`, inline: true }));
        if (!Object.keys(logs).length) embed.setDescription('No logs configured.');
        return message.reply({ embeds: [embed] });
      }
      message.reply(`Usage: \`,logging <type> #channel\`\nTypes: ${validTypes.join(', ')}\n\`,logging disable\` | \`,logging view\``);
    }
  },
  // VOICEMASTER
  {
    name: 'voicemaster',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      const sub = args[0]?.toLowerCase();

      if (sub === 'setup') {
        const guild = message.guild;
        const category = await guild.channels.create({ name: 'Voice Channels', type: ChannelType.GuildCategory }).catch(() => null);
        const creatorCh = await guild.channels.create({ name: 'Join to Create', type: ChannelType.GuildVoice, parent: category }).catch(() => null);
        if (!creatorCh) return message.reply('Failed to create VoiceMaster channels.');
        client.db.voicemaster[guildId] = { creatorChannelId: creatorCh.id, categoryId: category?.id || null };
        client.save('voicemaster');
        return message.reply(`VoiceMaster setup complete. Join **${creatorCh.name}** to create your channel.`);
      }
      if (sub === 'disable') {
        delete client.db.voicemaster[guildId];
        client.save('voicemaster');
        return message.reply('VoiceMaster disabled.');
      }
      message.reply('Usage: `,voicemaster setup` | `,voicemaster disable`');
    }
  },
  // REACTIONROLE
  {
    name: 'reactionrole',
    aliases: ['rr'],
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.reactionroles[guildId]) client.db.reactionroles[guildId] = [];
      const sub = args[0]?.toLowerCase();

      if (sub === 'add') {
        const msgId = args[1];
        const emoji = args[2];
        const role = message.mentions.roles.first();
        if (!msgId || !emoji || !role) return message.reply('Usage: `,reactionrole add <messageID> <emoji> @role`');
        const ch = message.mentions.channels.first() || message.channel;
        const targetMsg = await ch.messages.fetch(msgId).catch(() => null);
        if (!targetMsg) return message.reply('Message not found.');
        await targetMsg.react(emoji).catch(() => {});
        client.db.reactionroles[guildId].push({ messageId: msgId, emoji, roleId: role.id, channelId: ch.id });
        client.save('reactionroles');
        return message.reply(`Reaction role added: ${emoji} -> **${role.name}**`);
      }
      if (sub === 'remove') {
        const msgId = args[1];
        const emoji = args[2];
        client.db.reactionroles[guildId] = client.db.reactionroles[guildId].filter(r => !(r.messageId === msgId && r.emoji === emoji));
        client.save('reactionroles');
        return message.reply('Reaction role removed.');
      }
      if (sub === 'list') {
        const rrs = client.db.reactionroles[guildId];
        if (!rrs.length) return message.reply('No reaction roles set.');
        const embed = new EmbedBuilder().setColor(gray()).setTitle('Reaction Roles');
        rrs.forEach(r => embed.addFields({ name: r.emoji, value: `<@&${r.roleId}> in <#${r.channelId}>`, inline: true }));
        return message.reply({ embeds: [embed] });
      }
      message.reply('Usage: `,reactionrole add <msgID> <emoji> @role` | `,reactionrole remove <msgID> <emoji>` | `,reactionrole list`');
    }
  },
  // TRIGGER
  {
    name: 'trigger',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.triggers[guildId]) client.db.triggers[guildId] = [];
      const sub = args[0]?.toLowerCase();

      if (sub === 'add') {
        const trigger = args[1];
        const emoji = args[2];
        if (!trigger || !emoji) return message.reply('Usage: `,trigger add <word> <emoji>`');
        client.db.triggers[guildId].push({ trigger, emoji });
        client.save('triggers');
        return message.reply(`Trigger added: when someone says \`${trigger}\`, I will react with ${emoji}`);
      }
      if (sub === 'remove') {
        const trigger = args[1];
        client.db.triggers[guildId] = client.db.triggers[guildId].filter(t => t.trigger !== trigger);
        client.save('triggers');
        return message.reply(`Trigger \`${trigger}\` removed.`);
      }
      if (sub === 'list') {
        const triggers = client.db.triggers[guildId];
        if (!triggers.length) return message.reply('No triggers set.');
        const embed = new EmbedBuilder().setColor(gray()).setTitle('Reaction Triggers');
        triggers.forEach(t => embed.addFields({ name: t.trigger, value: t.emoji, inline: true }));
        return message.reply({ embeds: [embed] });
      }
      message.reply('Usage: `,trigger add <word> <emoji>` | `,trigger remove <word>` | `,trigger list`');
    }
  },
  // LEVELREWARD
  {
    name: 'levelreward',
    aliases: ['levelrewards'],
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].levelRewards) client.db.config[guildId].levelRewards = [];
      const sub = args[0]?.toLowerCase();

      if (sub === 'add') {
        const level = parseInt(args[1]);
        const role = message.mentions.roles.first();
        if (isNaN(level) || !role) return message.reply('Usage: `,levelreward add <level> @role`');
        client.db.config[guildId].levelRewards.push({ level, roleId: role.id });
        client.save('config');
        return message.reply(`Level reward added: Level **${level}** -> **${role.name}**`);
      }
      if (sub === 'remove') {
        const level = parseInt(args[1]);
        client.db.config[guildId].levelRewards = client.db.config[guildId].levelRewards.filter(r => r.level !== level);
        client.save('config');
        return message.reply(`Level reward for level **${level}** removed.`);
      }
      if (sub === 'list') {
        const rewards = client.db.config[guildId].levelRewards;
        if (!rewards.length) return message.reply('No level rewards set.');
        const embed = new EmbedBuilder().setColor(gray()).setTitle('Level Rewards');
        rewards.sort((a, b) => a.level - b.level).forEach(r => embed.addFields({ name: `Level ${r.level}`, value: `<@&${r.roleId}>`, inline: true }));
        return message.reply({ embeds: [embed] });
      }
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply('Mention a channel.');
        client.db.config[guildId].levelChannel = ch.id;
        client.save('config');
        return message.reply(`Level up messages will be sent in <#${ch.id}>.`);
      }
      message.reply('Usage: `,levelreward add <level> @role` | `,levelreward remove <level>` | `,levelreward list` | `,levelreward channel #ch`');
    }
  },
  // RANK
  {
    name: 'rank',
    async execute(message, args, client) {
      const guildId = message.guild.id;
      const target = message.mentions.members.first() || message.member;
      const lvlData = client.db.levels[guildId]?.[target.id] || { xp: 0, level: 0 };
      const xpNeeded = lvlData.level * 100 + 100;
      const barFilled = Math.round((lvlData.xp / xpNeeded) * 10);
      const bar = '█'.repeat(barFilled) + '░'.repeat(10 - barFilled);
      const embed = new EmbedBuilder().setColor(gray())
        .setAuthor({ name: target.user.tag, iconURL: target.user.displayAvatarURL() })
        .setTitle('Rank')
        .addFields(
          { name: 'Level', value: `${lvlData.level}`, inline: true },
          { name: 'XP', value: `${lvlData.xp}/${xpNeeded}`, inline: true },
          { name: 'Progress', value: `[${bar}]`, inline: false },
        );
      message.reply({ embeds: [embed] });
    }
  },
  // LEADERBOARD
  {
    name: 'leaderboard',
    aliases: ['lb'],
    async execute(message, args, client) {
      const guildId = message.guild.id;
      const data = client.db.levels[guildId] || {};
      const sorted = Object.entries(data).sort((a, b) => b[1].level - a[1].level || b[1].xp - a[1].xp).slice(0, 10);
      if (!sorted.length) return message.reply('No level data yet.');
      const embed = new EmbedBuilder().setColor(gray()).setTitle('Level Leaderboard');
      sorted.forEach(([userId, d], i) => embed.addFields({ name: `#${i + 1}`, value: `<@${userId}> — Level ${d.level}`, inline: false }));
      message.reply({ embeds: [embed] });
    }
  },
  // STAFFROLE
  {
    name: 'staffrole',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].staffRoles) client.db.config[guildId].staffRoles = [];
      const sub = args[0]?.toLowerCase();
      const role = message.mentions.roles.first();
      if (!role) return message.reply('Mention a role.');
      if (sub === 'add') {
        if (!client.db.config[guildId].staffRoles.includes(role.id)) client.db.config[guildId].staffRoles.push(role.id);
        client.save('config');
        return message.reply(`**${role.name}** added as a staff role.`);
      }
      if (sub === 'remove') {
        client.db.config[guildId].staffRoles = client.db.config[guildId].staffRoles.filter(id => id !== role.id);
        client.save('config');
        return message.reply(`**${role.name}** removed from staff roles.`);
      }
      message.reply('Usage: `,staffrole add/remove @role`');
    }
  },
  // SERVERINFO
  {
    name: 'serverinfo',
    aliases: ['si'],
    async execute(message, args, client) {
      const guild = message.guild;
      const embed = new EmbedBuilder().setColor(gray())
        .setTitle(guild.name)
        .setThumbnail(guild.iconURL({ dynamic: true }))
        .addFields(
          { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
          { name: 'Members', value: `${guild.memberCount}`, inline: true },
          { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true },
          { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
          { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Boost Level', value: `${guild.premiumTier}`, inline: true },
        );
      message.reply({ embeds: [embed] });
    }
  },
  // USERINFO
  {
    name: 'userinfo',
    aliases: ['ui', 'whois'],
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id).length;
      const warns = (client.db.warns[message.guild.id]?.[target.id] || []).length;
      const embed = new EmbedBuilder().setColor(gray())
        .setTitle(target.user.tag)
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .addFields(
          { name: 'ID', value: target.id, inline: true },
          { name: 'Nickname', value: target.nickname || 'None', inline: true },
          { name: 'Joined', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
          { name: 'Created', value: `<t:${Math.floor(target.user.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Cases', value: `${cases}`, inline: true },
          { name: 'Warnings', value: `${warns}`, inline: true },
          { name: 'Roles', value: target.roles.cache.filter(r => r.name !== '@everyone').map(r => r.toString()).join(', ').slice(0, 1024) || 'None', inline: false },
        );
      message.reply({ embeds: [embed] });
    }
  },
  // AVATAR
  {
    name: 'avatar',
    aliases: ['av'],
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const embed = new EmbedBuilder().setColor(gray())
        .setTitle(`${target.user.tag}'s Avatar`)
        .setImage(target.user.displayAvatarURL({ dynamic: true, size: 1024 }));
      message.reply({ embeds: [embed] });
    }
  },
  // SNIPE
  {
    name: 'snipe',
    async execute(message, args, client) {
      if (!client._snipeCache) client._snipeCache = new Map();
      const snipe = client._snipeCache.get(message.channel.id);
      if (!snipe) return message.reply('Nothing to snipe in this channel.');
      const embed = new EmbedBuilder().setColor(gray())
        .setAuthor({ name: snipe.author, iconURL: snipe.avatar })
        .setDescription(snipe.content || 'No content')
        .setTimestamp(snipe.timestamp);
      message.reply({ embeds: [embed] });
    }
  },
];

module.exports = commands;
