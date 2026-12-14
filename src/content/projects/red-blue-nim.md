---
# Sources: the owner's private notes; github.com/Amxgh/red-blue-nim-ai.
# The private notes date this October–November 2026, after the repository’s last push (April 2026);
# the repository was created in October 2025, so 2025 is used. See docs/VERIFICATION.md.
title: Red-Blue Nim
summary: "A computer opponent for Red-Blue Nim, in the standard and misère variants, that chooses its moves with minimax search and alpha–beta pruning: exhaustive when it can be, heuristic when it cannot."
problem: Red-Blue Nim is a zero-sum game of perfect information with two opposite win conditions. A good opponent has to balance how well it plays against how long it thinks.
group: search
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python]
highlights:
  - Minimax with alpha–beta pruning, with move ordering to prune earlier.
  - "Without a depth limit it searches to the end of the game; with one, a heuristic weighs the remaining score and how close the game is to ending."
  - Positions are cached so repeated states are not searched twice.
deeper:
  - title: How it decides
    steps:
      - List the legal moves and order them, most promising first.
      - Search the game tree with minimax, pruning branches that cannot matter.
      - At the depth limit, score positions with the heuristic.
      - Play the move with the best guaranteed outcome.
links:
  source: https://github.com/Amxgh/red-blue-nim-ai
order: 2
---
