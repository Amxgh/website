---
# Source: github.com/Amxgh/sift-hog-computer-vision (README, including its reported results).
title: SIFT and HOG features
summary: "Two hand-designed ways of describing an image put to the same test: HOG and a SIFT bag of visual words, each feeding a linear SVM on CIFAR-10. It also matches keypoints between images and filters the matches with RANSAC."
problem: "How well do two classic image descriptors classify small natural images, and can their keypoints reliably match one image to another?"
group: learning
start: 2025
kind: coursework
context: UT Arlington
team: Individual coursework.
stack: [Python, scikit-image, scikit-learn, OpenCV]
highlights:
  - HOG describes the whole image as histograms of edge directions.
  - "SIFT describes only the keypoints it finds; k-means clusters them into a vocabulary of visual words."
  - Matches pass Lowe’s ratio test, then RANSAC keeps those consistent with a single geometric transformation.
metrics:
  - { value: "40.85%", label: "HOG accuracy" }
  - { value: "27.22%", label: "SIFT accuracy" }
deeper:
  - title: Two descriptors
    rows:
      - term: HOG
        text: "Gradient orientations in small cells across the whole image; one vector per image."
      - term: SIFT
        text: "Distinctive keypoints and their neighbourhoods; turned into a histogram of visual words."
      - term: Classifier
        text: The same linear SVM for both, on CIFAR-10.
links:
  source: https://github.com/Amxgh/sift-hog-computer-vision
order: 4
---
