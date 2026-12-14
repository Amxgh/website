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
    steps:
      - collatz(n) calls f(n, 1).
      - f(1, x) returns x, the number of terms counted.
      - "For even n it returns f(n ÷ 2, x + 1)."
      - For odd n it returns f(3n + 1, x + 1).
  - title: Stack frames
    rows:
      - term: main
        text: "16 bytes: the return address and three saved registers (the loop index, the bound and the result)."
      - term: collatz
        text: "12 bytes: the return address and two saved registers."
      - term: f
        text: "12 bytes: the return address, n and x; every path leaves through one shared epilogue."
note: "Course project; the source is not public."
order: 3
---
