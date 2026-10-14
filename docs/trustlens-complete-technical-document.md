# TrustLens Complete Technical Document

This document is the complete technical and product record of the project.

It is designed to capture everything from the original business problem, the decision-making process, architecture, implementation, data flow, model logic, extension behavior, UI behavior, metrics interpretation, and future roadmap.

This file is meant to be a permanent learning and reference document for the project.

---

## 1. Project title

TrustLens

Sub-title:
Review trust intelligence platform for detecting manipulated and suspicious e-commerce product reviews.

---

## 2. The original problem statement

Online shopping platforms are heavily influenced by customer reviews.

These reviews impact:
- product sales
- customer trust
- brand reputation
- conversion rate
- seller credibility

The problem is that fake or manipulated reviews can distort all of this.

Customers may see inflated positive reviews, suspicious review bursts, or vendor-controlled patterns designed to make a product or seller appear much better than it is.

Manual moderation cannot scale to this volume. There is a need for a system that can automatically detect suspicious review patterns and flag them before they damage market trust.

That is the business problem we solved with this project.

---

## 3. Business objective

Our objective was to build an automated system that:

- analyzes product reviews and detects suspicious behavior
- classifies the review as Likely Genuine or Suspicious
- calculates a trust or risk score
- explains the main suspicious signals
- supports platform moderation and consumer confidence
- provides a premium dashboard for monitoring
- can be used in-browser through a Chrome extension

This solution is aimed at e-commerce platforms, trust operations, and shopping intelligence teams.

---

## 4. Why this problem matters

This problem matters because fake reviews create multiple negative effects:

- customers make wrong purchasing decisions
- honest products lose visibility
- poor-quality products can appear premium
- sellers may manipulate reviews to increase conversion
- marketplace trust is undermined
- consumers stop trusting reviews entirely

This is a real-world trust and reputation issue in commerce.

---

## 5. Product definition

We built TrustLens as a review trust intelligence platform.

It is not just a review spam classifier.

It is designed to analyze multiple layers of review behavior and identify suspicious signals that are not easily visible to a human reviewer.

The system combines:
- language and text analysis
- timing analysis
- seller-level anomaly detection
- reviewer behavior analysis
- duplication and similarity analysis
- product-level risk aggregation

This is what makes it unique and commercially relevant.

---

## 6. Product vision

The project vision was to create a product family around review trust:

- web platform for trust monitoring and analytics
- browser extension for live page review risk detection
- backend ML engine for scoring and explainability
- operational alert system for suspicious patterns

This means the product is useful both to the end consumer and to marketplace operations teams.

---

## 7. Business logic of the system

The system works on the assumption that manipulated reviews follow specific patterns rather than random noise.

Typical fake review patterns include:

- groups of reviews appearing very quickly
- duplicates or very similar wording
- unusually high positive sentiment in a short time frame
- same reviewer posting suspiciously similar reviews across products
- sellers boosting reviews for certain product launches
- cluster-based product manipulation patterns

The system is built to detect these patterns and convert them into a usable risk intelligence result.

---

## 8. Product features implemented

We implemented the following features:

### 8.1 Review analysis
The system analyzes an individual review and produces:
- label
- confidence
- risk score
- explanation tags
- reasons
- summary

### 8.2 Live extension analysis
The browser extension can extract review content from a marketplace page and send it to the backend for live scoring.

### 8.3 Dashboard overview
The web app shows marketplace review health at a high level.

### 8.4 Seller risk monitoring
This page highlights risky sellers based on anomaly patterns and review behavior.

### 8.5 Product fraud monitoring
This page monitors products with elevated suspicious review activity.

### 8.6 Alert center
This page tracks urgent alert events like review bursts and suspicious clusters.

### 8.7 Explainability
The final output explains the reason behind the signal instead of just giving a raw score without context.

### 8.8 Premium SaaS styling
The frontend has a premium light UI designed to feel like a real product, not a toy project.

---

## 9. Core problem we solved in plain terms

We solved the problem of detecting fake or manipulated reviews by creating a system that analyzes more than just text.

It looks at:
- when reviews appear
- how similar they are
- how they cluster over time
- which reviewers are suspicious
- which sellers show abnormal behavior
- how risky a product appears overall

