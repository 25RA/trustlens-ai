# TrustLens Presentation Pack

This file contains the presentation-ready material for multiple audiences.

It includes:
- simple client-facing explanation of each page
- technical architecture explanation for professors and interviewers
- live demo narration script for presenting the app

---

## 1. Page-by-page business explanation in simple language

### 1. Browser extension popup

This is the quick customer-facing view.

The user opens a product page and sees a popup that says whether the review ecosystem looks trustworthy or risky.

It shows:
- trust score
- risk band
- short reasons
- call to action to open the detailed panel

Simple business language:

"This feature helps shoppers check if a product page looks manipulated. It analyzes the reviews in context and tells them if patterns look genuine or suspicious before they buy."

### 2. Browser extension side panel

This is the detailed explanation screen.

It tells the user what signals caused the warning.

Examples:
- duplicate wording
- review burst
- seller campaign pattern

Simple business language:

"The extension does not just say 'suspicious' or 'not suspicious.' It explains why. It shows the exact logic behind the suspicion such as repeated wording, review spikes, or seller manipulation patterns."

### 3. Product landing page

This is the brand and product overview page.

It presents the value of the platform in a simple way:

- scam or fake review detection
- improved trust in online commerce
- seller monitoring
- operational review risk intelligence

Simple business language:

"This is the trust layer for e-commerce. It helps marketplaces and customers identify review manipulation before it creates financial or reputational damage."

### 4. Dashboard overview

This page is the operational command center.

It gives a quick health scan of the marketplace.

It shows:
- total reviews scanned
- suspicious reviews count
- flagged products
- active seller clusters
- trust score trend

Simple business language:

"This is the overview page for platform teams. It shows the health of the marketplace in a simple, decision-ready format so moderators and trust teams know where to focus their attention."

### 5. Sellers page

This page focuses on the seller side of the problem.

It highlights suspicious seller behavior.

It shows:
- risky sellers
- review volume
- anomaly score
- flagged reviews

Simple business language:

"A seller may not always manipulate product reviews directly, but a pattern of abnormal review activity can reveal suspicious behavior. This page helps detect that early."

### 6. Products page

This page is about product-level manipulation detection.

It identifies products where review trust may be compromised.

It shows:
- at-risk products
- suspicious review counts
- trust score
- review bursts or cluster signals

Simple business language:

"A product can look trustworthy on the surface, but if the review pattern looks coordinated or manipulated, it becomes risky. This page helps identify those products before they damage customer trust."

### 7. Alerts page

This is the incident and investigation page.

It highlights active issues like:
- same reviewer pattern detected
- seller cluster anomaly
- temporary review burst spike

Simple business language:

"This is the investigation queue. It helps trust and operations teams act on the most urgent issues first, instead of manually reading thousands of reviews."

---

## 2. Technical architecture explanation for professors or interviewers

### High-level architecture

The system has four major layers.

#### 1. Frontend layer
This is the user-facing part of the system.

It includes:
- website dashboard
- landing page
- product and seller pages
- alerts page
- extension popup and side panel

This layer helps users see risk scores and decisions quickly.

#### 2. API layer
This layer is built using FastAPI.

It accepts review payloads and returns risk predictions.

The backend is responsible for:
- receiving review data
- running validation
- calling the model
- generating explanations and reasons
- returning output to the frontend and extension

#### 3. ML and risk engine layer
This is the intelligence layer.

It includes:
- text feature extraction
- sentiment analysis features
- repetition and similarity scoring
- burst timing features
- reviewer risk scoring
- seller anomaly scoring
- graph-like suspicion clustering

The model uses a hybrid architecture:
- NLP for review content
- rule-based or engineered risk features for behavior and timing
- model-based classification for final decision

#### 4. Data and monitoring layer
This layer handles the dataset, alerts, and future operational intelligence.

It stores:
- reviews
- sellers
- products
- alert events
- suspicious patterns
- historic risk scores

This supports future analytics and reporting.

### Why the architecture is good

It is modular, production-ready, and scalable.

