export function formatTimestamp(isoString) {
  if (!isoString) return '--';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatPageContext(pageUrl) {
  if (!pageUrl) return 'Active browser tab';
  try {
    const parsed = new URL(pageUrl);
    const path = parsed.pathname.length > 36 ? `${parsed.pathname.slice(0, 35)}…` : parsed.pathname;
    return `${parsed.hostname}${path}`;
  } catch {
    return String(pageUrl).slice(0, 56);
  }
}

export function getStateMeta(result) {
  const state = result?.state || 'idle';
  switch (state) {
    case 'scanning':
      return { pillClass: 'scanning', label: 'SCANNING' };
    case 'ready':
      return { pillClass: 'ready', label: 'READY' };
    case 'empty':
      return { pillClass: 'empty', label: 'EMPTY' };
    case 'unsupported':
      return { pillClass: 'empty', label: 'UNSUPPORTED' };
    case 'error': {
      const kind = result?.error?.kind;
      if (kind === 'permission_denied') return { pillClass: 'error', label: 'ACCESS DENIED' };
      if (kind === 'model_unavailable') return { pillClass: 'error', label: 'MODEL 503' };
      if (kind === 'network') return { pillClass: 'error', label: 'OFFLINE' };
      if (kind === 'extraction_failed') return { pillClass: 'error', label: 'EXTRACT ERR' };
      return { pillClass: 'error', label: 'ERROR' };
    }
    default:
      return { pillClass: 'idle', label: 'IDLE' };
  }
}

export function createReviewEntryElement(item, { detailed = false } = {}) {
  const entry = document.createElement('article');
  entry.className = detailed ? 'forensic-entry forensic-entry--detailed' : 'forensic-entry';

  const topBar = document.createElement('div');
  topBar.className = 'forensic-entry__head';

  const badge = document.createElement('span');
  if (item.status === 'failed') {
    badge.className = 'signal-tag signal-tag--failed';
    badge.textContent = 'FAILED';
  } else if (item.label === 'Suspicious') {
    badge.className = 'signal-tag signal-tag--cg';
    badge.textContent = 'CG // SUSPICIOUS';
  } else {
    badge.className = 'signal-tag signal-tag--or';
    badge.textContent = 'OR // GENUINE';
  }
  topBar.appendChild(badge);

  const metrics = document.createElement('span');
  metrics.className = 'mono-metric';
  if (item.status === 'ok') {
    const risk = Number(item.risk_score || 0).toFixed(1);
    const conf = `${(Number(item.confidence || 0) * 100).toFixed(1)}%`;
    metrics.textContent = `RISK ${risk} · CONF ${conf}`;
  } else {
    metrics.textContent = item.error?.title || 'UNAVAILABLE';
  }
  topBar.appendChild(metrics);
  entry.appendChild(topBar);

  // Actual extracted review text block
  const textBlock = document.createElement('div');
  textBlock.className = 'forensic-entry__quote-wrap';

  if (detailed) {
    const quoteLabel = document.createElement('div');
    quoteLabel.className = 'micro-label';
    quoteLabel.textContent = 'EXTRACTED REVIEW TEXT';
    textBlock.appendChild(quoteLabel);
  }

  const quote = document.createElement('p');
  quote.className = 'forensic-entry__quote';
  quote.textContent = item.review_text || '';
  textBlock.appendChild(quote);
  entry.appendChild(textBlock);

  // Model interpretation block (tags + reasons)
  if (item.status === 'ok') {
    const hasTags = Array.isArray(item.explanation_tags) && item.explanation_tags.length > 0;
    const hasReasons = detailed && Array.isArray(item.reasons) && item.reasons.length > 0;

    if (hasTags || hasReasons) {
      const interp = document.createElement('div');
      interp.className = 'forensic-entry__interp';

      if (detailed) {
        const interpLabel = document.createElement('div');
        interpLabel.className = 'micro-label';
        interpLabel.textContent = 'MODEL INTERPRETATION';
        interp.appendChild(interpLabel);
      }

      if (hasTags) {
        const tagRow = document.createElement('div');
        tagRow.className = 'signal-list';
        item.explanation_tags.slice(0, detailed ? 4 : 3).forEach((tag) => {
          const chip = document.createElement('span');
          chip.className = 'signal-chip';
          chip.textContent = String(tag);
          tagRow.appendChild(chip);
        });
        interp.appendChild(tagRow);
      }

      if (hasReasons) {
        const reasonText = document.createElement('p');
        reasonText.className = 'forensic-entry__reasons';
        reasonText.textContent = item.reasons.slice(0, 2).join(' ');
        interp.appendChild(reasonText);
      }

      entry.appendChild(interp);
    }
  } else if (item.error?.message) {
    const errNote = document.createElement('p');
    errNote.className = 'forensic-entry__reasons';
    errNote.textContent = item.error.message;
    entry.appendChild(errNote);
  }

  return entry;
}