This makes the product much more realistic and practically useful than basic sentiment or keyword-based review moderation.

---

## 10. What we decided as the project direction

We decided to build a product that feels like an actual SaaS concept and not a simple demo.

The main decisions were:

- make it a multi-module system
- use a modern web stack
- use a real ML backend
- add browser extension integration
- use real e-commerce review data strategy
- keep the user interface premium and clean
- ensure explainability in scoring

This was intentional because the user wanted this to feel like a real product and not a generic AI prototype.

---

## 11. Architecture overview

The project architecture is a monorepo with multiple modules.

### 11.1 Web application
The web app is designed to showcase the product to users and platform teams.

It includes:
- landing page
- overview dashboard
- sellers page
- products page
- alerts page

It uses a premium light SaaS-based aesthetic and is built for demonstration and product presentation.

### 11.2 Backend service
The backend is built using FastAPI.

It exposes a review analysis endpoint and handles:
- input validation
- payload packaging
- model inference
- explanation generation
- response formatting

### 11.3 ML model layer
This layer includes training, data preprocessing, feature engineering, and inference logic.

It handles:
- tokenization and text cleaning
- TF-IDF vectorization
- behavioral feature creation
- risk scoring
- final suspicious/genuine classification

### 11.4 Extension layer
The Chrome extension is built to work directly on e-commerce pages.

It:
- extracts product reviews
- sends the data to the backend
- stores the result locally
- shows the score in popup and side panel

### 11.5 Deployment layer
The deployment strategy is prepared for:
- Vercel for frontend
- Render or Docker for backend
- Docker Compose for local stack

This makes the project ready for further production hardening.

---

## 12. System flow

The complete flow of the project is:

1. User browses a product page or vendors review data into the system.
2. Review texts and metadata are collected.
3. Data is sent to the backend API.
4. Backend validates the payload.
5. Model extracts features from text and behavior.
6. Risk and trust score are computed.
7. Explainability layer creates reasons and tags.
8. Response is returned to the UI.
9. Dashboard or extension renders the result.
10. Aggregated metrics update the monitoring pages.

This creates a full cycle from raw data to product insight.

---

## 13. Technical stack used in detail

### 13.1 Frontend stack
- Next.js
- React
- TypeScript
- Custom CSS styling
- light premium SaaS interface

Why this stack?
- modern frontend framework
- easy to build polished dashboards
- good for SaaS demo quality
- supports page routing for multiple product pages

### 13.2 Backend stack
- Python
- FastAPI
- Pydantic
- SQLAlchemy-ready schema support

Why this stack?
- very fast for API prototyping
- modern Python web framework
- very suitable for ML-backed inference API
- simple deployment and testing

### 13.3 ML stack
- Python
- pandas
- numpy
- scikit-learn
- joblib
- TF-IDF
- logistic regression

Why this stack?
- easy to build and explain
- strong baseline model for early-stage deployment
- highly suitable for interpretable text classification
- easy integration with FastAPI

### 13.4 Chrome extension stack
- manifest.json
- content scripts
- background service worker
- popup UI
- side panel UI
- browser storage for result caching

Why this stack?
- native to Chrome browser
- simple for scanning page DOM and sending fetch requests
- good for live product monitoring examples

### 13.5 Deployment stack
- Docker
- Docker Compose
- Vercel
- Render

Why this stack?
- good for making the project production-ready in future phases
- easy separation of frontend and backend deployment
- common startup deployment pattern

---

## 14. Why this exact model was chosen

The model used is a TF-IDF + logistic regression baseline.

We chose it because:

- it performs well for text classification tasks
- it is easy to explain
- it works well with review text features
- it is fast and deployable
- it is a strong foundation for an MVP

This is important because many fake review tasks are not just about syntax. They involve coordinated abnormal patterns. So the model needed both text understanding and engineered behavioral features.

The model was therefore complemented with:
- burst score
- reviewer risk
- seller anomaly score
- graph suspicion cluster
- repeated phrase detection
- sentiment intensity
- review timing clustering

This hybrid approach is more practical than relying only on text classification.

---

## 15. What data is used in the project

The project is designed around real e-commerce review data and suspicious review behavior signals.

### 15.1 Review text data
Used for language and sentiment analysis.

