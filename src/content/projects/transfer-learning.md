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
    rows:
      - term: Images
        text: "CIFAR-10 → MNIST: reuse what a network learned about natural images to read handwritten digits."
      - term: Time series
        text: "Jena Climate → month: a dense network classifies two-week windows of weather into one of twelve months."
      - term: Evaluation
        text: Checkpointed training and a confusion matrix for each task.
links:
  source: https://github.com/Amxgh/TransferLearning
order: 3
---
