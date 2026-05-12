const { PermissionFlagsBits, EmbedBuilder, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const COLOR = 0x0f0f0f;
const ERR = 0xe74c3c;

function ok(title, desc, fields = []) {
  const e = new EmbedBuilder().setColor(COLOR).setTitle(title).setTimestamp();
  if (desc) e.setDescription(desc);
  if (fields.length) e.addFields(fields);
  return e;
}
function err(desc) { return new EmbedBuilder().setColor(ERR).setDescription(desc); }
function adminOnly(message) {
  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    message.reply({ embeds: [err('No tienes permisos para usar este comando.')] });
    return false;
  }
  return true;
}

const commands = [
  {
    name: 'prefix',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      const newPrefix = args[0];
      if (!newPrefix) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription(`Prefijo actual: \`${client.getPrefix(guildId)}\``)] });
      if (newPrefix.length > 5) return message.reply({ embeds: [err('El prefijo no puede tener mas de 5 caracteres.')] });
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      client.db.config[guildId].prefix = newPrefix;
      client.save('config');
      message.reply({ embeds: [ok('Prefijo Actualizado', `El nuevo prefijo es \`${newPrefix}\`\nEjemplo: \`${newPrefix}help\``)] });
    }
  },
  {
    name: 'welcome',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply({ embeds: [err('Menciona un canal.')] });
        if (!client.db.config[guildId].welcome) client.db.config[guildId].welcome = {};
        client.db.config[guildId].welcome.channelId = ch.id;
        client.save('config');
        return message.reply({ embeds: [ok('Bienvenida Configurada', `El canal de bienvenida es <#${ch.id}>.`)] });
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!msg) return message.reply({ embeds: [err('Escribe el mensaje. Variables: `{user}`, `{server}`, `{membercount}`')] });
        if (!client.db.config[guildId].welcome) client.db.config[guildId].welcome = {};
        client.db.config[guildId].welcome.message = msg;
        client.save('config');
        return message.reply({ embeds: [ok('Mensaje de Bienvenida', `Mensaje configurado:\n\`\`\`${msg}\`\`\``)] });
      }
      if (sub === 'disable') {
        delete client.db.config[guildId].welcome;
        client.save('config');
        return message.reply({ embeds: [ok('Bienvenida Desactivada', 'Los mensajes de bienvenida han sido desactivados.')] });
      }
      if (sub === 'test') {
        await sendWelcome(message.member, client, message.guild.id);
        return message.reply({ embeds: [ok('Prueba Enviada', 'Se envio el mensaje de bienvenida de prueba.')] });
      }
      message.reply({ embeds: [err('Uso: `,welcome channel #canal` | `,welcome message <texto>` | `,welcome disable` | `,welcome test`')] });
    }
  },
  {
    name: 'goodbye',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply({ embeds: [err('Menciona un canal.')] });
        if (!client.db.config[guildId].goodbye) client.db.config[guildId].goodbye = {};
        client.db.config[guildId].goodbye.channelId = ch.id;
        client.save('config');
        return message.reply({ embeds: [ok('Despedida Configurada', `Canal: <#${ch.id}>`)] });
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!client.db.config[guildId].goodbye) client.db.config[guildId].goodbye = {};
        client.db.config[guildId].goodbye.message = msg;
        client.save('config');
        return message.reply({ embeds: [ok('Mensaje de Despedida', `Mensaje configurado.`)] });
      }
      if (sub === 'disable') {
        delete client.db.config[guildId].goodbye;
        client.save('config');
        return message.reply({ embeds: [ok('Despedida Desactivada', 'Los mensajes de despedida han sido desactivados.')] });
      }
      message.reply({ embeds: [err('Uso: `,goodbye channel #canal` | `,goodbye message <texto>` | `,goodbye disable`')] });
    }
  },
  {
    name: 'boost',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply({ embeds: [err('Menciona un canal.')] });
        if (!client.db.config[guildId].boost) client.db.config[guildId].boost = {};
        client.db.config[guildId].boost.channelId = ch.id;
        client.save('config');
        return message.reply({ embeds: [ok('Canal de Boost', `Canal configurado: <#${ch.id}>`)] });
      }
      if (sub === 'message') {
        const msg = args.slice(1).join(' ');
        if (!client.db.config[guildId].boost) client.db.config[guildId].boost = {};
        client.db.config[guildId].boost.message = msg;
        client.save('config');
        return message.reply({ embeds: [ok('Mensaje de Boost', 'Mensaje configurado. Variables: `{user}`, `{server}`')] });
      }
      message.reply({ embeds: [err('Uso: `,boost channel #canal` | `,boost message <texto>`')] });
    }
  },
  {
    name: 'autorole',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      const sub = args[0]?.toLowerCase();
      if (sub === 'set') {
        const role = message.mentions.roles.first();
        if (!role) return message.reply({ embeds: [err('Menciona un rol.')] });
        client.db.config[guildId].autoRole = role.id;
        client.save('config');
        return message.reply({ embeds: [ok('Auto Rol Configurado', `El rol **${role.name}** se dara automaticamente a nuevos miembros.`)] });
      }
      if (sub === 'disable') {
        delete client.db.config[guildId].autoRole;
        client.save('config');
        return message.reply({ embeds: [ok('Auto Rol Desactivado', 'El rol automatico ha sido desactivado.')] });
      }
      message.reply({ embeds: [err('Uso: `,autorole set @rol` | `,autorole disable`')] });
    }
  },
  {
    name: 'staffrole',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].staffRoles) client.db.config[guildId].staffRoles = [];
      const sub = args[0]?.toLowerCase();
      const role = message.mentions.roles.first();
      if (!role) return message.reply({ embeds: [err('Menciona un rol.')] });
      if (sub === 'add') {
        if (!client.db.config[guildId].staffRoles.includes(role.id)) client.db.config[guildId].staffRoles.push(role.id);
        client.save('config');
        return message.reply({ embeds: [ok('Rol de Staff', `**${role.name}** agregado como rol de staff.`)] });
      }
      if (sub === 'remove') {
        client.db.config[guildId].staffRoles = client.db.config[guildId].staffRoles.filter(id => id !== role.id);
        client.save('config');
        return message.reply({ embeds: [ok('Rol de Staff', `**${role.name}** removido de los roles de staff.`)] });
      }
      message.reply({ embeds: [err('Uso: `,staffrole add/remove @rol`')] });
    }
  },
  {
    name: 'logging',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].logs) client.db.config[guildId].logs = {};
      const sub = args[0]?.toLowerCase();
      const ch = message.mentions.channels.first();
      const validTypes = { messagedelete: 'messageDelete', messageedit: 'messageEdit', ban: 'ban', kick: 'kick', join: 'join', leave: 'leave', role: 'role', channel: 'channel' };
      if (sub === 'disable') {
        client.db.config[guildId].logs = {};
        client.save('config');
        return message.reply({ embeds: [ok('Logs Desactivados', 'Todos los logs han sido desactivados.')] });
      }
      if (sub === 'view') {
        const logs = client.db.config[guildId].logs;
        const embed = new EmbedBuilder().setColor(COLOR).setTitle('Configuracion de Logs');
        if (!Object.keys(logs).length) embed.setDescription('No hay logs configurados.');
        else embed.addFields(Object.entries(logs).map(([type, chId]) => ({ name: type, value: `<#${chId}>`, inline: true })));
        return message.reply({ embeds: [embed] });
      }
      if (validTypes[sub]) {
        if (!ch) return message.reply({ embeds: [err('Menciona un canal.')] });
        client.db.config[guildId].logs[validTypes[sub]] = ch.id;
        client.save('config');
        return message.reply({ embeds: [ok('Log Configurado', `Logs de **${sub}** se enviaran a <#${ch.id}>.`)] });
      }
      message.reply({ embeds: [err(`Uso: \`,logging <tipo> #canal\`\nTipos: ${Object.keys(validTypes).join(', ')}\n\`,logging disable\` | \`,logging view\``)] });
    }
  },
  {
    name: 'voicemaster',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      const sub = args[0]?.toLowerCase();
      if (sub === 'setup') {
        const guild = message.guild;
        const msg = await message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('Configurando VoiceMaster...')] });
        const category = await guild.channels.create({ name: 'Canales de Voz', type: ChannelType.GuildCategory }).catch(() => null);
        const creatorCh = await guild.channels.create({ name: 'Unirse para Crear', type: ChannelType.GuildVoice, parent: category }).catch(() => null);
        if (!creatorCh) return msg.edit({ embeds: [err('No se pudo crear el canal.')] });

        // Interface channel
        const interfaceCh = await guild.channels.create({ name: 'control-de-voz', parent: category, permissionOverwrites: [{ id: guild.roles.everyone, deny: [PermissionFlagsBits.SendMessages] }] }).catch(() => null);

        client.db.voicemaster[guildId] = { creatorChannelId: creatorCh.id, categoryId: category?.id || null, interfaceChannelId: interfaceCh?.id || null };
        client.save('voicemaster');

        // Send interface panel
        if (interfaceCh) await sendVoiceInterface(interfaceCh);

        await msg.edit({ embeds: [ok('VoiceMaster Configurado', null, [
          { name: 'Canal Creador', value: `<#${creatorCh.id}>`, inline: true },
          { name: 'Canal Control', value: interfaceCh ? `<#${interfaceCh.id}>` : 'No creado', inline: true },
          { name: 'Como usar', value: 'Unete a **Unirse para Crear** y se creara tu canal automaticamente.', inline: false },
        ])] });
        return;
      }
      if (sub === 'disable') {
        delete client.db.voicemaster[guildId];
        client.save('voicemaster');
        return message.reply({ embeds: [ok('VoiceMaster Desactivado', 'El sistema de canales de voz ha sido desactivado.')] });
      }
      message.reply({ embeds: [err('Uso: `,voicemaster setup` | `,voicemaster disable`')] });
    }
  },
  {
    name: 'reactionrole', aliases: ['rr'],
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.reactionroles[guildId]) client.db.reactionroles[guildId] = [];
      const sub = args[0]?.toLowerCase();
      if (sub === 'add') {
        const msgId = args[1];
        const emoji = args[2];
        const role = message.mentions.roles.first();
        if (!msgId || !emoji || !role) return message.reply({ embeds: [err('Uso: `,reactionrole add <messageID> <emoji> @rol`')] });
        const ch = message.mentions.channels.first() || message.channel;
        const targetMsg = await ch.messages.fetch(msgId).catch(() => null);
        if (!targetMsg) return message.reply({ embeds: [err('Mensaje no encontrado.')] });
        await targetMsg.react(emoji).catch(() => {});
        client.db.reactionroles[guildId].push({ messageId: msgId, emoji, roleId: role.id, channelId: ch.id });
        client.save('reactionroles');
        return message.reply({ embeds: [ok('Reaction Role Agregado', `${emoji} → **${role.name}**`)] });
      }
      if (sub === 'remove') {
        const msgId = args[1]; const emoji = args[2];
        client.db.reactionroles[guildId] = client.db.reactionroles[guildId].filter(r => !(r.messageId === msgId && r.emoji === emoji));
        client.save('reactionroles');
        return message.reply({ embeds: [ok('Reaction Role Eliminado', 'El reaction role ha sido removido.')] });
      }
      if (sub === 'list') {
        const rrs = client.db.reactionroles[guildId];
        if (!rrs.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay reaction roles configurados.')] });
        const embed = new EmbedBuilder().setColor(COLOR).setTitle('Reaction Roles')
          .addFields(rrs.map(r => ({ name: r.emoji, value: `<@&${r.roleId}> en <#${r.channelId}>`, inline: true })));
        return message.reply({ embeds: [embed] });
      }
      message.reply({ embeds: [err('Uso: `,reactionrole add <msgID> <emoji> @rol` | `,reactionrole remove <msgID> <emoji>` | `,reactionrole list`')] });
    }
  },
  {
    name: 'trigger',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.triggers[guildId]) client.db.triggers[guildId] = [];
      const sub = args[0]?.toLowerCase();
      if (sub === 'add') {
        const trigger = args[1]; const emoji = args[2];
        if (!trigger || !emoji) return message.reply({ embeds: [err('Uso: `,trigger add <palabra> <emoji>`')] });
        client.db.triggers[guildId].push({ trigger, emoji });
        client.save('triggers');
        return message.reply({ embeds: [ok('Trigger Agregado', `Cuando alguien escriba \`${trigger}\`, reaccionare con ${emoji}`)] });
      }
      if (sub === 'remove') {
        client.db.triggers[guildId] = client.db.triggers[guildId].filter(t => t.trigger !== args[1]);
        client.save('triggers');
        return message.reply({ embeds: [ok('Trigger Eliminado', `Trigger \`${args[1]}\` removido.`)] });
      }
      if (sub === 'list') {
        const triggers = client.db.triggers[guildId];
        if (!triggers.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay triggers configurados.')] });
        const embed = new EmbedBuilder().setColor(COLOR).setTitle('Reaction Triggers')
          .addFields(triggers.map(t => ({ name: t.trigger, value: t.emoji, inline: true })));
        return message.reply({ embeds: [embed] });
      }
      message.reply({ embeds: [err('Uso: `,trigger add/remove/list [palabra] [emoji]`')] });
    }
  },
  {
    name: 'levelreward', aliases: ['levelrewards'],
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].levelRewards) client.db.config[guildId].levelRewards = [];
      const sub = args[0]?.toLowerCase();
      if (sub === 'add') {
        const level = parseInt(args[1]); const role = message.mentions.roles.first();
        if (isNaN(level) || !role) return message.reply({ embeds: [err('Uso: `,levelreward add <nivel> @rol`')] });
        client.db.config[guildId].levelRewards.push({ level, roleId: role.id });
        client.save('config');
        return message.reply({ embeds: [ok('Recompensa de Nivel', `Nivel **${level}** → **${role.name}**`)] });
      }
      if (sub === 'remove') {
        const level = parseInt(args[1]);
        client.db.config[guildId].levelRewards = client.db.config[guildId].levelRewards.filter(r => r.level !== level);
        client.save('config');
        return message.reply({ embeds: [ok('Recompensa Eliminada', `Recompensa del nivel **${level}** eliminada.`)] });
      }
      if (sub === 'list') {
        const rewards = client.db.config[guildId].levelRewards;
        if (!rewards.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay recompensas de nivel configuradas.')] });
        const embed = new EmbedBuilder().setColor(COLOR).setTitle('Recompensas de Nivel')
          .addFields(rewards.sort((a, b) => a.level - b.level).map(r => ({ name: `Nivel ${r.level}`, value: `<@&${r.roleId}>`, inline: true })));
        return message.reply({ embeds: [embed] });
      }
      if (sub === 'channel') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply({ embeds: [err('Menciona un canal.')] });
        client.db.config[guildId].levelChannel = ch.id;
        client.save('config');
        return message.reply({ embeds: [ok('Canal de Niveles', `Los mensajes de subida de nivel se enviaran a <#${ch.id}>.`)] });
      }
      message.reply({ embeds: [err('Uso: `,levelreward add <nivel> @rol` | `,levelreward remove <nivel>` | `,levelreward list` | `,levelreward channel #canal`')] });
    }
  },
  {
    name: 'rank',
    async execute(message, args, client) {
      const guildId = message.guild.id;
      const target = message.mentions.members.first() || message.member;
      const lvlData = client.db.levels[guildId]?.[target.id] || { xp: 0, level: 0 };
      const xpNeeded = lvlData.level * 100 + 100;
      const barFilled = Math.round((lvlData.xp / xpNeeded) * 10);
      const bar = '█'.repeat(barFilled) + '░'.repeat(10 - barFilled);
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: target.user.tag, iconURL: target.user.displayAvatarURL({ dynamic: true }) })
        .setTitle('Rango')
        .addFields(
          { name: 'Nivel', value: `${lvlData.level}`, inline: true },
          { name: 'XP', value: `${lvlData.xp}/${xpNeeded}`, inline: true },
          { name: 'Progreso', value: `\`[${bar}]\``, inline: false },
        ).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'leaderboard', aliases: ['lb'],
    async execute(message, args, client) {
      const guildId = message.guild.id;
      const data = client.db.levels[guildId] || {};
      const sorted = Object.entries(data).sort((a, b) => b[1].level - a[1].level || b[1].xp - a[1].xp).slice(0, 10);
      if (!sorted.length) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay datos de nivel aun.')] });
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: message.guild.name, iconURL: message.guild.iconURL({ dynamic: true }) || undefined })
        .setTitle('Tabla de Clasificacion')
        .setDescription(sorted.map(([userId, d], i) => `**#${i + 1}** <@${userId}> — Nivel ${d.level}`).join('\n'))
        .setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'serverinfo', aliases: ['si'],
    async execute(message, args, client) {
      const guild = message.guild;
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: guild.name, iconURL: guild.iconURL({ dynamic: true }) || undefined })
        .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
        .addFields(
          { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
          { name: 'Miembros', value: `${guild.memberCount}`, inline: true },
          { name: 'Canales', value: `${guild.channels.cache.size}`, inline: true },
          { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
          { name: 'Nivel de Boost', value: `${guild.premiumTier}`, inline: true },
          { name: 'Creado', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
        ).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'userinfo', aliases: ['ui', 'whois'],
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const cases = (client.db.cases[message.guild.id]?.list || []).filter(c => c.userId === target.id).length;
      const warns = (client.db.warns[message.guild.id]?.[target.id] || []).length;
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: target.user.tag, iconURL: target.user.displayAvatarURL({ dynamic: true }) })
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields(
          { name: 'ID', value: target.id, inline: true },
          { name: 'Apodo', value: target.nickname || 'Ninguno', inline: true },
          { name: 'Se Unio', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
          { name: 'Cuenta Creada', value: `<t:${Math.floor(target.user.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Casos', value: `${cases}`, inline: true },
          { name: 'Advertencias', value: `${warns}`, inline: true },
          { name: 'Roles', value: target.roles.cache.filter(r => r.name !== '@everyone').map(r => r.toString()).join(' ').slice(0, 1024) || 'Ninguno', inline: false },
        ).setTimestamp();
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'avatar', aliases: ['av'],
    async execute(message, args, client) {
      const target = message.mentions.members.first() || message.member;
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: target.user.tag, iconURL: target.user.displayAvatarURL({ dynamic: true }) })
        .setImage(target.user.displayAvatarURL({ dynamic: true, size: 1024 }));
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'snipe',
    async execute(message, args, client) {
      if (!client._snipeCache) client._snipeCache = new Map();
      const snipe = client._snipeCache.get(message.channel.id);
      if (!snipe) return message.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setDescription('No hay mensajes eliminados recientes en este canal.')] });
      const embed = new EmbedBuilder().setColor(COLOR)
        .setAuthor({ name: snipe.author, iconURL: snipe.avatar })
        .setDescription(snipe.content || 'Sin contenido de texto')
        .setFooter({ text: 'Mensaje eliminado' })
        .setTimestamp(snipe.timestamp);
      message.reply({ embeds: [embed] });
    }
  },
];

async function sendVoiceInterface(channel) {
  const embed = new EmbedBuilder()
    .setColor(0x0f0f0f)
    .setTitle('Control de Canal de Voz')
    .setDescription('Usa los botones para controlar tu canal de voz temporal.')
    .addFields(
      { name: 'Limitar', value: 'Establece el maximo de usuarios', inline: true },
      { name: 'Cerrar / Abrir', value: 'Bloquea o desbloquea el canal', inline: true },
      { name: 'Ocultar / Mostrar', value: 'Hace el canal invisible', inline: true },
      { name: 'Expulsar', value: 'Saca a alguien del canal', inline: true },
      { name: 'Bloquear', value: 'Impide que alguien entre', inline: true },
      { name: 'Lista blanca', value: 'Solo ciertos usuarios pueden entrar', inline: true },
    );

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('vc_limit').setLabel('Limitar').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('vc_lock').setLabel('Cerrar').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('vc_unlock').setLabel('Abrir').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('vc_hide').setLabel('Ocultar').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('vc_show').setLabel('Mostrar').setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('vc_kick').setLabel('Expulsar').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('vc_ban').setLabel('Bloquear').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('vc_whitelist').setLabel('Lista Blanca').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('vc_rename').setLabel('Renombrar').setStyle(ButtonStyle.Secondary),
  );

  await channel.send({ embeds: [embed], components: [row1, row2] });
}

module.exports = commands;
module.exports.sendWelcome = sendWelcome;
module.exports.sendVoiceInterface = sendVoiceInterface;

async function sendWelcome(member, client, guildId) {
  const cfg = client.db.config[guildId];
  if (!cfg?.welcome?.channelId) return;
  const ch = member.guild.channels.cache.get(cfg.welcome.channelId);
  if (!ch) return;
  const msg = (cfg.welcome.message || 'Bienvenido {user} a **{server}**!')
    .replace('{user}', member.toString())
    .replace('{server}', member.guild.name)
    .replace('{membercount}', member.guild.memberCount);
  const embed = new EmbedBuilder()
    .setColor(0x0f0f0f)
    .setAuthor({ name: member.guild.name, iconURL: member.guild.iconURL({ dynamic: true }) || undefined })
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .setDescription(msg)
    .addFields(
      { name: 'Miembro', value: member.user.tag, inline: true },
      { name: 'Cuenta Creada', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
      { name: 'Miembro #', value: `${member.guild.memberCount}`, inline: true },
    )
    .setTimestamp();
  ch.send({ embeds: [embed] }).catch(() => {});
}