### 15.2 Review metadata
Includes:
- rating
- review title
- date/time
- product id
- seller id
- reviewer id
- marketplace id

### 15.3 Seller metadata
Includes:
- seller activity volume
- review distribution
- abnormal review spikes
- anomaly score

### 15.4 Product metadata
Includes:
- product id
- product category
- review count
- risk score
- suspicious review count

### 15.5 Behavioral features
These are not directly from public data files but are engineered features created from review metadata and timing patterns.

Examples:
- same reviewer repeated pattern
- short interval burst detection
- duplicate phrase similarity
- suspicious cluster association

This is essential because fake reviews often follow patterns rather than obvious single keywords.

---

## 16. Data flow inside the product

The flow is as follows:

1. Review data enters the system
2. Text and metadata are extracted
3. Features are engineered
4. Model predicts suspicious or genuine
5. Risk layers are calculated
6. Explanation tags are assigned
7. UI renders the result
8. Aggregation updates dashboard metrics and alert cards

This is the central data pipeline of the product.

---

## 17. What the runtime scoring response includes

The backend returns a structured score object.

### Example result fields

- review_id
- label
- confidence
- risk_score
- burst_score
- reviewer_risk
- seller_anomaly_score
- graph_suspicion_cluster
- explanation_tags
- reasons
- summary
- product
- seller
- created_at

### Meaning of each field

#### label
Whether the system thinks the review looks likely genuine or suspicious.

#### confidence
How certain the model is about the classification.

#### risk_score
Overall risk output from the full engineered behavior model.

#### burst_score
How much the review appears as part of a sudden timing spike.

#### reviewer_risk
How risky the reviewer's history looks.

#### seller_anomaly_score
How abnormal the seller's review pattern looks.

#### graph_suspicion_cluster
How connected the review is to suspicious clusters or repeated patterns.

#### explanation_tags
Short labels like:
- exaggerated sentiment pattern
- seller cluster anomaly
- duplicate wording
- review burst cluster

#### reasons
Human-readable explanation strings showing why the score was produced.

---

## 18. Why those fields matter in the project

These fields are important because they make the system usable for real product decisions.

A user does not only need a label. The user needs to know:
- why the score is high
- what pattern triggered it
- how much confidence the system has
- what underlying risk factor caused the event

This is precisely why the project is built around explainability.

---

## 19. Dashboard and page logic

### 19.1 Landing page
This page is for brand and product storytelling.

It shows:
- headline
- trust product positioning
- summary metrics cards
- CTA buttons

This is the first impression page for business stakeholders and demo viewers.

### 19.2 Main dashboard
This page is the core operational view.

It includes:
- reviews scanned
- suspicious reviews
- flagged products
- active seller clusters
- risk score ring / chart
- detection list

This page is meant for trust teams and marketplaces.

### 19.3 Sellers page
This page is seller-focused.

It measures:
- high-risk sellers
- anomaly score
- review volume
- flagged review count

This helps answer: Are sellers producing abnormal review patterns?

### 19.4 Products page
This page is product-focused.

It measures:
- suspicious product count
- review burst count
- risk metrics
- product-level trust scores

This helps answer: Is a specific product being manipulated or receiving distorted reviews?

### 19.5 Alerts page
This page prioritizes incidents.

It shows:
- alert titles
- severity
- context
- time since detection

This is used to triage and investigate suspicious events.

---

## 20. Chrome extension logic in detail

### 20.1 Content script
The content script scans the page for review content and product details.

It looks for patterns like:
- review elements
- author names
- star rating
- review title
- review text blocks
- product metadata

It is heuristic-based, which means it adapts to common marketplace structures.

### 20.2 Background service worker
The extension background script handles communication and API calls.

It:
- receives the review payload from content script
- calls the FastAPI backend
- receives the result
- saves final result in browser storage

### 20.3 Popup and side panel
These UI elements read from storage and render structured results.

This allows the extension to show the latest analysis without reloading the page every time.

### 20.4 Live behavior
This is a major feature because it turns the extension from a static visual demo into a live trust scanner.

---

## 21. Why the extension is important

The extension is important because it acts as a real-time trust assistant.

