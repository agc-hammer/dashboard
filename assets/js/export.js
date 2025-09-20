/* export.js — exportações do Dashboard (PDF e Imagem)
   Requer as libs via CDN no index.html:
   - html2pdf.bundle.min.js (expondo window.html2pdf)
   - html2canvas.min.js (expondo window.html2canvas)
*/

/** Retorna o elemento a ser exportado (por padrão, a seção do Dashboard) */
function getTarget(selector = '#panel-dash'){
  const el = document.querySelector(selector);
  if(!el){
    alert('Elemento para exportação não encontrado: '+selector);
  }
  return el;
}

/** Exporta a seção como PDF (A4 retrato) */
export async function exportPDF(options = {}){
  const html2pdf = window.html2pdf;
  if(!html2pdf){
    alert('Biblioteca html2pdf não encontrada. Verifique os <script> no index.html.');
    return;
  }
  const {
    selector = '#panel-dash',
    filename = 'dashboard-hammer.pdf',
    margin = 10,
    scale = 2,
    orientation = 'portrait', // portrait | landscape
  } = options;

  const elem = getTarget(selector);
  if(!elem) return;

  const opt = {
    margin,
    filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale },
    jsPDF: { unit: 'mm', format: 'a4', orientation }
  };
  try {
    await html2pdf().set(opt).from(elem).save();
  } catch (e){
    console.error('exportPDF error', e);
    alert('Falha ao exportar PDF.');
  }
}

/** Exporta a seção como imagem (JPG/PNG) */
export async function exportImage(options = {}){
  const html2canvas = window.html2canvas;
  if(!html2canvas){
    alert('Biblioteca html2canvas não encontrada. Verifique os <script> no index.html.');
    return;
  }
  const {
    selector = '#panel-dash',
    filename = 'dashboard-hammer.jpg',
    format = 'jpg', // 'jpg' | 'png'
    quality = 0.95,
    scale = 2
  } = options;

  const elem = getTarget(selector);
  if(!elem) return;

  try{
    const canvas = await html2canvas(elem, { scale });
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mime, quality);
    const link = document.createElement('a');
    link.download = filename || (format === 'png' ? 'dashboard-hammer.png' : 'dashboard-hammer.jpg');
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }catch(e){
    console.error('exportImage error', e);
    alert('Falha ao exportar imagem.');
  }
}

/** Liga os botões da UI */
export function setupExports(){
  const btnPDF = document.getElementById('btn-export-pdf');
  const btnIMG = document.getElementById('btn-export-img');
  if(btnPDF) btnPDF.addEventListener('click', () => exportPDF());
  if(btnIMG) btnIMG.addEventListener('click', () => exportImage());
}