Each part can evolve separately:
- model can improve without changing UI
- extension can support more sites without affecting dashboard
- backend can add new APIs and features without redesigning the whole system

### Why this is important in interviews
It shows the project is not just a frontend mockup. It has a real pipeline from data to decision-making.

---

## 3. Demo narration script

This is a presentation script you can use while showing the app live.

### Opening line

"Today I’m presenting TrustLens, a review trust intelligence product designed to detect fake and manipulated product reviews in e-commerce. The product addresses a major problem: online shoppers rely on reviews, but manipulated reviews can distort trust and create financial damage for both consumers and sellers."

### Explain the problem

"The real problem is that review fraud is not always obvious. Many suspicious reviews appear authentic at first glance, but they often show repeating patterns, sudden bursts, suspicious timing, duplicate phrasing, or abnormal seller behavior. Traditional manual moderation cannot catch this effectively at scale."

### Explain the product concept

"TrustLens solves this by combining AI with behavioral anomaly detection. It doesn’t just look at the words in a review. It also studies who wrote the review, when it appeared, how often similar reviews are clustering, and whether the seller or reviewer activity looks abnormal."

### Show the extension

"Now I’ll show the browser extension, which works directly on a marketplace product page. As soon as the page loads, the extension scans the review block, extracts the review content, and sends it to the backend for analysis."

"The popup shows a trust score and risk band in real time. This helps a shopper understand whether the review ecosystem looks trustworthy or manipulated."

### Explain the score explanation

"The system explains why it reached that result. It points to signals such as duplicate wording, review bursts, seller campaign patterns, and repeated suspicious reviewer behavior. This is important because trust systems must be explainable, not just black-box predictions."

### Open the detailed side panel

"This side panel gives a deeper breakdown. It shows product score, risk band, duplicate wording percentage, review burst timing, and suspicious seller campaign activity."

"This makes the decision process transparent. The product is not only telling you that a page is suspicious, it is telling you why."

### Transition to dashboard

"Now I’ll switch to the web dashboard, which is built for platform operators and trust teams. This is where businesses can monitor review trust across products and sellers at scale."

### Explain dashboard overview

"On the dashboard, we can see the total reviews scanned, suspicious review count, flagged products, seller alerts, and trust score. These numbers are aggregated from the review analysis layer and give a high-level health view of the marketplace." 

### Explain sellers page

"The sellers page focuses on seller-level anomaly detection. It helps identify sellers whose review behavior is abnormal compared to normal review activity. This is extremely important because fake reviews are often coordinated at the seller or campaign level."

### Explain products page

"The products page monitors which products are at risk. It helps identify products receiving suspicious review spikes or review clusters. This is valuable for quality teams and marketplace operations."

### Explain alerts page

"Finally, the alerts page acts as a fraud investigation queue. It surfaces urgent issues such as same reviewer patterns, cluster anomalies, and burst spikes so the operations team can act quickly."

### Final closing statement

"In summary, TrustLens combines machine learning, behavioral anomaly detection, marketplace intelligence, and UX design into a single trust platform. It helps marketplaces reduce fraud, improve trust, and give shoppers more reliable purchase decisions."

---

## 4. Very short interview answer version

"TrustLens is a review trust intelligence platform that detects fake and manipulated reviews using machine learning and behavioral risk analysis. It monitors review text, timing, reviewer patterns, seller anomalies, and suspicious clusters to flag likely manipulated reviews in real time. The product includes a browser extension for live analysis and a dashboard for platform operations and moderation teams."

---

## 5. Final one-minute pitch

"TrustLens solves a major e-commerce problem: fake reviews reduce trust and distort buying decisions. Our platform analyzes review content, timing, seller behavior, and reviewer patterns to detect suspicious activity before it damages customer trust. It combines a live browser extension with a central marketplace dashboard and AI-powered trust scoring, helping platforms and customers make better, safer decisions."

---

## 6. Summary

This pack gives you:
- simple business explanations for clients
- technical architecture explanation for professors or interviewers
- live demo narration script for presenting the app

This makes the project easy to explain to different audiences without losing the technical and product depth. 
