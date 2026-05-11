const { EmbedBuilder } = require('discord.js');

const CATEGORIES = {
  'Moderation': [
    ['ban', 'Ban a member from the server.'],
    ['unban', 'Unban a user by ID.'],
    ['softban', 'Ban and immediately unban to clear messages.'],
    ['hardban', 'Permanently ban with no unban allowed.'],
    ['tempban', 'Temporarily ban a member. (e.g. 1d, 2h)'],
    ['hackban', 'Ban users by ID without them being in the server.'],
    ['massban', 'Ban multiple mentioned members at once.'],
    ['kick', 'Kick a member from the server.'],
    ['masskick', 'Kick multiple mentioned members at once.'],
    ['mute', 'Mute a member (requires setupmute).'],
    ['unmute', 'Unmute a muted member.'],
    ['imagemute', 'Prevent a member from sending images.'],
    ['reactionmute', 'Prevent a member from adding reactions.'],
    ['timeout', 'Timeout a member for a duration.'],
    ['jail', 'Move a member to the jail channel.'],
    ['unjail', 'Release a member from jail.'],
    ['warn', 'Issue a warning to a member.'],
    ['warns', 'View warnings for a member.'],
    ['delwarn', 'Delete a specific warning from a member.'],
    ['clearwarns', 'Clear all warnings from a member.'],
    ['purge', 'Bulk delete messages in a channel.'],
    ['nuke', 'Clone the channel and delete the original.'],
    ['lock', 'Lock a channel so members cannot send messages.'],
    ['unlock', 'Unlock a previously locked channel.'],
    ['hide', 'Hide a channel from all members.'],
    ['reveal', 'Reveal a hidden channel to all members.'],
    ['slowmode', 'Set the slowmode delay in a channel.'],
    ['imagesonly', 'Restrict a channel to images only.'],
    ['botsonly', 'Restrict a channel to bots only.'],
    ['stripstaff', 'Remove all staff roles from a member.'],
    ['role', 'Add or remove a role from a member.'],
    ['roleall', 'Give a role to every member in the server.'],
    ['unroleall', 'Remove a role from every member.'],
    ['vcmute', 'Mute a member in their voice channel.'],
    ['vcunmute', 'Unmute a voice muted member.'],
    ['vckick', 'Disconnect a member from their voice channel.'],
    ['vcban', 'Ban a member from all voice channels.'],
    ['vcunban', 'Remove a voice ban from a member.'],
    ['move', 'Move a member to a different voice channel.'],
    ['moveall', 'Move all members from one voice channel to another.'],
    ['disconnectall', 'Disconnect all members from a voice channel.'],
    ['deafen', 'Deafen a member in their voice channel.'],
    ['antispam', 'Enable or disable automatic spam detection.'],
    ['mentionspam', 'Enable or disable mention spam protection.'],
    ['filter', 'Manage the word filter (add, remove, list).'],
    ['case', 'View a specific moderation case by ID.'],
    ['cases', 'View all moderation cases for a member.'],
    ['history', 'View the full moderation history of a member.'],
    ['clearhistory', 'Clear all moderation history for a member.'],
    ['reason', 'Edit the reason of a moderation case.'],
    ['note', 'Add, view, or delete a private note on a member.'],
    ['modstats', 'View moderation action statistics for a moderator.'],
    ['jailedlist', 'List all currently jailed members.'],
    ['bannedlist', 'List all banned users in the server.'],
    ['setup', 'Create jail role, jail channel, and jail log.'],
    ['setupmute', 'Create muted, image muted, and reaction muted roles.'],
  ],
  'Security': [
    ['antinuke', 'Configure antinuke protection (enable, disable, limits, whitelist, logs, punishment).'],
    ['antiraid', 'Configure antiraid protection (massjoin, avatar, age, whitelist, lockdown).'],
    ['fakeperm', 'Restrict dangerous permissions from roles (add, remove, list).'],
  ],
  'Configuration': [
    ['prefix', 'Change the bot prefix for this server.'],
    ['welcome', 'Set the welcome channel and message.'],
    ['goodbye', 'Set the goodbye channel and message.'],
    ['boost', 'Set the boost announcement channel and message.'],
    ['autorole', 'Set a role to be given to new members automatically.'],
    ['staffrole', 'Add or remove a staff role for moderation tracking.'],
    ['logging', 'Configure log channels for server events.'],
    ['voicemaster', 'Set up temporary voice channel creation.'],
    ['reactionrole', 'Add reaction roles to messages.'],
    ['trigger', 'Add auto-reaction triggers to specific words.'],
    ['levelreward', 'Set roles as rewards for reaching specific levels.'],
  ],
  'Info': [
    ['rank', 'View your current level and XP progress.'],
    ['leaderboard', 'View the server level leaderboard.'],
    ['serverinfo', 'View detailed information about this server.'],
    ['userinfo', 'View detailed information about a member.'],
    ['avatar', 'View a member\'s avatar in full size.'],
    ['snipe', 'View the last deleted message in a channel.'],
    ['help', 'Show this help menu.'],
  ],
};

module.exports = {
  name: 'help',
  async execute(message, args, client) {
    const prefix = client.getPrefix(message.guild.id);
    const category = args[0];

    if (category) {
      const key = Object.keys(CATEGORIES).find(k => k.toLowerCase() === category.toLowerCase());
      if (!key) return message.reply(`Category not found. Available: ${Object.keys(CATEGORIES).join(', ')}`);
      const cmds = CATEGORIES[key];
      const embed = new EmbedBuilder().setColor(0x808080)
        .setTitle(`${key} Commands`)
        .setDescription(cmds.map(([name, desc]) => `\`${prefix}${name}\` — ${desc}`).join('\n'));
      return message.reply({ embeds: [embed] });
    }

    const embed = new EmbedBuilder().setColor(0x808080)
      .setTitle('Command List')
      .setDescription(`Use \`${prefix}help <category>\` to view commands in a specific category.\n\nPrefix: \`${prefix}\``)
      .addFields(Object.entries(CATEGORIES).map(([name, cmds]) => ({
        name: `${name} (${cmds.length})`,
        value: cmds.slice(0, 3).map(([c]) => `\`${prefix}${c}\``).join(', ') + (cmds.length > 3 ? ` and ${cmds.length - 3} more...` : ''),
        inline: true,
      })))
      .setTimestamp()
      .setFooter({ text: `${Object.values(CATEGORIES).flat().length} total commands` });

    message.reply({ embeds: [embed] });
  }
};