It helps a shopper answer:
- Should I trust this product?
- Is this seller inflating reviews?
- Do the reviews look manipulated?

For platform operations, it also helps monitor suspicious review behavior directly on the marketplace page.

---

## 22. Definition of key metrics in plain language

### Trust score
The overall confidence that the review ecosystem is genuine.

### Risk score
The overall level of suspicion.

### Burst score
A score based on rapid review clustering over a short time window.

### Reviewer risk
How likely the reviewer is part of suspicious activity.

### Seller anomaly score
How abnormal a seller’s review behavior is relative to the normal distribution.

### Graph suspicion cluster
How closely the review is tied to suspicious repetition or a coordinated cluster.

### Confidence
How reliable the model feels in deciding suspicious or genuine.

---

## 23. How the website pages show data

The website pages convert raw model outputs into a visual dataset.

Examples:

- if a product has many suspicious reviews, the product page shows a higher risk metric
- if a seller exhibits abnormal review frequency, sellers page shows a higher anomaly score
- if a review burst occurs, alerts page shows a burst alert
- if a review is highly suspicious, the extension popup shows a risk band and reasons

This is where backend model outputs become business-usable information.

---

## 24. Why the product feels unique

The project is unique because it combines multiple different intelligence layers instead of using one narrow metric.

It uses:
- review language
- seller patterning
- reviewer patterning
- timing analysis
- cluster analysis
- product risk aggregation
- browser-based live scan

This makes it feel more like a real trust intelligence product than a basic fake-review classifier.

---

## 25. Why the product is useful for a marketplace

For a marketplace, the product is helpful because:

- it reduces fake review impact
- identifies suspicious products quickly
- finds abnormal seller activity
- reduces customer confusion
- protects product reputation
- helps trust teams triage issues efficiently

This creates value on both the consumer side and the operations side.

---

## 26. What the product does not yet solve completely

The project is an MVP, so it does not yet fully represent a large-scale enterprise anti-fraud system.

Current limitations include:

- not every marketplace DOM structure is covered equally
- a baseline NLP model is used rather than a very large advanced model
- the system is designed for product-level and seller-level trust rather than full global graph-based fraud intelligence
- production hardening is still a next-step requirement
- enterprise compliance and large-scale data operations are future roadmap items

This is important to be realistic and technically honest.

---

## 27. What we will do in the future

The next future improvements for this product are:

### 27.1 Multi-marketplace integration
Support across Amazon, Flipkart, Walmart, eBay, and other marketplaces.

### 27.2 Larger and more advanced model
Upgrade from baseline review classification to more advanced model strategies with stronger generalization.

### 27.3 Graph-based anomaly detection
Build graph relationships between:
- reviewers
- products
- sellers
- review clusters

This can detect coordinated fraud networks.

### 27.4 Enterprise audit and compliance layer
Track identity, trust decision logs, moderation actions, and review history.

### 27.5 Multi-tenant security
Allow different organizations to operate securely in a shared environment.

### 27.6 Production deployment hardening
Prepare for live deployment with secure environment variables, monitoring, and health checks.

### 27.7 Better extension compatibility
Support more website layouts and more robust review extraction rules.

---

## 28. Final conclusion

TrustLens is a trust intelligence product built to solve a genuine market problem.

It uses multiple forms of intelligence to detect manipulation in reviews:
- language patterns
- timing patterns
- behavior patterns
- seller and reviewer anomalies
- product-level risk aggregation
- live extension scanning

The UI shows the outputs in a structured way for both consumers and trust operations teams.

The project is a strong MVP for a real startup-grade product and acts as a credible foundation for future enterprise-scale expansion.

---

## 29. Complete one-line summary

TrustLens is a review trust intelligence product that detects suspicious and manipulated e-commerce reviews by combining machine learning, behavioral analytics, anomaly detection, and live marketplace scanning into a premium SaaS and browser-extension platform.

---

## 30. Notes for future self-learning

This project is a great example of how to combine:

- product idea
- real user problem
- business value
- ML model pipeline
- API architecture
- frontend design
- browser extension logic
- monitoring analytics
- operational alert system

It is a strong example of building a smart, explainable product that connects code, design, and business value into one system.

This document should remain as a permanent reference for understanding the complete system and future roadmap. 
