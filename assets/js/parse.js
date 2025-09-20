/* parse.js — upload e leitura de CSV/XLSX
   Usa PapaParse (CSV) e SheetJS (XLSX) carregados via CDN no index.html.
   Responsável por: lidar com <input type="file">, extrair linhas e cabeçalhos,
   preencher os <select> de mapeamento e renderizar a prévia da planilha. */

import { state, fillSelectOptions } from './state.js';

// IDs dos selects de mapeamento a popular após o upload
const MAP_SELECT_IDS = [
  'map-date','map-reach','map-impr','map-freq','map-clicks',
  'map-msg','map-cpc','map-ctr','map-cpl','map-spend'
];

/**
 * Renderiza a prévia (cabeçalho + até 5 linhas) na tabela #previewTable
 */
function renderPreview(headers, rows){
  const table = document.getElementById('previewTable');
  if(!table){ return; }
  if(!headers.length){
    table.innerHTML = '<thead><tr><th>Prévia</th></tr></thead><tbody><tr><td>Nenhum dado detectado.</td></tr></tbody>';
    return;
  }
  const head = '<tr>' + headers.map(h=>`<th>${h}</th>`).join('') + '</tr>';
  const body = rows.slice(0,5).map(r=> '<tr>' + headers.map(h=>`<td>${r[h] ?? ''}</td>`).join('') + '</tr>').join('');
  table.innerHTML = `<thead>${head}</thead><tbody>${body}</tbody>`;
}

/**
 * Atualiza estado após parse e prepara UI de mapeamento
 */
function handleRows(rows){
  // Remove linhas totalmente vazias
  const data = (rows || []).filter(r => Object.values(r).some(v => String(v ?? '').trim() !== ''));
  state.rawRows = data;
  state.headers = Object.keys(data[0] || {});

  // Preenche selects de mapeamento
  MAP_SELECT_IDS.forEach(id => fillSelectOptions(id, state.headers));

  // Renderiza prévia
  renderPreview(state.headers, data);
}

/**
 * Faz parse de CSV (PapaParse com header=true)
 */
function parseCSV(file){
  const Papa = window.Papa;
  if(!Papa){
    alert('Biblioteca PapaParse não encontrada. Verifique os <script> do index.html.');
    return;
  }
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (res) => handleRows(res.data),
    error: (err) => {
      console.error('Erro PapaParse:', err);
      alert('Falha ao ler CSV: ' + (err?.message || 'erro desconhecido'));
    }
  });
}

/**
 * Faz parse de XLS/XLSX com SheetJS (lendo a planilha "Raw Data Report" quando existir)
 */
function parseXLSX(file){
  const XLSX = window.XLSX;
  if(!XLSX){
    alert('Biblioteca SheetJS (XLSX) não encontrada. Verifique os <script> do index.html.');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      // Prioriza a aba "Raw Data Report"; senão pega a primeira
      const name = wb.SheetNames.find(n => /raw data report/i.test(n)) || wb.SheetNames[0];
      const sheet = wb.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      handleRows(rows);
    } catch (err){
      console.error('Erro XLSX:', err);
      alert('Falha ao ler XLSX: ' + (err?.message || 'erro desconhecido'));
    }
  };
  reader.onerror = (e) => {
    console.error('FileReader error', e);
    alert('Falha ao abrir arquivo XLSX.');
  };
  reader.readAsArrayBuffer(file);
}

/**
 * Liga o input de arquivo e define o fluxo de upload → prévia → mapeamento
 */
export function bindUpload(inputId = 'fileInput'){
  const input = document.getElementById(inputId);
  if(!input){
    console.warn('bindUpload: input não encontrado:', inputId);
    return;
  }
  input.addEventListener('change', (ev) => {
    const file = ev.target.files?.[0];
    if(!file) return;
    const name = (file.name || '').toLowerCase();
    if(/\.csv$/.test(name)) {
      parseCSV(file);
    } else if(/\.(xlsx|xls)$/.test(name)) {
      parseXLSX(file);
    } else {
      alert('Formato não suportado. Use .csv, .xlsx ou .xls');
    }
  });
}
