---
# Source: the owner's private notes. The repository is private (GitHub 404).
title: "Truth-constrained résumé tailoring"
summary: "A local FastAPI app that tailors a résumé to a job description without inventing anything: it ranks real evidence, rewrites bullets from their sources and checks every claim before it renders the result."
problem: "Tailoring a résumé for each job is slow, and language models tend to embellish, inventing technologies, numbers or seniority. The aim is tailoring that stays strictly true to the source."
group: tools
start: 2026
kind: personal
role: Sole developer
team: Individual project, built with AI coding assistants for planning, review and refactoring.
stack: [Python, FastAPI, Pydantic, RapidFuzz, LaTeX]
highlights:
  - A deterministic pipeline with an optional language model in the middle.
  - Evidence is ranked by skills, technologies, recency and quantified results, with fuzzy matching for near-equivalent terms.
  - "Every rewritten bullet keeps a link to its source; unsupported technologies, metrics and claims are repaired before output."
  - JSON, Markdown, LaTeX and a one-page PDF, from a browser interface.
metrics:
  - { value: "5", label: "API endpoints" }
  - { value: "9", label: "output artifacts" }
deeper:
  - title: The pipeline
    diagram:
      kind: flow
      across: true
      rows:
        - [{ text: "Parse the job description" }]
        - [{ text: "Rank the real evidence", note: "skills · technologies · recency · results" }]
        - [{ text: "Rewrite the strongest bullets", note: "each tied to its source" }]
        - [{ text: "Check every claim", note: "repairs what the sources don't support", tone: accent }]
        - out: ["JSON", "Markdown", "LaTeX", "One-page PDF"]
    caption: "A deterministic pipeline with an optional language model in the middle."
note: The repository is private.
order: 2
---
