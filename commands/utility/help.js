const { EmbedBuilder } = require('discord.js');

const CATS = {
  moderacion: {
    label: 'Moderacion',
    desc: 'Gestiona miembros, canales y mensajes del servidor.',
    cmds: [
      { name: 'ban',           usage: ',ban @usuario [razon]',          desc: 'Banea a un miembro permanentemente.' },
      { name: 'unban',         usage: ',unban <ID>',                    desc: 'Desbanea a un usuario por su ID.' },
      { name: 'softban',       usage: ',softban @usuario [razon]',      desc: 'Banea y desbanea para limpiar mensajes.' },
      { name: 'hardban',       usage: ',hardban @usuario [razon]',      desc: 'Ban permanente sin posibilidad de unban.' },
      { name: 'tempban',       usage: ',tempban @usuario <dur> [razon]',desc: 'Ban temporal. Ej: 1d, 2h, 30m.' },
      { name: 'hackban',       usage: ',hackban <ID1> <ID2>',           desc: 'Banea usuarios por ID sin que esten en el servidor.' },
      { name: 'massban',       usage: ',massban @u1 @u2 ...',           desc: 'Banea a multiples usuarios a la vez.' },
      { name: 'kick',          usage: ',kick @usuario [razon]',         desc: 'Expulsa a un miembro del servidor.' },
      { name: 'masskick',      usage: ',masskick @u1 @u2 ...',          desc: 'Expulsa a multiples miembros a la vez.' },
      { name: 'mute',          usage: ',mute @usuario [razon]',         desc: 'Silencia a un miembro. Requiere ,setupmute.' },
      { name: 'unmute',        usage: ',unmute @usuario',               desc: 'Quita el silencio a un miembro.' },
      { name: 'imagemute',     usage: ',imagemute @usuario',            desc: 'Impide que el usuario envie imagenes.' },
      { name: 'reactionmute',  usage: ',reactionmute @usuario',         desc: 'Impide que el usuario agregue reacciones.' },
      { name: 'timeout',       usage: ',timeout @usuario <dur> [razon]',desc: 'Timeout nativo de Discord. Ej: 10m, 1h.' },
      { name: 'jail',          usage: ',jail @usuario [razon]',         desc: 'Encierra al miembro en #jail. Requiere ,setup.' },
      { name: 'unjail',        usage: ',unjail @usuario',               desc: 'Libera al miembro del jail y restaura sus roles.' },
      { name: 'warn',          usage: ',warn @usuario <razon>',         desc: 'Emite una advertencia formal al miembro.' },
      { name: 'warns',         usage: ',warns @usuario',                desc: 'Muestra todas las advertencias de un miembro.' },
      { name: 'delwarn',       usage: ',delwarn @usuario <numero>',     desc: 'Elimina una advertencia especifica.' },
      { name: 'clearwarns',    usage: ',clearwarns @usuario',           desc: 'Borra todas las advertencias de un miembro.' },
      { name: 'purge',         usage: ',purge <cantidad>',              desc: 'Elimina mensajes en masa. Max 100.' },
      { name: 'nuke',          usage: ',nuke',                          desc: 'Clona el canal y borra el original.' },
      { name: 'lock',          usage: ',lock [#canal]',                 desc: 'Bloquea un canal. Nadie puede escribir.' },
      { name: 'unlock',        usage: ',unlock [#canal]',               desc: 'Desbloquea un canal bloqueado.' },
      { name: 'hide',          usage: ',hide [#canal]',                 desc: 'Oculta un canal a todos los miembros.' },
      { name: 'reveal',        usage: ',reveal [#canal]',               desc: 'Revela un canal oculto.' },
      { name: 'slowmode',      usage: ',slowmode [#canal] <segundos>',  desc: 'Activa el modo lento. 0 para desactivar.' },
      { name: 'imagesonly',    usage: ',imagesonly [#canal]',           desc: 'Restringe el canal a solo imagenes.' },
      { name: 'botsonly',      usage: ',botsonly [#canal]',             desc: 'Restringe el canal para solo bots.' },
      { name: 'stripstaff',    usage: ',stripstaff @usuario',           desc: 'Quita todos los roles de staff. Requiere ,staffrole.' },
      { name: 'role',          usage: ',role add/remove @usuario @rol', desc: 'Da o quita un rol a un miembro.' },
      { name: 'roleall',       usage: ',roleall @rol',                  desc: 'Da un rol a todos los miembros.' },
      { name: 'unroleall',     usage: ',unroleall @rol',                desc: 'Quita un rol de todos los miembros.' },
      { name: 'antispam',      usage: ',antispam on/off',               desc: 'Activa deteccion automatica de spam.' },
      { name: 'mentionspam',   usage: ',mentionspam on/off',            desc: 'Proteccion contra spam de menciones.' },
      { name: 'filter',        usage: ',filter add/remove/list [word]', desc: 'Gestiona el filtro de palabras.' },
      { name: 'modlog',        usage: ',modlog #canal / disable',       desc: 'Canal de logs de todas las acciones de mod.' },
      { name: 'case',          usage: ',case <ID>',                     desc: 'Muestra los detalles de un caso.' },
      { name: 'cases',         usage: ',cases @usuario',                desc: 'Todos los casos de moderacion de un miembro.' },
      { name: 'history',       usage: ',history @usuario',              desc: 'Historial completo de un miembro.' },
      { name: 'clearhistory',  usage: ',clearhistory @usuario',         desc: 'Borra todo el historial de un miembro.' },
      { name: 'reason',        usage: ',reason <ID> <nueva razon>',     desc: 'Edita la razon de un caso.' },
      { name: 'note',          usage: ',note add/view/delete @u [text]',desc: 'Notas privadas sobre un miembro.' },
      { name: 'modstats',      usage: ',modstats [@moderador]',         desc: 'Estadisticas de acciones de un moderador.' },
      { name: 'jailedlist',    usage: ',jailedlist',                    desc: 'Lista todos los miembros en jail.' },
      { name: 'bannedlist',    usage: ',bannedlist',                    desc: 'Lista todos los usuarios baneados.' },
      { name: 'setup',         usage: ',setup',                         desc: 'Crea rol Jailed, #jail y #jail-log.' },
      { name: 'setupmute',     usage: ',setupmute',                     desc: 'Crea roles Muted, Image Muted, Reaction Muted.' },
    ]
  },
  seguridad: {
    label: 'Seguridad',
    desc: 'Protege el servidor contra raids, nukes y abusos.',
    cmds: [
      { name: 'antinuke',  usage: ',antinuke enable/disable/ban/kick/channel/role/webhook/punishment/whitelist/logs', desc: 'Sistema de proteccion contra nukes. Detecta acciones masivas y castiga al responsable.' },
      { name: 'antiraid',  usage: ',antiraid massjoin/avatar/age/whitelist/lockdown/unlockdown',                     desc: 'Proteccion contra raids. Verifica avatar, edad de cuenta y detecta entradas masivas.' },
      { name: 'fakeperm',  usage: ',fakeperm add/remove/list @rol <permiso>',                                        desc: 'Restringe permisos peligrosos de un rol aunque Discord los muestre como activos.' },
    ]
  },
  voz: {
    label: 'Voz',
    desc: 'Controla miembros en canales de voz.',
    cmds: [
      { name: 'vcmute',        usage: ',vcmute @usuario',               desc: 'Mutea a un miembro en su canal de voz.' },
      { name: 'vcunmute',      usage: ',vcunmute @usuario',             desc: 'Quita el mute de voz a un miembro.' },
      { name: 'vckick',        usage: ',vckick @usuario',               desc: 'Desconecta a un miembro del canal de voz.' },
      { name: 'vcban',         usage: ',vcban @usuario',                desc: 'Banea a un miembro de todos los canales de voz.' },
      { name: 'vcunban',       usage: ',vcunban @usuario',              desc: 'Quita el ban de voz a un miembro.' },
      { name: 'move',          usage: ',move @usuario #canal-voz',      desc: 'Mueve a un miembro a otro canal de voz.' },
      { name: 'moveall',       usage: ',moveall [#origen] #destino',    desc: 'Mueve a todos de un canal a otro.' },
      { name: 'disconnectall', usage: ',disconnectall [#canal]',        desc: 'Desconecta a todos de un canal de voz.' },
      { name: 'deafen',        usage: ',deafen @usuario',               desc: 'Ensordece a un miembro en voz.' },
    ]
  },
  configuracion: {
    label: 'Configuracion',
    desc: 'Bienvenidas, logs, roles automaticos, niveles y mas.',
    cmds: [
      { name: 'prefix',       usage: ',prefix <nuevo>',                        desc: 'Cambia el prefijo del bot.' },
      { name: 'welcome',      usage: ',welcome channel/message/disable/test',  desc: 'Configura el mensaje de bienvenida.' },
      { name: 'goodbye',      usage: ',goodbye channel/message/disable',       desc: 'Configura el mensaje de despedida.' },
      { name: 'boost',        usage: ',boost channel/message',                 desc: 'Configura el mensaje de boost.' },
      { name: 'autorole',     usage: ',autorole set/disable @rol',             desc: 'Rol automatico para nuevos miembros.' },
      { name: 'staffrole',    usage: ',staffrole add/remove @rol',             desc: 'Define los roles de staff del servidor.' },
      { name: 'logging',      usage: ',logging <tipo> #canal / disable / view',desc: 'Canales de logs para eventos del servidor.' },
      { name: 'voicemaster',  usage: ',voicemaster setup/disable',             desc: 'Canales de voz temporales con panel de control.' },
      { name: 'reactionrole', usage: ',reactionrole add/remove/list',          desc: 'Roles por reaccion en mensajes.' },
      { name: 'trigger',      usage: ',trigger add/remove/list <word> <emoji>',desc: 'El bot reacciona a palabras especificas.' },
      { name: 'levelreward',  usage: ',levelreward add/remove/list/channel',   desc: 'Roles de recompensa por nivel de XP.' },
    ]
  },
  info: {
    label: 'Info',
    desc: 'Informacion sobre miembros, el servidor y utilidades.',
    cmds: [
      { name: 'rank',        usage: ',rank [@usuario]',  desc: 'Muestra tu nivel y progreso de XP.' },
      { name: 'leaderboard', usage: ',leaderboard',      desc: 'Top 10 de miembros con mas nivel.' },
      { name: 'serverinfo',  usage: ',serverinfo',       desc: 'Informacion detallada del servidor.' },
      { name: 'userinfo',    usage: ',userinfo [@u]',    desc: 'Informacion detallada de un miembro.' },
      { name: 'avatar',      usage: ',avatar [@usuario]',desc: 'Muestra el avatar de un miembro.' },
      { name: 'snipe',       usage: ',snipe',            desc: 'Ultimo mensaje eliminado en el canal.' },
      { name: 'help',        usage: ',help [categoria]', desc: 'Muestra este menu de ayuda.' },
    ]
  },
};

