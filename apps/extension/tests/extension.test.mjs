import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  aggregateResults,
  analyzeSingleReview,
  checkBackendHealth,
  classifyScriptInjectionError,
  getTabStorageKey,
  MAX_REVIEWS_PER_SCAN,
  validateRuntimeMessage,
} from '../src/shared/logic.js';
import { formatPageContext, getStateMeta } from '../src/shared/ui.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXT_ROOT = path.resolve(__dirname, '..');

test('manifest.json is valid MV3 with minimal permissions and no <all_urls>', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.content_scripts, undefined);
  assert.ok(!manifest.host_permissions.includes('<all_urls>'));
  assert.ok(!manifest.permissions.includes('tabs'));
  assert.deepEqual(manifest.permissions, ['storage', 'scripting', 'activeTab', 'sidePanel']);
});

test('popup.js, sidepanel.js, and ui.js do not use innerHTML or eval', () => {
  const popupCode = fs.readFileSync(path.join(EXT_ROOT, 'src/popup/popup.js'), 'utf8');
  const sidepanelCode = fs.readFileSync(path.join(EXT_ROOT, 'src/sidepanel/sidepanel.js'), 'utf8');
  const uiCode = fs.readFileSync(path.join(EXT_ROOT, 'src/shared/ui.js'), 'utf8');
  for (const code of [popupCode, sidepanelCode, uiCode]) {
    assert.equal(code.includes('innerHTML'), false);
    assert.equal(code.includes('eval('), false);
  }
});

test('getStateMeta and formatPageContext handle all console states cleanly', () => {
  assert.equal(getStateMeta({ state: 'idle' }).label, 'IDLE');
  assert.equal(getStateMeta({ state: 'scanning' }).label, 'SCANNING');
  assert.equal(getStateMeta({ state: 'ready' }).label, 'READY');
  assert.equal(getStateMeta({ state: 'empty' }).label, 'EMPTY');
  assert.equal(getStateMeta({ state: 'unsupported' }).label, 'UNSUPPORTED');
  assert.equal(getStateMeta({ state: 'error', error: { kind: 'permission_denied' } }).label, 'ACCESS DENIED');
  assert.equal(getStateMeta({ state: 'error', error: { kind: 'model_unavailable' } }).label, 'MODEL 503');
  assert.equal(getStateMeta({ state: 'error', error: { kind: 'network' } }).label, 'OFFLINE');
  assert.equal(getStateMeta({ state: 'error', error: { kind: 'extraction_failed' } }).label, 'EXTRACT ERR');
  assert.equal(
    formatPageContext('https://www.flipkart.com/sample-shoes/product-reviews/itm123'),
    'www.flipkart.com/sample-shoes/product-reviews/itm123',
  );
  assert.equal(formatPageContext(''), 'Active browser tab');
});

test('aggregateResults handles all-OR, all-CG, mixed, empty, and all-failed states', () => {
  const allOr = aggregateResults(2, [
    { status: 'ok', label: 'Likely Genuine', confidence: 0.9, risk_score: 10 },
    { status: 'ok', label: 'Likely Genuine', confidence: 0.8, risk_score: 20 },
  ]);
  assert.equal(allOr.state, 'ready');
  assert.equal(allOr.aggregation.cgCount, 0);
  assert.equal(allOr.aggregation.orCount, 2);
  assert.equal(allOr.aggregation.averageRiskScore, 15);

  const allCg = aggregateResults(2, [
    { status: 'ok', label: 'Suspicious', confidence: 0.85, risk_score: 85 },
    { status: 'ok', label: 'Suspicious', confidence: 0.75, risk_score: 75 },
  ]);
  assert.equal(allCg.state, 'ready');
  assert.equal(allCg.aggregation.cgCount, 2);
  assert.equal(allCg.aggregation.orCount, 0);
  assert.equal(allCg.aggregation.averageRiskScore, 80);

  const mixed = aggregateResults(2, [
    { status: 'ok', label: 'Suspicious', confidence: 0.8, risk_score: 80 },
    { status: 'ok', label: 'Likely Genuine', confidence: 0.9, risk_score: 10 },
  ]);
  assert.equal(mixed.state, 'ready');
  assert.equal(mixed.aggregation.cgCount, 1);
  assert.equal(mixed.aggregation.orCount, 1);
  assert.equal(mixed.aggregation.averageRiskScore, 45);

  const empty = aggregateResults(0, []);
  assert.equal(empty.state, 'empty');
  assert.equal(empty.aggregation.averageRiskScore, null);

  const allFailed = aggregateResults(1, [
    { status: 'failed', error: { kind: 'model_unavailable', title: 'Model unavailable', message: '503' } },
  ]);
  assert.equal(allFailed.state, 'error');
  assert.equal(allFailed.error.kind, 'model_unavailable');
});

