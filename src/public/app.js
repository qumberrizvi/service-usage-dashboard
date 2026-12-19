const state = {
  filters: { service: '', search: '', from: '', to: '' },
  summary: null,
  sort: { key: 'errorRate', direction: 'desc' },
};
const $ = (id) => document.getElementById(id);

function formatNumber(value) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value) {
  return `${Number(value).toFixed(value < 1 ? 3 : 2)}%`;
}

function queryString() {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state.filters)) if (value) params.set(key, value);
  return params;
}

function setStatus(message = '', isError = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', isError);
}

function renderQuality(quality) {
  const total = quality.normalized
    + quality.deduplicated
    + quality.rejected
    + quality.missingLatency
    + quality.invalid;
  const note = $('quality');
  if (!total) {
    note.hidden = true;
    return;
  }
  const details = [];
  if (quality.normalized) details.push(`${quality.normalized} service name normalized`);
  if (quality.deduplicated) details.push(`${quality.deduplicated} duplicate removed`);
  if (quality.rejected) details.push(`${quality.rejected} negative cost excluded`);
  if (quality.missingLatency) details.push(`${quality.missingLatency} latency values missing`);
  if (quality.invalid) details.push(`${quality.invalid} invalid record${quality.invalid === 1 ? '' : 's'} dropped`);
  note.innerHTML = `<strong>Data note</strong> &nbsp; ${details.join(' · ')}.`;
  note.hidden = false;
}

function sortedServices(services) {
  const { key, direction } = state.sort;
  return [...services].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    const comparison = typeof left === 'string'
      ? left.localeCompare(right)
      : (left ?? -Infinity) - (right ?? -Infinity);
    return direction === 'asc' ? comparison : -comparison;
  });
}

function renderServices(services) {
  $('services').innerHTML = sortedServices(services).map((service) => `
    <tr class="service-row" data-service="${escapeHtml(service.service)}" tabindex="0" role="button" aria-label="View daily detail for ${escapeHtml(service.service)}">
      <td><span class="service-name">${escapeHtml(service.service)}</span></td>
      <td>${formatNumber(service.requests)}</td>
      <td class="${service.errorRate >= 2 ? 'risk' : ''}">${formatPercent(service.errorRate)}</td>
      <td class="${service.averageP95Ms >= 300 ? 'risk' : ''}">${service.averageP95Ms === null ? '—' : `${service.averageP95Ms} ms`}</td>
      <td>${formatMoney(service.costUsd)}</td>
      <td>${service.days}</td>
    </tr>`).join('');
  document.querySelectorAll('.sort-button').forEach((button) => {
    const active = button.dataset.sort === state.sort.key;
    button.closest('th').setAttribute(
      'aria-sort',
      active ? state.sort.direction === 'asc' ? 'ascending' : 'descending' : 'none',
    );
  });
  document.querySelectorAll('.service-row').forEach((row) => {
    row.addEventListener('click', () => openDetail(row.dataset.service));
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openDetail(row.dataset.service);
      }
    });
  });
}

function render(summary) {
  state.summary = summary;
  const metrics = summary.metrics;
  $('errorRate').textContent = formatPercent(metrics.errorRate);
  $('latency').textContent = metrics.averageP95Ms === null ? 'N/A' : `${metrics.averageP95Ms} ms`;
  $('cost').textContent = formatMoney(metrics.totalCostUsd);
  $('requests').textContent = formatNumber(metrics.totalRequests);
  $('coverage').textContent = summary.dateRange.from
    ? `${summary.dateRange.from}  →  ${summary.dateRange.to}`
    : 'No dates in selection';

  renderQuality(summary.quality);
  const attention = $('attention');
  attention.className = `attention ${summary.attention.severity}`;
  attention.innerHTML = `
    <div class="attention-mark">${summary.attention.severity === 'warning' ? '!' : '✓'}</div>
    <div><strong>${summary.attention.severity === 'warning' ? 'Needs attention' : 'Looking steady'}</strong>
    <p>${summary.attention.message}</p></div>`;

  $('tableCount').textContent = `${summary.services.length} service${summary.services.length === 1 ? '' : 's'}`;
  $('empty').hidden = summary.services.length > 0;
  renderServices(summary.services);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  }[character]));
}