const PAGE_SIZE = 8;

module.exports = {
  name: 'help',
  async execute(message, args, client) {
    const prefix = client.getPrefix(message.guild.id);
    const input = args[0]?.toLowerCase();
    const page = Math.max(1, parseInt(args[1]) || 1);

    // ── Category view ──────────────────────────────────────
    if (input && CATS[input]) {
      const cat = CATS[input];
      const totalPages = Math.ceil(cat.cmds.length / PAGE_SIZE);
      const currentPage = Math.min(page, totalPages);
      const start = (currentPage - 1) * PAGE_SIZE;
      const slice = cat.cmds.slice(start, start + PAGE_SIZE);

      const embed = new EmbedBuilder()
        .setColor(0x0f0f0f)
        .setAuthor({
          name: message.guild.name,
          iconURL: message.guild.iconURL({ dynamic: true }) || undefined,
        })
        .setTitle(`${cat.label}`)
        .setDescription(`${cat.desc}\n\u200b`);

      for (const cmd of slice) {
        embed.addFields({
          name: `\`${cmd.usage}\``,
          value: cmd.desc,
          inline: false,
        });
      }

      embed
        .setFooter({
          text: `Pagina ${currentPage}/${totalPages}  •  ${cat.cmds.length} comandos  •  ${prefix}help ${input} <pagina>`,
        })
        .setTimestamp();

      return message.reply({ embeds: [embed] });
    }

    // ── Command search ─────────────────────────────────────
    if (input) {
      for (const [key, cat] of Object.entries(CATS)) {
        const cmd = cat.cmds.find(c => c.name === input);
        if (cmd) {
          const embed = new EmbedBuilder()
            .setColor(0x0f0f0f)
            .setAuthor({ name: message.guild.name, iconURL: message.guild.iconURL({ dynamic: true }) || undefined })
            .setTitle(`Comando: ${prefix}${cmd.name}`)
            .addFields(
              { name: 'Descripcion', value: cmd.desc, inline: false },
              { name: 'Uso',         value: `\`${cmd.usage}\``, inline: false },
              { name: 'Categoria',   value: cat.label, inline: true },
            )
            .setFooter({ text: `${prefix}help ${key} para ver todos los comandos de ${cat.label}` })
            .setTimestamp();
          return message.reply({ embeds: [embed] });
        }
      }
      // Not found
      const embed = new EmbedBuilder()
        .setColor(0xe74c3c)
        .setDescription(`No se encontro el comando o categoria \`${input}\`.\nUsa \`${prefix}help\` para ver todas las categorias.`);
      return message.reply({ embeds: [embed] });
    }

    // ── Main menu ──────────────────────────────────────────
    const total = Object.values(CATS).reduce((a, c) => a + c.cmds.length, 0);

    const embed = new EmbedBuilder()
      .setColor(0x0f0f0f)
      .setAuthor({
        name: message.guild.name,
        iconURL: message.guild.iconURL({ dynamic: true }) || undefined,
      })
      .setTitle('Menu de Ayuda')
      .setDescription(
        `Prefijo: \`${prefix}\`\n` +
        `Usa \`${prefix}help <categoria>\` para ver sus comandos.\n` +
        `Usa \`${prefix}help <comando>\` para ver detalles de un comando.\n\u200b`
      );

    for (const [key, cat] of Object.entries(CATS)) {
      const preview = cat.cmds.slice(0, 3).map(c => `\`${prefix}${c.name}\``).join('  ');
      embed.addFields({
        name: `${cat.label}  —  ${cat.cmds.length} comandos`,
        value: `${cat.desc}\n${preview}${cat.cmds.length > 3 ? `  y ${cat.cmds.length - 3} mas...` : ''}\n\`${prefix}help ${key}\``,
        inline: false,
      });
    }

    embed
      .setFooter({ text: `${total} comandos en total` })
      .setTimestamp();

    message.reply({ embeds: [embed] });
  },
};
