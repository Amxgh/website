---
# Sources: the owner's private notes; github.com/Amxgh/PorosityClassification.
# The private notes describe frames resized to 128×128; the repository README still describes 200×201
# inputs. The notes are treated as current. See docs/VERIFICATION.md.
title: Thermal weld defect classification
summary: A convolutional network that looks at thermal frames of a weld and calls each one healthy or defective. It covers the whole way from raw temperature matrices to predictions on frames it has never seen.
problem: Thermal sensors watch a weld as it forms, but their raw frames are noisy temperature grids, the dataset is small, and a useful model has to generalise to new frames.
group: learning
start: 2024
end: 2025
kind: personal
role: Sole developer
team: "Individual project: designed, trained and evaluated end to end."
stack: [Python, TensorFlow, Keras, NumPy, OpenCV]
highlights:
  - "Temperature matrices arrive as CSV files; noisy and outlying samples are filtered out first."
  - Frames are resized to 128 × 128 and normalised one by one, then stored as a ready-to-train dataset.
  - "Geometric augmentation, class weights and early stopping; the decision threshold is tuned on validation data."
  - Layer activations are visualised to see what the network responds to.
deeper:
  - title: From sensor to verdict
    steps:
      - Read each frame’s temperature matrix from CSV.
      - Filter noisy and outlying samples.
      - Resize to 128 × 128 and normalise per sample.
      - Augment, then train a class-weighted CNN.
      - Choose the decision threshold on validation data.
      - Classify unseen frames as healthy or defective.
links:
  source: https://github.com/Amxgh/PorosityClassification
order: 1
---