async function openDetail(service) {
  const dialog = $('detailDialog');
  $('detailTitle').textContent = service;
  $('detailSubtitle').textContent = 'Loading daily activity…';
  $('detailMetrics').innerHTML = '';
  $('detailRows').innerHTML = '';
  dialog.showModal();

  try {
    const detailParams = new URLSearchParams({ service });
    if (state.filters.from) detailParams.set('from', state.filters.from);
    if (state.filters.to) detailParams.set('to', state.filters.to);
    const response = await fetch(`/api/usage?${detailParams}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error?.message || 'Unable to load service detail');
    const rows = payload.data.sort((a, b) => b.date.localeCompare(a.date));
    const summary = state.summary.services.find((item) => item.service === service);
    $('detailSubtitle').textContent = `${rows[0]?.region || 'Unknown region'} · ${rows.length} records`;
    $('detailMetrics').innerHTML = [
      ['Requests', formatNumber(summary.requests)],
      ['Error rate', formatPercent(summary.errorRate)],
      ['Average p95', summary.averageP95Ms === null ? 'N/A' : `${summary.averageP95Ms} ms`],
      ['Cost', formatMoney(summary.costUsd)],
    ].map(([label, value]) => `<div class="detail-metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
    const maxRequests = Math.max(...rows.map((row) => row.requests), 1);
    $('detailCount').textContent = `${rows.length} daily records`;
    $('detailRows').innerHTML = rows.map((row) => {
      const errorRate = row.requests ? (row.errors / row.requests) * 100 : 0;
      const cost = row.cost_usd < 0 ? '<span class="risk">Excluded</span>' : formatMoney(row.cost_usd);
      return `<tr>
        <td>${escapeHtml(row.date)}</td>
        <td><span class="detail-bar" style="width:${Math.max(4, (row.requests / maxRequests) * 70)}px"></span>${formatNumber(row.requests)}</td>
        <td class="${errorRate >= 2 ? 'risk' : ''}">${formatPercent(errorRate)}</td>
        <td>${row.p95_ms === null ? '—' : `${row.p95_ms} ms`}</td>
        <td>${cost}</td>
      </tr>`;
    }).join('');
  } catch (error) {
    $('detailSubtitle').textContent = error.message;
  }
}

async function loadSummary() {
  setStatus('Refreshing dashboard…');
  try {
    const params = queryString();
    const response = await fetch(`/api/summary?${params}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error?.message || 'Unable to load dashboard');
    render(payload);
    setStatus('');
    const nextUrl = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`;
    window.history.replaceState({}, '', nextUrl);
  } catch (error) {
    setStatus(error.message, true);
  }
}

function syncState() {
  state.filters.service = $('service').value;
  state.filters.search = $('search').value.trim();
  state.filters.from = $('from').value;
  state.filters.to = $('to').value;
}

async function loadServices() {
  const response = await fetch('/api/usage');
  const payload = await response.json();
  for (const service of payload.meta.services) {
    const option = document.createElement('option');
    option.value = service;
    option.textContent = service;
    $('service').append(option);
  }
  const params = new URLSearchParams(window.location.search);
  for (const key of Object.keys(state.filters)) {
    if (params.has(key)) state.filters[key] = params.get(key);
    if ($(key)) $(key).value = state.filters[key];
  }
}

for (const id of ['service', 'from', 'to']) $(id).addEventListener('change', () => { syncState(); loadSummary(); });
$('search').addEventListener('input', () => { syncState(); clearTimeout(window.searchTimer); window.searchTimer = setTimeout(loadSummary, 250); });
$('closeDetail').addEventListener('click', () => $('detailDialog').close());
$('detailDialog').addEventListener('click', (event) => {
  if (event.target === $('detailDialog')) $('detailDialog').close();
});
document.querySelectorAll('.sort-button').forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.sort;
    state.sort = {
      key,
      direction: state.sort.key === key && state.sort.direction === 'desc' ? 'asc' : 'desc',
    };
    if (state.summary) renderServices(state.summary.services);
  });
});
$('reset').addEventListener('click', () => {
  for (const key of Object.keys(state.filters)) state.filters[key] = '';
  for (const id of Object.keys(state.filters)) $(id).value = '';
  loadSummary();
});

loadServices().then(loadSummary).catch((error) => setStatus(error.message, true));
