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
    rows:
      - term: Pages
        text: "Astro renders five static rooms; small scripts add the motion."
      - term: Motion
        text: View transitions, the Web Animations API and CSS, with reduced-motion fallbacks throughout.
      - term: Content
        text: Projects, research, the timeline and photographs live in validated content files.
      - term: Checks
        text: Playwright and axe run against a production build.
links:
  source: https://github.com/Amxgh/website
order: 4
---
