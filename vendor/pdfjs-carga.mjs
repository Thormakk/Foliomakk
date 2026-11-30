// Carga de pdf.js (lectura y miniaturas). Expone window.pdfjsLib y avisa con el evento "pdfjs-listo".
import * as pdfjsLib from "./pdf.min.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.min.mjs", import.meta.url).href;
window.pdfjsLib = pdfjsLib;
window.dispatchEvent(new Event("pdfjs-listo"));
