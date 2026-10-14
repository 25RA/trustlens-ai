const API_BASE_URL = 'http://127.0.0.1:8000';

async function analyzeReview(payload) {
  const response = await fetch(`${API_BASE_URL}/api/v1/reviews/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Backend rejected review analysis: ${response.status} ${errorText}`);
  }

  return await response.json();
}

function resolveVerdict(items) {
  const suspicious = items.some((item) => item.label === 'Suspicious');
  const averageRisk = items.reduce((sum, item) => sum + Number(item.risk_score || 0), 0) / (items.length || 1);

  return {
    trustScore: Math.max(0, Math.min(100, Math.round(100 - averageRisk))),
    label: suspicious ? 'Suspicious' : 'Likely Genuine',
    riskBand: suspicious ? 'High' : 'Moderate',
    reasons: items.flatMap((item) => item.reasons || []),
    summary: suspicious
      ? 'Suspicious review pattern detected across multiple signals.'
      : 'Review language and behavior look consistent with authentic customer activity.',
    items
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'product-page-scan') {
    (async () => {
      try {
        const items = [];
        const reviewList = Array.isArray(message.payload?.reviews) ? message.payload.reviews : [];

        for (const review of reviewList) {
          const payload = {
            product_id: review.product_id || message.payload?.product_id || 'product_unknown',
            seller_id: review.seller_id || message.payload?.seller_id || 'seller_unknown',
            reviewer_id: review.reviewer_id || `reviewer_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
            review_text: review.review_text || '',
            review_title: review.review_title || 'Marketplace review',
            rating: review.rating || 5,
            marketplace_id: review.marketplace_id || message.payload?.marketplace_id || 'browser-market'
          };

          if (!payload.review_text || payload.review_text.length < 8) continue;

          const result = await analyzeReview(payload);
          items.push(result);
        }

        const result = items.length
          ? resolveVerdict(items)
          : {
              trustScore: 74,
              label: 'Likely Genuine',
              riskBand: 'Moderate',
              reasons: ['No review signals available for this page.'],
              summary: 'Unable to evaluate enough review content on this page.',
              items: []
            };

        chrome.storage.local.set({ trustlensResult: result }, () => {
          sendResponse(result);
        });
      } catch (error) {
        const fallback = {
          trustScore: 74,
          label: 'Likely Genuine',
          riskBand: 'Moderate',
          reasons: ['Unable to connect to TrustLens backend.'],
          summary: `Backend unavailable: ${error.message}`,
          items: []
        };

        chrome.storage.local.set({ trustlensResult: fallback }, () => {
          sendResponse(fallback);
        });
      }
    })();

    return true;
  }

  if (message.type === 'get-trustlens-result') {
    chrome.storage.local.get(['trustlensResult'], (items) => {
      sendResponse(items.trustlensResult || null);
    });
    return true;
  }

  return false;
});
