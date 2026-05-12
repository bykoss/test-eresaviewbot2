const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

const COLOR = 0x0f0f0f;
const COLOR_ERR = 0xe74c3c;

function checkPerms(message, perm) {
  if (!message.member.permissions.has(perm)) {
    message.reply({ embeds: [new EmbedBuilder().setColor(COLOR_ERR).setDescription('No tienes permisos para usar este comando.')] });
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

function durationLabel(str) {
  const map = { s: 'segundo(s)', m: 'minuto(s)', h: 'hora(s)', d: 'dia(s)' };
  const match = str?.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return str;
  return `${match[1]} ${map[match[2]]}`;
}

function ok(title, desc, fields = []) {
  const e = new EmbedBuilder().setColor(COLOR).setTitle(title).setTimestamp();
  if (desc) e.setDescription(desc);
  if (fields.length) e.addFields(fields);
  return e;
}

function err(desc) {
  return new EmbedBuilder().setColor(COLOR_ERR).setDescription(desc);
}

async function modlog(client, guild, data) {
  const chId = client.db.config[guild.id]?.modlog;
  if (!chId) return;
  const ch = guild.channels.cache.get(chId);
  if (!ch) return;
  const colors = { ban: 0xe74c3c, unban: 0x2ecc71, softban: 0xe67e22, hardban: 0x8e44ad, tempban: 0xe67e22, kick: 0xf39c12, mute: 0x95a5a6, unmute: 0x2ecc71, timeout: 0xe67e22, jail: 0x7f8c8d, unjail: 0x2ecc71, warn: 0xf1c40f };
  const embed = new EmbedBuilder().setColor(colors[data.type] || 0x808080).setTitle(data.title).setTimestamp();
  if (data.target) embed.addFields({ name: 'Usuario', value: `<@${data.userId}> \`${data.userTag}\``, inline: true });
  if (data.modId) embed.addFields({ name: 'Moderador', value: `<@${data.modId}>`, inline: true });
  if (data.caseId) embed.addFields({ name: 'Caso', value: `#${data.caseId}`, inline: true });
  if (data.reason) embed.addFields({ name: 'Razon', value: data.reason, inline: false });
  if (data.duration) embed.addFields({ name: 'Duracion', value: data.duration, inline: true });
  if (data.extra) embed.addFields({ name: 'Info', value: data.extra, inline: false });
  ch.send({ embeds: [embed] }).catch(() => {});
}

const commands = [
  {
    name: 'ban', aliases: ['b'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      await target.ban({ reason });
      const id = client.addCase(message.guild.id, { type: 'ban', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'ban', title: 'Miembro Baneado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason });
      message.reply({ embeds: [ok('Miembro Baneado', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Moderador', value: message.author.tag, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'unban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const userId = args[0];
      if (!userId) return message.reply({ embeds: [err('Proporciona el ID del usuario.')] });
      const ban = await message.guild.bans.fetch(userId).catch(() => null);
      if (!ban) return message.reply({ embeds: [err('Este usuario no esta baneado.')] });
      await message.guild.bans.remove(userId);
      await modlog(client, message.guild, { type: 'unban', title: 'Usuario Desbaneado', userId, userTag: ban.user.tag, modId: message.author.id });
      message.reply({ embeds: [ok('Usuario Desbaneado', `**${ban.user.tag}** ha sido desbaneado.`)] });
    }
  },
  {
    name: 'softban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      await target.ban({ deleteMessageSeconds: 604800, reason });
      await message.guild.bans.remove(target.id);
      const id = client.addCase(message.guild.id, { type: 'softban', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'softban', title: 'Softban Aplicado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason });
      message.reply({ embeds: [ok('Softban Aplicado', 'El usuario fue baneado y desbaneado. Sus mensajes de los ultimos 7 dias fueron eliminados.', [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'hardban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      await target.ban({ reason: `[HARDBAN] ${reason}` });
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      if (!client.db.config[message.guild.id].hardbans) client.db.config[message.guild.id].hardbans = [];
      client.db.config[message.guild.id].hardbans.push(target.id);
      client.save('config');
      await modlog(client, message.guild, { type: 'hardban', title: 'Hardban Permanente', userId: target.id, userTag: target.user.tag, modId: message.author.id, reason });
      message.reply({ embeds: [ok('Hardban Permanente', 'El usuario ha sido baneado permanentemente.', [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'tempban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const duration = parseDuration(args[1]);
      if (!duration) return message.reply({ embeds: [err('Duracion invalida. Usa: `1d`, `2h`, `30m`')] });
      const reason = args.slice(2).join(' ') || 'Sin razon';
      await target.ban({ reason });
      const id = client.addCase(message.guild.id, { type: 'tempban', userId: target.id, modId: message.author.id, reason });
      setTimeout(async () => { await message.guild.bans.remove(target.id).catch(() => {}); }, duration);
      await modlog(client, message.guild, { type: 'tempban', title: 'Ban Temporal', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason, duration: durationLabel(args[1]) });
      message.reply({ embeds: [ok('Ban Temporal', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Duracion', value: durationLabel(args[1]), inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'hackban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const ids = args.filter(a => /^\d+$/.test(a));
      if (!ids.length) return message.reply({ embeds: [err('Proporciona uno o mas IDs.')] });
      let count = 0;
      for (const id of ids) { await message.guild.bans.create(id, { reason: `Hackban por ${message.author.tag}` }).catch(() => {}); count++; }
      message.reply({ embeds: [ok('Hackban Aplicado', `Se banearon \`${count}\` usuario(s) por ID.`)] });
    }
  },
  {
    name: 'massban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const targets = message.mentions.members;
      if (!targets.size) return message.reply({ embeds: [err('Menciona los usuarios a banear.')] });
      let count = 0;
      for (const [, m] of targets) { await m.ban({ reason: `Massban por ${message.author.tag}` }).catch(() => {}); count++; }
      message.reply({ embeds: [ok('Massban Aplicado', `Se banearon \`${count}\` usuarios.`)] });
    }
  },
  {
    name: 'kick', aliases: ['k'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.KickMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      await target.kick(reason);
      const id = client.addCase(message.guild.id, { type: 'kick', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'kick', title: 'Miembro Expulsado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason });
      message.reply({ embeds: [ok('Miembro Expulsado', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'masskick',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.KickMembers)) return;
      const targets = message.mentions.members;
      if (!targets.size) return message.reply({ embeds: [err('Menciona los usuarios a expulsar.')] });
      let count = 0;
      for (const [, m] of targets) { await m.kick().catch(() => {}); count++; }
      message.reply({ embeds: [ok('Masskick Aplicado', `Se expulsaron \`${count}\` usuarios.`)] });
    }
  },
  {
    name: 'mute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const muteRole = message.guild.roles.cache.find(r => r.name === 'Muted');
      if (!muteRole) return message.reply({ embeds: [err('Rol Muted no encontrado. Ejecuta `,setupmute` primero.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      await target.roles.add(muteRole);
      const id = client.addCase(message.guild.id, { type: 'mute', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'mute', title: 'Miembro Silenciado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason });
      message.reply({ embeds: [ok('Miembro Silenciado', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'unmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const muteRole = message.guild.roles.cache.find(r => r.name === 'Muted');
      if (!muteRole) return message.reply({ embeds: [err('Rol Muted no encontrado.')] });
      await target.roles.remove(muteRole);
      await modlog(client, message.guild, { type: 'unmute', title: 'Silencio Removido', userId: target.id, userTag: target.user.tag, modId: message.author.id });
      message.reply({ embeds: [ok('Silencio Removido', `**${target.user.tag}** ya puede escribir nuevamente.`)] });
    }
  },
  {
    name: 'imagemute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const role = message.guild.roles.cache.find(r => r.name === 'Image Muted');
      if (!role) return message.reply({ embeds: [err('Rol Image Muted no encontrado. Ejecuta `,setupmute` primero.')] });
      await target.roles.add(role);
      message.reply({ embeds: [ok('Mute de Imagenes', `**${target.user.tag}** no puede enviar imagenes.`)] });
    }
  },
  {
    name: 'reactionmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const role = message.guild.roles.cache.find(r => r.name === 'Reaction Muted');
      if (!role) return message.reply({ embeds: [err('Rol Reaction Muted no encontrado. Ejecuta `,setupmute` primero.')] });
      await target.roles.add(role);
      message.reply({ embeds: [ok('Mute de Reacciones', `**${target.user.tag}** no puede agregar reacciones.`)] });
    }
  },
  {
    name: 'timeout', aliases: ['to'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const duration = parseDuration(args[1]);
      if (!duration) return message.reply({ embeds: [err('Duracion invalida. Usa: `10m`, `1h`, `1d`')] });
      const reason = args.slice(2).join(' ') || 'Sin razon';
      await target.timeout(duration, reason);
      const id = client.addCase(message.guild.id, { type: 'timeout', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'timeout', title: 'Timeout Aplicado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason, duration: durationLabel(args[1]) });
      message.reply({ embeds: [ok('Timeout Aplicado', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Duracion', value: durationLabel(args[1]), inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'jail',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply({ embeds: [err('Rol Jailed no encontrado. Ejecuta `,setup` primero.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      const savedRoles = target.roles.cache.filter(r => r.name !== '@everyone' && r.name !== 'Jailed').map(r => r.id);
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      if (!client.db.config[message.guild.id].jailRoles) client.db.config[message.guild.id].jailRoles = {};
      client.db.config[message.guild.id].jailRoles[target.id] = savedRoles;
      client.save('config');
      await target.roles.set([jailRole]).catch(() => {});
      const id = client.addCase(message.guild.id, { type: 'jail', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'jail', title: 'Miembro Encarcelado', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason });
      message.reply({ embeds: [ok('Miembro Encarcelado', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'unjail',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply({ embeds: [err('Rol Jailed no encontrado.')] });
      const savedRoles = client.db.config[message.guild.id]?.jailRoles?.[target.id] || [];
      await target.roles.remove(jailRole).catch(() => {});
      for (const roleId of savedRoles) { if (message.guild.roles.cache.has(roleId)) await target.roles.add(roleId).catch(() => {}); }
      if (client.db.config[message.guild.id]?.jailRoles) delete client.db.config[message.guild.id].jailRoles[target.id];
      client.save('config');
      await modlog(client, message.guild, { type: 'unjail', title: 'Miembro Liberado', userId: target.id, userTag: target.user.tag, modId: message.author.id });
      message.reply({ embeds: [ok('Miembro Liberado', `**${target.user.tag}** ha sido liberado. Sus roles han sido restaurados.`)] });
    }
  },
  {
    name: 'warn',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const reason = args.slice(1).join(' ') || 'Sin razon';
      const guildId = message.guild.id;
      if (!client.db.warns[guildId]) client.db.warns[guildId] = {};
      if (!client.db.warns[guildId][target.id]) client.db.warns[guildId][target.id] = [];
      client.db.warns[guildId][target.id].push({ reason, modId: message.author.id, timestamp: Date.now() });
      client.save('warns');
      const total = client.db.warns[guildId][target.id].length;
      const id = client.addCase(guildId, { type: 'warn', userId: target.id, modId: message.author.id, reason });
      await modlog(client, message.guild, { type: 'warn', title: 'Advertencia Emitida', userId: target.id, userTag: target.user.tag, modId: message.author.id, caseId: id, reason, extra: `Total advertencias: ${total}` });
      message.reply({ embeds: [ok('Advertencia Emitida', null, [{ name: 'Usuario', value: target.user.tag, inline: true }, { name: 'Total', value: `${total}`, inline: true }, { name: 'Caso', value: `#${id}`, inline: true }, { name: 'Razon', value: reason }])] });
    }
  },
  {
    name: 'warns',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const userWarns = client.db.warns[message.guild.id]?.[target.id] || [];
      if (!userWarns.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription(`**${target.user.tag}** no tiene advertencias.`)] });
      const embed = new EmbedBuilder().setColor(COLOR).setTitle(`Advertencias — ${target.user.tag}`)
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .setDescription(userWarns.map((w, i) => `**#${i + 1}** — ${w.reason}\n<t:${Math.floor(w.timestamp / 1000)}:R>`).join('\n\n'))
        .setFooter({ text: `Total: ${userWarns.length}` }).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'delwarn',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const index = parseInt(args[1]) - 1;
      const warns = client.db.warns[message.guild.id]?.[target.id];
      if (!warns || isNaN(index) || !warns[index]) return message.reply({ embeds: [err('Advertencia no encontrada.')] });
      warns.splice(index, 1);
      client.save('warns');
      message.reply({ embeds: [ok('Advertencia Eliminada', `Advertencia **#${index + 1}** de **${target.user.tag}** eliminada.`)] });
    }
  },
  {
    name: 'clearwarns',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      if (client.db.warns[message.guild.id]) client.db.warns[message.guild.id][target.id] = [];
      client.save('warns');
      message.reply({ embeds: [ok('Advertencias Limpiadas', `Todas las advertencias de **${target.user.tag}** eliminadas.`)] });
    }
  },
  {
    name: 'purge', aliases: ['clear'],
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageMessages)) return;
      const amount = Math.min(parseInt(args[0]) || 10, 100);
      await message.channel.bulkDelete(amount + 1, true).catch(() => {});
      const msg = await message.channel.send({ embeds: [ok('Mensajes Eliminados', `Se eliminaron \`${amount}\` mensajes.`)] });
      setTimeout(() => msg.delete().catch(() => {}), 4000);
    }
  },
  {
    name: 'nuke',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.channel;
      const newCh = await ch.clone();
      await ch.delete();
      const msg = await newCh.send({ embeds: [ok('Canal Nukeado', 'El canal ha sido clonado y todos sus mensajes eliminados.')] });
      setTimeout(() => msg.delete().catch(() => {}), 5000);
    }
  },
  {
    name: 'lock',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      message.reply({ embeds: [ok('Canal Bloqueado', `**#${ch.name}** bloqueado. Los miembros no pueden enviar mensajes.`)] });
    }
  },
  {
    name: 'unlock',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
      message.reply({ embeds: [ok('Canal Desbloqueado', `**#${ch.name}** ha sido desbloqueado.`)] });
    }
  },
  {
    name: 'hide',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: false });
      message.reply({ embeds: [ok('Canal Oculto', `**#${ch.name}** ocultado a todos los miembros.`)] });
    }
  },
  {
    name: 'reveal',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: null });
      message.reply({ embeds: [ok('Canal Revelado', `**#${ch.name}** ahora es visible para todos.`)] });
    }
  },
  {
    name: 'slowmode',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      const seconds = parseInt(args[0]) || 0;
      await ch.setRateLimitPerUser(seconds);
      message.reply({ embeds: [ok('Modo Lento', seconds ? `Modo lento de \`${seconds}s\` activado en **#${ch.name}**.` : `Modo lento desactivado en **#${ch.name}**.`)] });
    }
  },
  {
    name: 'imagesonly',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false, AttachFiles: true, EmbedLinks: true });
      message.reply({ embeds: [ok('Solo Imagenes', `**#${ch.name}** ahora solo permite imagenes.`)] });
    }
  },
  {
    name: 'botsonly',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageChannels)) return;
      const ch = message.mentions.channels.first() || message.channel;
      await ch.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      message.reply({ embeds: [ok('Solo Bots', `**#${ch.name}** ahora solo permite bots.`)] });
    }
  },
  {
    name: 'stripstaff',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const staffRoles = client.db.config[message.guild.id]?.staffRoles || [];
      let removed = 0;
      for (const roleId of staffRoles) { if (target.roles.cache.has(roleId)) { await target.roles.remove(roleId).catch(() => {}); removed++; } }
      message.reply({ embeds: [ok('Roles de Staff Removidos', `Se removieron \`${removed}\` rol(es) de staff de **${target.user.tag}**.`)] });
    }
  },
  {
    name: 'role',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const sub = args[0]?.toLowerCase();
      const target = message.mentions.members.first();
      const role = message.mentions.roles.first();
      if (!target || !role) return message.reply({ embeds: [err('Uso: `,role add @usuario @rol` o `,role remove @usuario @rol`')] });
      if (sub === 'add') { await target.roles.add(role); message.reply({ embeds: [ok('Rol Agregado', `Se dio el rol **${role.name}** a **${target.user.tag}**.`)] }); }
      else if (sub === 'remove') { await target.roles.remove(role); message.reply({ embeds: [ok('Rol Removido', `Se quito el rol **${role.name}** de **${target.user.tag}**.`)] }); }
      else message.reply({ embeds: [err('Uso: `,role add @usuario @rol` o `,role remove @usuario @rol`')] });
    }
  },
  {
    name: 'roleall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const role = message.mentions.roles.first();
      if (!role) return message.reply({ embeds: [err('Menciona un rol.')] });
      const members = await message.guild.members.fetch();
      let count = 0;
      for (const [, m] of members) { if (!m.user.bot) { await m.roles.add(role).catch(() => {}); count++; } }
      message.reply({ embeds: [ok('Rol Masivo', `Se dio **${role.name}** a \`${count}\` miembros.`)] });
    }
  },
  {
    name: 'unroleall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageRoles)) return;
      const role = message.mentions.roles.first();
      if (!role) return message.reply({ embeds: [err('Menciona un rol.')] });
      const members = await message.guild.members.fetch();
      let count = 0;
      for (const [, m] of members) { if (m.roles.cache.has(role.id)) { await m.roles.remove(role).catch(() => {}); count++; } }
      message.reply({ embeds: [ok('Rol Removido Masivo', `Se quito **${role.name}** de \`${count}\` miembros.`)] });
    }
  },
  {
    name: 'vcmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply({ embeds: [err('El usuario no esta en un canal de voz.')] });
      await target.voice.setMute(true);
      message.reply({ embeds: [ok('Mute de Voz', `**${target.user.tag}** ha sido muteado en voz.`)] });
    }
  },
  {
    name: 'vcunmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply({ embeds: [err('El usuario no esta en un canal de voz.')] });
      await target.voice.setMute(false);
      message.reply({ embeds: [ok('Mute de Voz Removido', `**${target.user.tag}** ya puede hablar.`)] });
    }
  },
  {
    name: 'vckick',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply({ embeds: [err('El usuario no esta en un canal de voz.')] });
      await target.voice.disconnect();
      message.reply({ embeds: [ok('Desconectado de Voz', `**${target.user.tag}** fue desconectado.`)] });
    }
  },
  {
    name: 'vcban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      if (!client.db.config[message.guild.id].vcbans) client.db.config[message.guild.id].vcbans = [];
      client.db.config[message.guild.id].vcbans.push(target.id);
      client.save('config');
      if (target.voice.channel) await target.voice.disconnect().catch(() => {});
      message.reply({ embeds: [ok('Ban de Voz', `**${target.user.tag}** baneado de canales de voz.`)] });
    }
  },
  {
    name: 'vcunban',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MuteMembers)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const bans = client.db.config[message.guild.id]?.vcbans || [];
      const idx = bans.indexOf(target.id);
      if (idx === -1) return message.reply({ embeds: [err('El usuario no tiene ban de voz.')] });
      bans.splice(idx, 1);
      client.save('config');
      message.reply({ embeds: [ok('Ban de Voz Removido', `**${target.user.tag}** puede entrar a canales de voz.`)] });
    }
  },
  {
    name: 'move',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply({ embeds: [err('El usuario no esta en un canal de voz.')] });
      const ch = message.mentions.channels.first();
      if (!ch || ch.type !== 2) return message.reply({ embeds: [err('Menciona un canal de voz valido.')] });
      await target.voice.setChannel(ch);
      message.reply({ embeds: [ok('Miembro Movido', `**${target.user.tag}** movido a **${ch.name}**.`)] });
    }
  },
  {
    name: 'moveall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const channels = message.mentions.channels;
      const dest = channels.last();
      const origin = channels.size >= 2 ? channels.first() : message.member.voice?.channel;
      if (!origin) return message.reply({ embeds: [err('Unete a un canal de voz o menciona el canal de origen.')] });
      if (!dest || dest.type !== 2) return message.reply({ embeds: [err('Menciona un canal de voz de destino.')] });
      let count = 0;
      for (const [, m] of origin.members) { await m.voice.setChannel(dest).catch(() => {}); count++; }
      message.reply({ embeds: [ok('Miembros Movidos', `Se movieron \`${count}\` miembros a **${dest.name}**.`)] });
    }
  },
  {
    name: 'disconnectall',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.MoveMembers)) return;
      const ch = message.mentions.channels.first() || message.member.voice?.channel;
      if (!ch) return message.reply({ embeds: [err('Unete a un canal de voz o mencionalo.')] });
      let count = 0;
      for (const [, m] of ch.members) { await m.voice.disconnect().catch(() => {}); count++; }
      message.reply({ embeds: [ok('Desconexion Masiva', `Se desconectaron \`${count}\` miembros de **${ch.name}**.`)] });
    }
  },
  {
    name: 'deafen',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.DeafenMembers)) return;
      const target = message.mentions.members.first();
      if (!target?.voice.channel) return message.reply({ embeds: [err('El usuario no esta en un canal de voz.')] });
      await target.voice.setDeaf(true);
      message.reply({ embeds: [ok('Miembro Ensordecido', `**${target.user.tag}** ha sido ensordecido.`)] });
    }
  },
  {
    name: 'case',
    async execute(message, args, client) {
      const caseId = parseInt(args[0]);
      if (isNaN(caseId)) return message.reply({ embeds: [err('Proporciona un ID de caso.')] });
      const cases = client.db.cases[message.guild.id]?.list || [];
      const c = cases.find(x => x.id === caseId);
      if (!c) return message.reply({ embeds: [err('Caso no encontrado.')] });
      const embed = new EmbedBuilder().setColor(COLOR).setTitle(`Caso #${c.id} — ${c.type.toUpperCase()}`)
        .addFields({ name: 'Usuario', value: `<@${c.userId}>`, inline: true }, { name: 'Moderador', value: `<@${c.modId}>`, inline: true }, { name: 'Fecha', value: `<t:${Math.floor(c.timestamp / 1000)}:R>`, inline: true }, { name: 'Razon', value: c.reason })
        .setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'cases',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id);
      if (!cases.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription(`No hay casos para **${target.user.tag}**.`)] });
      const embed = new EmbedBuilder().setColor(COLOR).setTitle(`Casos — ${target.user.tag}`)
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .setDescription(cases.slice(-10).map(c => `**#${c.id}** \`${c.type}\` — ${c.reason}`).join('\n'))
        .setFooter({ text: `Total: ${cases.length}` }).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'history',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id);
      const warns = client.db.warns[message.guild.id]?.[target.id] || [];
      const embed = new EmbedBuilder().setColor(COLOR).setTitle(`Historial — ${target.user.tag}`)
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .addFields({ name: 'Casos', value: `${cases.length}`, inline: true }, { name: 'Advertencias', value: `${warns.length}`, inline: true });
      if (cases.length) embed.addFields({ name: 'Ultimos casos', value: cases.slice(-5).map(c => `**#${c.id}** \`${c.type}\` — ${c.reason}`).join('\n') });
      embed.setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'clearhistory',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const target = message.mentions.members.first();
      if (!target) return message.reply({ embeds: [err('Usuario no encontrado.')] });
      const guildId = message.guild.id;
      if (client.db.cases[guildId]) client.db.cases[guildId].list = client.db.cases[guildId].list.filter(c => c.userId !== target.id);
      if (client.db.warns[guildId]) client.db.warns[guildId][target.id] = [];
      client.save('cases'); client.save('warns');
      message.reply({ embeds: [ok('Historial Limpiado', `El historial de **${target.user.tag}** ha sido eliminado.`)] });
    }
  },
  {
    name: 'reason',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const caseId = parseInt(args[0]);
      const newReason = args.slice(1).join(' ');
      if (!newReason) return message.reply({ embeds: [err('Proporciona una nueva razon.')] });
      const cases = client.db.cases[message.guild.id]?.list || [];
      const c = cases.find(x => x.id === caseId);
      if (!c) return message.reply({ embeds: [err('Caso no encontrado.')] });
      c.reason = newReason;
      client.save('cases');
      message.reply({ embeds: [ok('Razon Actualizada', `Caso **#${caseId}** actualizado.`)] });
    }
  },
  {
    name: 'note',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ModerateMembers)) return;
      const sub = args[0]?.toLowerCase();
      const target = message.mentions.members.first();
      const guildId = message.guild.id;
      if (!client.db.notes[guildId]) client.db.notes[guildId] = {};
      if (sub === 'add') {
        if (!target) return message.reply({ embeds: [err('Menciona un usuario.')] });
        const text = args.slice(2).join(' ');
        if (!text) return message.reply({ embeds: [err('Escribe el texto de la nota.')] });
        if (!client.db.notes[guildId][target.id]) client.db.notes[guildId][target.id] = [];
        client.db.notes[guildId][target.id].push({ text, by: message.author.id, at: Date.now() });
        client.save('notes');
        message.reply({ embeds: [ok('Nota Agregada', `Nota agregada a **${target.user.tag}**.`)] });
      } else if (sub === 'view') {
        if (!target) return message.reply({ embeds: [err('Menciona un usuario.')] });
        const notes = client.db.notes[guildId][target.id] || [];
        if (!notes.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('Sin notas.')] });
        message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle(`Notas — ${target.user.tag}`).setDescription(notes.map((n, i) => `**#${i + 1}** — ${n.text}`).join('\n\n'))] });
      } else if (sub === 'delete') {
        if (!target) return message.reply({ embeds: [err('Menciona un usuario.')] });
        const idx = parseInt(args[2]) - 1;
        const notes = client.db.notes[guildId][target.id] || [];
        if (isNaN(idx) || !notes[idx]) return message.reply({ embeds: [err('Nota no encontrada.')] });
        notes.splice(idx, 1);
        client.save('notes');
        message.reply({ embeds: [ok('Nota Eliminada', 'La nota ha sido eliminada.')] });
      } else message.reply({ embeds: [err('Uso: `,note add/view/delete @usuario [texto]`')] });
    }
  },
  {
    name: 'modstats',
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.modId === target.id);
      const counts = {};
      cases.forEach(c => { counts[c.type] = (counts[c.type] || 0) + 1; });
      const embed = new EmbedBuilder().setColor(COLOR).setTitle(`Stats de Moderacion — ${target.user.tag}`)
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .setDescription(Object.keys(counts).length ? Object.entries(counts).map(([t, n]) => `**${t}:** ${n}`).join('\n') : 'Sin acciones registradas.')
        .addFields({ name: 'Total', value: `${cases.length}`, inline: true }).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'jailedlist',
    async execute(message, args, client) {
      const jailRole = message.guild.roles.cache.find(r => r.name === 'Jailed');
      if (!jailRole) return message.reply({ embeds: [err('Rol Jailed no encontrado.')] });
      const jailed = message.guild.members.cache.filter(m => m.roles.cache.has(jailRole.id));
      if (!jailed.size) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay miembros en jail.')] });
      message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle('Miembros en Jail').setDescription(jailed.map(m => `**${m.user.tag}**`).join('\n')).setFooter({ text: `Total: ${jailed.size}` })] });
    }
  },
  {
    name: 'bannedlist',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.BanMembers)) return;
      const bans = await message.guild.bans.fetch();
      if (!bans.size) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay usuarios baneados.')] });
      message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle('Usuarios Baneados').setDescription(bans.first(20).map(b => `**${b.user.tag}** — ${b.reason || 'Sin razon'}`).join('\n')).setFooter({ text: `Total: ${bans.size}` })] });
    }
  },
  {
    name: 'antispam',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const state = args[0]?.toLowerCase() === 'on';
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      client.db.config[message.guild.id].antispam = state;
      client.save('config');
      message.reply({ embeds: [ok('Antispam', `El antispam ha sido **${state ? 'activado' : 'desactivado'}**.`)] });
    }
  },
  {
    name: 'mentionspam',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const state = args[0]?.toLowerCase() === 'on';
      if (!client.db.config[message.guild.id]) client.db.config[message.guild.id] = {};
      client.db.config[message.guild.id].mentionspam = state;
      client.save('config');
      message.reply({ embeds: [ok('Proteccion de Menciones', `Proteccion contra spam de menciones **${state ? 'activada' : 'desactivada'}**.`)] });
    }
  },
  {
    name: 'filter',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.ManageMessages)) return;
      const sub = args[0]?.toLowerCase();
      const guildId = message.guild.id;
      if (!client.db.filters[guildId]) client.db.filters[guildId] = { words: [] };
      if (sub === 'add') {
        const word = args[1];
        if (!word) return message.reply({ embeds: [err('Proporciona una palabra.')] });
        client.db.filters[guildId].words.push(word);
        client.save('filters');
        message.reply({ embeds: [ok('Filtro Actualizado', `\`${word}\` agregada al filtro.`)] });
      } else if (sub === 'remove') {
        const word = args[1];
        client.db.filters[guildId].words = client.db.filters[guildId].words.filter(w => w !== word);
        client.save('filters');
        message.reply({ embeds: [ok('Filtro Actualizado', `\`${word}\` removida del filtro.`)] });
      } else if (sub === 'list') {
        const words = client.db.filters[guildId].words;
        message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle('Palabras Filtradas').setDescription(words.length ? words.map(w => `\`${w}\``).join(', ') : 'No hay palabras filtradas.')] });
      } else message.reply({ embeds: [err('Uso: `,filter add/remove/list [palabra]`')] });
    }
  },
  {
    name: 'modlog',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (args[0]?.toLowerCase() === 'disable') {
        delete client.db.config[guildId].modlog;
        client.save('config');
        return message.reply({ embeds: [ok('Modlog Desactivado', 'Los logs de moderacion han sido desactivados.')] });
      }
      const ch = message.mentions.channels.first();
      if (!ch) return message.reply({ embeds: [err('Menciona el canal.\nUso: `,modlog #canal` | `,modlog disable`')] });
      client.db.config[guildId].modlog = ch.id;
      client.save('config');
      message.reply({ embeds: [ok('Modlog Configurado', `Los logs de moderacion se enviaran a <#${ch.id}>.\n\nSe registraran: ban, unban, kick, mute, timeout, jail, warn y mas.`)] });
    }
  },
  {
    name: 'setup',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const guild = message.guild;
      const msg = await message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('Configurando sistema de jail...')] });
      const jailRole = guild.roles.cache.find(r => r.name === 'Jailed') || await guild.roles.create({ name: 'Jailed', color: '#818386' });
      guild.channels.cache.forEach(c => { if (c.isTextBased() || c.type === 2) c.permissionOverwrites.edit(jailRole, { ViewChannel: false, SendMessages: false, Connect: false }).catch(() => {}); });
      const jailCh = guild.channels.cache.find(c => c.name === 'jail') || await guild.channels.create({ name: 'jail', permissionOverwrites: [{ id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] }, { id: jailRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] });
      const jailLog = guild.channels.cache.find(c => c.name === 'jail-log') || await guild.channels.create({ name: 'jail-log', permissionOverwrites: [{ id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] }] });
      await msg.edit({ embeds: [ok('Setup Completado', null, [{ name: 'Rol Jailed', value: `@${jailRole.name}`, inline: true }, { name: 'Canal Jail', value: `<#${jailCh.id}>`, inline: true }, { name: 'Canal Logs', value: `<#${jailLog.id}>`, inline: true }])] });
    }
  },
  {
    name: 'setupmute',
    async execute(message, args, client) {
      if (!checkPerms(message, PermissionFlagsBits.Administrator)) return;
      const guild = message.guild;
      const msg = await message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('Creando roles de silencio...')] });
      const muted = guild.roles.cache.find(r => r.name === 'Muted') || await guild.roles.create({ name: 'Muted', color: '#818386' });
      const imgMuted = guild.roles.cache.find(r => r.name === 'Image Muted') || await guild.roles.create({ name: 'Image Muted', color: '#818386' });
      const reactMuted = guild.roles.cache.find(r => r.name === 'Reaction Muted') || await guild.roles.create({ name: 'Reaction Muted', color: '#818386' });
      guild.channels.cache.filter(c => c.isTextBased()).forEach(c => {
        c.permissionOverwrites.edit(muted, { SendMessages: false }).catch(() => {});
        c.permissionOverwrites.edit(imgMuted, { AttachFiles: false, EmbedLinks: false }).catch(() => {});
        c.permissionOverwrites.edit(reactMuted, { AddReactions: false }).catch(() => {});
      });
      await msg.edit({ embeds: [ok('Setup Mute Completado', 'Los roles de silencio fueron creados y aplicados en todos los canales.', [{ name: 'Roles', value: `@${muted.name}, @${imgMuted.name}, @${reactMuted.name}` }])] });
    }
  },
];

module.exports = commands;
