/* editor.js — planilha editável, undo/redo, reset, aplicar no dashboard e exportar CSV
   Depende de state.js (estado/snapshot/formatadores) e do DOM da tabela #table-editor.
*/

import { state, snapshot, fmt, saveSession } from './state.js';

const FIELDS = ['date','reach','impr','freq','clicks','msg','spend','cpm','cpc','ctr','cpl'];

function toInputDate(v){
  const d = v instanceof Date ? v : new Date(v);
  if (!d || isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const da = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${da}`;
}

function recalcDerived(r){
  const inv = Number(r.spend)||0;
  const impr= Number(r.impr)||0;
  const clk = Number(r.clicks)||0;
  const msg = Number(r.msg)||0;
  r.cpm = impr>0 ? inv/impr*1000 : 0;
  r.cpc = clk>0 ? inv/clk : 0;
  r.ctr = impr>0 ? clk/impr : 0;
  r.cpl = msg>0 ? inv/msg : 0;
}

function buildRow(r){
  const tr = document.createElement('tr');
  FIELDS.forEach((f)=>{
    const td = document.createElement('td');
    const input = document.createElement('input');
    input.value = (f==='date') ? toInputDate(r[f]) : (r[f] ?? '');
    input.addEventListener('change', ()=>{
      snapshot();
      if(f==='date'){
        r[f] = input.value; // mantém YYYY-MM-DD; conversão ocorre ao render
      } else {
        r[f] = Number(String(input.value).replace(',','.'));
      }
      recalcDerived(r);
      input.classList.add('changed');
    });
    td.appendChild(input); tr.appendChild(td);
  });
  return tr;
}

function clearTable(){
  const tbody = document.querySelector('#table-editor tbody');
  if (tbody) tbody.innerHTML = '';
}

function populateTable(rows){
  const tbody = document.querySelector('#table-editor tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  rows.forEach(r => tbody.appendChild(buildRow(r)));
}

function doUndo(){
  if(!state.undo.length) return;
  state.redo.push(JSON.stringify(state.edited));
  state.edited = JSON.parse(state.undo.pop());
  populateTable(state.edited);
  document.dispatchEvent(new CustomEvent('hammer:data-edited', { detail:{ rows: state.edited } }));
}

function doRedo(){
  if(!state.redo.length) return;
  state.undo.push(JSON.stringify(state.edited));
  state.edited = JSON.parse(state.redo.pop());
  populateTable(state.edited);
  document.dispatchEvent(new CustomEvent('hammer:data-edited', { detail:{ rows: state.edited } }));
}

function doReset(){
  if(!confirm('Voltar aos dados originais do arquivo?')) return;
  state.edited = JSON.parse(JSON.stringify(state.mapped));
  state.undo = []; state.redo = [];
  populateTable(state.edited);
  document.dispatchEvent(new CustomEvent('hammer:data-edited', { detail:{ rows: state.edited } }));
}

function doApply(){
  // Apenas notifica que os dados foram atualizados; KPIs/Charts reagem a esse evento
  document.dispatchEvent(new CustomEvent('hammer:data-edited', { detail:{ rows: state.edited } }));
  // opcional: ir para a aba Dashboard
  const dashTab = document.querySelector('.tab[data-tab="dash"]');
  if(dashTab) dashTab.click();
}

function doSaveSession(){
  const ok = saveSession();
  if(ok) alert('Sessão salva localmente.');
  else alert('Não foi possível salvar a sessão.');
}

function toCSV(rows){
  const cols = FIELDS;
  const esc = (s)=>{
    const v = (s==null? '' : String(s));
    return /[",\n]/.test(v) ? `"${v.replace(/"/g,'""')}"` : v;
  };
  const head = cols.join(',');
  const body = rows.map(r=> cols.map(k=>{
    if(k==='date') return esc(toInputDate(r[k]));
    if(k==='ctr') return esc(((Number(r[k])||0)*100).toFixed(4)); // exporta CTR em % com 4 casas
    return esc(r[k]);
  }).join(',')).join('\n');
  return head + '\n' + body;
}

function doExportCSV(){
  try{
    const csv = toCSV(state.edited || []);
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'dados_editados.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }catch(e){
    console.error('export csv error', e);
    alert('Falha ao exportar CSV.');
  }
}

export function setupEditor(){
  // Constrói tabela inicial (se já existir state.edited)
  if(Array.isArray(state.edited) && state.edited.length){
    populateTable(state.edited);
  } else {
    clearTable();
  }

  // Reconstrói quando dados forem mapeados
  document.addEventListener('hammer:data-mapped', (ev)=>{
    const rows = ev.detail?.mapped || state.edited || [];
    populateTable(rows);
  });

  // Botões
  const $ = (id)=> document.getElementById(id);
  $('btn-undo')?.addEventListener('click', doUndo);
  $('btn-redo')?.addEventListener('click', doRedo);
  $('btn-reset')?.addEventListener('click', doReset);
  $('btn-apply')?.addEventListener('click', doApply);
  $('btn-save-session')?.addEventListener('click', doSaveSession);
  $('btn-export-csv')?.addEventListener('click', doExportCSV);
}
