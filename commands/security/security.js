const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');

function gray() { return 0x808080; }
function adminOnly(message) {
  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    message.reply('You do not have permission to use this command.');
    return false;
  }
  return true;
}

const commands = [
  {
    name: 'antinuke',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.antinuke[guildId]) client.db.antinuke[guildId] = { enabled: false, limits: {}, punishment: 'ban', whitelist: [], logs: null };
      const an = client.db.antinuke[guildId];
      const sub = args[0]?.toLowerCase();

      if (sub === 'enable') { an.enabled = true; client.save('antinuke'); return message.reply('Antinuke enabled.'); }
      if (sub === 'disable') { an.enabled = false; client.save('antinuke'); return message.reply('Antinuke disabled.'); }

      if (['ban','kick','channel','role','webhook'].includes(sub)) {
        const limit = parseInt(args[1]);
        if (isNaN(limit)) return message.reply(`Usage: \`,antinuke ${sub} <limit>\``);
        an.limits[sub] = limit;
        client.save('antinuke');
        return message.reply(`Antinuke **${sub}** limit set to \`${limit}\`.`);
      }

      if (sub === 'punishment') {
        const p = args[1]?.toLowerCase();
        if (!['ban','kick','strip'].includes(p)) return message.reply('Punishment: `ban`, `kick`, or `strip`');
        an.punishment = p;
        client.save('antinuke');
        return message.reply(`Antinuke punishment set to \`${p}\`.`);
      }

      if (sub === 'whitelist') {
        const action = args[1]?.toLowerCase();
        const target = message.mentions.members.first();
        if (!target) return message.reply('Mention a member.');
        if (action === 'add') {
          if (!an.whitelist.includes(target.id)) an.whitelist.push(target.id);
          client.save('antinuke');
          return message.reply(`**${target.user.tag}** added to antinuke whitelist.`);
        }
        if (action === 'remove') {
          an.whitelist = an.whitelist.filter(id => id !== target.id);
          client.save('antinuke');
          return message.reply(`**${target.user.tag}** removed from antinuke whitelist.`);
        }
        if (action === 'view') {
          const list = an.whitelist.map(id => `<@${id}>`).join(', ') || 'None';
          return message.reply(`Antinuke whitelist: ${list}`);
        }
      }

      if (sub === 'logs') {
        const ch = message.mentions.channels.first();
        if (!ch) return message.reply('Mention a channel.');
        an.logs = ch.id;
        client.save('antinuke');
        return message.reply(`Antinuke logs set to <#${ch.id}>.`);
      }

      const embed = new EmbedBuilder().setColor(gray()).setTitle('Antinuke Configuration')
        .addFields(
          { name: 'Status', value: an.enabled ? 'Enabled' : 'Disabled', inline: true },
          { name: 'Punishment', value: an.punishment, inline: true },
          { name: 'Limits', value: Object.entries(an.limits).map(([k,v]) => `${k}: ${v}`).join('\n') || 'None set', inline: false },
          { name: 'Whitelist', value: an.whitelist.map(id => `<@${id}>`).join(', ') || 'None', inline: false },
        );
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'antiraid',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.antiraid[guildId]) client.db.antiraid[guildId] = {};
      const ar = client.db.antiraid[guildId];
      const sub = args[0]?.toLowerCase();

      if (sub === 'massjoin') {
        const state = args[1]?.toLowerCase() === 'on';
        ar.massjoin = { enabled: state, threshold: parseInt(args[2]) || 5, action: args[3] || 'kick', lock: false, punish: true };
        client.save('antiraid');
        return message.reply(`Mass join protection turned **${state ? 'on' : 'off'}**.`);
      }
      if (sub === 'avatar') {
        const state = args[1]?.toLowerCase() === 'on';
        ar.avatar = { enabled: state, action: args[2] || 'kick' };
        client.save('antiraid');
        return message.reply(`Avatar requirement turned **${state ? 'on' : 'off'}**.`);
      }
      if (sub === 'age') {
        const state = args[1]?.toLowerCase() === 'on';
        const threshold = parseInt(args[2]) || 7;
        ar.age = { enabled: state, threshold, action: args[3] || 'kick' };
        client.save('antiraid');
        return message.reply(`Account age requirement turned **${state ? 'on' : 'off'}** (${threshold} days).`);
      }
      if (sub === 'whitelist') {
        const action = args[1]?.toLowerCase();
        const target = message.mentions.members.first();
        if (!target) return message.reply('Mention a member.');
        if (!ar.whitelist) ar.whitelist = [];
        if (action === 'add') { if (!ar.whitelist.includes(target.id)) ar.whitelist.push(target.id); }
        else if (action === 'remove') { ar.whitelist = ar.whitelist.filter(id => id !== target.id); }
        client.save('antiraid');
        return message.reply(`Antiraid whitelist updated.`);
      }
      if (sub === 'lockdown') {
        message.guild.channels.cache.filter(c => c.isTextBased()).forEach(c =>
          c.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false }).catch(() => {}));
        return message.reply('Server locked down.');
      }
      if (sub === 'unlockdown') {
        message.guild.channels.cache.filter(c => c.isTextBased()).forEach(c =>
          c.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null }).catch(() => {}));
        return message.reply('Server unlocked.');
      }

      const embed = new EmbedBuilder().setColor(gray()).setTitle('Antiraid Configuration')
        .addFields(
          { name: 'Mass Join', value: ar.massjoin?.enabled ? `On (threshold: ${ar.massjoin.threshold})` : 'Off', inline: true },
          { name: 'Avatar Check', value: ar.avatar?.enabled ? `On (action: ${ar.avatar.action})` : 'Off', inline: true },
          { name: 'Account Age', value: ar.age?.enabled ? `On (${ar.age.threshold} days)` : 'Off', inline: true },
        );
      message.reply({ embeds: [embed] });
    }
  },
  {
    name: 'fakeperm',
    async execute(message, args, client) {
      if (!adminOnly(message)) return;
      const guildId = message.guild.id;
      if (!client.db.config[guildId]) client.db.config[guildId] = {};
      if (!client.db.config[guildId].fakeperms) client.db.config[guildId].fakeperms = {};
      const fp = client.db.config[guildId].fakeperms;
      const sub = args[0]?.toLowerCase();
      const role = message.mentions.roles.first();
      const perm = args[2];

      if (sub === 'add') {
        if (!role || !perm) return message.reply('Usage: `,fakeperm add @role <permission>`');
        if (!fp[role.id]) fp[role.id] = [];
        if (!fp[role.id].includes(perm)) fp[role.id].push(perm);
        client.save('config');
        return message.reply(`Permission \`${perm}\` faked for **${role.name}**.`);
      }
      if (sub === 'remove') {
        if (!role || !perm) return message.reply('Usage: `,fakeperm remove @role <permission>`');
        if (fp[role.id]) fp[role.id] = fp[role.id].filter(p => p !== perm);
        client.save('config');
        return message.reply(`Fake permission \`${perm}\` removed from **${role.name}**.`);
      }
      if (sub === 'list') {
        const entries = Object.entries(fp).map(([rId, perms]) => `<@&${rId}>: ${perms.join(', ')}`).join('\n');
        return message.reply(entries || 'No fake permissions set.');
      }
      message.reply('Usage: `,fakeperm add/remove/list @role <permission>`');
    }
  },
];

module.exports = commands;
