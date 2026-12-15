---
# Source: this repository.
title: amxgh.com
summary: "This website: five rooms with a glass navigation island you can swipe between, a photo wall whose columns drift independently, and research told as you scroll, all on plain, fast static pages."
problem: A personal site that is quiet to look at and rewarding to use, and fast, accessible and honest underneath.
group: tools
start: 2024
end: present
kind: personal
role: My idea and my design, built by directing Claude Code, with some of the prompts drafted in ChatGPT.
team: Individual project.
stack: [Astro, TypeScript, CSS]
highlights:
  - "Static pages with view transitions between them; navigation stays an ordinary page load, with real addresses and history."
  - Photographs lose their embedded metadata before they enter the repository, and are resized for every screen.
  - "Typed content collections; automated tests cover navigation, history, clipboard behaviour and accessibility."
deeper:
  - title: How it is built
    tools:
      - { name: Astro, for: "five static rooms" }
      - { name: TypeScript, for: "every script" }
      - { name: View Transitions, for: "moving between rooms" }
      - { name: Web Animations, for: "motion that answers input" }
      - { name: SVG filters, for: "the island's liquid glass" }
      - { name: sharp, for: "photographs resized, metadata stripped" }
      - { name: "Playwright · axe", for: "every room, tested" }
      - { name: GitHub Pages, for: "published from main" }
links:
  source: https://github.com/Amxgh/website
order: 4
---
