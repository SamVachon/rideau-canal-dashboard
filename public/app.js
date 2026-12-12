const names = ["Dow's Lake", 'Fifth Avenue', 'NAC'];
const colors = ['#137c98', '#8758b5', '#ca632d'];
const cards = document.getElementById('cards');
const statusClass = s => ({ Safe: 'safe', Caution: 'caution', Unsafe: 'unsafe' }[s] || 'waiting');
const fmt = (value, unit = '') => Number.isFinite(value) ? `${value.toFixed(1)}${unit}` : '—';
const stamp = value => value ? new Date(value).toLocaleString() : 'No data';
function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function renderCards(items) {
  cards.replaceChildren();
  for (const item of items) {
    const d = item.latest || {};
    const article = element('article');
    article.append(element('h3', item.location));
    const status = d.safetyStatus || 'Waiting for data';
    article.append(element('span', status, 'status ' + statusClass(status)));
    const grid = element('div', undefined, 'metrics');
    for (const [label, value] of [
      ['Avg ice thickness', fmt(d.avgIceThickness, ' cm')], ['Avg surface temp', fmt(d.avgSurfaceTemperature, ' °C')],
      ['Max snow', fmt(d.maxSnowAccumulation, ' cm')], ['Avg outside temp', fmt(d.avgExternalTemperature, ' °C')],
      ['Ice min / max', `${fmt(d.minIceThickness)} / ${fmt(d.maxIceThickness)} cm`],
      ['Surface min / max', `${fmt(d.minSurfaceTemperature)} / ${fmt(d.maxSurfaceTemperature)} °C`],
      ['Readings in window', d.readingCount ?? '—']
    ]) {
      const metric = element('div', undefined, 'metric');
      metric.append(element('span', label), element('strong', value)); grid.append(metric);
    }
    article.append(grid, element('p', `Window end: ${stamp(d.timestamp)}`, 'small'));
    if (d.timestamp && Date.now() - Date.parse(d.timestamp) > 600000) article.append(element('p','Stale reading — check pipeline','small'));
    cards.append(article);
  }
}
function makeChart(id) {
  return new Chart(document.getElementById(id), {type:'line',data:{datasets:[]},options:{responsive:true,maintainAspectRatio:false,parsing:false,scales:{x:{type:'linear',ticks:{callback:value=>new Date(value).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}}},plugins:{tooltip:{callbacks:{title:items=>stamp(items[0].parsed.x)}}}}});
}
const iceChart = makeChart('iceChart');
const tempChart = makeChart('tempChart');
function chartData(chart, items, field) {
  chart.data.datasets = items.map((item, i) => ({label:item.location,borderColor:colors[i],backgroundColor:colors[i],tension:.15,pointRadius:3,data:item.history.filter(d=>Number.isFinite(d[field])).map(d=>({x:Date.parse(d.timestamp),y:d[field]}))}));
  chart.options.scales.x.min = Date.now() - 3600000;
  chart.options.scales.x.max = Date.now();
  chart.update('none');
}
let pending = false;
async function refresh() {
  if (pending) return;
  pending = true;
  const overall = document.getElementById('overall');
  const freshness = document.getElementById('freshness');
  try {
    const response = await fetch('/api/monitoring', {cache:'no-store'});
    if (!response.ok) throw Error('API unavailable');
    const data = await response.json();
    overall.textContent = data.overall; overall.className = 'status ' + statusClass(data.overall);
    freshness.textContent = `Last refreshed: ${stamp(data.refreshedAt)}${data.stale ? ' · Some readings are missing or stale' : ' · Data current'}`;
    renderCards(data.locations); chartData(iceChart,data.locations,'avgIceThickness'); chartData(tempChart,data.locations,'avgSurfaceTemperature');
  } catch {
    overall.textContent = 'Connection error'; overall.className = 'status waiting';
    freshness.textContent = 'Cannot retrieve data. Any displayed readings may be stale. Retrying in 30 seconds.';
  } finally {pending = false;}
}
renderCards(names.map(location=>({location,latest:null,history:[]})));
document.getElementById('refresh').addEventListener('click',refresh);
refresh(); setInterval(refresh,30000);
