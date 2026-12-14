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
    steps:
      - Read the newest chat log on the player’s own machine.
      - Find the lobby’s player list and clean up the names.
      - Look each player up through the Mojang and Hypixel APIs.
      - Score them against the guild’s configurable requirements.
      - Sort them into buckets in the desktop window.
links:
  source: https://github.com/MiscGuild/PlayerRecruiter
order: 3
---
