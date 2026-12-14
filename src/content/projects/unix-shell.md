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
  - title: The operators
    intro: The last operator on a line decides how it runs.
    rows:
      - term: "<"
        text: "Input from a file: opened read-only and placed on standard input."
      - term: ">"
        text: "Output to a file: created or truncated, then placed on standard output."
      - term: "&"
        text: "Background: the shell does not wait, and the next prompt appears at once."
      - term: "|"
        text: "A pipe: the first command’s output becomes the second command’s input."
      - term: Ctrl-C
        text: "Interrupts the running command; the shell itself carries on."
note: "Course project; the source is not public."
order: 2
---
