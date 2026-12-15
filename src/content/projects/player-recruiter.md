---
# Source: the owner's private notes; github.com/MiscGuild/PlayerRecruiter (public).
title: PlayerRecruiter
summary: "A local-first desktop tool that turns a Minecraft lobby into a recruiting shortlist: it reads the chat log, looks every player up through the Mojang and Hypixel APIs and sorts them into buckets worth acting on."
problem: Recruiting meant reading lobby chat by hand and looking players up one at a time. The tool turns unstructured chat into a filtered list of prospects.
group: tools
start: 2023
kind: personal
role: Lead developer
team: Lead developer.
stack: [Python, CustomTkinter, aiohttp]
highlights:
  - Finds player listings in the latest Minecraft chat log and normalises the usernames.
  - Enriches each player through the Mojang and Hypixel APIs and checks configurable thresholds.
  - Shows candidates in buckets (meets requirements, guildless and meets requirements, errors) with copy-to-clipboard.
deeper:
  - title: From lobby to shortlist
    diagram:
      kind: flow
      across: true
      rows:
        - [{ text: "The latest chat log", note: "read locally" }]
        - [{ text: "Player names, cleaned up" }]
        - [{ text: "Each player looked up", note: "Mojang · Hypixel" }]
        - [{ text: "Checked against the guild's thresholds", tone: accent }]
        - out: ["Meets requirements", "Guildless and meets requirements", "Errors"]
links:
  source: https://github.com/MiscGuild/PlayerRecruiter
order: 3
---
