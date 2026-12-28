(() => {
  const MAX_REVIEWS = 8;
  const MIN_NON_WHITESPACE = 15;

  function normalizeText(value) {
    return String(value || '')
      .replace(/\s+/g, ' ')
      .replace(/\s*READ MORE\s*$/i, '')
      .trim();
  }

  function slugify(value) {
    return (
      String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'product'
    );
  }

  function detectProductTitle() {
    const candidates = [
      document.querySelector?.('h1'),
      document.querySelector?.('[data-testid="product-title"]'),
      document.querySelector?.('.product-title'),
      document.querySelector?.('meta[property="og:title"]'),
      document.querySelector?.('meta[name="title"]'),
    ];

    for (const candidate of candidates) {
      const value = candidate?.content || candidate?.textContent || '';
      const normalized = normalizeText(value);
      if (normalized) return normalized;
    }

    return normalizeText(document.title) || 'unknown-product';
  }

  function parseRatingAndTitle(rawText) {
    const text = normalizeText(rawText);
    if (!text || text.length > 140) return null;

    // Matches patterns like "5.0 • Good quality", "4 ★ Great value", or "5.0"
    const match = text.match(/^([1-5](?:\.\d+)?)\s*(?:[•★*|·-])\s*(.+)$/);
    if (match) {
      const num = Number(match[1]);
      if (num >= 1 && num <= 5) {
        const title = normalizeText(match[2]);
        return {
          rating: Math.min(5, Math.max(1, Math.round(num))),
          title: title && title.length <= 100 ? title : undefined,
        };
      }
    }

    const solo = text.match(/^([1-5](?:\.\d+)?)\s*(?:out\s*of\s*5|stars?|★)?$/i);
    if (solo) {
      const num = Number(solo[1]);
      if (num >= 1 && num <= 5) {
        return { rating: Math.min(5, Math.max(1, Math.round(num))), title: undefined };
      }
    }

    return null;
  }

  function isVariantMetadata(text) {
    return /^review\s*for\s*:/i.test(text);
  }

  function isReviewerMetadata(text) {
    return /\b(verified\s*purchase|certified\s*buyer|helpful\s*for\b|permalink|report\s*abuse)\b/i.test(text);
  }

  function isMediaOnlyElement(node) {
    if (!node) return false;
    const text = normalizeText(node.innerText || node.textContent || '');
    if (text.length > 0) return false;
    return Boolean(node.querySelector?.('img, video, picture, svg'));
  }

  function isAggregateRatingSummary(text) {
    if (/[\d,]+\s*ratings?\s*(?:&|and)\s*[\d,]+\s*reviews?/i.test(text)) return true;
    if (/^[\d,]+\s*(?:ratings?|reviews?)$/i.test(text)) return true;
    if (/^(?:[1-5]\s*★?\s*[\d,]+\s*){2,}$/i.test(text)) return true;
    if (/^(?:overall\s*)?(?:customer\s*)?rating\s*distribution/i.test(text)) return true;
    return false;
  }

  function isLikelyReviewText(text) {
    const nonWhitespaceLen = text.replace(/\s+/g, '').length;
    if (nonWhitespaceLen < MIN_NON_WHITESPACE) return false;
    if (text.split(/\s+/).length < 3) return false;
    if (isVariantMetadata(text) || isReviewerMetadata(text) || isAggregateRatingSummary(text)) return false;
    if (/^\d+(\.\d+)?\s*(?:★|stars?)?$/i.test(text)) return false;
    return true;
  }

  function detectRating(reviewRoot) {
    const starCandidates = [
      reviewRoot.querySelector?.('[aria-label*="star"]'),
      reviewRoot.querySelector?.('[data-rating]'),
      reviewRoot.querySelector?.('.rating'),
      reviewRoot.querySelector?.('[class*="star"]'),
    ];

    for (const candidate of starCandidates) {
      if (!candidate) continue;
      const raw =
        candidate.getAttribute?.('aria-label') ||
        candidate.dataset?.rating ||
        candidate.textContent ||
        '';
      const match =
        raw.match(/(\d+(?:\.\d+)?)\s*(?:out\s*of\s*5|stars?)/i) ||
        raw.match(/(\d+(?:\.\d+)?)/);
      if (match) {
        const number = Number(match[1]);
        if (number >= 1 && number <= 5) {
          return Math.min(5, Math.max(1, Math.round(number)));
        }
      }
    }

    return 5;
  }

  function extractLeafBodyText(node) {
    if (!node) return '';
    // Prefer leaf text containers when available (e.g., Flipkart _58bkzq4 leaf div)
    const leafCandidates = node.querySelectorAll?.('div, p, span') || [];
    for (const leaf of leafCandidates) {
      if ((leaf.children?.length || 0) === 0) {
        const leafText = normalizeText(leaf.innerText || leaf.textContent || '');
        if (isLikelyReviewText(leafText)) {
          return leafText;
        }
      }
    }
    return normalizeText(node.innerText || node.textContent || '');
  }

  function extractFromReviewCard(card) {
    const children = Array.from(card?.children || []);
    if (children.length < 2 || children.length > 8) return null;

    let parsedHeader = null;
    let headerChild = null;
    let hasMetadataSignal = false;
    const bodyCandidates = [];

    for (const child of children) {
      if (isMediaOnlyElement(child)) continue;
      const childText = normalizeText(child.innerText || child.textContent || '');
      if (!childText) continue;

      if (!parsedHeader) {
        const headerMatch = parseRatingAndTitle(childText);
        if (headerMatch) {
          parsedHeader = headerMatch;
          headerChild = child;
          continue;
        }
      }

      if (isVariantMetadata(childText) || isReviewerMetadata(childText)) {
        hasMetadataSignal = true;
        continue;
      }

      bodyCandidates.push(child);
    }

    if (!parsedHeader || !hasMetadataSignal || bodyCandidates.length === 0) return null;

    for (const candidate of bodyCandidates) {
      if (candidate === headerChild) continue;
      const bodyText = extractLeafBodyText(candidate);
      if (isLikelyReviewText(bodyText)) {
        return {
          node: candidate,
          review_text: bodyText,
          rating: parsedHeader.rating,
          review_title: parsedHeader.title,
        };
      }
    }

    return null;
  }

  function findReviewsSectionRoot() {
    const reviewLink = document.querySelector?.('a[href*="/product-reviews/"]');
    if (reviewLink) {
      let parent = reviewLink.parentElement;
      for (let depth = 0; depth < 5 && parent; depth += 1) {
        const headingText = normalizeText(parent.textContent || '');
        if (/ratings\s*&\s*reviews/i.test(headingText) && headingText.length > 80) {
          return parent;
        }
        parent = parent.parentElement;
      }
    }

    const headings = document.querySelectorAll?.('h2, h3, div, span') || [];
    for (const el of headings) {
      const txt = normalizeText(el.textContent || '');
      if (/^ratings\s*&\s*reviews$/i.test(txt) || /^customer reviews$/i.test(txt)) {
        return el.parentElement?.parentElement || el.parentElement || null;
      }
    }
    return null;
  }

  const pageDomain = (location.hostname || '').replace(/^www\./, '') || 'browser-page';
  const productId = slugify(detectProductTitle());
  const sellerMeta = document.querySelector?.('meta[name="brand"]')?.content;
  const sellerId = slugify(sellerMeta || pageDomain);

  const seenNodes = new Set();
  const seenTexts = new Set();
  const reviews = [];

  function pushReview({ node, review_text, rating, review_title }) {
    if (reviews.length >= MAX_REVIEWS) return;
    if (!node || seenNodes.has(node)) return;
    seenNodes.add(node);

    const normalized = normalizeText(review_text);
    if (!isLikelyReviewText(normalized)) return;

    const dedupKey = normalized.toLowerCase();
    if (seenTexts.has(dedupKey)) return;
    seenTexts.add(dedupKey);

    reviews.push({
      product_id: productId,
      seller_id: sellerId,
      review_text: normalized.slice(0, 10000),
      ...(review_title ? { review_title: normalizeText(review_title).slice(0, 500) } : {}),
      rating: rating ?? 5,
      marketplace_id: pageDomain,
    });
  }

  // Layer 1: Standard semantic review selectors.
  const semanticSelectors = [
    '[data-hook="review-body"]',
    '[data-testid="review-text"]',
    '[data-review-id]',
    '.review-text-content',
    '.review-text',
    '.product-review',
    '.review-card',
    '.review-item',
    '.review',
    '.rvw',
  ];

  for (const selector of semanticSelectors) {
    if (reviews.length >= MAX_REVIEWS) break;
    const nodes = document.querySelectorAll?.(selector) || [];
    for (const node of nodes) {
      if (reviews.length >= MAX_REVIEWS) break;
      const cardRoot = node.closest?.('[data-review-id], .review-card, .review') || node;
      const titleNode = cardRoot.querySelector?.('h3, h4, .review-title');
      pushReview({
        node,
        review_text: node.innerText || node.textContent || '',
        rating: detectRating(cardRoot),
        review_title: titleNode?.textContent || undefined,
      });
    }
  }

  // Layer 2: Structural review-card extraction (e.g., Flipkart 5-child review cards).
  const seenCards = new Set();
  if (reviews.length < MAX_REVIEWS) {
    const allElements = document.querySelectorAll?.('body *') || [];
    for (const el of allElements) {
      if (reviews.length >= MAX_REVIEWS) break;
      if (el.closest?.('nav, header, footer')) continue;

      const elText = normalizeText(el.innerText || el.textContent || '');
      if (!elText || elText.length > 140) continue;

      const isAnchor = Boolean(parseRatingAndTitle(elText)) || isReviewerMetadata(elText);
      if (!isAnchor) continue;

      let ancestor = el.parentElement;
      for (let depth = 0; depth < 4 && ancestor; depth += 1) {
        if (!seenCards.has(ancestor)) {
          seenCards.add(ancestor);
          const extractedCard = extractFromReviewCard(ancestor);
          if (extractedCard) {
            pushReview(extractedCard);
            break;
          }
        }
        ancestor = ancestor.parentElement;
      }
    }
  }

  // Layer 3: Narrow obfuscated-class fallback scoped only if Layer 1 & 2 found nothing.
  if (reviews.length === 0) {
    const fallbackNodes = document.querySelectorAll?.('[class^="_58bkzq4"], .ZmyHeo, .t-ZTKy, .qwjRop') || [];
    for (const node of fallbackNodes) {
      if (reviews.length >= MAX_REVIEWS) break;
      if (node.closest?.('nav, header, footer')) continue;
      pushReview({
        node,
        review_text: node.innerText || node.textContent || '',
        rating: 5,
      });
    }
  }

  const bodySample = (document.body?.innerText || document.body?.textContent || '').slice(0, 30000);
  const hasReviewSection = Boolean(
    reviews.length > 0 ||
      findReviewsSectionRoot() ||
      /\/product-reviews\//i.test(location.pathname || '') ||
      /\b(verified\s*purchase|certified\s*buyer|helpful\s*for\s*\d+|ratings\s*&\s*reviews)\b/i.test(bodySample),
  );

  return {
    pageUrl: location.href,
    product_id: productId,
    marketplace_id: pageDomain,
    hasReviewSection,
    reviews,
  };
})();
