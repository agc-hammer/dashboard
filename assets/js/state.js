/* state.js — estado global, utilitários e navegação por abas
   Observação: usamos libs via CDN (dayjs, Chart.js etc.) expostas no escopo global.
   Não importamos nada aqui; apenas exportamos helpers para os demais módulos. */

// ===== Estado global =====
export const state = {
  rawRows: [],       // linhas brutas após parse (CSV/XLSX)
  headers: [],       // cabeçalhos detectados no arquivo
  mapped: [],        // linhas normalizadas segundo o mapeamento
  edited: [],        // linhas após edições no Editor
  maps: {            // mapeamento de colunas (IDs dos selects)
    date: null,
    reach: null,
    impr: null,
    freq: null,
    clicks: null,
    msg: null,
    cpc: null,
    ctr: null,
    cpl: null,
    spend: null
  },
  charts: { a: null, b: null }, // instâncias do Chart.js
  undo: [],
  redo: []
};

// ===== Utilitários =====
export const fmt = {
  num: (v) => new Intl.NumberFormat('pt-BR').format(Number(v || 0)),
  money: (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0)),
  /**
   * Converte valores comuns de data (serial do Excel, YYYY-MM-DD, DD/MM/YYYY, etc.) para Date.
   */
  toDate: (v) => {
    if (v instanceof Date) return v;
    if (typeof v === 'number') {
      // Serial do Excel (dias desde 1899-12-30)
      return new Date((v - 25569) * 86400 * 1000);
    }
    const t = String(v ?? '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return new Date(t);
    const parts = t.split(/[\/\-.]/);
    if (parts.length === 3) {
      const [a, b, c] = parts; // 2025-09-16 ou 16/09/2025
      const dd = a.length === 4 ? c : a;
      const mm = a.length === 4 ? b : b;
      const yy = a.length === 4 ? a : c;
      const Y = String(yy).length === 2 ? ('20' + yy) : yy;
      const dt = new Date(Number(Y), Number(mm) - 1, Number(dd));
      return isNaN(dt) ? null : dt;
    }
    const dt = new Date(t);
    return isNaN(dt) ? null : dt;
  }
};

/**
 * Preenche um <select> com os cabeçalhos detectados do arquivo.
 */
export function fillSelectOptions(selectId, headers) {
  const el = document.getElementById(selectId);
  if (!el) return;
  el.innerHTML = '<option>Selecione…</option>' + headers.map(h => `<option value="${h}">${h}</option>`).join('');
}

/** Cria snapshot para suporte a undo/redo no Editor */
export function snapshot() {
  state.undo.push(JSON.stringify(state.edited));
  state.redo = [];
}

/**
 * Restaura sessão salva no localStorage, se existir
 */
export function restoreSession() {
  try {
    const raw = localStorage.getItem('hammer_dash_session');
    if (!raw) return false;
    const obj = JSON.parse(raw);
    if (obj && Array.isArray(obj.edited)) {
      state.edited = obj.edited;
      if (obj.maps) state.maps = { ...state.maps, ...obj.maps };
      return true;
    }
  } catch (e) {
    console.warn('Falha ao restaurar sessão:', e);
  }
  return false;
}

/** Salva estado mínimo no localStorage */
export function saveSession() {
  try {
    localStorage.setItem('hammer_dash_session', JSON.stringify({ edited: state.edited, maps: state.maps }));
    return true;
  } catch (e) {
    console.warn('Falha ao salvar sessão:', e);
    return false;
  }
}

/**
 * Filtra linhas por intervalo de datas baseado nos inputs (YYYY-MM-DD)
 */
export function getRowsByDateRange(startInputId = 'fDateStart', endInputId = 'fDateEnd') {
  const startVal = document.getElementById(startInputId)?.value || '';
  const endVal = document.getElementById(endInputId)?.value || '';
  const start = startVal ? new Date(startVal) : null;
  const end = endVal ? new Date(endVal) : null;
  return state.edited.filter(r => {
    const d = fmt.toDate(r.date);
    if (!d) return false;
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  });
}

/** Inicializa tabs (usa data-tab="upload|dash|editor") */
export function initTabs() {
  const tabs = document.querySelectorAll('.tab');
  const panels = {
    upload: document.getElementById('panel-upload'),
    dash: document.getElementById('panel-dash'),
    editor: document.getElementById('panel-editor')
  };
  tabs.forEach(t => {
    t.addEventListener('click', () => {
      tabs.forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      Object.values(panels).forEach(p => p.classList.remove('active'));
      const key = t.dataset.tab;
      if (panels[key]) panels[key].classList.add('active');
    });
  });
}

// Pequenos helpers para DOM
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
