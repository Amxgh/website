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
    steps:
      - "A launcher starts the target with the checkpoint library preloaded; the library prints the PID."
      - "Later, kill -12 <PID> delivers SIGUSR2 to the running program."
      - The handler saves the registers and FS base, then writes each readable memory segment to the image.
      - The restarter reads the image, maps every segment back to its original address and jumps back in with setcontext.
  - title: The checkpoint image
    intro: One file, read back in a single pass.
    rows:
      - term: Context
        text: "A fixed 968-byte register record (ucontext_t), written first."
      - term: Segments
        text: "Each readable mapping: a small text header describing it, then its bytes."
      - term: Left out
        text: "Guard pages and the kernel-provided [vdso], [vvar] and [vsyscall] mappings."
note: "Course project; the source is not public."
order: 1
---
