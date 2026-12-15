---
# Sources: the owner's private notes; github.com/Amxgh/TransferLearning.
title: Transfer learning and time series
summary: "Two networks in TensorFlow: a CIFAR-10 image model adapted to handwritten digits by retraining only its head, and a dense model that guesses the month of the year from two weeks of weather."
problem: "Build the required components on top of instructor-provided starter code, without modifying it: transfer learning, preprocessing, training, evaluation and confusion matrices."
group: learning
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, TensorFlow, Keras]
highlights:
  - "Hidden layers learned on CIFAR-10 are frozen; only a new output layer learns the digits."
  - MNIST digits are resized and expanded to three channels so the borrowed layers accept them.
  - Weather windows from the Jena Climate dataset are cut with a sliding window and normalised on the training split only.
metrics:
  - { value: "93.51%", label: "MNIST test accuracy" }
  - { value: "42.6%", label: "month of the year, 12 classes" }
deeper:
  - title: Two tasks
    diagram:
      kind: flow
      lanes: [Images, Weather]
      rows:
        - [{ text: "Hidden layers learned on CIFAR-10" }, { text: "Jena Climate readings" }]
        - [{ text: "MNIST digits, resized to three channels" }, { text: "Two-week sliding windows", note: "normalised on the training split" }]
        - [{ text: "Only a new output layer learns", note: "the borrowed layers stay frozen", tone: accent }, { text: "A dense network" }]
        - [{ text: "93.51%", note: "on the test digits" }, { text: "42.6%", note: "the month, of 12" }]
        - span: { text: "Checkpoints and a confusion matrix for each" }
links:
  source: https://github.com/Amxgh/TransferLearning
order: 3
---
