---
# Source: the owner's private notes. No public repository.
title: Recursive Collatz in RISC-V
summary: The length of the Collatz sequence for every n from 1 to 99, computed by a genuinely recursive function in RV32IM assembly (explicit stack frames, a strict calling convention) and checked line for line against a Python reference.
problem: Implement a recursive function and its driver directly in assembly under a prescribed calling discipline, and match the reference output exactly.
group: systems
start: 2026
kind: coursework
context: Northeastern University
team: Individual coursework, built to a course specification.
stack: [RISC-V assembly, RARS]
highlights:
  - Three procedures (main, collatz and f), each building its own stack frame.
  - "f recurses on n ÷ 2 or 3n + 1, counting terms until n reaches 1."
  - Arguments are copied into callee-saved registers after each prologue, so every call is safe to nest.
metrics:
  - { value: "91", label: "instructions" }
  - { value: "85,677", label: "instructions executed" }
  - { value: "119", label: "deepest recursion" }
deeper:
  - title: The recursion
    diagram:
      kind: flow
      rows:
        - [{ text: "`collatz(n)`" }]
        - [{ text: "`f(n, 1)`", note: "x counts the terms" }]
        - out:
            - { text: "n = 1", note: "returns x", tone: accent }
            - { text: "n even", note: "`f(n ÷ 2, x + 1)`", again: "f again" }
            - { text: "n odd", note: "`f(3n + 1, x + 1)`", again: "f again" }
    caption: "At 1, x is the length of the sequence. For n up to 99 the calls reach 119 deep."
  - title: Stack frames
    diagram:
      kind: stack
      axis: the stack grows down
      blocks:
        - { name: main, size: "16 bytes", slots: ["return address", "loop index", "bound", "result"] }
        - { name: collatz, size: "12 bytes", slots: ["return address", "saved register", "saved register"] }
        - { name: f, size: "12 bytes", slots: ["return address", "n", "x"], repeat: "another f for every call" }
    caption: "Every path out of f leaves through one shared epilogue."
note: "Course project; the source is not public."
order: 3
---
