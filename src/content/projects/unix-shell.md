---
# Source: the owner's private notes. No public repository.
title: A Unix shell in C
summary: An interactive command shell written directly on the POSIX process and file-descriptor calls, with input and output redirection, background jobs, two-process pipes and Ctrl-C that stops the command rather than the shell.
problem: "Build a shell from the system calls up: print a prompt, parse the line, fork, exec and wait. Then add redirection, background execution, a pipe and signal handling."
group: systems
start: 2026
kind: coursework
context: Northeastern University
team: Individual coursework, built to a course specification.
stack: [C, Linux, POSIX]
highlights:
  - "Runs commands with fork, execvp and waitpid; a failed exec reports its error and ends only the child."
  - Redirection happens in the child with open and dup2, so the shell’s own descriptors are never touched.
  - A pipe connects two processes and closes every unused descriptor in the shell and both children.
  - A SIGINT handler keeps the shell alive and forwards Ctrl-C to the running command.
metrics:
  - { value: "298", label: "lines of C" }
  - { value: "4", label: "operators" }
deeper:
  - title: One line, from prompt to prompt
    diagram:
      kind: flow
      lanes: [The shell, The child]
      rows:
        - [{ text: "Reads and parses a line" }]
        - - { text: "`fork`", tone: accent, send: right }
          - { text: "A copy of the shell" }
        - [null, { text: "Sets up the redirection", note: "`open` · `dup2`" }]
        - - { text: "Waits for it", note: "`waitpid`, unless &" }
          - { text: "Becomes the command", note: "`execvp`", end: true }
        - [{ text: "Prompts again", again: "next line" }]
    caption: "Redirection happens in the child, so the shell's own descriptors are never touched."
  - title: The operators
    rows:
      - term: "<"
        text: "Read input from a file."
      - term: ">"
        text: "Write output to a file."
      - term: "|"
        text: "Feed one command into the next."
      - term: "&"
        text: "Run in the background; the prompt comes straight back."
      - term: Ctrl-C
        text: "Stops the command, not the shell."
note: "Course project; the source is not public."
order: 2
---
