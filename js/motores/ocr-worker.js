/* Reconocedor de texto (Tesseract, compilado a WebAssembly) en un worker. Si el navegador no deja crear workers,
   el mismo código corre en la página (FMOcrLocal). Los idiomas llegan ya descomprimidos desde la página. */
(function () {
  var TM = null, api = null, osd = null, idiomas = "", escritos = {};
  function cargarNucleo(url, texto) {
    if (self.TesseractCore) return Promise.resolve(); // ya viene junto con este código (vista previa)
    if (typeof importScripts === "function" && typeof window === "undefined") { importScripts(url); return Promise.resolve(); }
    return new Promise(function (ok, mal) {
      var s = document.createElement("script");
      if (texto) { s.textContent = texto; document.head.appendChild(s); ok(); return; }
      s.src = url; s.onload = ok; s.onerror = function () { mal(new Error("nucleo")); }; document.head.appendChild(s);
    });
  }
  var OCR = {
    manejar: async function (m) {
      if (m.tipo === "iniciar") {
        if (!TM) { await cargarNucleo(m.nucleo, m.nucleoTexto); TM = await self.TesseractCore(); }
        if (m.soloNucleo) return { listo: true };
        (m.datos || []).forEach(function (d) { if (!escritos[d.idioma]) { TM.FS.writeFile(d.idioma + ".traineddata", d.bytes); escritos[d.idioma] = 1; } });
        if (idiomas !== m.idiomas) {
          if (api) { api.End(); api.delete && api.delete(); }
          api = new TM.TessBaseAPI();
          if (api.Init(null, m.idiomas, 1) === -1) throw new Error("iniciar");
          // Modo 4 (una columna de renglones de distinto tamaño): el automático (3) se salteaba renglones enteros en facturas
          // con negritas y números grandes (medido con la factura coreana de las pruebas de Docs). Los documentos de esta web
          // son formularios, facturas y escaneos de una columna.
          api.SetVariable("tessedit_pageseg_mode", "4");
          idiomas = m.idiomas;
        }
        return { listo: true };
      }
      if (m.tipo === "escritura") { // qué escritura tiene la página (latina, china, árabe…), con el detector de Tesseract
        if (!osd) { TM.FS.writeFile("osd.traineddata", m.datos); osd = new TM.TessBaseAPI(); if (osd.Init(null, "osd", 0) === -1) throw new Error("osd"); }
        TM.FS.writeFile("/input", m.imagen);
        osd.SetVariable("user_defined_dpi", "300"); osd.SetImageFile(1, 0); osd.SetPageSegMode(0);
        var res = new TM.OSResults(), ok = osd.DetectOS(res), b = res.best_result;
        var nombre = ok ? res.get_unicharset().get_script_from_script_id(b.script_id) : "";
        osd.Clear(); res.delete && res.delete();
        return { escritura: nombre, confianza: ok ? b.sconfidence : 0, orientacion: ok ? b.orientation_id : -1, confOrientacion: ok ? b.oconfidence : 0 };
      }
      if (m.tipo === "reconocer") {
        TM.FS.writeFile("/input", m.imagen); // SetImageFile lee siempre /input
        if (api.SetImageFile(1, 0) === 1) throw new Error("imagen");
        api.Recognize(null);
        var tsv = api.GetTSVText(0), texto = api.GetUTF8Text();
        api.Clear();
        return { tsv: tsv, texto: texto };
      }
    }
  };
  if (typeof window === "undefined") {
    self.onmessage = function (e) {
      var id = e.data.id;
      OCR.manejar(e.data).then(function (r) { r.id = id; self.postMessage(r); }, function (err) { self.postMessage({ id: id, error: String(err && err.message || err) }); });
    };
  } else window.FMOcrLocal = OCR;
})();
