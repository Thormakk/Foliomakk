/* Foliomakk — dibuja páginas de PDF fuera de la página (26/11). pdf.js corre acá, en un trabajador, y dibuja sobre un
   OffscreenCanvas: dibujar una página escaneada a 300 ppp en la página la trababa más de un segundo (Reconocer texto,
   PDF a JPG, todo lo que pasa una página a imagen). Las letras se dibujan como trazos (disableFontFace), porque un
   trabajador no tiene document para cargarlas. Si algo falla, motor.js vuelve a dibujar en la página. */
import * as pdfjs from "../../vendor/pdf.min.mjs";
pdfjs.GlobalWorkerOptions.workerSrc = new URL("../../vendor/pdf.worker.min.mjs", import.meta.url).href;
const WASM = new URL("../../vendor/wasm/", import.meta.url).href;
// Lo mismo que hace pdf.js con <canvas>, pero con OffscreenCanvas (los trabajadores no tienen document).
class Lienzos {
  constructor() {}
  create(w, h) { if (w <= 0 || h <= 0) throw new Error("Invalid canvas size"); const c = new OffscreenCanvas(w, h); return { canvas: c, context: c.getContext("2d", { willReadFrequently: true }) }; }
  reset(cc, w, h) { cc.canvas.width = w; cc.canvas.height = h; }
  destroy(cc) { if (cc.canvas) { cc.canvas.width = 0; cc.canvas.height = 0; } cc.canvas = null; cc.context = null; }
  getNoAlphaContext(c) { return c.getContext("2d", { alpha: false, willReadFrequently: true }); }
}
class SinFiltros {
  constructor() {}
  addFilter() { return "none"; } addHCMFilter() { return "none"; } addAlphaFilter() { return "none"; } addLuminosityFilter() { return "none"; }
  addKnockoutFilter() { return "none"; } addHighlightHCMFilter() { return "none"; } addSelectionHCMFilter() { return "none"; }
  addSelectionFilter() { return "none"; } createSelectionStyle() { return null; } destroy() {}
}
const docs = new Map(); // id -> promesa del documento
self.onmessage = async (e) => {
  const d = e.data;
  if (d.tipo === "soltar") { const p = docs.get(d.doc); docs.delete(d.doc); if (p) p.then((x) => x.destroy()).catch(() => {}); return; }
  try {
    if (d.bytes) docs.set(d.doc, pdfjs.getDocument({ data: d.bytes, password: d.clave == null ? undefined : d.clave, isEvalSupported: false,
      disableFontFace: true, wasmUrl: WASM, CanvasFactory: Lienzos, FilterFactory: SinFiltros }).promise);
    const doc = await docs.get(d.doc);
    const pag = await doc.getPage(d.pagina + 1);
    const vp = pag.getViewport({ scale: d.ppp / 72, rotation: pag.rotate || 0 });
    const c = new OffscreenCanvas(Math.ceil(vp.width), Math.ceil(vp.height)), x = c.getContext("2d");
    await pag.render({ canvas: c, canvasContext: x, viewport: vp, background: "#ffffff" }).promise;
    const blob = await c.convertToBlob({ type: d.formato || "image/png", quality: d.calidad });
    const px = c.width; c.width = c.height = 0;
    self.postMessage({ id: d.id, blob, w: vp.width * 72 / d.ppp, h: vp.height * 72 / d.ppp, px });
  } catch (err) {
    self.postMessage({ id: d.id, error: String(err && err.message || err) });
  }
};
