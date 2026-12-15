---
# Sources: the owner's private notes; github.com/MiscGuild/discord (contributors, history).
# Dates: the private notes say 2020-06-18; the repository and the author’s GitHub account were both
# created on 2021-06-18 and the first commit is from that day, so 2021 is used. See docs/VERIFICATION.md.
title: Miscellaneous Guild Bot
summary: The asynchronous Python bot that runs the Discord server of Miscellaneous, a Hypixel guild. It links Minecraft accounts to members and automates roles, analytics, tickets, giveaways and moderation in one place.
problem: Connect a Discord community to Minecraft identities and guild membership, and automate the recurring staff work, while staying asynchronous, configurable and dependable.
group: tools
start: 2021
end: present
kind: personal
role: Lead developer
team: Lead developer, working with the guild’s staff and helpers.
stack: [Python, py-cord, aiohttp, SQLite]
highlights:
  - Links Minecraft accounts to Discord members and keeps roles and nicknames in step with guild rank.
  - "Tracks guild experience over time and renders the history as charts; daily and weekly jobs run on a schedule."
  - "Tickets built from buttons, menus and modals; moderation with transcript export and audit logging."
  - "Giveaways with eligibility rules and rerolls; invite tracking feeds rank-upgrade raffles."
metrics:
  - { value: "5,176", label: "lines of Python" }
  - { value: "1,600+", label: "commits by me" }
deeper:
  - title: Data model
    intro: "One SQLite database, accessed asynchronously; each table has a small helper module. Select a table to see what it keys on."
    tables:
      - name: users
        holds: Minecraft identities.
        keys: [Minecraft UUID, username]
      - name: members
        holds: Who on Discord is who in Minecraft.
        keys: [Discord ID, Minecraft UUID, notification preferences]
      - name: do-not-kick list
        holds: Members on the do-not-kick list.
        keys: [the staff message that holds the live entry]
      - name: giveaways
        holds: Each giveaway and its rules.
        keys: [metadata, requirements, state, expiry]
      - name: invites
        holds: Who brought whom.
        keys: [inviter UUID, this week’s and all-time invitees, running counts]
      - name: experience history
        holds: Guild experience over time, per member.
        keys: [Minecraft UUID, history as JSON]
      - name: elite members
        holds: Special statuses and when they end.
        keys: [category flags, expiry or indefinite]
  - title: What it automates
    diagram:
      kind: flow
      lanes: [Discord, Minecraft]
      rows:
        - [{ text: "A member registers" }, { text: "Their Minecraft account" }]
        - span: { text: "Linked", note: "Discord ID ↔ Minecraft UUID", tone: file }
        - - { text: "Roles and nickname follow it" }
          - { text: "Their rank in the guild", tone: accent, send: left }
        - - { text: "Charts and leaderboards" }
          - { text: "Guild experience over time", send: left, end: true }
        - [{ text: "Tickets, giveaways and raffles", note: "transcripts · audit logging" }]
    caption: "Asynchronous throughout; daily and weekly jobs run on a schedule."
links:
  source: https://github.com/MiscGuild/discord
order: 1
---
