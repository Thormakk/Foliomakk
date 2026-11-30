/* Foliomakk: hilo del conversor de documentos (ZetaOffice, LibreOffice en el navegador). Recibe "convert" con
   { id, from, to, formato: "pdf" | "xlsx", filtro: JSON de opciones de exportación a PDF } y contesta "converted" o "error". */
import { ZetaHelperThread } from './zetaHelper.js';
const zHT = new ZetaHelperThread();
const zetajs = zHT.zetajs;
const css = zHT.css;
const pv = (Name, Value) => new css.beans.PropertyValue({ Name, Value });
zHT.thrPort.onmessage = (e) => {
  const m = e.data;
  if (m.cmd !== 'convert') return;
  let doc;
  try {
    doc = zHT.desktop.loadComponentFromURL('file://' + m.from, '_blank', 0, [pv('Hidden', true), pv('ReadOnly', true)]);
    const si = doc.queryInterface(zetajs.type.interface(css.lang.XServiceInfo));
    const calc = si.supportsService('com.sun.star.sheet.SpreadsheetDocument');
    const impress = si.supportsService('com.sun.star.presentation.PresentationDocument');
    const draw = !impress && si.supportsService('com.sun.star.drawing.DrawingDocument');
    const props = [pv('Overwrite', true)];
    if (m.formato === 'xlsx') props.push(pv('FilterName', 'Calc Office Open XML'));
    else {
      props.push(pv('FilterName', calc ? 'calc_pdf_Export' : impress ? 'impress_pdf_Export' : draw ? 'draw_pdf_Export' : 'writer_pdf_Export'));
      const f = m.filtro ? JSON.parse(m.filtro) : {};
      const datos = Object.keys(f).map((k) => pv(k, f[k].type === 'boolean' ? f[k].value === 'true' : f[k].value));
      if (datos.length) props.push(pv('FilterData', new zetajs.Any(zetajs.type.sequence(zetajs.type.struct(css.beans.PropertyValue)), datos)));
    }
    doc.storeToURL('file://' + m.to, props);
    zetajs.mainPort.postMessage({ cmd: 'converted', id: m.id });
  } catch (err) {
    let msg = String(err);
    try { const exc = zetajs.catchUnoException(err); msg = exc && exc.Message || msg; } catch (x) {}
    zetajs.mainPort.postMessage({ cmd: 'error', id: m.id, msg });
  } finally {
    try { if (doc) doc.queryInterface(zetajs.type.interface(css.util.XCloseable)).close(false); } catch (x) {}
  }
};
zHT.thrPort.postMessage({ cmd: 'start' });
