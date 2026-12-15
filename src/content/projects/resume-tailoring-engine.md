---
# Source: the owner's private notes. The repository is private (GitHub 404).
title: "Truth-constrained résumé tailoring"
summary: "A local FastAPI app that tailors a résumé to a job description without inventing anything: it ranks real evidence, rewrites bullets from their sources and checks every claim before it renders the result."
problem: "Tailoring a résumé for each job is slow, and language models tend to embellish, inventing technologies, numbers or seniority. The aim is tailoring that stays strictly true to the source."
group: tools
start: 2026
kind: personal
role: My idea and my design, built by directing Claude Code, with some of the prompts drafted in ChatGPT.
team: Individual project.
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
    intro: "Deterministic throughout, with an optional language model in the middle."
    rows:
      - term: Parse
        text: The job description, into requirements.
      - term: Rank
        text: The real evidence, against them.
      - term: Write
        text: The strongest bullets, each tied to its source.
      - term: Validate
        text: Anything the sources do not support, repaired.
      - term: Render
        text: JSON, Markdown, LaTeX and a one-page PDF.
note: The repository is private.
order: 2
---
