---
# Sources: the owner's private notes; github.com/Amxgh/expense8puzzle.
title: Expense 8-puzzle
summary: "The 8-puzzle where every move costs the value of the tile you slide, solved by one search engine with seven strategies, from breadth-first search to A*, sharing a single graph-search loop."
problem: The cheapest solution is not always the shortest. One agent has to solve the puzzle with many uninformed and informed strategies, track path costs and show its work.
group: search
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, NumPy]
highlights:
  - "Each strategy is only a rule for adding to and taking from the frontier; the search loop is shared."
  - A weighted Manhattan-distance heuristic accounts for tile values.
  - Optional traces record every expansion, fringe and closed set for comparison.
metrics:
  - { value: "7", label: "search algorithms" }
deeper:
  - title: Seven searches, one loop
    intro: "Each is one rule for taking the next state from the frontier; the loop around it is shared."
    rows:
      - term: Breadth-first
        text: Shallowest first.
      - term: Uniform cost
        text: Cheapest path so far.
      - term: Depth-first
        text: Deepest first.
      - term: Depth-limited
        text: Depth-first, to a set depth.
      - term: Iterative deepening
        text: Depth-limited, with the limit raised step by step.
      - term: Greedy
        text: Closest-looking to the goal, by the heuristic.
      - term: "A*"
        text: Cost so far plus the heuristic estimate.
links:
  source: https://github.com/Amxgh/expense8puzzle
order: 1
---
