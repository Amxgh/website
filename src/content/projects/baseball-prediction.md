---
# Sources: the owner's private notes; github.com/Amxgh/DecisionTree-Sports-Predictor.
title: Baseball winner prediction
summary: A scikit-learn pipeline that predicts who wins a baseball game from team form, injuries, rest, pitchers and the weather. It cleans messy mixed data, then fits a deliberately shallow, readable decision tree.
problem: "Sports data mixes numbers with categories and arrives with missing values and inconsistent identifiers; the model has to cope with all of it and stay interpretable."
group: learning
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, scikit-learn, pandas]
highlights:
  - Numeric gaps are filled with column means, categories with the most frequent value, then one-hot encoded.
  - Depth and leaf-size limits keep the tree small enough to read.
  - Predictions for unseen games are exported in batch.
metrics:
  - { value: "78.5%", label: "validation accuracy" }
  - { value: "3", label: "tree depth" }
deeper:
  - title: What the tree looks at
    diagram:
      kind: flow
      across: true
      rows:
        - in:
            - { text: "Form", note: "win %, run differential" }
            - { text: "Availability", note: "injuries, rest" }
            - { text: "Pitching", note: "who is pitching" }
            - { text: "Conditions", note: "weather, temperature" }
        - [{ text: "Gaps filled, categories one-hot encoded" }]
        - [{ text: "A tree three levels deep", note: "small enough to read", tone: accent }]
        - [{ text: "Who wins", note: "78.5% on validation" }]
links:
  source: https://github.com/Amxgh/DecisionTree-Sports-Predictor
order: 5
---
