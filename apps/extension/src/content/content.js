function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'product';
}

function detectProductTitle() {
  const candidates = [
    document.querySelector('h1'),
    document.querySelector('[data-testid="product-title"]'),
    document.querySelector('.product-title'),
    document.querySelector('meta[property="og:title"]'),
    document.querySelector('meta[name="title"]')
  ];

  for (const candidate of candidates) {
    const value = candidate?.content || candidate?.textContent || '';
    if (value) return normalizeText(value);
  }

  return document.title || 'unknown-product';
}

function detectRating(reviewRoot) {
  const starCandidates = [
    reviewRoot.querySelector('[aria-label*="star"'),
    reviewRoot.querySelector('[data-rating]'),
    reviewRoot.querySelector('.rating'),
    reviewRoot.querySelector('[class*="star"]')
  ];

  for (const candidate of starCandidates) {
    const raw = candidate?.getAttribute('aria-label') || candidate?.dataset?.rating || candidate?.textContent || '';
    const match = raw.match(/(\d+(?:\.\d+)?)\s*(?:out\s*of\s*5|stars?)/i) || raw.match(/(\d+(?:\.\d+)?)/);
    if (match) {
      const number = Number(match[1]);
      if (number >= 1 && number <= 5) return Math.min(5, Math.max(1, Math.round(number)));
    }
  }

  return 5;
}

function collectReviewData() {
  const selectors = [
    '[data-review-id]',
    '.review',
    '.review-item',
    '.rvw',
    '.product-review',
    '[data-hook="review-body"]',
    '.review-text',
    '.review-text-content',
    '.a-expander-content',
    '[data-testid="review-text"]',
    '.review-card'
  ];

  const reviewRoots = new Map();
  selectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((node) => {
      const text = normalizeText(node.innerText || node.textContent || '');
      if (text && text.length > 22 && !reviewRoots.has(node)) {
        reviewRoots.set(node, text);
      }
    });
  });

  return Array.from(reviewRoots.entries()).slice(0, 4).map(([node, reviewText]) => {
    const reviewTitle = normalizeText(node.querySelector('h3, h4, .review-title')?.textContent || 'Marketplace review');
    const rating = detectRating(node);
    const pageDomain = location.hostname.replace(/^www\./, '');

    return {
      product_id: slugify(detectProductTitle()),
      seller_id: slugify(document.querySelector('meta[name="brand"]')?.content || pageDomain || 'seller'),
      reviewer_id: `reviewer_${Math.random().toString(16).slice(2, 10)}`,
      review_text: reviewText,
      review_title: reviewTitle,
      rating,
      marketplace_id: pageDomain || 'browser-market'
    };
  });
}

function triggerPageScan() {
  const pageReviews = collectReviewData();

  if (pageReviews.length) {
    chrome.runtime.sendMessage({
      type: 'product-page-scan',
      payload: {
        product_id: slugify(detectProductTitle()),
        seller_id: slugify(document.querySelector('meta[name="brand"]')?.content || location.hostname || 'seller'),
        marketplace_id: location.hostname.replace(/^www\./, '') || 'browser-market',
        reviews: pageReviews
      }
    });
  }
}

triggerPageScan();

const observer = new MutationObserver(() => {
  setTimeout(triggerPageScan, 900);
});

observer.observe(document.body || document.documentElement, {
  childList: true,
  subtree: true,
  attributes: false
});
