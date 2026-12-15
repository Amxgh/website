---
# Sources: the owner's private notes; github.com/Amxgh/Python-NN-From-Scratch.
# The private notes date this March–April 2026; the repository was created in February 2025.
# 2025 is used. See docs/VERIFICATION.md.
title: Neural networks from scratch
summary: Perceptrons and multi-layer networks built from nothing but NumPy and trained with stochastic gradient descent on UCI datasets, with every forward pass, loss and gradient written by hand.
problem: "Classify high-dimensional datasets without TensorFlow or PyTorch: the whole pipeline, from normalising the data to backpropagation, has to be implemented directly."
group: learning
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, NumPy]
highlights:
  - "Any number of layers; forward and backward passes are vectorised matrix operations."
  - A learning rate that starts at 1 and decays by 0.98 per epoch.
  - "Inputs scaled by their largest absolute value; labels one-hot encoded; ties between classes share the credit."
metrics:
  - { value: "94.51%", label: "accuracy on pendigits" }
  - { value: "< 20", label: "rounds to stabilise" }
deeper:
  - title: What is written by hand
    diagram:
      kind: flow
      across: true
      rows:
        - [{ text: "A batch", note: "inputs scaled" }]
        - [{ text: "Forward, layer by layer", note: "matrix operations" }]
        - [{ text: "Squared error", note: "against one-hot targets" }]
        - [{ text: "Gradients, back through every layer", note: "the chain rule", tone: accent }]
        - [{ text: "A gradient step", note: "rate 1, × 0.98 each epoch", again: "next batch" }]
    caption: "Accuracy splits the credit when several classes tie."
links:
  source: https://github.com/Amxgh/Python-NN-From-Scratch
order: 2
---
