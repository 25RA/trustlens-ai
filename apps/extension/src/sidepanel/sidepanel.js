import { getTabStorageKey } from '../shared/logic.js';
import {
  createReviewEntryElement,
  formatPageContext,
  formatTimestamp,
  getStateMeta,
} from '../shared/ui.js';

const panelStatePill = document.getElementById('panelStatePill');
const helpButton = document.getElementById('helpButton');
const closeButton = document.getElementById('closeButton');
const helpBox = document.getElementById('helpBox');
const contextUrl = document.getElementById('contextUrl');
const contextTime = document.getElementById('contextTime');
const panelScanButton = document.getElementById('panelScanButton');
const panelMetrics = document.getElementById('panelMetrics');
const detailExtracted = document.getElementById('detailExtracted');
const detailAnalyzed = document.getElementById('detailAnalyzed');
const detailAvgScore = document.getElementById('detailAvgScore');
const detailSplit = document.getElementById('detailSplit');
const panelNotice = document.getElementById('panelNotice');
const panelNoticeTitle = document.getElementById('panelNoticeTitle');
const panelNoticeBody = document.getElementById('panelNoticeBody');
const detailReviewList = document.getElementById('detailReviewList');

let activeTabId = null;

function setPanelNotice(variant, title, message) {
  panelNotice.className = variant ? `console-notice console-notice--${variant}` : 'console-notice';
  panelNoticeTitle.textContent = title;
  panelNoticeBody.textContent = message;
  panelNotice.classList.remove('hidden');
}

function setDetailSplit(cgCount, orCount) {
  detailSplit.replaceChildren();
  const cgSpan = document.createElement('span');
  cgSpan.className = 'split-cg';
  cgSpan.textContent = String(cgCount);
  const sep = document.createTextNode(' : ');
  const orSpan = document.createElement('span');
  orSpan.className = 'split-or';
  orSpan.textContent = String(orCount);
  detailSplit.append(cgSpan, sep, orSpan);
}

function renderPanel(result, fallbackUrl = '') {
  detailReviewList.replaceChildren();
  const state = result?.state || 'idle';
  const meta = getStateMeta(result);
  panelStatePill.className = `state-pill ${meta.pillClass}`;
  panelStatePill.textContent = meta.label;

  contextUrl.textContent = formatPageContext(result?.pageUrl || fallbackUrl);
  contextTime.textContent = formatTimestamp(result?.updatedAt);

  if (state === 'scanning') {
    panelScanButton.disabled = true;
    panelScanButton.textContent = 'Scanning...';
    panelMetrics.classList.add('hidden');
    detailReviewList.classList.add('hidden');
    setPanelNotice('warn', 'IN PROGRESS', 'Checking backend readiness and scoring extracted reviews...');
    return;
  }

  panelScanButton.disabled = false;

  if (state === 'error') {
    panelScanButton.textContent = 'Retry scan';
    panelMetrics.classList.add('hidden');
    detailReviewList.classList.add('hidden');
    setPanelNotice(
      'error',
      (result.error?.title || 'SCAN ERROR').toUpperCase(),
      result.error?.message || 'Scan failed.',
    );
    return;
  }

  if (state === 'empty' || state === 'unsupported') {
    panelScanButton.textContent = 'Scan active tab';
    panelMetrics.classList.add('hidden');
    detailReviewList.classList.add('hidden');
    setPanelNotice(
      'warn',
      state === 'unsupported' ? 'UNSUPPORTED LAYOUT' : 'NO REVIEWS DETECTED',
      result.aggregation?.summary ||
        (state === 'unsupported'
          ? 'A reviews section was detected, but this page structure is not supported.'
          : 'No review elements were detected on this page.'),
    );
    return;
  }

  if (state === 'ready') {
    panelScanButton.textContent = 'Rescan active tab';
    const agg = result.aggregation || {};
    detailExtracted.textContent = String(agg.extractedCount ?? 0);
    detailAnalyzed.textContent = String(agg.analyzedCount ?? 0);
    detailAvgScore.textContent =
      agg.averageRiskScore !== null && agg.averageRiskScore !== undefined
        ? Number(agg.averageRiskScore).toFixed(1)
        : '--';
    setDetailSplit(agg.cgCount ?? 0, agg.orCount ?? 0);
    panelMetrics.classList.remove('hidden');

    setPanelNotice('', 'INVESTIGATION SUMMARY', agg.summary || 'Analysis complete.');

    const items = Array.isArray(result.items) ? result.items : [];
    if (items.length > 0) {
      items.forEach((item) => {
        detailReviewList.appendChild(createReviewEntryElement(item, { detailed: true }));
      });
      detailReviewList.classList.remove('hidden');
    } else {
      detailReviewList.classList.add('hidden');
    }
    return;
  }

  panelScanButton.textContent = 'Scan active tab';
  panelMetrics.classList.add('hidden');
  detailReviewList.classList.add('hidden');
  setPanelNotice(
    '',
    'STANDBY',
    'Select Scan active tab (after invoking TrustLens on this tab) to inspect extracted reviews.',
  );
}

async function syncActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0] || null;
  activeTabId = tab?.id ?? null;
  chrome.runtime.sendMessage({ type: 'get-tab-result', tabId: activeTabId ?? undefined }, (result) => {
    renderPanel(result, tab?.url || '');
  });
}

helpButton?.addEventListener('click', () => {
  const isHidden = helpBox.classList.toggle('hidden');
  helpButton.setAttribute('aria-expanded', String(!isHidden));
});

closeButton?.addEventListener('click', () => {
  window.close();
});

panelScanButton?.addEventListener('click', () => {
  renderPanel({ state: 'scanning' });
  chrome.runtime.sendMessage({ type: 'scan-active-tab', tabId: activeTabId ?? undefined }, (result) => {
    if (chrome.runtime.lastError) {
      renderPanel({
        state: 'error',
        error: { title: 'Extension error', message: chrome.runtime.lastError.message },
      });
      return;
    }
    renderPanel(result);
  });
});

chrome.tabs.onActivated.addListener(() => {
  syncActiveTab();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || activeTabId === null) return;
  const key = getTabStorageKey(activeTabId);
  if (changes[key]) {
    renderPanel(changes[key].newValue);
  }
});

syncActiveTab();
