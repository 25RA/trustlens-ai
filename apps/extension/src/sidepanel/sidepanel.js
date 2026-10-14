const detailScore = document.getElementById('detailScore');
const detailRisk = document.getElementById('detailRisk');
const cluster1 = document.getElementById('cluster1');
const cluster2 = document.getElementById('cluster2');
const cluster3 = document.getElementById('cluster3');
const summaryBadge = document.getElementById('summaryBadge');

function renderResult(result) {
  if (!result) {
    detailScore.textContent = '--';
    detailRisk.textContent = 'Scanning';
    cluster1.textContent = '--';
    cluster2.textContent = '--';
    cluster3.textContent = '--';
    summaryBadge.textContent = 'Scanning product reviews…';
    return;
  }

  detailScore.textContent = `${result.trustScore ?? 0}/100`;
  detailRisk.textContent = result.riskBand || 'Moderate';
  cluster1.textContent = result.items?.length ? `${Math.max(0, Math.min(100, Math.round((result.items[0]?.risk_score || 0))))}%` : '--';
  cluster2.textContent = result.items?.length ? `${Math.max(0, Math.min(24, Math.round((result.items[0]?.burst_score || 0) * 24)))}h` : '--';
  cluster3.textContent = result.items?.length ? `${Math.max(1, Math.round((result.items[0]?.graph_suspicion_cluster || 0) * 10))} matches` : '--';
  summaryBadge.textContent = result.summary || 'Review analysis ready.';
}

chrome.runtime.sendMessage({ type: 'get-trustlens-result' }, (result) => {
  renderResult(result);
});