test('analyzeSingleReview and checkBackendHealth handle 422, 503, 500, network, and malformed responses', async () => {
  const mockJsonRes = (status, body) => async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });

  const r422 = await analyzeSingleReview({ review_text: 'ok' }, mockJsonRes(422, { detail: 'Too short' }));
  assert.equal(r422.ok, false);
  assert.equal(r422.error.kind, 'validation');

  const r503 = await analyzeSingleReview({ review_text: 'valid review' }, mockJsonRes(503, { detail: 'Model missing' }));
  assert.equal(r503.ok, false);
  assert.equal(r503.error.kind, 'model_unavailable');

  const r500 = await analyzeSingleReview({ review_text: 'valid review' }, mockJsonRes(500, { detail: 'Boom' }));
  assert.equal(r500.ok, false);
  assert.equal(r500.error.kind, 'server');

  const rNet = await analyzeSingleReview({ review_text: 'valid review' }, async () => {
    throw new TypeError('Failed to fetch');
  });
  assert.equal(rNet.ok, false);
  assert.equal(rNet.error.kind, 'network');

  const rMalformed = await analyzeSingleReview({ review_text: 'valid review' }, mockJsonRes(200, { unexpected: true }));
  assert.equal(rMalformed.ok, false);
  assert.equal(rMalformed.error.kind, 'invalid_response');

  const hDegraded = await checkBackendHealth(mockJsonRes(200, { status: 'degraded', api: 'ok', model_ready: false }));
  assert.equal(hDegraded.ok, false);
  assert.equal(hDegraded.error.kind, 'model_unavailable');
});

test('content.js extracts deduplicated reviews, ignores whitespace/short, and enforces MAX_REVIEWS_PER_SCAN', () => {
  const contentScript = fs.readFileSync(path.join(EXT_ROOT, 'src/content/content.js'), 'utf8');

  const mockNodes = [
    { innerText: '     \n\t   ' },
    { innerText: 'Too short' },
    { innerText: 'This desk lamp works nicely and the build quality feels very solid.' },
    { innerText: 'this desk lamp works nicely and the build quality feels very solid.' },
    ...Array.from({ length: 12 }, (_, idx) => ({
      innerText: `Distinct review number ${idx + 1} with enough length to pass filtering.`,
    })),
  ];

  const sandbox = {
    location: { hostname: 'www.example-shop.com', href: 'https://www.example-shop.com/item/1' },
    document: {
      title: 'Example Desk Lamp',
      querySelector: (sel) => (sel === 'h1' ? { textContent: 'Example Desk Lamp' } : null),
      querySelectorAll: (sel) => (sel === '.review' ? mockNodes : []),
    },
  };

  const result = vm.runInNewContext(contentScript, sandbox);
  assert.equal(result.reviews.length, MAX_REVIEWS_PER_SCAN);
  assert.equal(result.reviews[0].review_text, 'This desk lamp works nicely and the build quality feels very solid.');
  assert.equal(result.reviews[1].review_text, 'Distinct review number 1 with enough length to pass filtering.');
});

test('validateRuntimeMessage rejects untrusted senders, unknown types, and invalid payloads', () => {
  const runtimeId = 'ext-123';
  assert.equal(validateRuntimeMessage({ type: 'scan-active-tab', tabId: 5 }, { id: 'evil-ext' }, runtimeId).valid, false);
  assert.equal(validateRuntimeMessage({ type: 'unknown-type' }, { id: runtimeId }, runtimeId).valid, false);
  assert.equal(validateRuntimeMessage({ type: 'scan-active-tab', tabId: -1 }, { id: runtimeId }, runtimeId).valid, false);
  assert.equal(validateRuntimeMessage(null, { id: runtimeId }, runtimeId).valid, false);
  assert.equal(validateRuntimeMessage({ type: 'scan-active-tab', tabId: 5 }, { id: runtimeId }, runtimeId).valid, true);
  assert.equal(getTabStorageKey(42), 'tabResult:42');
});

test('classifyScriptInjectionError distinguishes permission_denied from extraction_failed', () => {
  const perm = classifyScriptInjectionError(
    'Cannot access contents of the page. Extension manifest must request permission to access the respective host.',
  );
  assert.equal(perm.kind, 'permission_denied');
  assert.equal(perm.title, 'Page access denied');

  const other = classifyScriptInjectionError('Tab was closed during execution.');
  assert.equal(other.kind, 'extraction_failed');
  assert.equal(other.title, 'Extraction failed');
});

