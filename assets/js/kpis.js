/* kpis.js — cálculo e preenchimento de KPIs + Funil e metas
   Depende de state.js para estado/formatadores e filtros de data.
*/

import { state, fmt, getRowsByDateRange } from './state.js';

/** Soma segura */
const sum = (rows, key) => rows.reduce((a,b) => a + (Number(b[key])||0), 0);

/** Calcula agregados principais a partir de um conjunto de linhas */
function computeAgg(rows){
  const invest = sum(rows,'spend');
  const impr   = sum(rows,'impr');
  const clicks = sum(rows,'clicks');
  const msg    = sum(rows,'msg');
  const reach  = sum(rows,'reach');

  const cpm = impr>0 ? invest/impr*1000 : 0;
  const cpc = clicks>0 ? invest/clicks : 0;
  const ctr = impr>0 ? clicks/impr : 0;
  const cpl = msg>0 ? invest/msg : 0;

  const rateClick = reach>0 ? clicks/reach : 0;
  const rateMsg   = clicks>0 ? msg/clicks : 0;

  return { invest, impr, clicks, msg, reach, cpm, cpc, ctr, cpl, rateClick, rateMsg };
}

/** Atualiza os cards de KPI */
function updateKpis(a){
  const el = (id) => document.getElementById(id);
  el('kpi-invest').textContent   = fmt.money(a.invest);
  el('kpi-impr').textContent     = fmt.num(a.impr);
  el('kpi-cliques').textContent  = fmt.num(a.clicks);
  el('kpi-msg').textContent      = fmt.num(a.msg);
  el('kpi-cpm').textContent      = fmt.money(a.cpm);
  el('kpi-cpc').textContent      = fmt.money(a.cpc);
  el('kpi-ctr').textContent      = (a.ctr*100).toFixed(2)+'%';
  el('kpi-cpl').textContent      = fmt.money(a.cpl);
}

/** Atualiza funil (valores + taxas) */
function updateFunnel(a){
  const q = (sel) => document.querySelector(sel);
  q('#funnel-1 span').textContent = fmt.num(a.reach);
  q('#funnel-2 span:nth-child(1)').textContent = fmt.num(a.clicks);
  q('#funnel-2 span:nth-child(2)').textContent = (a.rateClick*100).toFixed(1)+'%';
  q('#funnel-3 span:nth-child(1)').textContent = fmt.num(a.msg);
  q('#funnel-3 span:nth-child(2)').textContent = (a.rateMsg*100).toFixed(1)+'%';
}

/** Aplica metas inseridas pelo usuário e marca status nos KPIs */
function applyMetaStatus(a){
  // Lê inputs (podem estar vazios)
  const meta = {
    cpm: Number(document.getElementById('meta-cpm')?.value.replace(',','.') || '') || null,
    cpc: Number(document.getElementById('meta-cpc')?.value.replace(',','.') || '') || null,
    ctr: Number(document.getElementById('meta-ctr')?.value.replace(',','.') || '') || null, // em %
    cpl: Number(document.getElementById('meta-cpl')?.value.replace(',','.') || '') || null
  };
  const set = (cls, status) => {
    const el = document.querySelector('.kpi.'+cls);
    if(!el) return; 
    if(!status) el.removeAttribute('data-status');
    else el.setAttribute('data-status', status);
  };
  // Regras simples: bom/ok/ruim
  if(meta.cpm!=null){ set('cpm', a.cpm<=meta.cpm? 'good' : 'bad'); }
  if(meta.cpc!=null){ set('cpc', a.cpc<=meta.cpc? 'good' : 'bad'); }
  if(meta.ctr!=null){ const ctrPct=a.ctr*100; set('ctr', ctrPct>=meta.ctr? 'good' : 'bad'); }
  if(meta.cpl!=null){ set('cpl', a.cpl<=meta.cpl? 'good' : 'bad'); }
}

/** Render principal (KPI + funil) com base nos filtros atuais */
export function renderAll(){
  const rows = getRowsByDateRange();
  const agg = computeAgg(rows);
  updateKpis(agg);
  updateFunnel(agg);
  applyMetaStatus(agg);
  // informa outros módulos (ex.: charts) que KPIs renderizaram com este dataset filtrado
  document.dispatchEvent(new CustomEvent('hammer:kpis-rendered', { detail: { rows, agg } }));
}

/** Liga botões de filtros de data */
export function bindFilters(){
  const btnApply = document.getElementById('btn-aplicar-filtros');
  const btnClear = document.getElementById('btn-limpar-filtros');
  if(btnApply) btnApply.addEventListener('click', renderAll);
  if(btnClear) btnClear.addEventListener('click', () => {
    const s = document.getElementById('fDateStart');
    const e = document.getElementById('fDateEnd');
    if(s) s.value=''; if(e) e.value='';
    renderAll();
  });

  // Re-render quando os dados forem mapeados ou editados em outros módulos
  document.addEventListener('hammer:data-mapped', renderAll);
  document.addEventListener('hammer:data-edited', renderAll);
}
