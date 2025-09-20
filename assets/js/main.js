/* main.js — orquestrador da aplicação Hammer Dashboard
   Liga: abas, upload, mapeamento, KPIs, gráficos, editor e exportações.
   Requer que o index.html carregue as libs vendor (PapaParse, XLSX, Chart.js, html2pdf, html2canvas).
*/

import { initTabs, restoreSession } from './state.js';
import { bindUpload } from './parse.js';
import { bindMapping } from './map.js';
import { bindFilters, renderAll } from './kpis.js';
import { setupCharts } from './charts.js';
import { setupEditor } from './editor.js';
import { setupExports } from './export.js';

window.addEventListener('DOMContentLoaded', () => {
  // 1) UI básica
  initTabs();

  // 2) Funcionalidades
  bindUpload();      // input de arquivo → prévia + selects de mapeamento
  bindMapping();     // botão "Carregar & Processar" → normaliza dados
  bindFilters();     // filtros de data e re-render
  setupCharts();     // gráficos Chart.js
  setupEditor();     // planilha editável + undo/redo/apply
  setupExports();    // PDF/JPG

  // 3) Restaura sessão (se existir) ou faz render inicial zerado
  const restored = restoreSession();
  if (!restored) renderAll();

  // 4) Após mapear dados, troca auto para a aba Dashboard
  document.addEventListener('hammer:data-mapped', () => {
    document.querySelector('.tab[data-tab="dash"]')?.click();
  });

  // (Opcional) log simples para diagnóstico
  console.info('Hammer Dashboard pronto.');
});
