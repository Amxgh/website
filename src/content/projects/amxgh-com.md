---
# Source: this repository.
title: amxgh.com
summary: "This website: five rooms with a glass navigation island you can swipe between, a photo wall whose columns drift independently, and research told as you scroll, all on plain, fast static pages."
problem: A personal site that is quiet to look at and rewarding to use, and fast, accessible and honest underneath.
group: tools
start: 2024
end: present
kind: personal
team: Individual project.
stack: [Astro, TypeScript, CSS]
highlights:
  - "Static pages with view transitions between them; navigation stays an ordinary page load, with real addresses and history."
  - Photographs lose their embedded metadata before they enter the repository, and are resized for every screen.
  - "Typed content collections; automated tests cover navigation, history, clipboard behaviour and accessibility."
deeper:
  - title: How it is built
    diagram:
      kind: flow
      across: true
      rows:
        - [{ text: "Validated content files", note: "projects · research · photographs" }]
        - [{ text: "Five static rooms", note: "rendered by Astro" }]
        - [{ text: "Small scripts add the motion", note: "view transitions · Web Animations" }]
        - [{ text: "Tested on the production build", note: "Playwright · axe", tone: accent }]
links:
  source: https://github.com/Amxgh/website
order: 4
---
