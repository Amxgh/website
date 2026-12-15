---
# Sources: the owner's private notes; github.com/Amxgh/ImageTransformations.
title: Image transformation suite
summary: The basic operations of image processing written by hand on the pixel array (colour-space conversion, crops, patch extraction, resizing, colour jitter and image pyramids), with no library doing the maths.
problem: Implement image manipulation and augmentation from first principles to validate the mathematics of colour-space conversion and spatial resampling.
group: learning
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, NumPy, OpenCV]
highlights:
  - "RGB ↔ HSV conversion that survives a round trip."
  - "Patch extraction by stride tricks: views into the array, not copies."
  - Multi-scale pyramids, rescaling by coordinate mapping, random crops and colour jitter.
deeper:
  - title: The operations
    diagram:
      kind: glyphs
      items:
        - { glyph: hsv, text: "RGB ↔ HSV", note: "survives a round trip" }
        - { glyph: patches, text: "Patches", note: "views, not copies" }
        - { glyph: crop, text: "Crops and rescaling", note: "by coordinate mapping" }
        - { glyph: pyramid, text: "Pyramids", note: "one image, many scales" }
        - { glyph: jitter, text: "Colour jitter", note: "for training data" }
links:
  source: https://github.com/Amxgh/ImageTransformations
order: 6
---
