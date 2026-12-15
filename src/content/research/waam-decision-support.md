---
# Source: the owner's private notes, told at a high level only.
# The work is confidential: no models, methods, data, tools or endpoints are named here.
title: Defect-aware decision support for wire arc additive manufacturing
summary: Language models that read the welding literature, so a defect spotted while a part is being printed comes back as a specific, cited change to the process.
status: under-review
paper:
  kind: Brief paper
  venue: ASME Manufacturing Science and Engineering Conference (MSEC)
  short: ASME MSEC
start: 2025-01
end: 2026-05
role: Undergraduate researcher, LLM systems and NLP
affiliation: The University of Texas at Arlington
place: Arlington, TX
story: waam
confidential: true
problem:
  title: Every layer is a weld
  body:
    - "Wire arc additive manufacturing builds metal parts by melting wire with an electric arc and laying it down bead by bead, layer on layer: welding, repeated until a part stands up. It can make large metal parts quickly and with little waste."
    - "Because every layer is a weld, every layer can go wrong: pores, cracks, beads that wander or fail to fuse. A camera can catch a defect while the part is still being built. Knowing what to change in the process is harder; that knowledge is spread across years of published welding research."
    - "This project connects the two: what the camera sees, and what the literature knows."
stages:
  - id: detect
    name: Detect
    title: A defect is seen
    body: "A vision system watches the build and flags what it sees: the kind of defect, how sure it is, and the process settings at that moment. That report is where this work begins."
  - id: normalise
    name: Normalise
    title: The report is made legible
    body: Reports arrive in different shapes and vocabularies. Each one is turned into a single, consistent description of the defect and the conditions around it, so everything that follows reasons about the same thing.
  - id: retrieve
    name: Retrieve
    title: The literature is searched
    body: The system looks through a library of published welding research for the passages that speak to this defect under these conditions, not simply the pages that mention the right words.
  - id: extract
    name: Extract
    title: Evidence is weighed
    body: "The strongest passages are distilled into evidence: what tends to cause the defect, which settings matter and which way they push. Every piece stays tied to the paper it came from."
  - id: recommend
    name: Recommend
    title: A change is proposed
    body: Finally it proposes adjusted process settings and explains why, citing the research behind every claim, and it can answer follow-up questions about its reasoning.
closing:
  title: The rest stays in the lab
  body: "The work finished in May 2026, and a brief paper on it is under review at ASME's Manufacturing Science and Engineering Conference. It is confidential, so I can't share how it is built: the data, the models or the methods. The closest public piece of my work is a project on the same kind of problem."
related: [thermal-weld-classification]
order: 1
---
