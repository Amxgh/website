---
# Source: the owner's private notes. No public repository.
title: Transparent checkpoint-restart for Linux
summary: "Saves a running, unmodified Linux process to disk the moment it receives a signal, then rebuilds it later in a new process that carries on exactly where it stopped: registers, memory and all."
problem: Capture the complete user-space state of a running process on demand, without changing or recompiling it, and later reconstruct that state so execution continues as if nothing had happened.
group: systems
start: 2026
kind: coursework
context: Northeastern University
team: Individual coursework, built to a course specification.
stack: [C, Linux, x86-64]
highlights:
  - "Injected with LD_PRELOAD: an ELF constructor installs a SIGUSR2 handler before the program's main runs."
  - "On the signal it captures the registers with getcontext and the FS base with arch_prctl, then writes every readable segment listed in /proc/self/maps, skipping guard pages and kernel-provided mappings."
  - "A statically linked restarter, placed at 0x5000000 so it cannot collide with the image, maps each segment back with mmap(MAP_FIXED) and resumes with setcontext."
metrics:
  - { value: "25", label: "memory segments saved" }
  - { value: "2.62 MiB", label: "checkpoint image" }
  - { value: "336", label: "lines of C" }
deeper:
  - title: The life of a checkpoint
    diagram:
      kind: flow
      lanes: [The program, Another shell]
      rows:
        - [{ text: "Starts with the library preloaded", note: "`LD_PRELOAD` · prints its PID" }]
        - [{ text: "A handler is installed before main", note: "for `SIGUSR2`" }]
        - [{ text: "Runs as usual, unmodified" }]
        - - { text: "Saves the registers and FS base", note: "`getcontext` · `arch_prctl`" }
          - { text: "`kill -12 <PID>`", note: "sends `SIGUSR2`", tone: accent, send: left, end: true }
        - [{ text: "Writes every readable segment", note: "listed in `/proc/self/maps`" }]
        - span: { text: "The checkpoint image", tone: file }
        - phase: "Later, in a new process"
        - [{ text: "The restarter maps each segment back", note: "to its address · `MAP_FIXED`" }]
        - [{ text: "Jumps back in", note: "`setcontext` · it carries on" }]
    caption: "The signal comes from outside, while the program runs; the program never knows it was saved."
  - title: The checkpoint image
    diagram:
      kind: stack
      axis: written in this order
      blocks:
        - { name: Context, size: "968 bytes", note: "the registers, as a ucontext_t" }
        - { name: Segment, slots: ["a short text header", "its bytes"], repeat: "one for every readable mapping" }
      omitted:
        label: Left out
        items: ["guard pages", "[vdso]", "[vvar]", "[vsyscall]"]
    caption: "One file, read back in a single pass."
note: "Course project; the source is not public."
order: 1
---
