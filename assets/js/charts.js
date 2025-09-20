/* charts.js — gráficos Chart.js (Investimento×Mensagens e Alcance×Frequência)
   - Reage ao evento 'hammer:kpis-rendered' (vem com rows filtradas)
   - Usa CSS variables para cores
*/

import { state } from './state.js';

function theme(){
  const r = getComputedStyle(document.documentElement);
  return {
    invest: r.getPropertyValue('--chart-invest').trim() || '#31d0aa',
    msg:    r.getPropertyValue('--chart-msg-line').trim() || '#ff9f1c',
    reach:  r.getPropertyValue('--chart-reach').trim() || '#5cc8ff',
    freq:   r.getPropertyValue('--chart-freq').trim() || '#9b5de5',
    ink:    r.getPropertyValue('--ink').trim() || '#eaf1ff'
  };
}

function groupByDay(rows){
  const by = new Map();
  for(const r of rows){
    const d = new Date(r.date);
    if(!isFinite(d)) continue;
    const key = d.toISOString().slice(0,10); // YYYY-MM-DD
    if(!by.has(key)) by.set(key, { spend:0, msg:0, reach:0, impr:0 });
    const acc = by.get(key);
    acc.spend += Number(r.spend)||0;
    acc.msg   += Number(r.msg)||0;
    acc.reach += Number(r.reach)||0;
    acc.impr  += Number(r.impr)||0;
  }
  const labels = Array.from(by.keys()).sort();
  const spend  = labels.map(k => by.get(k).spend);
  const msg    = labels.map(k => by.get(k).msg);
  const reach  = labels.map(k => by.get(k).reach);
  const freq   = labels.map(k => {
    const v = by.get(k);
    return v.reach>0 ? (v.impr / v.reach) : 0;
  });
  return { labels, spend, msg, reach, freq };
}

function renderChartA({labels, spend, msg}){
  const el = document.getElementById('canvas-a');
  if(!el) return;
  if(state.charts.a) state.charts.a.destroy();
  const c = theme();
  state.charts.a = new Chart(el, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { type:'bar', label:'Investimento (R$)', data: spend, yAxisID:'y', borderWidth:0, backgroundColor: c.invest },
        { type:'line', label:'Mensagens', data: msg, yAxisID:'y1', tension:.3, borderColor: c.msg, pointRadius:3 }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      scales: {
        y:  { position:'left', beginAtZero:true, ticks:{ color: theme().ink } },
        y1: { position:'right', beginAtZero:true, grid:{ drawOnChartArea:false }, ticks:{ color: theme().ink } },
        x:  { ticks:{ color: theme().ink } }
      },
      plugins: { legend:{ labels:{ color: theme().ink } } }
    }
  });
}

function renderChartB({labels, reach, freq}){
  const el = document.getElementById('canvas-b');
  if(!el) return;
  if(state.charts.b) state.charts.b.destroy();
  const c = theme();
  state.charts.b = new Chart(el, {
    type: 'bar',
    data: { labels,
      datasets: [
        { label:'Alcance', data: reach, backgroundColor: c.reach },
        { label:'Frequência', data: freq, backgroundColor: c.freq }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: { legend:{ labels:{ color: theme().ink } } },
      scales: { x:{ ticks:{ color: theme().ink } }, y:{ beginAtZero:true, ticks:{ color: theme().ink } } }
    }
  });
}

function updateCharts(rows){
  const grouped = groupByDay(rows);
  renderChartA(grouped);
  renderChartB(grouped);
}

export function setupCharts(){
  // Re-render sempre que KPIs forem recalculados (o evento carrega rows filtradas)
  document.addEventListener('hammer:kpis-rendered', (ev) => {
    const rows = ev.detail?.rows || [];
    updateCharts(rows);
  });
}