test('aggregateResults distinguishes empty vs unsupported_structure when reviews section is present', () => {
  const empty = aggregateResults(0, [], { hasReviewSection: false });
  assert.equal(empty.state, 'empty');

  const unsupported = aggregateResults(0, [], { hasReviewSection: true });
  assert.equal(unsupported.state, 'unsupported');
});

test('content.js extracts Flipkart 5-child review cards, excludes metadata/media, deduplicates, and caps at 8', () => {
  const contentScript = fs.readFileSync(path.join(EXT_ROOT, 'src/content/content.js'), 'utf8');

  function makeEl(tag, { className = '', text = '', children = [], attrs = {} } = {}) {
    const el = {
      tagName: tag.toUpperCase(),
      className,
      children,
      parentElement: null,
      _attrs: attrs,
      get textContent() {
        return text || children.map((c) => c.textContent).join(' ');
      },
      get innerText() {
        return this.textContent;
      },
      closest(selector) {
        const parts = selector.split(',').map((s) => s.trim().toLowerCase());
        let cur = this;
        while (cur) {
          if (parts.includes(cur.tagName.toLowerCase())) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(selector) {
        return this.querySelectorAll(selector)[0] || null;
      },
      querySelectorAll(selector) {
        const results = [];
        const parts = selector.split(',').map((s) => s.trim());
        function walk(node) {
          for (const child of node.children || []) {
            const matched = parts.some((p) => {
              if (p === 'img' || p === 'video' || p === 'picture' || p === 'svg' || p === 'div' || p === 'p' || p === 'span') {
                return child.tagName.toLowerCase() === p;
              }
              return false;
            });
            if (matched) results.push(child);
            walk(child);
          }
        }
        walk(this);
        return results;
      },
    };
    for (const c of children) c.parentElement = el;
    return el;
  }

  function makeFlipkartCard({ ratingLine, variantLine, bodyText, reviewerLine, withMedia = true }) {
    const header = makeEl('div', { text: ratingLine });
    const variant = makeEl('div', { text: variantLine });
    const leafBody = makeEl('div', { className: '_58bkzq4', text: bodyText });
    const wrapperBody = makeEl('div', { className: '_58bkzq2f', children: [leafBody] });
    const mediaChildren = withMedia ? [makeEl('img')] : [];
    const media = makeEl('div', { children: mediaChildren });
    const reviewer = makeEl('div', { text: reviewerLine });
    return makeEl('div', { children: [header, variant, wrapperBody, media, reviewer] });
  }

  const card1 = makeFlipkartCard({
    ratingLine: '5.0 • Good quality',
    variantLine: 'Review for: Color Black-Silver • Size 10',
    bodyText: 'Good shoes, Cannot get a better one than this.',
    reviewerLine: 'Nimmagadda Sashi kiran Chowdary, Kakinada, Helpful for 113, 23, Verified Purchase, Feb, 2021',
  });
  const card1Dup = makeFlipkartCard({
    ratingLine: '5.0 • Good quality',
    variantLine: 'Review for: Color Black-Silver • Size 10',
    bodyText: 'good shoes, cannot get a better one than this. READ MORE',
    reviewerLine: 'Another User, Delhi, Helpful for 2, Verified Purchase, Mar, 2022',
  });
  const extraCards = Array.from({ length: 10 }, (_, idx) =>
    makeFlipkartCard({
      ratingLine: '4.0 • Worth the price',
      variantLine: 'Review for: Color Blue • Size 9',
      bodyText: `Distinct shoe review number ${idx + 1} with comfortable sole and stitching. READ MORE`,
      reviewerLine: `Reviewer ${idx + 1}, Mumbai, Helpful for ${idx}, Verified Purchase, Jan, 2023`,
    }),
  );

  const navBlock = makeEl('nav', {
    children: [makeEl('div', { text: 'Men Footwear Casual Shoes Running Shoes' })],
  });
  const productDesc = makeEl('div', {
    text: 'Product Description: Lightweight mesh upper with cushioned EVA midsole for daily walking.',
  });
  const body = makeEl('body', { children: [navBlock, productDesc, card1, card1Dup, ...extraCards] });

  function flattenAll(root) {
    const out = [];
    for (const c of root.children || []) {
      out.push(c, ...flattenAll(c));
    }
    return out;
  }

  const sandbox = {
    location: {
      hostname: 'www.flipkart.com',
      pathname: '/sample-shoes/product-reviews/itm123',
      href: 'https://www.flipkart.com/sample-shoes/product-reviews/itm123',
    },
    document: {
      title: 'Sample Shoes Reviews',
      body,
      querySelector: (sel) => (sel === 'h1' ? null : null),
      querySelectorAll: (sel) => (sel === 'body *' ? flattenAll(body) : []),
    },
  };

  const result = vm.runInNewContext(contentScript, sandbox);
  assert.equal(result.hasReviewSection, true);
  assert.equal(result.reviews.length, MAX_REVIEWS_PER_SCAN);

  const first = result.reviews[0];
  assert.equal(first.review_text, 'Good shoes, Cannot get a better one than this.');
  assert.equal(first.rating, 5);
  assert.equal(first.review_title, 'Good quality');
  assert.equal(first.review_text.includes('Color Black-Silver'), false);
  assert.equal(first.review_text.includes('Nimmagadda'), false);
  assert.equal(first.review_text.includes('Verified Purchase'), false);

  const second = result.reviews[1];
  assert.equal(second.review_text, 'Distinct shoe review number 1 with comfortable sole and stitching.');
  assert.equal(second.review_text.includes('READ MORE'), false);
  assert.equal(second.rating, 4);
  assert.equal(second.review_title, 'Worth the price');
});

test('content.js excludes aggregate rating summaries and distributions while retaining short reviews', () => {
  const contentScript = fs.readFileSync(path.join(EXT_ROOT, 'src/content/content.js'), 'utf8');

  function makeEl(tag, { text = '', children = [] } = {}) {
    const el = {
      tagName: tag.toUpperCase(),
      children,
      parentElement: null,
      get textContent() {
        return text || children.map((c) => c.textContent).join(' ');
      },
      get innerText() {
        return this.textContent;
      },
      closest(selector) {
        const parts = selector.split(',').map((s) => s.trim().toLowerCase());
        let cur = this;
        while (cur) {
          if (parts.includes(cur.tagName.toLowerCase())) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };
    for (const c of children) c.parentElement = el;
    return el;
  }

  // Aggregate summary block (no Verified Purchase / Certified Buyer metadata)
  const aggregateBlock = makeEl('div', {
    children: [
      makeEl('div', { text: '4.2 ★' }),
      makeEl('div', { text: '2,66,463 ratings and 20,651 reviews' }),
      makeEl('div', { text: '5 ★ 1,50,000 4 ★ 60,000 3 ★ 20,000' }),
    ],
  });

  // Legitimate short reviews inside individual 5-child cards
  const shortCard1 = makeEl('div', {
    children: [
      makeEl('div', { text: '5.0 • Awesome' }),
      makeEl('div', { text: 'Review for: Color Black • Size 9' }),
      makeEl('div', { text: 'Good for the value' }),
      makeEl('div', {}),
      makeEl('div', { text: 'Ravi Kumar, Hyderabad, Verified Purchase, May, 2023' }),
    ],
  });
  const shortCard2 = makeEl('div', {
    children: [
      makeEl('div', { text: '5.0 • Super!' }),
      makeEl('div', { text: 'Review for: Color Blue • Size 8' }),
      makeEl('div', { text: 'Mind blowing product' }),
      makeEl('div', {}),
      makeEl('div', { text: 'Anita Sharma, Pune, Certified Buyer, Jun, 2024' }),
    ],
  });

  const body = makeEl('body', { children: [aggregateBlock, shortCard1, shortCard2] });
  function flattenAll(root) {
    const out = [];
    for (const c of root.children || []) out.push(c, ...flattenAll(c));
    return out;
  }

  const sandbox = {
    location: {
      hostname: 'www.flipkart.com',
      pathname: '/sample/product-reviews/itm123',
      href: 'https://www.flipkart.com/sample/product-reviews/itm123',
    },
    document: {
      title: 'Sample Shoes Reviews',
      body,
      querySelector: () => null,
      querySelectorAll: (sel) => (sel === 'body *' ? flattenAll(body) : []),
    },
  };

  const result = vm.runInNewContext(contentScript, sandbox);
  const texts = Array.from(result.reviews.map((r) => r.review_text));
  assert.deepEqual(texts, ['Good for the value', 'Mind blowing product']);
});

test('content.js marks /product-reviews/ page with unrecognized layout as hasReviewSection=true (unsupported, not empty)', () => {
  const contentScript = fs.readFileSync(path.join(EXT_ROOT, 'src/content/content.js'), 'utf8');
  const sandbox = {
    location: {
      hostname: 'www.flipkart.com',
      pathname: '/sample/product-reviews/itm999',
      href: 'https://www.flipkart.com/sample/product-reviews/itm999',
    },
    document: {
      title: 'Sample Reviews',
      body: { innerText: 'Verified Purchase', children: [] },
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  };
  const result = vm.runInNewContext(contentScript, sandbox);
  assert.equal(result.reviews.length, 0);
  assert.equal(result.hasReviewSection, true);
  const aggregated = aggregateResults(0, [], { hasReviewSection: result.hasReviewSection });
  assert.equal(aggregated.state, 'unsupported');
});
