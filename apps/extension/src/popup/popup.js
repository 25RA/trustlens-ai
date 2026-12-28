import { getTabStorageKey } from '../shared/logic.js';
import { createReviewEntryElement, getStateMeta } from '../shared/ui.js';

const statePill = document.getElementById('statePill');
const scanButton = document.getElementById('scanButton');
const openSidepanelButton = document.getElementById('openSidepanelButton');
const metricsSection = document.getElementById('metricsSection');
const analyzedValue = document.getElementById('analyzedValue');
const avgScoreValue = document.getElementById('avgScoreValue');
const avgScoreBar = document.getElementById('avgScoreBar');
const splitValue = document.getElementById('splitValue');
const statusNotice = document.getElementById('statusNotice');
const noticeTitle = document.getElementById('noticeTitle');
const noticeBody = document.getElementById('noticeBody');
const reviewList = document.getElementById('reviewList');

let currentTabId = null;

function setNotice(variant, title, message) {
  statusNotice.className = variant ? `console-notice console-notice--${variant}` : 'console-notice';
  noticeTitle.textContent = title;
  noticeBody.textContent = message;
  statusNotice.classList.remove('hidden');
}

function setSplitValue(cgCount, orCount) {
  splitValue.replaceChildren();
  const cgSpan = document.createElement('span');
  cgSpan.className = 'split-cg';
  cgSpan.textContent = String(cgCount);

  const sep = document.createTextNode(' : ');

  const orSpan = document.createElement('span');
  orSpan.className = 'split-or';
  orSpan.textContent = String(orCount);

  splitValue.append(cgSpan, sep, orSpan);
}

function renderState(result) {
  reviewList.replaceChildren();
  const state = result?.state || 'idle';
  const meta = getStateMeta(result);
  statePill.className = `state-pill ${meta.pillClass}`;
  statePill.textContent = meta.label;

  if (state === 'scanning') {
    scanButton.disabled = true;
    scanButton.textContent = 'Scanning...';
    metricsSection.classList.add('hidden');
    reviewList.classList.add('hidden');
    setNotice('warn', 'IN PROGRESS', 'Checking local FastAPI readiness and scoring extracted reviews...');
    return;
  }

  scanButton.disabled = false;

  if (state === 'error') {
    scanButton.textContent = 'Retry scan';
    metricsSection.classList.add('hidden');
    reviewList.classList.add('hidden');
    setNotice(
      'error',
      (result.error?.title || 'SCAN ERROR').toUpperCase(),
      result.error?.message || 'Unable to analyze this page.',
    );
    return;
  }

  if (state === 'empty' || state === 'unsupported') {
    scanButton.textContent = 'Scan this page';
    metricsSection.classList.add('hidden');
    reviewList.classList.add('hidden');
    setNotice(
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
    scanButton.textContent = 'Rescan page';
    const agg = result.aggregation || {};
    const avgScore =
      agg.averageRiskScore !== null && agg.averageRiskScore !== undefined
        ? Number(agg.averageRiskScore)
        : null;

    analyzedValue.textContent = `${agg.analyzedCount ?? 0} / ${agg.extractedCount ?? 0}`;
    avgScoreValue.textContent = avgScore !== null ? avgScore.toFixed(1) : '--';
    const pct = avgScore !== null ? Math.min(100, Math.max(0, avgScore)) : 0;
    avgScoreBar.style.width = `${pct}%`;
    avgScoreBar.className = `telemetry-bar__fill ${pct >= 50 ? 'high' : 'low'}`;
    setSplitValue(agg.cgCount ?? 0, agg.orCount ?? 0);
    metricsSection.classList.remove('hidden');

    setNotice('', 'SCAN SUMMARY', agg.summary || 'Analysis complete.');

    const items = Array.isArray(result.items) ? result.items : [];
    if (items.length > 0) {
      items.slice(0, 3).forEach((item) => {
        reviewList.appendChild(createReviewEntryElement(item, { detailed: false }));
      });
      reviewList.classList.remove('hidden');
    } else {
      reviewList.classList.add('hidden');
    }
    return;
  }

  scanButton.textContent = 'Scan this page';
  metricsSection.classList.add('hidden');
  reviewList.classList.add('hidden');
  setNotice(
    '',
    'STANDBY',
    'Click Scan this page to extract up to 8 visible reviews for stateless CG-vs-OR scoring.',
  );
}

async function initPopup() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tabs[0]?.id ?? null;

  chrome.runtime.sendMessage({ type: 'get-tab-result', tabId: currentTabId ?? undefined }, (result) => {
    renderState(result);
  });
}

scanButton?.addEventListener('click', () => {
  renderState({ state: 'scanning' });
  chrome.runtime.sendMessage({ type: 'scan-active-tab', tabId: currentTabId ?? undefined }, (result) => {
    if (chrome.runtime.lastError) {
      renderState({
        state: 'error',
        error: { title: 'Extension error', message: chrome.runtime.lastError.message },
      });
      return;
    }
    renderState(result);
  });
});

openSidepanelButton?.addEventListener('click', async () => {
  try {
    const currentWindow = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: currentWindow.id });
  } catch (error) {
    setNotice('error', 'WORKSPACE ERROR', `Unable to open side panel: ${error?.message || 'unknown error'}`);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || currentTabId === null) return;
  const key = getTabStorageKey(currentTabId);
  if (changes[key]) {
    renderState(changes[key].newValue);
  }
});

initPopup();
