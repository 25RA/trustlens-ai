import {
  aggregateResults,
  analyzeSingleReview,
  checkBackendHealth,
  classifyScriptInjectionError,
  getTabStorageKey,
  MAX_REVIEWS_PER_SCAN,
  truncateText,
  validateRuntimeMessage,
} from '../shared/logic.js';

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function writeTabState(tabId, payload) {
  const key = getTabStorageKey(tabId);
  await chrome.storage.local.set({ [key]: payload });
  return payload;
}

async function readTabState(tabId) {
  const key = getTabStorageKey(tabId);
  const stored = await chrome.storage.local.get([key]);
  return stored[key] || null;
}

async function runUserTriggeredScan(requestedTabId) {
  const activeTab = requestedTabId !== undefined ? await chrome.tabs.get(requestedTabId).catch(() => null) : await getActiveTab();
  if (!activeTab || typeof activeTab.id !== 'number') {
    return {
      state: 'error',
      error: {
        kind: 'validation',
        title: 'No active tab',
        message: 'Open a standard web page before scanning.',
      },
    };
  }

  const tabId = activeTab.id;
  const pageUrl = activeTab.url || '';

  if (pageUrl.startsWith('chrome://') || pageUrl.startsWith('edge://') || pageUrl.startsWith('chrome-extension://')) {
    return await writeTabState(tabId, {
      state: 'error',
      tabId,
      pageUrl,
      updatedAt: new Date().toISOString(),
      error: {
        kind: 'validation',
        title: 'Unsupported page',
        message: 'Browser internal pages cannot be scanned.',
      },
    });
  }

  await writeTabState(tabId, {
    state: 'scanning',
    tabId,
    pageUrl,
    updatedAt: new Date().toISOString(),
  });

  const healthCheck = await checkBackendHealth();
  if (!healthCheck.ok) {
    return await writeTabState(tabId, {
      state: 'error',
      tabId,
      pageUrl,
      updatedAt: new Date().toISOString(),
      health: healthCheck.health || null,
      error: healthCheck.error,
    });
  }

  let extracted;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/content/content.js'],
    });
    extracted = results?.[0]?.result;
    if (!extracted || typeof extracted !== 'object') {
      return await writeTabState(tabId, {
        state: 'error',
        tabId,
        pageUrl,
        updatedAt: new Date().toISOString(),
        health: healthCheck.health,
        error: classifyScriptInjectionError('Extractor returned no result.'),
      });
    }
  } catch (error) {
    return await writeTabState(tabId, {
      state: 'error',
      tabId,
      pageUrl,
      updatedAt: new Date().toISOString(),
      health: healthCheck.health,
      error: classifyScriptInjectionError(error?.message),
    });
  }

  const reviewList = Array.isArray(extracted.reviews) ? extracted.reviews.slice(0, MAX_REVIEWS_PER_SCAN) : [];
  if (reviewList.length === 0) {
    const emptyState = aggregateResults(0, [], { hasReviewSection: Boolean(extracted.hasReviewSection) });
    return await writeTabState(tabId, {
      ...emptyState,
      tabId,
      pageUrl: extracted.pageUrl || pageUrl,
      updatedAt: new Date().toISOString(),
      health: healthCheck.health,
    });
  }

  const analyzedItems = [];
  for (const review of reviewList) {
    const res = await analyzeSingleReview(review);
    if (res.ok) {
      analyzedItems.push({
        status: 'ok',
        review_text: truncateText(review.review_text, 160),
        label: res.data.label,
        confidence: res.data.confidence,
        risk_score: res.data.risk_score,
        explanation_tags: Array.isArray(res.data.explanation_tags) ? res.data.explanation_tags : [],
        reasons: Array.isArray(res.data.reasons) ? res.data.reasons : [],
      });
    } else {
      analyzedItems.push({
        status: 'failed',
        review_text: truncateText(review.review_text, 160),
        error: res.error,
      });
    }
  }

  const aggregated = aggregateResults(reviewList.length, analyzedItems);
  return await writeTabState(tabId, {
    ...aggregated,
    tabId,
    pageUrl: extracted.pageUrl || pageUrl,
    updatedAt: new Date().toISOString(),
    health: healthCheck.health,
  });
}

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.remove(getTabStorageKey(tabId));
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const check = validateRuntimeMessage(message, sender, chrome.runtime.id);
  if (!check.valid) {
    sendResponse({ state: 'error', error: { kind: 'validation', title: 'Rejected', message: check.reason } });
    return false;
  }

  if (message.type === 'scan-active-tab') {
    runUserTriggeredScan(message.tabId)
      .then((result) => sendResponse(result))
      .catch((err) =>
        sendResponse({
          state: 'error',
          error: { kind: 'server', title: 'Scan failed', message: err?.message || 'Unexpected error.' },
        }),
      );
    return true;
  }

  if (message.type === 'get-tab-result') {
    (async () => {
      const tab = message.tabId !== undefined ? { id: message.tabId } : await getActiveTab();
      if (!tab || typeof tab.id !== 'number') {
        sendResponse({ state: 'idle' });
        return;
      }
      const stored = await readTabState(tab.id);
      if (!stored) {
        sendResponse({ state: 'idle', tabId: tab.id });
        return;
      }
      if (tab.url && stored.pageUrl && tab.url !== stored.pageUrl) {
        sendResponse({ state: 'idle', tabId: tab.id });
        return;
      }
      sendResponse(stored);
    })();
    return true;
  }

  return false;
});
