const trustScoreEl = document.getElementById('trustScore');
const riskBandEl = document.getElementById('riskBand');
const reasonListEl = document.getElementById('reasonList');
const signalSummaryEl = document.getElementById('signalSummary');
const panelButton = document.getElementById('open-sidepanel');

function setRiskTone(riskBand) {
  const normalized = (riskBand || 'Moderate').toLowerCase();
  riskBandEl.classList.remove('risk-low', 'risk-moderate', 'risk-high');

  if (normalized.includes('low')) riskBandEl.classList.add('risk-low');
  else if (normalized.includes('high')) riskBandEl.classList.add('risk-high');
  else riskBandEl.classList.add('risk-moderate');
}

function renderResult(result) {
  if (!result) {
    trustScoreEl.textContent = '--';
    riskBandEl.textContent = 'Scanning';
    riskBandEl.classList.remove('risk-low', 'risk-moderate', 'risk-high');
    riskBandEl.classList.add('risk-moderate');
    signalSummaryEl.textContent = 'Checking marketplace signals…';
    reasonListEl.innerHTML = '<li>Scanning product reviews…</li>';
    return;
  }

  const trustScore = result.trustScore ?? 0;
  trustScoreEl.textContent = `${trustScore}`;
  const riskBand = result.riskBand || 'Moderate';
  riskBandEl.textContent = riskBand;
  setRiskTone(riskBand);
  signalSummaryEl.textContent = result.summary || 'Review signals are being validated.';

  const reasons = Array.isArray(result.reasons) && result.reasons.length
    ? result.reasons.slice(0, 3)
    : ['No clear suspicious review pattern detected.'];

  reasonListEl.innerHTML = reasons.map((reason) => `<li>${reason}</li>`).join('');
}

chrome.runtime.sendMessage({ type: 'get-trustlens-result' }, (result) => {
  renderResult(result);
});

panelButton?.addEventListener('click', async () => {
  try {
    const currentWindow = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: currentWindow.id });
  } catch (error) {
    console.warn('Unable to open side panel:', error);
  }
});
