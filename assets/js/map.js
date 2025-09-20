/* map.js — mapeia colunas escolhidas → modelo interno e normaliza métricas
   - Lê os <select> de mapeamento e grava em state.maps
   - Constrói state.mapped (normalizado) e state.edited (cópia)
   - Dispara evento CustomEvent 'hammer:data-mapped' para outros módulos (editor, kpis, charts)
*/

import { state, fmt } from './state.js';

// IDs esperados nos <select> de mapeamento
const MAP_IDS = {
  date: 'map-date',
  reach: 'map-reach',
  impr: 'map-impr',
  freq: 'map-freq',
  clicks: 'map-clicks',
  msg: 'map-msg',
  cpc: 'map-cpc',
  ctr: 'map-ctr',
  cpl: 'map-cpl',
  spend: 'map-spend'
};

function getSelectValue(id){
  const el = document.getElementById(id);
  const v = el && el.value && el.value !== 'Selecione…' ? el.value : null;
  return v;
}

/** Lê selects → atualiza state.maps */
export function readMapping(){
  state.maps = Object.fromEntries(Object.entries(MAP_IDS).map(([k, id]) => [k, getSelectValue(id)]));
  return state.maps;
}

function parsePercentLike(x){
  const s = String(x ?? '').trim();
  if (!s) return NaN;
  if (s.includes('%')) {
    const n = Number(s.replace('%','').replace(',','.'));
    return isNaN(n) ? NaN : (n/100);
  }
  const n = Number(s.replace(',','.'));
  if (isNaN(n)) return NaN;
  // Se vier "1.5" pode ser 1.5% ou razão 0.015. Heurística: >1 => assume %
  return n > 1 ? (n/100) : n;
}

/** Constrói state.mapped a partir de state.rawRows e state.maps */
export function normalizeFromMap(){
  const m = state.maps;
  if (!m || !m.date) {
    alert('Mapeie pelo menos a coluna de Data.');
    return [];
  }
  const rows = state.rawRows || [];
  const out = [];
  for (const o of rows){
    const date = fmt.toDate(o[m.date]);
    if (!date) continue;

    const reach  = Number(o[m.reach]) || 0;
    const impr   = Number(o[m.impr])  || 0;
    const clicks = Number(o[m.clicks])|| 0;
    const msg    = Number(o[m.msg])   || 0;

    // freq: usa coluna, senão estima por impr/reach
    const freq = (m.freq && o[m.freq] !== undefined && o[m.freq] !== '')
      ? Number(o[m.freq]) || 0
      : (reach > 0 ? (impr / reach) : 0);

    // CTR: aceita %, número >1 como %, ou razão 0-1; se vazio, calcula por clicks/impr
    let ctr = (m.ctr && o[m.ctr] !== undefined && o[m.ctr] !== '')
      ? parsePercentLike(o[m.ctr])
      : (impr > 0 ? (clicks / impr) : 0);
    if (!isFinite(ctr)) ctr = 0;

    // CPC/CPL podem vir prontos, mas recalculamos coerência quando faltar Spend
    const cpcCol = Number(String(o[m.cpc] ?? '').replace(',','.')) || 0;
    const cplCol = Number(String(o[m.cpl] ?? '').replace(',','.')) || 0;

    // Investimento: prefere coluna; senão, estima por cpc*clicks (se cpc existir)
    let spend = m.spend ? (Number(String(o[m.spend] ?? '').replace(',','.')) || 0) : 0;
    if (!spend && cpcCol && clicks) spend = cpcCol * clicks;

    // Derivados consistentes
    const cpm = impr > 0 ? (spend / impr * 1000) : 0;
    const cpc = clicks > 0 ? (spend / clicks) : (cpcCol || 0);
    const cpl = msg    > 0 ? (spend / msg)    : (cplCol || 0);

    out.push({ date, reach, impr, freq, clicks, msg, spend, cpm, cpc, ctr, cpl });
  }
  state.mapped = out;
  state.edited = JSON.parse(JSON.stringify(out));
  return out;
}

/**
 * Liga o botão "Carregar & Processar": lê mapping → normaliza → dispara evento para os outros módulos
 */
export function bindMapping(processBtnId = 'btn-processar'){
  const btn = document.getElementById(processBtnId);
  if(!btn){
    console.warn('bindMapping: botão não encontrado:', processBtnId);
    return;
  }
  btn.addEventListener('click', () => {
    readMapping();
    if (!state.maps.date) return; // alerta já feito em normalize se tentar sem date
    const mapped = normalizeFromMap();
    // Notifica app
    document.dispatchEvent(new CustomEvent('hammer:data-mapped', { detail: { mapped } }));
  });
}
