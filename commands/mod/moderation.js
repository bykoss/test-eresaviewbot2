const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

function gray() { return 0x808080; }

function checkPerms(message, perm) {
  if (!message.member.permissions.has(perm)) {
    message.reply('You do not have permission to use this command.');
    return false;
  }
  return true;
}

function parseDuration(str) {
  const match = str?.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return null;
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return parseInt(match[1]) * units[match[2]];
}

const commands = [
  // BAN
  {
    name: 'ban',
    aliases: ['b'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
      if (!target) return message.reply('User not found.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.ban({ reason });
      const id = client.addCase(message.guild.id, { type: 'ban', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been banned. Case #${id}`);
    }
  },
  // UNBAN
  {
    name: 'unban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const userId = args[0];
      if (!userId) return message.reply('Provide a user ID.');
      await message.guild.bans.remove(userId).catch(() => null);
      message.reply(`User \`${userId}\` has been unbanned.`);
    }
  },
  // SOFTBAN
  {
    name: 'softban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.ban({ deleteMessageSeconds: 604800, reason });
      await message.guild.bans.remove(target.id);
      const id = client.addCase(message.guild.id, { type: 'softban', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been softbanned. Case #${id}`);
    }
  },
  // HARDBAN
  {
    name: 'hardban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
      if (!target) return message.reply('User not found.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.ban({ reason: `[HARDBAN] ${reason}` });
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      if (!client.db.config[message.guild.id].hardbans) client.db.config[message.guild.id].hardbans = [];
      client.db.config[message.guild.id].hardbans.push(target.id);
      client.save('config');
      message.reply(`**${target.user.tag}** has been hardbanned permanently.`);
    }
  },
  // TEMPBAN
  {
    name: 'tempban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const duration = parseDuration(args[1]);
      if (!duration) return message.reply('Invalid duration. Use: 1d, 2h, 30m');
      const reason = args.slice(2).join(' ') || 'No reason provided';
      await target.ban({ reason });
      const id = client.addCase(message.guild.id, { type: 'tempban', userId: target.id, modId: message.author.id, reason, duration, expiresAt: Date.now() + duration });
      setTimeout(async () => {
        await message.guild.bans.remove(target.id).catch(() => {});
      }, duration);
      message.reply(`**${target.user.tag}** has been banned for \`${args[1]}\`. Case #${id}`);
    }
  },
  // HACKBAN
  {
    name: 'hackban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const ids = args.filter(a => /^\d+$/.test(a));
      if (!ids.length) return message.reply('Provide one or more user IDs.');
      let count = 0;
      for (const id of ids) {
        await message.guild.bans.create(id, { reason: `Hackban by ${message.author.tag}` }).catch(() => {});
        count++;
      }
      message.reply(`Hackbanned \`${count}\` user(s).`);
    }
  },
  // MASSBAN
  {
    name: 'massban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const targets = message.mentions.members;
      if (!targets.size) return message.reply('Mention users to ban.');
      let count = 0;
      for (const [, member] of targets) {
        await member.ban({ reason: `Massban by ${message.author.tag}` }).catch(() => {});
        count++;
      }
      message.reply(`Massbanned \`${count}\` users.`);
    }
  },
  // KICK
  {
    name: 'kick',
    aliases: ['k'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.KickMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.kick(reason);
      const id = client.addCase(message.guild.id, { type: 'kick', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been kicked. Case #${id}`);
    }
  },
  // MASSKICK
  {
    name: 'masskick',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.KickMembers)) return;
      const targets = message.mentions.members;
      if (!targets.size) return message.reply('Mention users to kick.');
      let count = 0;
      for (const [, m] of targets) { await m.kick().catch(() => {}); count++; }
      message.reply(`Masskicked \`${count}\` users.`);
    }
  },
  // MUTE
  {
    name: 'mute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const muteRole = message.guild.roles.cache.find(r => r.name === 'Muted');
      if (!muteRole) return message.reply('Muted role not found. Run `,setupmute` first.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.roles.add(muteRole);
      const id = client.addCase(message.guild.id, { type: 'mute', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been muted. Case #${id}`);
    }
  },
  // UNMUTE
  {
    name: 'unmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const muteRole = message.guild.roles.cache.find(r => r.name === 'Muted');
      if (!muteRole) return message.reply('Muted role not found.');
      await target.roles.remove(muteRole);
      message.reply(`**${target.user.tag}** has been unmuted.`);
    }
  },
  // IMAGEMUTE
  {
    name: 'imagemute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const role = message.guild.roles.cache.find(r => r.name === 'Image Muted');
      if (!role) return message.reply('Image Muted role not found. Run `,setupmute` first.');
      await target.roles.add(role);
      message.reply(`**${target.user.tag}** has been image muted.`);
    }
  },
  // REACTIONMUTE
  {
    name: 'reactionmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const role = message.guild.roles.cache.find(r => r.name === 'Reaction Muted');
      if (!role) return message.reply('Reaction Muted role not found. Run `,setupmute` first.');
      await target.roles.add(role);
      message.reply(`**${target.user.tag}** has been reaction muted.`);
    }
  },
  // TIMEOUT
  {
    name: 'timeout',
    aliases: ['to'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const duration = parseDuration(args[1]);
      if (!duration) return message.reply('Invalid duration. Use: 10m, 1h, 1d');
      const reason = args.slice(2).join(' ') || 'No reason provided';
      await target.timeout(duration, reason);
      const id = client.addCase(message.guild.id, { type: 'timeout', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been timed out for \`${args[1]}\`. Case #${id}`);
    }
  },
  // JAIL
  {
    name: 'jail',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply('Jailed role not found. Run `,setup` first.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      await target.roles.add(jailRole);
      const id = client.addCase(message.guild.id, { type: 'jail', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been jailed. Case #${id}`);
    }
  },
  // UNJAIL
  {
    name: 'unjail',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply('Jailed role not found.');
      await target.roles.remove(jailRole);
      message.reply(`**${target.user.tag}** has been unjailed.`);
    }
  },
  // WARN
  {
    name: 'warn',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const reason = args.slice(1).join(' ') || 'No reason provided';
      const guildId = message.guild.id;
      if (!client.db.warns[guildId]) client.db.warns[guildId] = {};
      if (!client.db.warns[guildId][target.id]) client.db.warns[guildId][target.id] = [];
      const warnId = Date.now();
      client.db.warns[guildId][target.id].push({ id: warnId, reason, modId: message.author.id, timestamp: Date.now() });
      client.save('warns');
      const id = client.addCase(message.guild.id, { type: 'warn', userId: target.id, modId: message.author.id, reason });
      message.reply(`**${target.user.tag}** has been warned. Case #${id} | Total warns: ${client.db.warns[guildId][target.id].length}`);
    }
  },
  // WARNS
  {
    name: 'warns',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const guildId = message.guild.id;
      const userWarns = client.db.warns[guildId]?.[target.id] || [];
      if (!userWarns.length) return message.reply(`**${target.user.tag}** has no warnings.`);
      const embed = new EmbedBuilder().setColor(gray()).setTitle(`Warnings for ${target.user.tag}`);
      userWarns.forEach((w, i) => embed.addFields({ name: `#${i + 1}`, value: w.reason, inline: true }));
      message.reply({ embeds: [embed] });
    }
  },
  // DELWARN
  {
    name: 'delwarn',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const index = parseInt(args[1]) - 1;
      const guildId = message.guild.id;
      const warns = client.db.warns[guildId]?.[target.id];
      if (!warns || isNaN(index) || !warns[index]) return message.reply('Warning not found.');
      warns.splice(index, 1);
      client.save('warns');
      message.reply(`Warning #${index + 1} removed from **${target.user.tag}**.`);
    }
  },
  // CLEARWARNS
  {
    name: 'clearwarns',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const guildId = message.guild.id;
      if (client.db.warns[guildId]) client.db.warns[guildId][target.id] = [];
      client.save('warns');
      message.reply(`All warnings cleared for **${target.user.tag}**.`);
    }
  },
  // PURGE
  {
    name: 'purge',
    aliases: ['clear'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageMessages)) return;
      const amount = Math.min(parseInt(args[0]) || 10, 100);
      await message.channel.bulkDelete(amount + 1, true).catch(() => {});
      message.channel.send(`Deleted \`${amount}\` messages.`).then(m => setTimeout(() => m.delete().catch(() => {}), 3000));
    }
  },
  // NUKE
  {
    name: 'nuke',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.channel;
      const newCh = await ch.clone();
      await ch.delete();
      newCh.send('Channel has been nuked.').then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
    }
  },
  // LOCK
  {
    name: 'lock',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      message.reply(`**#${ch.name}** has been locked.`);
    }
  },
  // UNLOCK
  {
    name: 'unlock',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
      message.reply(`**#${ch.name}** has been unlocked.`);
    }
  },
  // HIDE
  {
    name: 'hide',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: false });
      message.reply(`**#${ch.name}** has been hidden.`);
    }
  },
  // REVEAL
  {
    name: 'reveal',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: null });
      message.reply(`**#${ch.name}** has been revealed.`);
    }
  },
  // SLOWMODE
  {
    name: 'slowmode',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      const seconds = parseInt(args[0]) || 0;
      await ch.setRateLimitPerUser(seconds);
      message.reply(seconds ? `Slowmode set to \`${seconds}s\` in **#${ch.name}**.` : `Slowmode disabled in **#${ch.name}**.`);
    }
  },
  // IMAGESONLY
  {
    name: 'imagesonly',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false, AttachFiles: true, EmbedLinks: true });
      message.reply(`**#${ch.name}** is now images only.`);
    }
  },
  // BOTSONLY
  {
    name: 'botsonly',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      // deny everyone, allow bots via bot role if exists
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      message.reply(`**#${ch.name}** is now bots only.`);
    }
  },
  // STRIPSTAFF
  {
    name: 'stripstaff',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const staffRoles = client.db.config[message.guild.id]?.staffRoles || [];
      let removed = 0;
      for (const roleId of staffRoles) {
        if (target.roles.cache.has(roleId)) { await target.roles.remove(roleId).catch(() => {}); removed++; }
      }
      message.reply(`Removed \`${removed}\` staff role(s) from **${target.user.tag}**.`);
    }
  },
  // ROLE ADD/REMOVE
  {
    name: 'role',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const sub = args[0]?.toLowerCase();
      const target = message.mentions.members.first();
      const role = message.mentions.roles.first();
      if (!target || !role) return message.reply('Usage: `,role add @user @role` or `,role remove @user @role`');
      if (sub === 'add') { await target.roles.add(role); message.reply(`Added **${role.name}** to **${target.user.tag}**.`); }
      else if (sub === 'remove') { await target.roles.remove(role); message.reply(`Removed **${role.name}** from **${target.user.tag}**.`); }
      else message.reply('Usage: `,role add @user @role` or `,role remove @user @role`');
    }
  },
  // ROLEALL
  {
    name: 'roleall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const role = message.mentions.roles.first();
      if (!role) return message.reply('Mention a role.');
      const members = await message.guild.members.fetch();
      let count = 0;
      for (const [, m] of members) { if (!m.user.bot) { await m.roles.add(role).catch(() => {}); count++; } }
      message.reply(`Added **${role.name}** to \`${count}\` members.`);
    }
  },
  // UNROLEALL
  {
    name: 'unroleall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const role = message.mentions.roles.first();
      if (!role) return message.reply('Mention a role.');
      const members = await message.guild.members.fetch();
      let count = 0;
      for (const [, m] of members) { if (m.roles.cache.has(role.id)) { await m.roles.remove(role).catch(() => {}); count++; } }
      message.reply(`Removed **${role.name}** from \`${count}\` members.`);
    }
  },
  // VCMUTE
  {
    name: 'vcmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply('User is not in a voice channel.');
      await target.voice.setMute(true);
      message.reply(`**${target.user.tag}** has been voice muted.`);
    }
  },
  // VCUNMUTE
  {
    name: 'vcunmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply('User is not in a voice channel.');
      await target.voice.setMute(false);
      message.reply(`**${target.user.tag}** has been voice unmuted.`);
    }
  },
  // VCKICK
  {
    name: 'vckick',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply('User is not in a voice channel.');
      await target.voice.disconnect();
      message.reply(`**${target.user.tag}** has been disconnected from voice.`);
    }
  },
  // VCBAN
  {
    name: 'vcban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      if (!client.db.config[message.guild.id].vcbans) client.db.config[message.guild.id].vcbans = [];
      client.db.config[message.guild.id].vcbans.push(target.id);
      client.save('config');
      if (target.voice.channel) await target.voice.disconnect().catch(() => {});
      message.reply(`**${target.user.tag}** is banned from voice channels.`);
    }
  },
  // VCUNBAN
  {
    name: 'vcunban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const bans = client.db.config[message.guild.id]?.vcbans || [];
      const idx = bans.indexOf(target.id);
      if (idx === -1) return message.reply('User is not voice banned.');
      bans.splice(idx, 1);
      client.save('config');
      message.reply(`**${target.user.tag}** voice ban removed.`);
    }
  },
  // MOVE (voice)
  {
    name: 'move',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply('User is not in a voice channel.');
      const ch = message.mentions.channels.first();
      if (!ch || ch.type !== 2) return message.reply('Mention a voice channel to move to.');
      await target.voice.setChannel(ch);
      message.reply(`**${target.user.tag}** moved to **${ch.name}**.`);
    }
  },
  // MOVEALL
  {
    name: 'moveall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const channels = message.mentions.channels;
      const dest = channels.last();
      const origin = channels.size >= 2 ? channels.first() : message.member.voice?.channel;
      if (!origin) return message.reply('Provide origin channel or join a voice channel.');
      if (!dest || dest.type !== 2) return message.reply('Mention a destination voice channel.');
      let count = 0;
      for (const [, m] of origin.members) { await m.voice.setChannel(dest).catch(() => {}); count++; }
      message.reply(`Moved \`${count}\` members to **${dest.name}**.`);
    }
  },
  // DISCONNECTALL
  {
    name: 'disconnectall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const ch = message.mentions.channels.first() || message.member.voice?.channel;
      if (!ch) return message.reply('Provide a voice channel or join one.');
      let count = 0;
      for (const [, m] of ch.members) { await m.voice.disconnect().catch(() => {}); count++; }
      message.reply(`Disconnected \`${count}\` members from **${ch.name}**.`);
    }
  },
  // DEAFEN
  {
    name: 'deafen',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.DeafenMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply('User is not in a voice channel.');
      await target.voice.setDeaf(true);
      message.reply(`**${target.user.tag}** has been deafened.`);
    }
  },
  // CASE
  {
    name: 'case',
    async execute(message, args, client) {
      const caseId = parseInt(args[0]);
      if (isNaN(caseId)) return message.reply('Provide a case ID.');
      const cases = client.db.cases[message.guild.id]?.list || [];
      const c = cases.find(x => x.id === caseId);
      if (!c) return message.reply('Case not found.');
      const embed = new EmbedBuilder().setColor(gray())
        .setTitle(`Case #${c.id}`)
        .addFields(
          { name: 'Type', value: c.type, inline: true },
          { name: 'User', value: `<@${c.userId}>`, inline: true },
          { name: 'Moderator', value: `<@${c.modId}>`, inline: true },
          { name: 'Reason', value: c.reason },
          { name: 'Date', value: `<t:${Math.floor(c.timestamp / 1000)}:R>`, inline: true },
        );
      message.reply({ embeds: [embed] });
    }
  },
  // CASES
  {
    name: 'cases',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id);
      if (!cases.length) return message.reply(`No cases found for **${target.user.tag}**.`);
      const embed = new EmbedBuilder().setColor(gray()).setTitle(`Cases for ${target.user.tag}`);
      cases.slice(-10).forEach(c => embed.addFields({ name: `Case #${c.id} — ${c.type}`, value: c.reason, inline: false }));
      message.reply({ embeds: [embed] });
    }
  },
  // HISTORY
  {
    name: 'history',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id);
      const warns = client.db.warns[message.guild.id]?.[target.id] || [];
      const embed = new EmbedBuilder().setColor(gray()).setTitle(`History for ${target.user.tag}`)
        .addFields({ name: 'Cases', value: `${cases.length}`, inline: true }, { name: 'Warnings', value: `${warns.length}`, inline: true });
      cases.slice(-5).forEach(c => embed.addFields({ name: `#${c.id} ${c.type}`, value: c.reason, inline: false }));
      message.reply({ embeds: [embed] });
    }
  },
  // CLEARHISTORY
  {
    name: 'clearhistory',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply('User not found.');
      const guildId = message.guild.id;
      if (client.db.cases[guildId]) client.db.cases[guildId].list = client.db.cases[guildId].list.filter(c => c.userId !== target.id);
      if (client.db.warns[guildId]) client.db.warns[guildId][target.id] = [];
      client.save('cases'); client.save('warns');
      message.reply(`History cleared for **${target.user.tag}**.`);
    }
  },
  // REASON
  {
    name: 'reason',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const caseId = parseInt(args[0]);
      const newReason = args.slice(1).join(' ');
      if (!newReason) return message.reply('Provide a new reason.');
      const cases = client.db.cases[message.guild.id]?.list || [];
      const c = cases.find(x => x.id === caseId);
      if (!c) return message.reply('Case not found.');
      c.reason = newReason;
      client.save('cases');
      message.reply(`Case #${caseId} reason updated.`);
    }
  },
  // NOTE
  {
    name: 'note',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const sub = args[0]?.toLowerCase();
      const target = message.mentions.members.first();
      const guildId = message.guild.id;
      if (!client.db.notes[guildId]) client.db.notes[guildId] = {};
      if (sub === 'add') {
        if (!target) return message.reply('User not found.');
        const text = args.slice(2).join(' ');
        if (!text) return message.reply('Provide note text.');
        if (!client.db.notes[guildId][target.id]) client.db.notes[guildId][target.id] = [];
        client.db.notes[guildId][target.id].push({ text, by: message.author.id, at: Date.now() });
        client.save('notes');
        message.reply(`Note added for **${target.user.tag}**.`);
      } else if (sub === 'view') {
        if (!target) return message.reply('User not found.');
        const notes = client.db.notes[guildId][target.id] || [];
        if (!notes.length) return message.reply('No notes found.');
        const embed = new EmbedBuilder().setColor(gray()).setTitle(`Notes for ${target.user.tag}`);
        notes.forEach((n, i) => embed.addFields({ name: `#${i + 1}`, value: n.text, inline: false }));
        message.reply({ embeds: [embed] });
      } else if (sub === 'delete') {
        if (!target) return message.reply('User not found.');
        const idx = parseInt(args[2]) - 1;
        const notes = client.db.notes[guildId][target.id] || [];
        if (isNaN(idx) || !notes[idx]) return message.reply('Note not found.');
        notes.splice(idx, 1);
        client.save('notes');
        message.reply(`Note deleted.`);
      } else message.reply('Usage: `,note add/view/delete @user [text]`');
    }
  },
  // MODSTATS
  {
    name: 'modstats',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.modId === target.id);
      const counts = {};
      cases.forEach(c => { counts[c.type] = (counts[c.type] || 0) + 1; });
      const embed = new EmbedBuilder().setColor(gray()).setTitle(`Mod Stats for ${target.user.tag}`);
      if (!Object.keys(counts).length) embed.setDescription('No moderation actions found.');
      else Object.entries(counts).forEach(([type, count]) => embed.addFields({ name: type, value: `${count}`, inline: true }));
      message.reply({ embeds: [embed] });
    }
  },
  // JAILED LIST
  {
    name: 'jailedlist',
    async execute(message, args, client) {
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply('Jailed role not found.');
      const jailed = message.guild.members.cache.filter(m => m.roles.cache.has(jailRole.id));
      if (!jailed.size) return message.reply('No jailed members.');
      message.reply(`Jailed members: ${jailed.map(m => m.user.tag).join(', ')}`);
    }
  },
  // BANNED LIST
  {
    name: 'bannedlist',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const bans = await message.guild.bans.fetch();
      if (!bans.size) return message.reply('No banned users.');
      const embed = new EmbedBuilder().setColor(gray()).setTitle(`Banned Users (${bans.size})`);
      bans.first(20).forEach(b => embed.addFields({ name: b.user.tag, value: b.reason || 'No reason', inline: true }));
      message.reply({ embeds: [embed] });
    }
  },
  // ANTISPAM ON/OFF
  {
    name: 'antispam',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const state = args[0]?.toLowerCase() === 'on';
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      client.db.config[message.guild.id].antispam = state;
      client.save('config');
      message.reply(`Antispam has been turned **${state ? 'on' : 'off'}**.`);
    }
  },
  // MENTIONSPAM ON/OFF
  {
    name: 'mentionspam',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const state = args[0]?.toLowerCase() === 'on';
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      client.db.config[message.guild.id].mentionspam = state;
      client.save('config');
      message.reply(`Mention spam protection has been turned **${state ? 'on' : 'off'}**.`);
    }
  },
  // FILTER
  {
    name: 'filter',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageMessages)) return;
      const sub = args[0]?.toLowerCase();
      const guildId = message.guild.id;
      if (!client.db.filters[guildId]) client.db.filters[guildId] = { words: [] };
      if (sub === 'add') {
        const word = args[1];
        if (!word) return message.reply('Provide a word.');
        client.db.filters[guildId].words.push(word);
        client.save('filters');
        message.reply(`Added \`${word}\` to the filter.`);
      } else if (sub === 'remove') {
        const word = args[1];
        client.db.filters[guildId].words = client.db.filters[guildId].words.filter(w => w !== word);
        client.save('filters');
        message.reply(`Removed \`${word}\` from the filter.`);
      } else if (sub === 'list') {
        const words = client.db.filters[guildId].words;
        message.reply(words.length ? `Filtered words: ${words.map(w => `\`${w}\``).join(', ')}` : 'No filtered words.');
      } else message.reply('Usage: `,filter add/remove/list [word]`');
    }
  },
  // SETUP
  {
    name: 'setup',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const guild = message.guild;
      let jailRole = guild.roles.cache.find(r => r.name === 'Jailed') || await guild.roles.create({ name: 'Jailed', color: '#818386' });
      let jailLog = guild.channels.cache.find(c => c.name === 'jail-log') || await guild.channels.create({ name: 'jail-log', permissionOverwrites: [{ id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] }] });
      let jailCh = guild.channels.cache.find(c => c.name === 'jail') || await guild.channels.create({ name: 'jail', permissionOverwrites: [{ id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] }, { id: jailRole.id, allow: [PermissionFlagsBits.ViewChannel] }] });
      guild.channels.cache.filter(c => c.isTextBased() && c.id !== jailCh.id).forEach(c => c.permissionOverwrites.edit(jailRole, { ViewChannel: false, SendMessages: false }).catch(() => {}));
      message.reply('Setup complete. Created: `Jailed` role, `#jail`, `#jail-log`.');
    }
  },
  // SETUPMUTE
  {
    name: 'setupmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const guild = message.guild;
      const muted = await guild.roles.create({ name: 'Muted', color: '#818386' });
      const imgMuted = await guild.roles.create({ name: 'Image Muted', color: '#818386' });
      const reactMuted = await guild.roles.create({ name: 'Reaction Muted', color: '#818386' });
      guild.channels.cache.filter(c => c.isTextBased()).forEach(c => {
        c.permissionOverwrites.edit(muted, { SendMessages: false }).catch(() => {});
        c.permissionOverwrites.edit(imgMuted, { AttachFiles: false, EmbedLinks: false }).catch(() => {});
        c.permissionOverwrites.edit(reactMuted, { AddReactions: false }).catch(() => {});
      });
      message.reply('Mute roles created: `Muted`, `Image Muted`, `Reaction Muted`.');
    }
  },
];

module.exports = commands;

// Export each command individually for loader
for (const cmd of commands) {
  // handled by loader reading the exports array
}
