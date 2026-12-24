/* Foliomakk — puente con los motores: pdf.js (leer y dibujar miniaturas) y el motor de PDF (worker con pdf-lib).
   Todo en este equipo. Expone window.FMMotor. */
(function () {
  "use strict";
  // Raíz de la web, sacada de dónde está este archivo (js/motor.js): las páginas viven en /herramienta/, así que
  // armar rutas desde la dirección de la página no sirve (20/11). En la vista de un solo archivo no hay src.
  var RAIZ = (function () { try { var src = document.currentScript && document.currentScript.src; if (src) return new URL("../", src).href; } catch (e) {} return location.href; })();
  // Dónde están los decodificadores de JPEG 2000, JBIG2 y CCITT. En la vista previa de un solo archivo puede no haber
  // una dirección de verdad (un visor que la abre como about:srcdoc): ahí new URL falla y pdf.js sigue sin ellos.
  var WASM = (function () { try { return new URL("vendor/wasm/", RAIZ).href; } catch (e) { return null; } })();

  /* ---------- pdf.js ---------- */
  var pdfjsListo = new Promise(function (ok) {
    if (window.pdfjsLib) return ok(window.pdfjsLib);
    window.addEventListener("pdfjs-listo", function () { ok(window.pdfjsLib); }, { once: true });
  });

  var docs = new WeakMap(); // File -> { clave, promesa }
  /* Recibe el archivo de la lista ({ file, clave }) o el File solo. */
  function abrirPdf(x) {
    var file = x.file || x, clave = x.file ? (x.clave != null ? x.clave : null) : null, c = docs.get(file);
    if (!c || c.clave !== clave) {
      c = { clave: clave, promesa: pdfjsListo.then(function (lib) {
        return file.arrayBuffer().then(function (buf) {
          // wasmUrl: imágenes JPEG 2000, JBIG2 y CCITT (escaneos); sin esto pdf.js no las dibuja.
          var op = { data: new Uint8Array(buf), isEvalSupported: false }; if (clave != null) op.password = clave;
          if (WASM) op.wasmUrl = WASM;
          return lib.getDocument(op).promise.catch(function (e) {
            if (e && e.name === "PasswordException") throw { codigo: clave != null ? "clave-mal" : "contrasena", archivo: file.name, archivoLista: x.file ? x : null };
            throw { codigo: "danado", archivo: file.name };
          });
        });
      }) };
      docs.set(file, c);
      c.promesa.catch(function () { if (docs.get(file) === c) docs.delete(file); });
    }
    return c.promesa;
  }
  /* Qué protección tiene: { abrir: pide contraseña, permisos: null | { imprimir, copiar, … } } */
  function proteccion(x) {
    return abrirPdf({ file: x.file || x, clave: null }).then(function (d) {
      return d.getPermissions().then(function (p) { return { abrir: false, permisos: p }; });
    }, function (e) { if (e.codigo === "contrasena") return { abrir: true, permisos: null }; throw e; });
  }

  /* Dibuja una página en un canvas del ancho pedido (en píxeles de pantalla). */
  /* (26/11) Las páginas se dibujan de a una, con un respiro entre una y otra: pedir ocho juntas (una vista previa) hacía
     que pdf.js las pintara todas en una sola tanda y la página quedaba trabada casi un segundo. */
  var colaDibujo = Promise.resolve();
  function dibujar(file, numPagina, ancho, giroExtra, sinFormularios, capas) {
    var turno = colaDibujo.then(function () { return new Promise(function (r) { setTimeout(r, 0); }); }).then(function () { return dibujarYa(file, numPagina, ancho, giroExtra, sinFormularios, capas); });
    colaDibujo = turno.catch(function () {});
    return turno;
  }
  function dibujarYa(file, numPagina, ancho, giroExtra, sinFormularios, capas) {
    return abrirPdf(file).then(function (doc) {
      return doc.getPage(numPagina + 1).then(function (pag) {
        var giro = ((pag.rotate || 0) + (giroExtra || 0)) % 360;
        var base = pag.getViewport({ scale: 1, rotation: giro });
        var escala = (ancho * (window.devicePixelRatio || 1)) / base.width;
        var vp = pag.getViewport({ scale: escala, rotation: giro });
        var c = document.createElement("canvas");
        c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        c.dataset.anchoPt = base.width; c.dataset.altoPt = base.height; c.style.width = ancho + "px";
        var op = { canvasContext: c.getContext("2d"), viewport: vp, background: "#ffffff" };
        if (sinFormularios) op.annotationMode = window.pdfjsLib.AnnotationMode.ENABLE_FORMS; // los campos se dibujan aparte, con lo que escribe el usuario
        // (29/11) Capas: { id: visible } para ver la página como va a quedar (Aplanar y limpiar).
        if (capas && Object.keys(capas).length) op.optionalContentConfigPromise = doc.getOptionalContentConfig().then(function (cfg) { Object.keys(capas).forEach(function (id) { try { cfg.setVisibility(id, !!capas[id]); } catch (e) {} }); return cfg; });
        return pag.render(op).promise.then(function () { return c; });
      });
    });
  }

  /* Campos de formulario de una página, con su lugar en % de lo que se ve. */
  function campos(x, numPagina) {
    return abrirPdf(x).then(function (doc) {
      return doc.getPage(numPagina + 1).then(function (pag) {
        var vp = pag.getViewport({ scale: 1, rotation: pag.rotate || 0 });
        return pag.getAnnotations({ intent: "display" }).then(function (anots) {
          return anots.filter(function (a) { return a.subtype === "Widget" && a.fieldName; }).map(function (a) {
            var t = vp.transform, ap = function (x, y) { return [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]]; };
            var p1 = ap(a.rect[0], a.rect[1]), p2 = ap(a.rect[2], a.rect[3]), r = [p1[0], p1[1], p2[0], p2[1]], x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]), x1 = Math.max(r[0], r[2]), y1 = Math.max(r[1], r[3]);
            return { nombre: a.fieldName, tipo: a.fieldType, check: !!a.checkBox, radio: !!a.radioButton, boton: !!a.pushButton,
              valorBoton: a.buttonValue || a.exportValue, opciones: (a.options || []).map(function (o) { return o.displayValue || o.exportValue; }),
              valor: a.fieldValue, multilinea: !!a.multiLine, solo: !!a.readOnly,
              // (28/11) Fondo y borde propios del campo, para que la vista previa se vea como el PDF que sale.
              fondo: a.backgroundColor && a.backgroundColor.length === 3 ? "rgb(" + Array.prototype.join.call(a.backgroundColor, ",") + ")" : null,
              borde: a.borderColor && a.borderColor.length === 3 ? "rgb(" + Array.prototype.join.call(a.borderColor, ",") + ")" : null,
              x: x0 / vp.width, y: y0 / vp.height, w: (x1 - x0) / vp.width, h: (y1 - y0) / vp.height, altoPt: y1 - y0 };
          });
        });
      });
    });
  }
  function medidasPagina(x, numPagina) {
    if (x.tipo === "img") return (window.createImageBitmap ? createImageBitmap(x.file) : Promise.reject()).then(function (b) { var e = x.ppp ? 72 / x.ppp : 0.75; return { w: b.width * e, h: b.height * e }; });
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1).then(function (pag) { var v = pag.getViewport({ scale: 1, rotation: pag.rotate || 0 }); return { w: v.width, h: v.height }; }); });
  }
  function contarPaginas(file) { return abrirPdf(file).then(function (d) { return d.numPages; }); }
  /* ¿Tiene campos de formulario para completar? (los de firma no cuentan). Para mostrar "Formularios" en Unir (21/11). */
  function tieneCampos(file) {
    return abrirPdf(file).then(function (d) { return d.getFieldObjects ? d.getFieldObjects() : null; }).then(function (o) {
      if (o && Object.keys(o).length) return Object.keys(o).some(function (k) { return (o[k] || []).some(function (f) { return f && f.type !== "signature"; }); });
      // pdf.js a veces devuelve la lista vacía aunque haya campos: se miran las primeras 20 páginas, una por una.
      return abrirPdf(file).then(function (d) {
        var k = 0, n = Math.min(d.numPages, 20);
        var sigue = function () { if (k >= n) return false; return campos(file, k++).then(function (c) { return c.some(function (x) { return x.tipo !== "Sig"; }) || sigue(); }); };
        return sigue();
      });
    }).catch(function () { return false; });
  }
  /* ¿Tiene firma digital? (21/11) Una firma hecha lleva su /ByteRange: el tramo del archivo que firmó. Un campo de firma
     vacío no lo lleva, así que no cuenta. Se busca en los bytes, sin abrir el PDF: anda también con contraseña. */
  function firmaDigital(file) {
    return file.arrayBuffer().then(function (buf) {
      var u = new Uint8Array(buf), p = [47, 66, 121, 116, 101, 82, 97, 110, 103, 101], n = p.length; // "/ByteRange"
      for (var i = u.indexOf(47); i >= 0 && i <= u.length - n; i = u.indexOf(47, i + 1)) {
        var k = 1; while (k < n && u[i + k] === p[k]) k++;
        if (k === n) return true;
      }
      return false;
    });
  }

  /* ¿La página está en blanco? Se dibuja chica y se mira si casi todos los puntos son blancos. */
  function enBlanco(file, numPagina) {
    return dibujar(file, numPagina, 60, 0).then(function (c) {
      var ctx = c.getContext("2d"), d = ctx.getImageData(0, 0, c.width, c.height).data, oscuros = 0, total = d.length / 4;
      for (var i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 690) oscuros++; // < 230 promedio
      return oscuros / total < 0.004;
    });
  }

  /* ---------- Abrir imágenes fuera de la página (26/11, de Imagomakk) ----------
     bitmap(file, lado): la imagen como ImageBitmap, decodificada en un trabajador (js/motores/abrir.js) y, con lado, ya
     achicada; trae .ancho y .alto con la medida original. Se guarda una por archivo y lado. Sin trabajador (vista de un
     solo archivo o app de escritorio sin él), se abre con createImageBitmap en la página. */
  var trAbrir = null, abrirSig = 1, abrirPend = {}, bitmaps = new WeakMap();
  function bitmapEnPagina(f, lado) {
    return createImageBitmap(f, { imageOrientation: "from-image" }).then(function (b) {
      var w = b.width, h = b.height, k = lado ? Math.min(1, lado / Math.max(w, h)) : 1;
      if (k >= 1) return { b: b, w: w, h: h };
      return createImageBitmap(b, { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: "high" }).then(function (c) { b.close(); return { b: c, w: w, h: h }; });
    });
  }
  // Un pedido al trabajador de imágenes; rechaza si no hay trabajador (y entonces se hace en la página).
  function pedirImagenes(m, transferir) {
    if (trAbrir === false || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || window.FOLIOMAKK_FUENTES) return Promise.reject();
    try {
      if (!trAbrir) {
        trAbrir = new Worker(new URL("js/motores/abrir.js", RAIZ).href);
        trAbrir.onmessage = function (e) { var p = abrirPend[e.data.id]; if (!p) return; delete abrirPend[e.data.id]; if (e.data.error) p.mal(); else p.ok(e.data); };
        trAbrir.onerror = function () { trAbrir = false; var l = abrirPend; abrirPend = {}; Object.keys(l).forEach(function (k) { l[k].mal(); }); };
      }
    } catch (e) { trAbrir = false; return Promise.reject(); }
    return new Promise(function (ok, mal) { var id = abrirSig++; abrirPend[id] = { ok: ok, mal: mal }; m.id = id; trAbrir.postMessage(m, transferir || []); });
  }
  function bitmapEnTrabajador(f, lado) {
    return pedirImagenes({ f: f, lado: lado || 0 }).then(function (d) { return { b: d.b, w: d.w, h: d.h }; }, function (e) { siCorte(e); return bitmapEnPagina(f, lado); });
  }
  /* Documento de identidad (26/11): la foto enderezada y recortada, como JPEG, en el trabajador. La foto se copia (la
     original queda para la vista); rechaza si no hay trabajador, y la herramienta lo hace en la página. */
  function recortarFoto(bm, ang, maxLado, rect, gris) {
    if (typeof createImageBitmap === "undefined") return Promise.reject();
    return createImageBitmap(bm).then(function (copia) {
      return pedirImagenes({ op: "recortar", bm: copia, ang: ang, maxLado: maxLado, rect: rect, gris: !!gris }, [copia]).then(function (r) { return r.blob; });
    });
  }
  /* Una imagen (ImageBitmap) girada ang grados sobre blanco, como PNG ({ png, w, h }); con jpg (escala), además una copia
     en JPEG achicada ({ jpg, jw }). En el trabajador; si no se puede, en la página. El ImageBitmap se consume. */
  function girarImagen(bm, ang, jpg) {
    var w = bm.width, h = bm.height;
    return pedirImagenes({ op: "girar", bm: bm, ang: ang || 0, jpg: jpg || 0 }, [bm]).catch(function (e) { siCorte(e);
      var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
      if (ang) { x.translate(w / 2, h / 2); x.rotate(-ang * Math.PI / 180); x.translate(-w / 2, -h / 2); }
      x.drawImage(bm, 0, 0);
      var aBlob = function (cv, tipo, q) { return new Promise(function (ok) { cv.toBlob(ok, tipo, q); }); };
      var cj = null; if (jpg) { cj = document.createElement("canvas"); cj.width = Math.max(1, Math.round(w * jpg)); cj.height = Math.max(1, Math.round(h * jpg)); cj.getContext("2d").drawImage(c, 0, 0, cj.width, cj.height); }
      return Promise.all([aBlob(c, "image/png"), cj ? aBlob(cj, "image/jpeg", 0.85) : null]).then(function (r) { var o = { png: r[0], w: w, h: h, jpg: r[1], jw: cj ? cj.width : 0 }; c.width = c.height = 0; return o; });
    });
  }
  function bitmap(f, lado) {
    var m = bitmaps.get(f); if (!m) { m = {}; bitmaps.set(f, m); }
    var k = lado || 0;
    if (!m[k]) m[k] = bitmapEnTrabajador(f, lado).then(function (r) { r.b.ancho = r.w; r.b.alto = r.h; return r.b; }, function (e) { delete m[k]; throw e; });
    return m[k];
  }

  /* ---------- Preparar archivos para el motor ---------- */
  function medidas(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob).then(function (b) { var r = { ancho: b.width, alto: b.height, bmp: b }; return r; });
    return new Promise(function (ok, mal) {
      var img = new Image(); img.onload = function () { ok({ ancho: img.naturalWidth, alto: img.naturalHeight, bmp: img }); }; img.onerror = mal;
      img.src = URL.createObjectURL(blob);
    });
  }
  function preparar(a) {
    var f = a.file;
    if (a.tipo === "pdf") return f.arrayBuffer().then(function (b) { return { nombre: f.name, tipo: "pdf", bytes: b, clave: a.clave != null ? a.clave : null, tolerante: !!a.tolerante }; });
    if (a.tipo === "img") {
      var esJpg = /jpe?g$/i.test(f.type) || /\.jpe?g$/i.test(f.name), esPng = /png$/i.test(f.type) || /\.png$/i.test(f.name);
      return medidas(f).then(function (m) {
        var escala = a.ppp ? 72 / a.ppp : 0.75; // px a pt: 96 ppp salvo que se sepa la resolución
        if (esJpg || esPng) return f.arrayBuffer().then(function (b) { return { nombre: f.name, tipo: "img", bytes: b, mime: esJpg ? "image/jpeg" : "image/png", ancho: m.ancho, alto: m.alto, escala: escala }; });
        // Otros formatos que el navegador sabe mostrar (WebP, GIF, BMP…): se pasan a PNG sin pérdida.
        var c = document.createElement("canvas"); c.width = m.ancho; c.height = m.alto;
        c.getContext("2d").drawImage(m.bmp, 0, 0);
        return new Promise(function (ok) { c.toBlob(ok, "image/png"); }).then(function (png) {
          return png.arrayBuffer().then(function (b) { return { nombre: f.name, tipo: "img", bytes: b, mime: "image/png", ancho: m.ancho, alto: m.alto, escala: escala }; });
        });
      });
    }
    return Promise.reject({ codigo: "office", archivo: f.name });
  }
  function prepararSeguro(a) {
    return preparar(a).catch(function (e) { if (e && e.codigo) throw e; throw { codigo: "imagen", archivo: a.file.name }; });
  }

  /* ---------- Motor de PDF en un worker (uno nuevo por proceso: así Cancelar lo corta al instante) ---------- */
  /* Motor en la página misma, para visores que no permiten workers: misma lógica, mismos mensajes. */
  var local = null;
  function motorLocal() {
    var F = window.FOLIOMAKK_FUENTES, script = window.FOLIOMAKK_SCRIPT;
    if (!local) {
      if (!window.PDFLib) script(F.pdfLib);
      if (!window.fflate) script(F.fflate);
      script("window.FMMotorLocal=function(self,importScripts){" + F.pdfWorker + "\n};");
      local = true;
    }
    var muerto = false, ultimo = 0, falso = {};
    var yo = {
      postMessage: function (m) { setTimeout(function () { if (!muerto && falso.onmessage) falso.onmessage({ data: m }); }, 0); },
      // Cede el paso a la página cada ~30 ms para que se vea el avance; si se canceló, corta el trabajo.
      ceder: function () {
        if (muerto) return Promise.reject({ codigo: "cancelado" });
        var t = performance.now(); if (t - ultimo < 30) return null;
        ultimo = t; return new Promise(function (ok) { setTimeout(ok, 0); });
      }
    };
    window.FMMotorLocal(yo, function () {});
    falso.postMessage = function (m) { setTimeout(function () { if (!muerto) yo.onmessage({ data: m }); }, 0); };
    falso.terminate = function () { muerto = true; };
    return falso;
  }
  function crearWorker() {
    var F = window.FOLIOMAKK_FUENTES;
    if (!(F && F.pdfWorker)) return Promise.resolve(new Worker(new URL("js/motores/pdf-worker.js", RAIZ).href));
    return window.FOLIOMAKK_WORKERS.then(function (si) {
      if (si) {
        try {
          var url = URL.createObjectURL(new Blob([F.pdfLib, "\n", F.fflate, "\n", F.pdfWorker], { type: "text/javascript" }));
          var w = new Worker(url); w._url = url; return w;
        } catch (e) {}
      }
      return motorLocal();
    });
  }

  /* (05/12) Restricciones del PDF: { restringido, dueno }. dueno = la contraseña del archivo es la de permisos (o el PDF no
     tiene restricciones). Se comprueba en el motor de PDF (pdf-worker.js, duenoRevisar), una vez por archivo y contraseña. */
  var permisosHechos = new WeakMap();
  function permisos(x) {
    var file = x.file || x, clave = x.file ? (x.clave != null ? x.clave : "") : "", m = permisosHechos.get(file);
    if (!m) { m = {}; permisosHechos.set(file, m); }
    if (!m[clave]) m[clave] = file.arrayBuffer().then(function (buf) {
      return crearWorker().then(function (w) {
        return new Promise(function (ok, mal) {
          w.onmessage = function (e) { var r = e.data; if (r.tipo === "dueno") { w.terminate(); ok({ restringido: r.restringido, dueno: r.dueno }); } else if (r.tipo === "error") { w.terminate(); mal(r.error); } };
          w.onerror = function (ev) { w.terminate(); mal({ codigo: "error", detalle: ev.message }); };
          w.postMessage({ op: "dueno", bytes: new Uint8Array(buf), clave: clave });
        });
      });
    });
    m[clave].catch(function () { delete m[clave]; });
    return m[clave];
  }

  /* (09/12, Marcelo) Imprimir páginas: qué impresión permite el PDF. "alta", "baja" (solo baja calidad) o "no".
     Con la contraseña de permisos (dueno) se permite todo. pdf.js devuelve null cuando no hay restricciones. */
  function impresion(a) {
    return permisos(a).then(function (r) { return r.dueno ? null : abrirPdf(a).then(function (d) { return d.getPermissions(); }); }).then(function (p) {
      if (!p) return "alta";
      var F = window.pdfjsLib.PermissionFlag, tiene = function (v) { return p.has ? p.has(v) : p.indexOf(v) >= 0; }; // pdf.js nuevo devuelve un Set
      return !tiene(F.PRINT) ? "no" : tiene(F.PRINT_HIGH_QUALITY) ? "alta" : "baja";
    });
  }

  /* archivos: lista de la página (en orden); salidas: plan de la herramienta (f = índice en archivos). */
  function ejecutar(archivos, salidas, op) {
    op = op || {};
    var w, cancelado = false, rechazar;
    var promesa = new Promise(function (ok, mal) {
      rechazar = mal;
      // Solo se preparan los archivos que el plan usa.
      var usados = {};
      salidas.forEach(function (s) {
        if (s.comprimir) { usados[s.comprimir.doc] = true; return; }
        if (s.jpgOriginales != null) { usados[s.jpgOriginales] = true; return; } // (29/11) Extraer imágenes, Original
        if (s.reparar != null) { usados[s.reparar] = true; return; }
        if (s.hojas) { s.hojas.forEach(function (h) { h.piezas.forEach(function (pz) { usados[pz.f] = true; }); }); return; }
        if (s.doc != null) usados[s.doc] = true; else s.items.forEach(function (it) { if (!it.blanco) usados[it.f] = true; }); });
      var indices = Object.keys(usados).map(Number).sort(function (a, b) { return a - b; });
      var mapa = {}; indices.forEach(function (f, k) { mapa[f] = k; });
      Promise.all(indices.map(function (f) { return prepararSeguro(archivos[f]); })).then(function (prep) {
        if (cancelado) return;
        var plan = salidas.map(function (s) {
          if (s.reparar != null) return { nombre: s.nombre, reparar: mapa[s.reparar] };
          if (s.jpgOriginales != null) return { nombre: s.nombre, jpgOriginales: mapa[s.jpgOriginales], paginas: s.paginas };
          if (s.comprimir) return { nombre: s.nombre, comprimir: Object.assign({}, s.comprimir, { doc: mapa[s.comprimir.doc] }) };
          if (s.hojas) return { nombre: s.nombre, grises: s.grises, hojas: s.hojas.map(function (h) { return { ancho: h.ancho, alto: h.alto, giro: h.giro, lineas: h.lineas, rects: h.rects, textos: h.textos, piezas: h.piezas.map(function (pz) { return { f: mapa[pz.f], p: pz.p, src: pz.src, dst: pz.dst, ang: pz.ang, escala2: pz.escala2 }; }) }; }) };
          if (s.doc != null) return { nombre: s.nombre, doc: mapa[s.doc], cifrar: s.cifrar, textos: s.textos, marcas: s.marcas, imagenes: s.imagenes, formulario: s.formulario, recortes: s.recortes, adjuntos: s.adjuntos, marcadores: s.marcadores, limpiar: s.limpiar, colores: s.colores, radiografia: s.radiografia, objetos: s.objetos, fotos: s.fotos, pdfa: s.pdfa, pdfaRevisar: s.pdfaRevisar, camposNuevos: s.camposNuevos, textoOculto: s.textoOculto };
          return { nombre: s.nombre, porPeso: s.porPeso, marcadoresLista: s.marcadoresLista, formularios: s.formularios, textoOculto: s.textoOculto, camposNuevos: s.camposNuevos, grises: s.grises, textos: s.textos, marcas: s.marcas, imagenes: s.imagenes, objetos: s.objetos, fotos: s.fotos, pdfa: s.pdfa, colores: s.colores, items: s.items.map(function (it) { return it.blanco ? it : { f: mapa[it.f], p: it.p, giro: it.giro || 0 }; }) };
        });
        return crearWorker().then(function (nuevo) {
        if (cancelado) { nuevo.terminate(); return; }
        w = nuevo;
        w.onmessage = function (e) {
          var m = e.data;
          if (m.tipo === "cargado") w.postMessage({ op: "componer", salidas: plan, zip: !!op.zip, nombreZip: op.nombreZip || "foliomakk.zip" });
          else if (m.tipo === "avance") { if (op.alAvanzar) op.alAvanzar(m.hecho, m.total); }
          else if (m.tipo === "listo") { terminar(); ok(m.salidas); }
          else if (m.tipo === "error") { terminar(); if (m.error.indice != null) m.error.archivoLista = archivos[indices[m.error.indice]]; mal(m.error); }
        };
        w.onerror = function (ev) { terminar(); mal({ codigo: "error", detalle: ev.message }); };
        w.postMessage({ op: "cargar", archivos: prep }, prep.map(function (p) { return p.bytes; }));
        });
      }).catch(function (e) { mal(e); });
    });
    function terminar() { if (w) { w.terminate(); if (w._url) URL.revokeObjectURL(w._url); w = null; } }
    promesa.cancelar = function () { cancelado = true; terminar(); rechazar({ codigo: "cancelado" }); };
    return promesa;
  }

  /* Recuadro de lo que no es blanco (fracciones de lo que se ve), para quitar bordes en blanco. */
  function contenido(x, numPagina) {
    return dibujar(x, numPagina, 300, 0).then(function (c) {
      var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (var y = 0; y < c.height; y++) for (var k = 0; k < c.width; k++) { var i = (y * c.width + k) * 4; if (d[i] + d[i + 1] + d[i + 2] < 700) { if (k < x0) x0 = k; if (k > x1) x1 = k; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 < 0) return [0, 0, 1, 1];
      var m = 0.012; // un poco de aire alrededor
      var fx0 = Math.max(0, x0 / c.width - m), fy0 = Math.max(0, y0 / c.height - m), fx1 = Math.min(1, (x1 + 1) / c.width + m), fy1 = Math.min(1, (y1 + 1) / c.height + m);
      return [fx0, fy0, fx1 - fx0, fy1 - fy0];
    });
  }
  /* Archivos que lleva adentro un PDF: [{ nombre, bytes }] */
  function adjuntos(x) {
    var doc;
    return abrirPdf(x).then(function (d) { doc = d; return d.getAttachments(); }).then(function (a) {
      var lista = []; // según la versión de pdf.js llega como Map o como objeto
      if (a && typeof a.forEach === "function" && !Array.isArray(a)) a.forEach(function (v, k) { lista.push([k, v]); });
      else Object.keys(a || {}).forEach(function (k) { lista.push([k, a[k]]); });
      // pdf.js 6 entrega el contenido aparte (getAttachmentContent); las versiones anteriores, junto.
      return Promise.all(lista.map(function (e) {
        var v = e[1], cont = v.content ? Promise.resolve(v.content) : doc.getAttachmentContent(e[0]);
        return cont.then(function (b) { return { nombre: v.filename || e[0], bytes: b || new Uint8Array(0), descripcion: v.description || "" }; });
      }));
    });
  }
  /* Marcadores que ya trae: [{ titulo, pagina, nivel }] */
  function marcadores(x) {
    var doc;
    return abrirPdf(x).then(function (d) { doc = d; return d.getOutline(); }).then(function (arbol) {
      var plano = [];
      var aplanar = function (items, nivel) { (items || []).forEach(function (it) { plano.push({ titulo: it.title, dest: it.dest, nivel: nivel }); aplanar(it.items, nivel + 1); }); };
      aplanar(arbol, 0);
      return Promise.all(plano.map(function (m) {
        var d = typeof m.dest === "string" ? doc.getDestination(m.dest) : Promise.resolve(m.dest);
        return d.then(function (dest) { return dest && dest[0] ? (typeof dest[0] === "number" ? dest[0] : doc.getPageIndex(dest[0])) : 0; })
          .catch(function () { return 0; }).then(function (p) { return { titulo: m.titulo, pagina: p, nivel: m.nivel }; });
      }));
    });
  }
  /* Títulos del documento: renglones con letra bastante más grande que la del texto. */
  function titulos(x) {
    return abrirPdf(x).then(function (doc) {
      var n = doc.numPages, paginas = [];
      for (var i = 1; i <= Math.min(n, 300); i++) paginas.push(i);
      return Promise.all(paginas.map(function (i) { return doc.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (tc) {
        var its = tc.items.filter(function (t) { return t.str && t.str.trim(); }).map(function (t) { return { texto: t.str, tam: Math.round(Math.hypot(t.transform[0], t.transform[1]) * 10) / 10, pagina: i - 1, x: t.transform[4], y: t.transform[5], w: t.width || 0 }; });
        // (29/11) Se arman renglones: el texto reconocido (OCR) viene palabra por palabra, y cada palabra con su propia
        // altura ("de" más baja que "Contrato"); sin juntarlas, un título salía partido en varios marcadores.
        its.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
        var lineas = [];
        its.forEach(function (t) {
          var l = lineas[lineas.length - 1];
          if (l && Math.abs(l.y - t.y) < Math.max(l.tam, t.tam) * 0.5) {
            if (t.x > l.fin + Math.max(l.tam, t.tam) * 0.15 && !/\s$/.test(l.texto) && !/^\s/.test(t.texto)) l.texto += " ";
            l.texto += t.texto; l.fin = Math.max(l.fin, t.x + t.w); l.tam = Math.max(l.tam, t.tam); l.n++;
          } else lineas.push({ texto: t.texto, tam: t.tam, pagina: t.pagina, y: t.y, fin: t.x + t.w, n: 1, tams: [] });
          lineas[lineas.length - 1].tams.push(t.tam);
        });
        return lineas.map(function (l) { return { texto: l.texto.replace(/\s+/g, " ").trim(), tam: l.tam, pagina: l.pagina, y: l.y, tams: l.tams }; }).filter(function (l) { return l.texto; });
      }); }));
    }).then(function (porPagina) {
      var todos = [].concat.apply([], porPagina); if (!todos.length) { var nadaTx = []; nadaTx.sinTexto = true; return nadaTx; } // sin texto: escaneo
      var tams = [].concat.apply([], todos.map(function (t) { return t.tams; })).sort(function (a, b) { return a - b; }), cuerpo = tams[Math.floor(tams.length / 2)];
      var grandes = todos.filter(function (t) { return t.tam >= cuerpo * 1.2 && t.texto.length <= 90; });
      // Tamaños parecidos (hasta 8 % de diferencia, lo que varía el OCR) cuentan como el mismo nivel.
      var grupos = [];
      grandes.map(function (t) { return t.tam; }).sort(function (a, b) { return b - a; }).forEach(function (v) { var g = grupos[grupos.length - 1]; if (!g || v < g * 0.92) grupos.push(v); });
      var nivelDe = function (v) { for (var k = 0; k < grupos.length; k++) if (v >= grupos[k] * 0.92 - 0.01) return k; return -1; };
      return grandes.map(function (t) { return { t: t, n: nivelDe(t.tam) }; }).filter(function (o) { return o.n >= 0 && o.n < 3; })
        .sort(function (a, b) { return a.t.pagina - b.t.pagina || b.t.y - a.t.y; })
        .map(function (o) { return { titulo: o.t.texto, pagina: o.t.pagina, nivel: o.n }; });
    });
  }
  /* Anotaciones de una página (no campos): tipo y lugar en % de lo que se ve. */
  function anotaciones(x, numPagina) {
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (pag) {
      var vp = pag.getViewport({ scale: 1, rotation: pag.rotate || 0 }), t = vp.transform, ap = function (a, b) { return [t[0] * a + t[2] * b + t[4], t[1] * a + t[3] * b + t[5]]; };
      return pag.getAnnotations({ intent: "display" }).then(function (l) {
        return l.filter(function (a) { return a.subtype !== "Widget" && a.subtype !== "Popup" && a.rect; }).map(function (a) {
          var p1 = ap(a.rect[0], a.rect[1]), p2 = ap(a.rect[2], a.rect[3]);
          return { tipo: a.subtype, x: Math.min(p1[0], p2[0]) / vp.width, y: Math.min(p1[1], p2[1]) / vp.height, w: Math.abs(p2[0] - p1[0]) / vp.width, h: Math.abs(p2[1] - p1[1]) / vp.height };
        });
      });
    });
  }
  /* Página entera como imagen JPEG (para "Todo a imagen"). */
  /* (26/11) aImagen dibuja en un trabajador (js/motores/dibujar-worker.mjs) para no trabar la página; cada archivo se le
     manda una sola vez. Si el trabajador no está o falla, se dibuja en la página como antes. */
  var trDibujo = null, dibSig = 1, dibPend = {}, docIds = new WeakMap(), docSig = 1;
  function aImagenAfuera(x, numPagina, ppp, formato, calidad) {
    if (trDibujo === false || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || window.FOLIOMAKK_FUENTES) return Promise.reject();
    try {
      if (!trDibujo) {
        trDibujo = new Worker(new URL("js/motores/dibujar-worker.mjs", RAIZ).href, { type: "module" });
        trDibujo.onmessage = function (e) { var p = dibPend[e.data.id]; if (!p) return; delete dibPend[e.data.id]; if (e.data.blob) p.ok(e.data); else p.mal(e.data.error); };
        trDibujo.onerror = function () { trDibujo = false; var l = dibPend; dibPend = {}; Object.keys(l).forEach(function (k) { l[k].mal(); }); };
      }
    } catch (e) { trDibujo = false; return Promise.reject(); }
    var file = x.file || x, clave = x.file ? (x.clave != null ? x.clave : null) : null, info = docIds.get(file);
    var nuevo = !info || info.clave !== clave;
    if (nuevo) { info = { id: docSig++, clave: clave }; docIds.set(file, info); }
    return (nuevo ? file.arrayBuffer() : Promise.resolve(null)).then(function (buf) {
      return new Promise(function (ok, mal) {
        var id = dibSig++; dibPend[id] = { ok: ok, mal: mal };
        var m = { id: id, doc: info.id, pagina: numPagina, ppp: ppp, formato: formato, calidad: calidad };
        if (buf) { m.bytes = new Uint8Array(buf); m.clave = clave; trDibujo.postMessage(m, [m.bytes.buffer]); } else trDibujo.postMessage(m);
      });
    }).catch(function (e) { if (nuevo) docIds.delete(file); throw e; });
  }
  function aImagen(x, numPagina, ppp, formato, calidad) {
    // (29/11) Sin formato pedido, JPEG en los dos caminos: el de afuera daba PNG y "Todo a imagen" fallaba ("SOI not found").
    formato = formato || "image/jpeg"; if (formato === "image/jpeg" && calidad == null) calidad = 0.88;
    return aImagenAfuera(x, numPagina, ppp, formato, calidad).catch(function (e) { siCorte(e); return aImagenEnPagina(x, numPagina, ppp, formato, calidad); });
  }
  function aImagenEnPagina(x, numPagina, ppp, formato, calidad) {
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (pag) {
      var vp = pag.getViewport({ scale: ppp / 72, rotation: pag.rotate || 0 }), c = document.createElement("canvas");
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      return pag.render({ canvasContext: c.getContext("2d"), viewport: vp, background: "#ffffff" }).promise.then(function () {
        return new Promise(function (ok) { c.toBlob(function (b) { var px = c.width; c.width = c.height = 0; ok({ blob: b, w: vp.width * 72 / ppp, h: vp.height * 72 / ppp, px: px }); }, formato || "image/jpeg", calidad || 0.88); });
      });
    });
  }
  /* (29/11) Capas del PDF: [{ id, nombre, visible }]. El id es el de pdf.js ("12R"); el motor lo pasa a "12 0 R". */
  function capasPdf(x) {
    return abrirPdf(x).then(function (d) { return d.getOptionalContentConfig(); }).then(function (oc) {
      var l = []; if (!oc || !oc[Symbol.iterator]) return l;
      var it = oc[Symbol.iterator](), e; while (!(e = it.next()).done) { var g = e.value[1]; if (g) l.push({ id: e.value[0], nombre: g.name || e.value[0], visible: g.visible !== false }); }
      return l;
    }).catch(function () { return []; });
  }

  /* (29/11) Texto a dibujo. pdf.js lee cada letra como el contorno que la dibuja (disableFontFace + fontExtraProperties
     deja los caminos de cada letra a mano), así que acá se recorre la lista de operaciones de cada página llevando el
     estado del texto y cada "mostrar texto" se convierte en caminos, en el espacio del usuario de ese punto del contenido.
     El motor reemplaza cada operación de texto, en orden, por su camino: así se conserva qué tapa a qué.
     Devuelve { glifos: { clave: camino }, paginas: [[{ p: [[clave, a, b, c, d, e, f], …], m: "f" } | { k: matrizDeTexto }]] }
     (k: se deja el texto como está, letras Type3 o verticales). Cada letra va una sola vez como formulario XObject.
     Las letras que no vienen en el PDF (Helvetica, Times…) salen de vendor/standard_fonts. */
  function textoComoDibujo(x, alAvanzar, cancelado) {
    var file = x.file || x, clave = x.file ? (x.clave != null ? x.clave : null) : null, lib, doc, tarea;
    return pdfjsListo.then(function (l) { lib = l; return file.arrayBuffer(); }).then(function (buf) {
      var op = { data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, fontExtraProperties: true, useSystemFonts: false, standardFontDataUrl: new URL("vendor/standard_fonts/", RAIZ).href };
      if (clave != null) op.password = clave; if (WASM) op.wasmUrl = WASM;
      tarea = lib.getDocument(op); return tarea.promise;
    }).then(function (d) {
      doc = d; var O = lib.OPS, out = [], n = 0, glifos = {};
      // Camino de una letra en milésimas (la unidad de las letras de PDF), listo para un formulario XObject.
      var caminoLetra = function (c) {
        if (!c) return null;
        var t = [], px = 0, py = 0, sx = 0, sy = 0, k = function (v) { return f1(v * 1000); };
        for (var j = 0; j < c.length;) {
          var op = c[j++];
          if (op === 0) { px = c[j++]; py = c[j++]; sx = px; sy = py; t.push(k(px) + " " + k(py) + " m"); }
          else if (op === 1) { px = c[j++]; py = c[j++]; t.push(k(px) + " " + k(py) + " l"); }
          else if (op === 2) { t.push([c[j], c[j + 1], c[j + 2], c[j + 3], c[j + 4], c[j + 5]].map(k).join(" ") + " c"); px = c[j + 4]; py = c[j + 5]; j += 6; }
          else if (op === 3) { var qx = c[j], qy = c[j + 1], ex = c[j + 2], ey = c[j + 3]; j += 4;
            t.push([px + 2 / 3 * (qx - px), py + 2 / 3 * (qy - py), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey].map(k).join(" ") + " c"); px = ex; py = ey; }
          else if (op === 4) { t.push("h"); px = sx; py = sy; }
          else return null;
        }
        return t.join("\n");
      };
      var f1 = function (v) { var r = (Math.round(v * 10) / 10).toString(); return r === "-0" ? "0" : r; };
      var f3 = function (v) { var t = (Math.round(v * 1000) / 1000).toString(); return t === "-0" ? "0" : t; };
      var mul = function (a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; };
      var pagina = function (pn) {
        if (cancelado && cancelado()) throw { codigo: "cancelado" };
        return doc.getPage(pn + 1).then(function (pg) {
          return pg.getOperatorList({ annotationMode: lib.AnnotationMode.DISABLE }).then(function (ol) {
            // Caminos de cada letra (llegan como objetos comunes "<letra>_path_<carácter>").
            var pedir = {}, fuentes = {};
            for (var i = 0; i < ol.fnArray.length; i++) {
              if (ol.fnArray[i] === O.setFont) fuentes[ol.argsArray[i][0]] = 1;
            }
            var obj = function (id) { return new Promise(function (ok) { var t = setTimeout(function () { ok(null); }, 4000); try { pg.commonObjs.get(id, function (v) { clearTimeout(t); ok(v); }); } catch (e) { clearTimeout(t); ok(null); } }); };
            var info = {};
            return Promise.all(Object.keys(fuentes).map(function (f) { return obj(f).then(function (v) { info[f] = v || {}; }); })).then(function () {
              var fuente = null, tam = 0;
              for (var i = 0; i < ol.fnArray.length; i++) {
                var fn = ol.fnArray[i], a = ol.argsArray[i];
                if (fn === O.setFont) { fuente = a[0]; continue; }
                if (fn !== O.showText || !fuente) continue;
                var fi = info[fuente]; if (fi.isType3Font || fi.vertical) continue;
                a[0].forEach(function (g) {
                  if (typeof g === "number" || !g) return;
                  [g.fontChar, g.accent && g.accent.fontChar].forEach(function (ch) { if (ch != null && ch !== "") pedir[fuente + "_path_" + ch] = 1; });
                });
              }
              var caminos = {};
              return Promise.all(Object.keys(pedir).map(function (k) { return obj(k).then(function (v) { caminos[k] = v ? (v.path || v) : null; }); })).then(function () { return [ol, info, caminos]; });
            });
          }).then(function (r) {
            var ol = r[0], info = r[1], caminos = r[2], res = [];
            var E = { tc: 0, tw: 0, th: 1, tl: 0, rise: 0, modo: 0, fuente: null, tam: 0 }, pila = [], Tm = [1, 0, 0, 1, 0, 0], Tlm = [1, 0, 0, 1, 0, 0];
            var mover = function (tx, ty) { Tlm = mul([1, 0, 0, 1, tx, ty], Tlm); Tm = Tlm.slice(); };
            for (var i = 0; i < ol.fnArray.length; i++) {
              var fn = ol.fnArray[i], a = ol.argsArray[i];
              switch (fn) {
                case O.save: case O.paintFormXObjectBegin: pila.push(Object.assign({}, E)); break;
                case O.restore: case O.paintFormXObjectEnd: if (pila.length) E = pila.pop(); break;
                case O.beginText: Tm = [1, 0, 0, 1, 0, 0]; Tlm = [1, 0, 0, 1, 0, 0]; break;
                case O.setFont: E.fuente = a[0]; E.tam = a[1]; break;
                case O.setCharSpacing: E.tc = a[0]; break;
                case O.setWordSpacing: E.tw = a[0]; break;
                case O.setHScale: E.th = a[0] / 100; break;
                case O.setLeading: E.tl = a[0]; break;
                case O.setTextRise: E.rise = a[0]; break;
                case O.setTextRenderingMode: E.modo = a[0]; break;
                case O.setTextMatrix: var m = a[0] && a[0].length === 6 ? a[0] : a; Tm = Array.prototype.slice.call(m, 0, 6); Tlm = Tm.slice(); break;
                case O.moveText: mover(a[0], a[1]); break;
                case O.setLeadingMoveText: E.tl = -a[1]; mover(a[0], a[1]); break;
                case O.nextLine: mover(0, -E.tl); break;
                case O.showText:
                  var fi = info[E.fuente] || {}, tam = E.tam, th = E.th, antes = Tm.slice(), ops = [], falta = false;
                  var raro = fi.isType3Font || fi.vertical;
                  a[0].forEach(function (g) {
                    if (typeof g === "number") { Tm = mul([1, 0, 0, 1, -g / 1000 * tam * th, 0], Tm); return; }
                    if (!g) return;
                    // Los espacios no se dibujan: su camino puede ser el recuadro de "letra que falta".
                    if (!raro && !(g.isSpace || /^\s*$/.test(g.unicode || ""))) {
                      var M = mul([tam * th, 0, 0, tam, 0, E.rise], Tm);
                      // Cada letra se guarda una sola vez (en milésimas de la letra) y en el contenido va dónde se dibuja.
                      var usar = function (ch, ox, oy) {
                        var clave = E.fuente + "|" + ch;
                        if (!(clave in glifos)) glifos[clave] = caminoLetra(caminos[E.fuente + "_path_" + ch]);
                        if (glifos[clave] === null) { falta = true; return; }
                        var X = [M[0], M[1], M[2], M[3], ox * M[0] + oy * M[2] + M[4], ox * M[1] + oy * M[3] + M[5]];
                        ops.push([clave, X[0] / 1000, X[1] / 1000, X[2] / 1000, X[3] / 1000, X[4], X[5]]);
                      };
                      usar(g.fontChar, 0, 0);
                      if (g.accent && g.accent.fontChar) usar(g.accent.fontChar, (g.accent.offset ? g.accent.offset.x : 0) / (tam || 1), (g.accent.offset ? g.accent.offset.y : 0) / (tam || 1));
                    }
                    var ancho = (g.width || 0) / 1000 * tam, esp = E.tc + (g.isSpace ? E.tw : 0);
                    Tm = mul([1, 0, 0, 1, (ancho + esp) * th, 0], Tm);
                  });
                  if (raro || falta) res.push({ k: antes });
                  else { var pinta = { 0: "f", 1: "S", 2: "B", 4: "f", 5: "S", 6: "B" }[E.modo]; res.push({ p: pinta && ops.length ? ops : [], m: pinta || "f" }); }
                  break;
              }
            }
            return res;
          });
        });
      };
      var cadena = Promise.resolve();
      for (var p = 0; p < doc.numPages; p++) (function (p) {
        cadena = cadena.then(function () { return pagina(p); }).then(function (r) { out[p] = r; n++; if (alAvanzar) alAvanzar(n, doc.numPages); });
      })(p);
      return cadena.then(function () { tarea.destroy(); return { paginas: out, glifos: glifos }; }, function (e) { tarea.destroy(); throw e; });
    });
  }
  /* Texto de una página, respetando los renglones. */
  function textoPagina(x, numPagina) {
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (p) { return p.getTextContent(); }).then(function (tc) {
      var out = "", ultY = null;
      tc.items.forEach(function (it) {
        if (it.str === undefined) return;
        var y = it.transform ? Math.round(it.transform[5]) : null;
        if (ultY !== null && y !== null && Math.abs(y - ultY) > 2 && !/\n$/.test(out)) out += "\n";
        out += it.str; if (it.hasEOL) out += "\n";
        if (y !== null) ultY = y;
      });
      return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    });
  }
  /* Imágenes que dibuja una página: [{ id, ancho, alto, lienzo }] (pdf.js ya las tiene decodificadas). */
  /* Estructura de una página para pasarla a Word, Excel o PowerPoint: renglones con sus pedazos de texto (letra, tamaño,
     negrita, cursiva) e imágenes, todo en puntos de lo que se ve (desde arriba a la izquierda). */
  function estructura(x, numPagina) {
    var lib = window.pdfjsLib;
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (pag) {
      var vp = pag.getViewport({ scale: 1, rotation: pag.rotate || 0 });
      return pag.getOperatorList().then(function (ol) {
        // Imágenes: se sigue la matriz de transformación para saber dónde se dibuja cada una.
        var U = lib.Util, ctm = [1, 0, 0, 1, 0, 0], pila = [], ims = [], O = lib.OPS;
        // (27/11) Texto invisible (modo 3: la capa de un OCR, o un .txt pasado a PDF): se cuenta para no repetir en el
        // documento la imagen de la página y además su texto.
        var muestras = [], letrasVistas = 0, modo = 0, pilaModo = [], invisibles = 0, visibles = 0, MUESTRA = [O.showText, O.showSpacedText, O.nextLineShowText, O.nextLineSetSpacingShowText];
        ol.fnArray.forEach(function (fn, i) {
          var a = ol.argsArray[i];
          if (fn === O.setTextRenderingMode) modo = a[0];
          else if (MUESTRA.indexOf(fn) >= 0) {
            if (modo === 3 || modo === 7) invisibles++; else visibles++;
            // (27/11) Orden de dibujo de cada texto, para saber qué queda tapado por una imagen dibujada después.
            var gl = fn === O.nextLineSetSpacingShowText ? a[2] : a[0], n = 0;
            if (gl && gl.length) for (var q = 0; q < gl.length; q++) { var g0 = gl[q]; if (g0 && typeof g0 === "object" && g0.unicode && g0.unicode.trim()) n++; }
            if (n) { muestras.push({ i: i, desde: letrasVistas }); letrasVistas += n; }
          }
          if (fn === O.save) { pila.push(ctm); pilaModo.push(modo); }
          else if (fn === O.restore) { ctm = pila.pop() || [1, 0, 0, 1, 0, 0]; modo = pilaModo.length ? pilaModo.pop() : 0; }
          else if (fn === O.transform) ctm = U.transform(ctm, a);
          else if (fn === O.paintFormXObjectBegin) { pila.push(ctm); if (a[0]) ctm = U.transform(ctm, a[0]); }
          else if (fn === O.paintFormXObjectEnd) ctm = pila.pop() || [1, 0, 0, 1, 0, 0];
          else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject) {
            var m2 = U.transform(vp.transform, ctm), pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(function (p) { return [p[0] * m2[0] + p[1] * m2[2] + m2[4], p[0] * m2[1] + p[1] * m2[3] + m2[5]]; });
            var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
            var r = { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys) }; r.w = Math.max.apply(null, xs) - r.x; r.h = Math.max.apply(null, ys) - r.y;
            if (r.w > 4 && r.h > 4) { r.orden = i; r.id = fn === O.paintImageXObject ? a[0] : null; r.dato = fn === O.paintInlineImageXObject ? a[0] : null; ims.push(r); }
          }
        });
        var conLienzo = Promise.all(ims.map(function (r) {
          var obj = r.dato ? Promise.resolve(r.dato) : new Promise(function (ok) {
            var dep = /^g_/.test(r.id) ? pag.commonObjs : pag.objs;
            try { dep.get(r.id, function (o) { ok(o); }); } catch (e) { try { ok(dep.get(r.id)); } catch (e2) { ok(null); } }
          });
          return obj.then(function (o) { r.lienzo = o ? lienzoDeImagen(o) : null; return r; });
        }));
        // (22/11) La página dibujada, para saber de qué color es cada texto (pdf.js no lo da con el texto).
        var lienzoPag = dibujar(x, numPagina, vp.width * 1.5 / (window.devicePixelRatio || 1), 0).catch(function () { return null; });
        return Promise.all([conLienzo, pag.getTextContent(), lienzoPag]).then(function (res) {
          var tc = res[1], piezas = [], colorDe = colorTexto(res[2], vp.width), letrasItems = 0, m0 = 0;
          // Orden de dibujo de cada pedazo: se reparten las letras de los pedazos sobre las de las órdenes de mostrar texto,
          // que salen en el mismo orden.
          var ordenDe = function (n) { while (m0 + 1 < muestras.length && muestras[m0 + 1].desde <= n) m0++; return muestras.length ? muestras[m0].i : 0; };
          tc.items.forEach(function (it) {
            if (!it.str || !it.str.trim()) return;
            var ord = ordenDe(letrasItems); letrasItems += it.str.replace(/\s/g, "").length;
            var mt = U.transform(vp.transform, it.transform), tam = Math.hypot(mt[2], mt[3]), f = null;
            try { f = pag.commonObjs.get(it.fontName); } catch (e) {}
            var nombre = (f && f.name) || "", fam = (tc.styles[it.fontName] || {}).fontFamily || "";
            piezas.push({ t: it.str, x: mt[4], base: mt[5], w: it.width * Math.hypot(vp.transform[0], vp.transform[1]) || tam * it.str.length * 0.5, tam: tam,
              neg: /bold|black|heavy|semibold|demi/i.test(nombre) || (f && f.bold), cur: /italic|oblique/i.test(nombre) || (f && f.italic),
              letra: /mono|courier/i.test(nombre + fam) ? "Courier New" : /times|serif/i.test(nombre + fam) && !/sans/i.test(nombre + fam) ? "Times New Roman" : "Arial" });
            var pz = piezas[piezas.length - 1]; pz.orden = ord;
            // (27/11) Si una imagen dibujada después lo tapa, en la página dibujada se ve la imagen y no la letra: el color
            // medido sería el de la imagen. Ahí va el color común.
            var tapado = ims.some(function (im) { return im.orden > ord && pz.x < im.x + im.w && pz.x + pz.w > im.x && pz.base - pz.tam < im.y + im.h && pz.base > im.y; });
            pz.color = tapado ? null : colorDe(pz);
          });
          // Renglones: mismas piezas a la misma altura de base.
          piezas.sort(function (a, b) { return Math.abs(a.base - b.base) > Math.min(a.tam, b.tam) * 0.4 ? a.base - b.base : a.x - b.x; });
          var renglones = [];
          piezas.forEach(function (p) {
            var r = renglones[renglones.length - 1];
            if (r && Math.abs(r.base - p.base) <= Math.min(r.tam, p.tam) * 0.4) {
              var ult = r.piezas[r.piezas.length - 1], hueco = p.x - (ult.x + ult.w);
              p.hueco = hueco; r.piezas.push(p); r.tam = Math.max(r.tam, p.tam);
            } else renglones.push({ base: p.base, tam: p.tam, piezas: [p] });
          });
          renglones.forEach(function (r) {
            r.piezas.sort(function (a, b) { return a.x - b.x; });
            r.x = r.piezas[0].x; var u = r.piezas[r.piezas.length - 1]; r.w = u.x + u.w - r.x; r.y = r.base - r.tam;
            r.texto = r.piezas.map(function (p, i) { return (i && p.x - (r.piezas[i - 1].x + r.piezas[i - 1].w) > p.tam * 0.18 && !/\s$/.test(r.piezas[i - 1].t) && !/^\s/.test(p.t) ? " " : "") + p.t; }).join("");
          });
          return { ancho: vp.width, alto: vp.height, renglones: renglones, imagenes: res[0].filter(function (r) { return r.lienzo; }), textoInvisible: invisibles > 0 && !visibles };
        });
      });
    });
  }
  /* Color de un texto (22/11): en su recuadro de la página dibujada se separa la tinta del fondo y se toma el color de
     los puntos más marcados (los del borde de cada letra se mezclan con el fondo). Negro o casi negro: null (el de siempre). */
  function colorTexto(c, anchoPt) {
    if (!c) return function () { return null; };
    var W = c.width, H = c.height, e = W / anchoPt, d;
    try { d = c.getContext("2d").getImageData(0, 0, W, H).data; } catch (x) { return function () { return null; }; }
    return function (p) {
      var x0 = Math.max(0, Math.floor(p.x * e)), x1 = Math.min(W, Math.ceil((p.x + p.w) * e)), y0 = Math.max(0, Math.floor((p.base - p.tam * 0.75) * e)), y1 = Math.min(H, Math.ceil((p.base + p.tam * 0.1) * e));
      if (x1 - x0 < 2 || y1 - y0 < 2) return null;
      var px = [];
      for (var y = y0; y < y1; y++) for (var k = x0; k < x1; k++) { var i = (y * W + k) * 4; px.push([d[i], d[i + 1], d[i + 2]]); }
      var lum = function (q) { return q[0] * 0.299 + q[1] * 0.587 + q[2] * 0.114; };
      var orden = px.slice().sort(function (a, b) { return lum(b) - lum(a); }), fondo = orden[Math.floor(orden.length * 0.1)];
      var dist = function (q) { return Math.abs(q[0] - fondo[0]) + Math.abs(q[1] - fondo[1]) + Math.abs(q[2] - fondo[2]); };
      var tinta = px.filter(function (q) { return dist(q) > 90; }).sort(function (a, b) { return dist(b) - dist(a); });
      if (tinta.length < 4) return null;
      tinta = tinta.slice(0, Math.max(3, Math.round(tinta.length * 0.3)));
      var m = [0, 1, 2].map(function (j) { return Math.round(tinta.reduce(function (t, q) { return t + q[j]; }, 0) / tinta.length); });
      if (Math.max.apply(null, m) < 60 && Math.max.apply(null, m) - Math.min.apply(null, m) < 25) return null; // negro
      return m.map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join("").toUpperCase();
    };
  }
  function lienzoDeImagen(o) {
    if (!o || !o.width) return null;
    var c = document.createElement("canvas"); c.width = o.width; c.height = o.height; var cx = c.getContext("2d");
    if (o.bitmap) cx.drawImage(o.bitmap, 0, 0);
    else if (o.data) {
      var im = cx.createImageData(o.width, o.height), d = im.data, s = o.data, n = o.width * o.height;
      if (o.kind === 3) d.set(s.subarray(0, d.length));
      else if (o.kind === 2) for (var i = 0, j = 0; i < n; i++, j += 3) { d[i * 4] = s[j]; d[i * 4 + 1] = s[j + 1]; d[i * 4 + 2] = s[j + 2]; d[i * 4 + 3] = 255; }
      else { var fila = (o.width + 7) >> 3; for (var y = 0; y < o.height; y++) for (var k = 0; k < o.width; k++) { var v = (s[y * fila + (k >> 3)] >> (7 - (k & 7))) & 1 ? 255 : 0, q = (y * o.width + k) * 4; d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255; } }
      cx.putImageData(im, 0, 0);
    } else return null;
    return c;
  }
  function imagenesPagina(x, numPagina) {
    var lib = window.pdfjsLib;
    return abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (pag) {
      return pag.getOperatorList().then(function (ol) {
        var ids = [];
        ol.fnArray.forEach(function (fn, i) { if (fn === lib.OPS.paintImageXObject || fn === lib.OPS.paintImageXObjectRepeat) { var id = ol.argsArray[i][0]; if (ids.indexOf(id) < 0) ids.push(id); } });
        return Promise.all(ids.map(function (id) {
          return new Promise(function (ok) {
            var dep = /^g_/.test(id) ? pag.commonObjs : pag.objs;
            try { dep.get(id, function (o) { ok(o); }); } catch (e) { try { ok(dep.get(id)); } catch (e2) { ok(null); } }
          }).then(function (o) {
            if (!o || !o.width) return null;
            var c = document.createElement("canvas"); c.width = o.width; c.height = o.height; var cx = c.getContext("2d");
            if (o.bitmap) cx.drawImage(o.bitmap, 0, 0);
            else if (o.data) {
              var im = cx.createImageData(o.width, o.height), d = im.data, s = o.data, n = o.width * o.height;
              if (o.kind === 3) d.set(s.subarray(0, d.length));
              else if (o.kind === 2) for (var i = 0, j = 0; i < n; i++, j += 3) { d[i * 4] = s[j]; d[i * 4 + 1] = s[j + 1]; d[i * 4 + 2] = s[j + 2]; d[i * 4 + 3] = 255; }
              else { var fila = (o.width + 7) >> 3; for (var y = 0; y < o.height; y++) for (var k = 0; k < o.width; k++) { var v = (s[y * fila + (k >> 3)] >> (7 - (k & 7))) & 1 ? 255 : 0, q = (y * o.width + k) * 4; d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255; } }
              cx.putImageData(im, 0, 0);
            } else return null;
            return { id: id, ancho: o.width, alto: o.height, lienzo: c };
          });
        })).then(function (l) { return l.filter(Boolean); });
      });
    });
  }
  /* Inclinación de una página escaneada, en grados (perfil de proyección: los renglones quedan más "nítidos" en el ángulo justo). */
  /* (26/11) La medición corre en el trabajador de imágenes (js/motores/abrir.js, misma cuenta); si no hay, acá. */
  function inclinacion(x, numPagina) {
    return dibujar(x, numPagina, 700, 0).then(function (c) {
      var w = c.width, h = c.height, img = c.getContext("2d").getImageData(0, 0, w, h);
      return pedirImagenes({ op: "inclinacion", datos: img.data, w: w, h: h }, [img.data.buffer]).then(function (r) { return r.ang; }, function (e) { siCorte(e); return inclinacionEnPagina(c); });
    });
  }
  /* (27/11) Gira una imagen de a 90° (en el sentido de las agujas del reloj) y cierra la original. */
  function girar90(bm, giro) {
    giro = ((giro || 0) % 360 + 360) % 360;
    if (!giro) return Promise.resolve(bm);
    return Promise.resolve().then(function () {
      var w = bm.width, h = bm.height, sw = giro % 180 ? h : w, sh = giro % 180 ? w : h, c = document.createElement("canvas");
      c.width = sw; c.height = sh; var x = c.getContext("2d");
      x.translate(sw / 2, sh / 2); x.rotate(giro * Math.PI / 180); x.drawImage(bm, -w / 2, -h / 2); bm.close();
      return createImageBitmap(c).then(function (b) { c.width = c.height = 0; return b; });
    });
  }
  /* (27/11) Inclinación de una imagen ya cargada (la misma cuenta que inclinacion(), sin volver a dibujar la página):
     sirve para medirla después de pararla. No cierra la imagen. */
  function inclinacionImagen(b) {
    var e = Math.min(1, 700 / b.width), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(b.width * e)); c.height = Math.max(1, Math.round(b.height * e));
    c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    var img = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    return pedirImagenes({ op: "inclinacion", datos: img.data, w: c.width, h: c.height }, [img.data.buffer]).then(function (r) { return r.ang; }, function (e) { siCorte(e); return inclinacionEnPagina(c); })
      .catch(function () { return 0; });
  }
  /* (27/11) Una página escaneada, derecha antes de reconocerla: primero se gira de a 90° lo que diga el detector de
     orientación (acostada o al revés) y después se corrige la inclinación chica, medida ya sobre la página parada.
     Sin esto el reconocedor lee al revés o casi nada, y el documento sale con texto sin sentido. Recibe un ImageBitmap
     y lo cierra; devuelve { bytes (PNG), w, h, giro } o null si no había nada que corregir. */
  function enderezarParaOcr(bm, giro) {
    giro = ((giro || 0) % 360 + 360) % 360;
    return girar90(bm, giro).then(function (b) {
      return inclinacionImagen(b).then(function (a) {
        var ang = Math.abs(a) >= 0.3 ? a : 0;
        if (!ang && !giro) { b.close(); return null; }
        return girarImagen(b, ang).then(function (r) { return r.png.arrayBuffer().then(function (ab) { return { bytes: new Uint8Array(ab), w: r.w, h: r.h, giro: giro, ang: ang }; }); });
      });
    });
  }
  function inclinacionEnPagina(c) {
    return Promise.resolve().then(function () {
      var w = c.width, h = c.height, d = c.getContext("2d").getImageData(0, 0, w, h).data, pts = [];
      for (var y = 0; y < h; y += 2) for (var k = 0; k < w; k += 2) { var i = (y * w + k) * 4; if (d[i] + d[i + 1] + d[i + 2] < 300) pts.push(k - w / 2, y - h / 2); }
      if (pts.length < 200) return 0;
      if (pts.length > 120000) { var paso = Math.ceil(pts.length / 120000) * 2, r = []; for (var q = 0; q < pts.length; q += paso) r.push(pts[q], pts[q + 1]); pts = r; }
      var mejor = 0, mejorV = -1, bins = new Float64Array(h * 2 + 8);
      var probar = function (ang) {
        var t = ang * Math.PI / 180, s = Math.sin(t), co = Math.cos(t); bins.fill(0);
        for (var j = 0; j < pts.length; j += 2) { var yy = Math.round((pts[j + 1] * co - pts[j] * s + h) / 2); /* franjas de 2 px, igual que el muestreo: si no, las filas salteadas fingen nitidez en 0° */ if (yy >= 0 && yy < bins.length) bins[yy]++; }
        var v = 0; for (var b = 1; b < bins.length; b++) { var df = bins[b] - bins[b - 1]; v += df * df; } return v;
      };
      for (var a = -8; a <= 8; a += 0.25) { var v = probar(a); if (v > mejorV) { mejorV = v; mejor = a; } }
      for (var a2 = mejor - 0.25; a2 <= mejor + 0.25; a2 += 0.05) { var v2 = probar(a2); if (v2 > mejorV) { mejorV = v2; mejor = a2; } }
      return Math.round(mejor * 100) / 100;
    });
  }
  /* Radiografía: todo lo que el PDF guarda, además de lo que se ve. */
  function radiografia(x) {
    var doc, inf = {};
    return x.file.arrayBuffer().then(function (buf) {
      var u = new Uint8Array(buf), txt = "";
      for (var i = 0; i < u.length; i += 65536) txt += String.fromCharCode.apply(null, u.subarray(i, Math.min(u.length, i + 65536)));
      inf.versiones = Math.max(0, (txt.match(/%%EOF/g) || []).length - 1);
      inf.codigo = (txt.match(/\/(JavaScript|JS)\b/g) || []).length > 0;
      // Fotos con ubicación: JPEG con bloque Exif que trae la etiqueta GPS (0x8825).
      var gps = 0, k = -1;
      while ((k = txt.indexOf("Exif\0\0", k + 1)) >= 0) { var trozo = txt.substr(k, 4000); if (trozo.indexOf("\x88\x25") >= 0 || trozo.indexOf("\x25\x88") >= 0) gps++; }
      inf.gps = gps;
      return abrirPdf(x);
    }).then(function (d) {
      doc = d;
      return Promise.all([d.getMetadata().catch(function () { return {}; }), adjuntos(x).catch(function () { return []; }), d.getFieldObjects ? d.getFieldObjects().catch(function () { return null; }) : null,
        d.getOptionalContentConfig ? d.getOptionalContentConfig().catch(function () { return null; }) : null]);
    }).then(function (r) {
      var info = (r[0] && r[0].info) || {};
      inf.datos = ["Author", "Creator", "Producer", "Title", "Subject", "Keywords", "CreationDate", "ModDate", "Company"].filter(function (k) { return info[k]; }).map(function (k) { return [k, String(info[k])]; });
      if (info.Custom) Object.keys(info.Custom).forEach(function (k) { inf.datos.push([k, String(info.Custom[k])]); });
      inf.xmp = !!(r[0] && r[0].metadata);
      inf.adjuntos = (r[1] || []).map(function (a) { return a.nombre; });
      var campos = r[2] || {}; inf.formularios = Object.keys(campos).filter(function (k) { return campos[k].some(function (c) { var v = c.value; return v && v !== "Off" && !(Array.isArray(v) && !v.length); }); });
      // (29/11) Esta versión de pdf.js no tiene getGroups(): las capas se recorren con el iterador y se mira .visible.
      inf.capas = []; var oc = r[3];
      if (oc && oc[Symbol.iterator]) { var it = oc[Symbol.iterator](), e; while (!(e = it.next()).done) { var g = e.value[1]; if (g && g.visible === false) inf.capas.push(g.name || e.value[0]); } }
      inf.paginas = []; inf.comentarios = {}; inf.enlaces = []; inf.diminuto = 0; inf.escondidos = [];
      var cadena = Promise.resolve();
      for (var n = 1; n <= doc.numPages; n++) (function (n) {
        cadena = cadena.then(function () { return doc.getPage(n); }).then(function (pg) {
          var v = pg.getViewport({ scale: 1, rotation: pg.rotate || 0 });
          inf.paginas.push([Math.round(v.width * 25.4 / 72), Math.round(v.height * 25.4 / 72)]);
          return Promise.all([pg.getAnnotations(), pg.getTextContent({ includeMarkedContent: true })]).then(function (z) {
            // (29/11) Lo que está en una capa apagada ya figura en "Capas ocultas": no se cuenta también como texto escondido.
            // pdf.js no dice de qué capa es cada texto (id null), así que si el documento tiene capas apagadas se saltea
            // todo lo que está dentro de alguna capa: lo de una capa encendida se ve igual.
            var hayOcultas = inf.capas.length > 0, pila = [], visibles = []; z[1].items.forEach(function (t) {
              if (t.type === "beginMarkedContentProps" || t.type === "beginMarkedContent") pila.push(hayOcultas && t.tag === "OC");
              else if (t.type === "endMarkedContent") pila.pop();
              else if (pila.indexOf(true) < 0) visibles.push(t);
            }); z[1] = { items: visibles };
            z[0].forEach(function (a) {
              if (a.subtype === "Link") { if (a.url) inf.enlaces.push(a.url); return; }
              if (a.subtype === "Widget" || a.subtype === "Popup") return;
              inf.comentarios[a.subtype] = (inf.comentarios[a.subtype] || 0) + 1;
              inf.pagComentarios = inf.pagComentarios || []; if (inf.pagComentarios.indexOf(n) < 0) inf.pagComentarios.push(n);
            });
            z[1].items.forEach(function (t) { if (t.str && t.str.trim() && Math.hypot(t.transform[2], t.transform[3]) < 2) inf.diminuto++; });
            // (28/11) Texto que está en el archivo pero no se ve: tapado (un recuadro negro encima) o del mismo color que
            // el fondo (blanco sobre blanco). Se dibuja la página y se mira la zona de cada texto: si es pareja, sin
            // contraste, el texto no se ve. La letra diminuta (menos de 2 pt) también cuenta como escondida.
            var items = z[1].items.filter(function (t) { return t.str && t.str.trim(); }); if (!items.length) return;
            return dibujar(x, n - 1, 1000, 0).then(function (c) {
              var e = c.width / v.width, cx = c.getContext("2d"), dat = cx.getImageData(0, 0, c.width, c.height).data;
              items.forEach(function (t) {
                var m = window.pdfjsLib.Util.transform(v.transform, t.transform), alto = Math.hypot(m[2], m[3]), ancho = t.width || 0;
                var x0 = m[4], y0 = m[5] - alto, fr = { p: n - 1, x: x0 / v.width, y: y0 / v.height, w: ancho / v.width, h: alto / v.height, t: t.str.trim() };
                if (alto < 2) { fr.por = "diminuto"; inf.escondidos.push(fr); return; }
                // Palabra por palabra (un recuadro puede tapar solo el precio de un renglón), con el ancho de cada una
                // repartido según cuánto mide escrita.
                var total = medirTexto(t.str) || 1, pos = 0, ocultas = [];
                t.str.split(/(\s+)/).forEach(function (pal) {
                  var wpal = medirTexto(pal) / total * ancho, px0 = x0 + pos / total * ancho; pos += medirTexto(pal);
                  if (!pal.trim()) return;
                  // La palabra se mira en 4 franjas: si la mitad o más no tienen contraste, está tapada (un recuadro que la
                  // tapa casi entera deja ver el borde de la primera letra, y la palabra igual está escondida).
                  var b0 = Math.max(0, Math.floor((y0 + alto * 0.15) * e)), b1 = Math.min(c.height, Math.ceil((m[5] - alto * 0.05) * e)), lisas = 0, osc = 0, n4 = 0;
                  for (var f = 0; f < 4; f++) {
                    var a0 = Math.max(0, Math.floor((px0 + wpal * f / 4) * e)), a1 = Math.min(c.width, Math.ceil((px0 + wpal * (f + 1) / 4) * e));
                    if (a1 - a0 < 1 || b1 - b0 < 2) continue;
                    var sum = 0, sum2 = 0, k = 0;
                    for (var yy = b0; yy < b1; yy++) for (var xx = a0; xx < a1; xx++) { var i = (yy * c.width + xx) * 4, l = dat[i] * 0.3 + dat[i + 1] * 0.59 + dat[i + 2] * 0.11; sum += l; sum2 += l * l; k++; }
                    n4++; if (Math.sqrt(Math.max(0, sum2 / k - (sum / k) * (sum / k))) < 6) { lisas++; if (sum / k < 235) osc++; } // casi blanco: del color de la hoja; otro color: algo encima
                  }
                  // Una palabra corta ("a", "de") ocupa poco y su lugar estimado puede caer en el espacio de al lado: tiene que
                  // estar lisa entera.
                  if (n4 && lisas >= 2 && lisas * 2 >= n4 && (pal.length >= 3 || lisas === n4) && (pal.length >= 2 || osc === lisas)) ocultas.push({ p: n - 1, x: px0 / v.width, y: fr.y, w: wpal / v.width, h: fr.h, t: pal, por: osc * 2 >= lisas ? "tapado" : "fondo" });
                });
                // Las palabras ocultas seguidas de un renglón van juntas ("1.500.000 pesos").
                ocultas.forEach(function (o) { var u = inf.escondidos[inf.escondidos.length - 1]; if (u && u.p === o.p && u.por === o.por && u.y === o.y && o.x - (u.x + u.w) < u.h * 2) { u.t += " " + o.t; u.w = o.x + o.w - u.x; } else inf.escondidos.push(o); });
              });
            }, function () {});
          });
        });
      })(n);
      return cadena.then(function () { return inf; });
    });
  }
  var regla = null;
  function medirTexto(t) { if (!regla) { regla = document.createElement("canvas").getContext("2d"); regla.font = "100px Helvetica, Arial, sans-serif"; } return regla.measureText(t).width; }
  /* Palabras de un PDF con su lugar en la página (fracciones de lo que se ve, desde arriba a la izquierda). */
  function palabras(x) {
    return abrirPdf(x).then(function (doc) {
      var out = [], cadena = Promise.resolve();
      for (var n = 1; n <= doc.numPages; n++) (function (n) {
        cadena = cadena.then(function () { return doc.getPage(n); }).then(function (pg) {
          var vp = pg.getViewport({ scale: 1, rotation: pg.rotate || 0 });
          return pg.getTextContent().then(function (tc) {
            tc.items.forEach(function (it) {
              if (!it.str || !it.str.trim()) return;
              var m = window.pdfjsLib.Util.transform(vp.transform, it.transform), alto = Math.hypot(m[2], m[3]), x0 = m[4], y0 = m[5] - alto;
              var fam = (tc.styles[it.fontName] || {}).fontFamily || "";
              var ancho = it.width * Math.hypot(vp.transform[0], vp.transform[1]), re = /\S+/g, w, total = medirTexto(it.str) || 1;
              while ((w = re.exec(it.str))) {
                // Dónde empieza cada palabra dentro del renglón: proporción medida con una letra parecida (no por cantidad de letras).
                var ini = medirTexto(it.str.slice(0, w.index)) / total, an = medirTexto(w[0]) / total;
                out.push({ t: w[0], f: fam, p: n - 1, x: (x0 + ancho * ini) / vp.width, y: y0 / vp.height, w: Math.max(ancho * an, 2) / vp.width, h: Math.max(alto, 2) / vp.height });
              }
            });
          });
        });
      })(n);
      return cadena.then(function () { return { palabras: out, paginas: doc.numPages }; });
    });
  }
  /* Renglones de cada página con su tamaño de letra: [{ p, y, tam, texto }] (para Preparar para la IA). */
  function renglones(x) {
    return abrirPdf(x).then(function (doc) {
      var out = [], cadena = Promise.resolve();
      for (var n = 1; n <= doc.numPages; n++) (function (n) {
        var altoPag = 842;
        cadena = cadena.then(function () { return doc.getPage(n); }).then(function (pg) { altoPag = pg.view[3] - pg.view[1]; return pg.getTextContent(); }).then(function (tc) {
          var act = null;
          tc.items.forEach(function (it) {
            if (it.str === undefined) return;
            var y = Math.round(it.transform[5]), tam = Math.round(Math.hypot(it.transform[2], it.transform[3]) * 10) / 10;
            if (!act || Math.abs(act.y - y) > 2) { if (act && act.texto.trim()) out.push(act); act = { p: n - 1, y: y, alto: altoPag, tam: 0, texto: "" }; }
            if (it.str.trim()) act.tam = Math.max(act.tam, tam);
            act.texto += it.str;
            if (it.hasEOL) { if (act.texto.trim()) out.push(act); act = null; }
          });
          if (act && act.texto.trim()) out.push(act);
        });
      })(n);
      return cadena.then(function () { return { renglones: out, paginas: doc.numPages }; });
    });
  }



  /* ---------- Formatos de imagen que el navegador no abre solo: HEIC, TIFF y RAW de cámara ---------- */
  /* Se pasan a JPG (fotos) o PNG (TIFF, que suele ser un escaneo) apenas se agregan, y desde ahí son una imagen más.
     Los lectores están en vendor/imagenes/ y se cargan solo la primera vez que hacen falta. */
  var RE_HEIC = /\.(heic|heif|hif)$/i, RE_TIFF = /\.tiff?$/i, RE_RAW = /\.(cr2|cr3|crw|nef|nrw|arw|srf|sr2|dng|orf|rw2|raf|pef|srw|x3f|3fr|erf|kdc|mrw|mos|raw|rwl|iiq)$/i;
  function formatoRaro(f) { return RE_HEIC.test(f.name) || /hei[cf]/i.test(f.type) ? "heic" : RE_TIFF.test(f.name) || /tiff/i.test(f.type) ? "tiff" : RE_RAW.test(f.name) ? "raw" : /\.svg$/i.test(f.name) || /svg/i.test(f.type) ? "svg" :
    // .txt: en la parte común se pasa a PDF acá mismo; en la aislada lo convierte el conversor de Office.
    /\.txt$/i.test(f.name) && !document.documentElement.hasAttribute("data-aislada") ? "txt" : null; }
  var scriptsCargados = {};
  function cargarLector(ruta, clave) {
    if (scriptsCargados[ruta]) return scriptsCargados[ruta];
    var F = window.FOLIOMAKK_FUENTES;
    return scriptsCargados[ruta] = new Promise(function (ok, mal) {
      if (F) { if (!F[clave]) { mal({ codigo: "imagen-vista" }); return; } window.FOLIOMAKK_SCRIPT(F[clave]); ok(); return; }
      var s = document.createElement("script"); s.src = new URL(ruta, RAIZ).href; s.onload = function () { ok(); }; s.onerror = function () { delete scriptsCargados[ruta]; mal({ codigo: "imagen" }); }; document.head.appendChild(s);
    });
  }
  function lienzoAArchivo(c, nombre, tipo) {
    return new Promise(function (ok) { c.toBlob(function (b) { ok(new File([b], nombre, { type: tipo })); }, tipo, 0.95); });
  }
  /* .txt a PDF sin el conversor de Office (19/11). Cada hoja A4 se dibuja con las letras del sistema, así entra
     cualquier idioma y escritura, y lleva debajo el texto invisible (como el OCR) para buscarlo, seleccionarlo y copiarlo.
     Letra de ancho fijo, como el Bloc de notas: las columnas armadas con espacios quedan alineadas. */
  function textoAPdf(buf, base0) {
    var t;
    try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder("windows-1252").decode(buf); }
    t = t.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var PPP = 300, K = PPP / 72, AN = 595.28, AL = 841.89, MAR = 56.69, TAM = 10.5, INT = TAM * 1.45;
    var W = Math.round(AN * K), H = Math.round(AL * K), util = (AN - 2 * MAR) * K, porHoja = Math.floor((AL - 2 * MAR) / INT);
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"); x.font = (TAM * K) + 'px Consolas, "DejaVu Sans Mono", "Liberation Mono", "Noto Sans Mono", Menlo, monospace'; x.textBaseline = "alphabetic";
    var RTL = /^[^A-Za-z\u00C0-\u024F\u0370-\u04FF]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
    // Renglones: los tabuladores a múltiplos de 8, y lo que no entra en el ancho se corta en la última separación.
    var renglones = [];
    t.split("\n").forEach(function (l) {
      l = l.replace(/[^\t]*\t/g, function (m) { var s0 = m.slice(0, -1); return s0 + " ".repeat(8 - (s0.length % 8)); });
      if (!l) { renglones.push(""); return; }
      while (l.length) {
        if (x.measureText(l).width <= util) { renglones.push(l); break; }
        var lo = 1, hi = l.length; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (x.measureText(l.slice(0, m)).width <= util) lo = m; else hi = m - 1; }
        var corte = l.lastIndexOf(" ", lo); if (corte <= 0) corte = lo;
        renglones.push(l.slice(0, corte)); l = l.slice(corte).replace(/^ +/, "");
      }
    });
    var hojas = []; for (var i = 0; i < Math.max(1, renglones.length); i += porHoja) hojas.push(renglones.slice(i, i + porHoja));
    var fuentes = [], salida = { nombre: base0 + ".pdf", items: [], textoOculto: [] };
    var cadena = Promise.resolve();
    hojas.forEach(function (hoja, k) {
      cadena = cadena.then(function () {
        x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#111";
        var palabras = [];
        hoja.forEach(function (l, j) {
          var base = (MAR + TAM + j * INT) * K, rtl = RTL.test(l);
          x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
          x.fillText(l, rtl ? W - MAR * K : MAR * K, base);
          if (!l.trim()) return;
          var y = (base - TAM * K) / H, h = TAM * 1.2 * K / H;
          if (rtl) { var an = x.measureText(l).width; palabras.push({ t: l, x: (W - MAR * K - an) / W, y: y, w: an / W, h: h, r: "r" + j }); return; }
          var re = /\S+/g, mt; while ((mt = re.exec(l))) {
            var x0 = MAR * K + x.measureText(l.slice(0, mt.index)).width, aw = x.measureText(mt[0]).width;
            palabras.push({ t: mt[0], x: x0 / W, y: y, w: aw / W, h: h, r: "r" + j });
          }
        });
        return new Promise(function (ok) { c.toBlob(ok, "image/png"); }).then(function (b) {
          fuentes.push({ file: new File([b], "p" + k + ".png", { type: "image/png" }), tipo: "img", ppp: PPP });
          salida.items.push({ f: k, p: 0, giro: 0 });
          if (palabras.length) salida.textoOculto.push({ pagina: k, palabras: palabras });
        });
      });
    });
    return cadena.then(function () {
      c.width = c.height = 0;
      return ejecutar(fuentes, [salida], {});
    }).then(function (res) { return [new File([res[0].bytes], base0 + ".pdf", { type: "application/pdf" })]; });
  }
  function abrirImagenRara(file) {
    var fmt = formatoRaro(file), base0 = file.name.replace(/\.[^.]+$/, "");
    return file.arrayBuffer().then(function (buf) {
      if (fmt === "heic") return cargarLector("vendor/imagenes/libheif-bundle.js", "heif").then(function () {
        var lib = window.__libheif || (window.__libheif = typeof window.libheif === "function" ? window.libheif() : window.libheif);
        return Promise.resolve(lib.ready).then(function () {
          var dec = new lib.HeifDecoder(), ims = dec.decode(new Uint8Array(buf)); if (!ims || !ims.length) throw { codigo: "imagen" };
          var im = ims[0], w = im.get_width(), h = im.get_height(), c = document.createElement("canvas"); c.width = w; c.height = h;
          var cx = c.getContext("2d"), id = cx.createImageData(w, h);
          return new Promise(function (ok, mal) { im.display(id, function (d) { if (!d) mal({ codigo: "imagen" }); else ok(); }); }).then(function () {
            cx.putImageData(id, 0, 0); ims.forEach(function (x) { try { x.free(); } catch (e) {} });
            return lienzoAArchivo(c, base0 + ".jpg", "image/jpeg").then(function (f) { return [f]; });
          });
        });
      });
      if (fmt === "tiff") {
        if (!window.pako) window.pako = { inflateRaw: function (d) { return fflate.inflateSync(d); } }; // lo que UTIF le pide a pako, con fflate
        return cargarLector("vendor/imagenes/UTIF.js", "utif").then(function () {
          var ifds = UTIF.decode(buf), paginas = ifds.filter(function (i) { return i.t256 && i.t257; }), out = [], cad = Promise.resolve();
          if (!paginas.length) throw { codigo: "imagen" };
          paginas.forEach(function (ifd, k) {
            cad = cad.then(function () {
              UTIF.decodeImage(buf, ifd, ifds);
              var rgba = UTIF.toRGBA8(ifd), w = ifd.width, h = ifd.height, c = document.createElement("canvas"); c.width = w; c.height = h;
              c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, w * h * 4), w, h), 0, 0);
              // Un TIFF de varias páginas (un fax, un escaneo de oficina) sale como una imagen por página, en orden.
              return lienzoAArchivo(c, base0 + (paginas.length > 1 ? " (" + (k + 1) + ")" : "") + ".png", "image/png").then(function (f) { out.push(f); c.width = c.height = 0; });
            });
          });
          return cad.then(function () { return out; });
        });
      }
      // SVG: es un dibujo, no una foto, y varias funciones del navegador no lo abren como imagen (createImageBitmap).
      // Se dibuja una vez a PNG, al triple de su tamaño (lado mayor hasta 6000 px) para que se vea nítido en la hoja.
      if (fmt === "svg") return new Promise(function (ok, mal) {
        var url = URL.createObjectURL(new Blob([buf], { type: "image/svg+xml" })), im = new Image();
        im.onload = function () {
          var w = im.naturalWidth || 300, h = im.naturalHeight || 150, k = Math.min(3, 6000 / Math.max(w, h));
          var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          // La hoja conserva el tamaño del dibujo: se le dice a qué resolución quedó (96 ppp por el aumento).
          lienzoAArchivo(c, base0 + ".png", "image/png").then(function (f) { f.fmPpp = 96 * c.width / w; c.width = c.height = 0; ok([f]); });
        };
        im.onerror = function () { URL.revokeObjectURL(url); mal({ codigo: "imagen", archivo: file.name }); };
        im.src = url;
      });
      if (fmt === "txt") return textoAPdf(buf, base0);
      if (fmt === "raw") {
        if (window.FOLIOMAKK_FUENTES) throw { codigo: "imagen-vista", archivo: file.name };
        return import(new URL("vendor/imagenes/libraw/index.js", RAIZ).href).then(function (mod) {
          var raw = new mod.default();
          return raw.open(new Uint8Array(buf), { useCameraWb: true, outputBps: 8 }).then(function () { return raw.imageData(); }).then(function (img) {
            var w = img.width, h = img.height, n = w * h, s = img.data, rgba = new Uint8ClampedArray(n * 4);
            for (var i = 0, j = 0; i < n; i++, j += 3) { rgba[i * 4] = s[j]; rgba[i * 4 + 1] = s[j + 1]; rgba[i * 4 + 2] = s[j + 2]; rgba[i * 4 + 3] = 255; }
            var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(new ImageData(rgba, w, h), 0, 0);
            raw.dispose();
            return lienzoAArchivo(c, base0 + ".jpg", "image/jpeg").then(function (f) { c.width = c.height = 0; return [f]; });
          }, function (e) { try { raw.dispose(); } catch (x) {} throw e; });
        });
      }
      return [file];
    }).catch(function (e) { if (e && e.codigo) { e.archivo = file.name; throw e; } throw { codigo: "imagen", archivo: file.name }; });
  }
  /* ---------- Word, Excel y PowerPoint a PDF (LibreOffice compilado a WebAssembly: ZetaOffice) ----------
     Necesita que la página esté "aislada" (SharedArrayBuffer). El conversor pesa ~250 MB: se descarga la primera vez, en
     pedazos de 24 MB (Cloudflare no acepta archivos más grandes), y queda guardado en el navegador.
     Es ZetaOffice desde el 19/11: el anterior (@matbee/libreoffice-converter) se trababa al arrancar o en la primera
     conversión en 5 de cada 20 aperturas en Chromium; ZetaOffice, en ninguna de 56 (ver CLAUDE.md, "Relevamiento del
     conversor"). ZetaOffice corre en esta misma página (no se puede reiniciar sin recargarla). */
  var officeBase = null, officeConv = null;
  // En la app de escritorio toda la ventana va aislada; el conversor se usa solo en Word, Excel y PowerPoint a PDF, como en la web.
  function officeDisponible() { return !window.FOLIOMAKK_FUENTES && !!window.crossOriginIsolated && (!window.FOLIOMAKK_ESCRITORIO || document.documentElement.hasAttribute("data-aislada")); }
  function officeArchivos(avance, señal) {
    if (officeBase) return officeBase;
    var base = new URL("vendor/zetaoffice/", RAIZ).href;
    officeBase = fetch(base + "partes.json").then(function (r) { return r.json(); }).then(function (pj) {
      var todas = pj.wasm.concat(pj.data), total = todas.reduce(function (s, p) { return s + p[1]; }, 0), leidos = 0;
      var traer = function (p) {
        var url = base + "partes/" + p[0] + "?v=" + pj.version;
        return (window.caches ? caches.open("foliomakk-office").catch(function () { return null; }) : Promise.resolve(null)).then(function (cache) {
          return (cache ? cache.match(url) : Promise.resolve(null)).then(function (r) {
            if (r) return r.blob().then(function (b) { leidos += p[1]; return b; }); // ya guardado: no se descarga (no se informa como descarga)
            return fetch(url, { signal: señal }).then(function (res) {
              if (!res.ok) throw { codigo: "office-descarga" };
              var lector = res.body.getReader(), partes = [];
              var leer = function () { return lector.read().then(function (x) { if (x.done) return; partes.push(x.value); leidos += x.value.length; if (avance) avance(leidos, total); return leer(); }); };
              return leer().then(function () {
                var b = new Blob(partes);
                if (cache) cache.put(url, new Response(b)).catch(function () {});
                return b;
              });
            });
          });
        });
      };
      // Lo guardado de la versión anterior del conversor ya no sirve: se borra para no ocupar lugar en el equipo.
      if (window.caches) caches.open("foliomakk-office").then(function (cache) {
        return cache.keys().then(function (ks) { ks.forEach(function (k) { if (k.url.indexOf("?v=" + pj.version) < 0) cache.delete(k); }); });
      }).catch(function () {});
      var cadena = Promise.resolve(), blobs = [];
      todas.forEach(function (p) { cadena = cadena.then(function () { return traer(p).then(function (b) { blobs.push(b); }); }); });
      return cadena.then(function () {
        var nw = pj.wasm.length;
        return { base: base, wasm: URL.createObjectURL(new Blob(blobs.slice(0, nw), { type: "application/wasm" })), data: URL.createObjectURL(new Blob(blobs.slice(nw))) };
      });
    });
    officeBase.catch(function () { officeBase = null; });
    return officeBase;
  }
  /* Letras para los alfabetos que el conversor no trae (19/11/2026). Medido: chino, japonés, coreano, tailandés,
     bengalí, tamil, jemer, etíope y otros salían como cuadraditos vacíos. Las letras (Noto, licencia OFL) están en
     vendor/zetaoffice/letras y letras.json dice qué caracteres resuelve cada una (armado con generador/letras.py:
     solo los que ninguna letra del conversor tiene). Se bajan solo cuando un documento las usa, y quedan guardadas. */
  var letrasTabla = null, letrasPuestas = null, letrasPedidas = {}, cjkPedido = null, cjkPuesto = null;
  function tablaLetras() {
    if (!letrasTabla) { letrasTabla = fetch(new URL("vendor/zetaoffice/letras/letras.json", RAIZ).href).then(function (r) { if (!r.ok) throw { codigo: "office-descarga" }; return r.json(); }); letrasTabla.catch(function () { letrasTabla = null; }); }
    return letrasTabla;
  }
  // Variante de chino, japonés y coreano para el texto sin idioma marcado: con kana es japonés, con hangul coreano.
  function cjkDe(t) { return /[\u3040-\u30ff]/.test(t) ? "JP" : /[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/.test(t) ? "KR" : /[\u4e00-\u9fff]/.test(t) ? "SC" : null; }
  // Qué letras hacen falta para un texto: los números de letras.json.
  function letrasParaTexto(t, tabla) {
    var r = tabla.rangos, usa = {};
    for (var i = 0; i < t.length; i++) {
      var c = t.codePointAt(i); if (c > 0xffff) i++;
      if (c < 0x370) continue;
      var lo = 0, hi = r.length - 1;
      while (lo <= hi) { var m = (lo + hi) >> 1; if (c < r[m][0]) hi = m - 1; else if (c > r[m][1]) lo = m + 1; else { usa[r[m][2]] = 1; break; } }
    }
    return Object.keys(usa).map(Number);
  }
  // El texto de un documento de Office moderno (es un ZIP de XML). De los formatos viejos (.doc, .xls, .ppt, .rtf)
  // no se puede sacar sin el conversor: para esos se mira el PDF que sale (ver officeA).
  function textoOffice(file) {
    if (!/\.(docx|docm|dotx|xlsx|xlsm|pptx|pptm|ppsx|odt|ods|odp|odg|fodt)$/i.test(file.name) || !window.fflate) return Promise.resolve(null);
    return file.arrayBuffer().then(function (b) {
      var z; try { z = fflate.unzipSync(new Uint8Array(b), { filter: function (f) { return /\.xml$/i.test(f.name); } }); } catch (e) { return null; }
      var dec = new TextDecoder(), t = "";
      Object.keys(z).forEach(function (n) { t += dec.decode(z[n]).replace(/<[^>]*>/g, " ").replace(/&#x([0-9a-f]+);/gi, function (_, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(+d); }); });
      return t;
    });
  }
  /* Anota las letras que van a hacer falta para estos archivos, así el conversor arranca de una vez con todas
     y no tiene que volver a arrancar en el medio de una tanda. */
  function officePrepararLetras(files) {
    return tablaLetras().then(function (tabla) {
      return Promise.all(files.map(textoOffice)).then(function (ts) {
        ts.forEach(function (t) { if (t) { letrasParaTexto(t, tabla).forEach(function (i) { letrasPedidas[i] = 1; }); cjkPedido = cjkDe(t) || cjkPedido; } });
      });
    }).catch(function () {});
  }
  // Baja (o saca de lo guardado) los archivos de las letras pedidas. Devuelve [{ nombre, datos }].
  function bajarLetras(avance, señal) {
    var ids = Object.keys(letrasPedidas).map(Number);
    if (!ids.length) return Promise.resolve([]);
    return tablaLetras().then(function (tabla) {
      var arch = []; ids.forEach(function (i) { tabla.letras[i][1].forEach(function (a) { arch.push(a); }); });
      var total = arch.reduce(function (s, a) { return s + a[1]; }, 0), leidos = 0, sal = [], cadena = Promise.resolve();
      var base = new URL("vendor/zetaoffice/letras/", RAIZ).href;
      return (window.caches ? caches.open("foliomakk-letras").catch(function () { return null; }) : Promise.resolve(null)).then(function (cache) {
        arch.forEach(function (a) {
          cadena = cadena.then(function () {
            var url = base + a[0] + "?t=" + a[1];
            return (cache ? cache.match(url) : Promise.resolve(null)).then(function (r) {
              if (r) return r.arrayBuffer().then(function (b) { leidos += a[1]; return b; });
              return fetch(url, { signal: señal }).then(function (res) {
                if (!res.ok) throw { codigo: "office-descarga" };
                var lector = res.body.getReader(), partes = [];
                var leer = function () { return lector.read().then(function (x) { if (x.done) return; partes.push(x.value); leidos += x.value.length; if (avance) avance(leidos, total, "letras"); return leer(); }); };
                return leer().then(function () { var b = new Blob(partes); if (cache) cache.put(url, new Response(b)).catch(function () {}); return b.arrayBuffer(); });
              });
            }).then(function (b) { sal.push({ nombre: a[0], datos: new Uint8Array(b) }); });
          });
        });
        return cadena.then(function () { return sal; });
      });
    });
  }
  var officeMarco = null;
  function officeConvertidor(avance, señal) {
    var faltan = Object.keys(letrasPedidas).some(function (i) { return !letrasPuestas || !letrasPuestas[i]; }) || cjkPedido !== cjkPuesto && letrasPuestas && Object.keys(letrasPuestas).length > 0;
    if (officeConv && !faltan) return officeConv;
    // Hay una letra nueva: el conversor se tira y arranca otra vez con todas las letras pedidas.
    officeConv = null;
    if (officeMarco) { officeMarco.remove(); officeMarco = null; }
    var pedidas = {}, cjk = cjkPedido; Object.keys(letrasPedidas).forEach(function (i) { pedidas[i] = 1; });
    var conv = officeConv = officeArchivos(avance, señal).then(function (o) {
      return bajarLetras(avance, señal).then(function (letras) {
        if (avance) avance(1, 1);
        if (officeMarco) { officeMarco.remove(); officeMarco = null; }
        var marco = officeMarco = document.createElement("iframe");
        marco.hidden = true; marco.setAttribute("aria-hidden", "true"); marco.tabIndex = -1;
        return conPlazo(new Promise(function (ok, mal) {
          marco.onload = function () { try { marco.contentWindow.arrancar(o, letras, cjk).then(ok, mal); } catch (e) { mal(e); } };
          marco.onerror = mal;
          marco.src = o.base + "marco.html";
          document.body.appendChild(marco);
        }), 120000);
      });
    }).then(function (c) { letrasPuestas = pedidas; cjkPuesto = cjk; return c; });
    conv.catch(function () { if (officeConv === conv) officeConv = null; });
    return conv;
  }
  function conPlazo(p, ms) { return Promise.race([p, new Promise(function (ok, mal) { setTimeout(function () { mal({ codigo: "plazo" }); }, ms); })]); }
  /* Convierte un archivo de Office en PDF: devuelve un File PDF con el mismo nombre (y .pdf). */
  function officeAPdf(file, avance, señal, filtro) { return officeA("pdf", file, avance, señal, filtro); }
  /* .csv a .xlsx sin el conversor (19/11): el conversor abre los .csv vacíos (probado: sale una hoja en blanco), así que
     la tabla se arma acá. Separador: el que más aparece en el primer renglón (coma, punto y coma o tabulador).
     Texto: UTF-8, y si no lo es, el formato viejo de Windows. */
  function csvAXlsx(file) {
    return file.arrayBuffer().then(function (buf) {
      var t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder("windows-1252").decode(buf); }
      t = t.replace(/^\uFEFF/, "");
      var primera = t.split(/\r?\n/)[0].replace(/"[^"]*"/g, ""), cuenta = function (c) { return primera.split(c).length - 1; };
      var sep = [",", ";", "\t"].sort(function (a, b) { return cuenta(b) - cuenta(a); })[0];
      var filas = [], fila = [], campo = "", comillas = false;
      for (var i = 0; i < t.length; i++) {
        var c = t[i];
        if (comillas) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c; continue; }
        if (c === '"' && campo === "") comillas = true;
        else if (c === sep) { fila.push(campo); campo = ""; }
        else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; fila.push(campo); filas.push(fila); fila = []; campo = ""; }
        else campo += c;
      }
      if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
      var nombre = file.name.replace(/\.[^.]+$/, "");
      return new File([FMOoxml.xlsx([{ nombre: nombre, filas: filas }])], nombre + ".xlsx");
    });
  }
  // Lo mismo, a otro formato (Excel a PDF pasa .xls, .ods y .csv a .xlsx para poder elegir hojas y ajustes).
  function officeA(formato, file, avance, señal, filtro) {
    if (/\.csv$/i.test(file.name)) return csvAXlsx(file).then(function (x) { return formato === "xlsx" ? x : officeA(formato, x, avance, señal, filtro); });
    if (!officeDisponible()) return Promise.reject({ codigo: window.FOLIOMAKK_FUENTES ? "office-vista" : "office", archivo: file.name });
    var plazo = 60000 + file.size / 1048576 * 30000; // si no terminó en este tiempo, se avisa que no se pudo
    var convertir = function () {
      return officeConvertidor(avance, señal).then(function (c) {
        if (avance) avance(-1, 0); // listo el conversor: empieza la conversión
        return file.arrayBuffer().then(function (b) { return conPlazo(c.convert(new Uint8Array(b), file.name, formato, filtro), plazo); });
      }).then(function (datos) {
        return new File([datos], file.name.replace(/\.[^.]+$/, "") + "." + formato, { type: formato === "pdf" ? "application/pdf" : "application/octet-stream" });
      });
    };
    return officePrepararLetras([file]).then(convertir).then(function (sal) {
      // Los formatos viejos (.doc, .xls, .ppt, .rtf) no se pueden leer antes: se mira el texto del PDF que salió, y si
      // trae un alfabeto sin letra, se convierte otra vez con esa letra.
      if (formato !== "pdf" || /\.(docx|docm|dotx|xlsx|xlsm|pptx|pptm|ppsx|odt|ods|odp|odg|fodt)$/i.test(file.name)) return sal;
      return Promise.all([tablaLetras(), abrirPdf(sal)]).then(function (r) {
        var doc = r[1], ps = [];
        for (var i = 1; i <= doc.numPages; i++) ps.push(doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { return tc.items.map(function (it) { return it.str || ""; }).join(" "); }));
        return Promise.all(ps).then(function (ts) {
          var t = ts.join(" "), cjk = cjkDe(t), nuevas = letrasParaTexto(t, r[0]).filter(function (i) { return !letrasPuestas || !letrasPuestas[i]; });
          if (!nuevas.length && (!cjk || cjk === cjkPuesto)) return sal;
          if (cjk) cjkPedido = cjk;
          nuevas.forEach(function (i) { letrasPedidas[i] = 1; });
          return convertir();
        });
      }, function () { return sal; });
    }).catch(function (e) { if (e && e.codigo && e.codigo !== "plazo" && e.codigo !== "office-error") throw e; if (e && e.name === "AbortError") throw { codigo: "cancelado" }; throw { codigo: "office-error", archivo: file.name }; });
  }
  /* Letras reemplazadas al convertir (19/11). Compara las letras que pide el documento (Word, Excel o PowerPoint, en su
     formato .docx/.xlsx/.pptx) con las que quedaron dentro del PDF. Devuelve [[pedida, usada o null]]. En Word solo
     cuentan las letras del texto y de los estilos que el texto usa (los estilos sin usar no). */
  var LETRA_PARECIDA = { calibri: "Carlito", cambria: "Caladea", arial: "Liberation Sans", helvetica: "Liberation Sans", arialnarrow: "Liberation Sans Narrow",
    timesnewroman: "Liberation Serif", times: "Liberation Serif", couriernew: "Liberation Mono", courier: "Liberation Mono" };
  function normLetra(n) { return String(n || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function letrasReemplazadas(original, pdf) {
    if (!/\.(docx|xlsx|pptx)$/i.test(original.name) || !window.fflate) return Promise.resolve([]);
    return Promise.all([original.arrayBuffer(), pdf.arrayBuffer()]).then(function (bs) {
      var z; try { z = fflate.unzipSync(new Uint8Array(bs[0])); } catch (e) { return []; }
      var dec = new TextDecoder(), leer = function (n) { return z[n] ? dec.decode(z[n]) : ""; }, pedidas = {};
      var atr = function (t, n) { var m = new RegExp("\\s" + n + '="([^"]*)"').exec(t || ""); return m ? m[1] : null; };
      var tema = Object.keys(z).filter(function (n) { return /theme\/theme\d*\.xml$/.test(n); }).map(leer)[0] || "";
      var letraTema = function (cual) { var m = new RegExp("<a:" + cual + "Font>[\\s\\S]*?<a:latin typeface=\"([^\"]*)\"").exec(tema); return m ? m[1] : null; };
      var poner = function (n) { if (n && !/^\+/.test(n)) pedidas[n] = 1; };
      if (/\.docx$/i.test(original.name)) {
        // La letra de cada fragmento de texto: la suya, o la de su estilo, o la del párrafo, o la del documento.
        var doc = leer("word/document.xml"), est = leer("word/styles.xml"), estilos = {}, defPar = null;
        (est.match(/<w:style\b[\s\S]*?<\/w:style>/g) || []).forEach(function (x) { var id = atr(x, "w:styleId"); estilos[id] = x; if (/w:default="1"/.test(x) && /w:type="paragraph"/.test(x)) defPar = id; });
        var deRFonts = function (xml) { var t = (/<w:rFonts\b[^>]*>/.exec(xml || "") || [null])[0]; if (!t) return null; var a = atr(t, "w:ascii"); if (a) return a; var th = atr(t, "w:asciiTheme"); return th ? letraTema(/^major/.test(th) ? "major" : "minor") : null; };
        var deEstilo = function (id, n) { if (!id || !estilos[id] || n > 20) return null; var x = estilos[id], rpr = (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(x) || [""])[0], f = deRFonts(rpr); if (f) return f; var b = /<w:basedOn w:val="([^"]*)"/.exec(x); return b ? deEstilo(b[1], (n || 0) + 1) : null; };
        var deDoc = deRFonts((/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/.exec(est) || [""])[0]);
        (doc.match(/<w:p\b[\s\S]*?<\/w:p>/g) || []).forEach(function (par) {
          var ps = (/<w:pStyle w:val="([^"]*)"/.exec(par) || [])[1] || defPar;
          (par.match(/<w:r\b[\s\S]*?<\/w:r>/g) || []).forEach(function (r) {
            if (!/<w:t\b[^>]*>[^<]*\S/.test(r)) return;
            var rpr = (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(r) || [""])[0];
            poner(deRFonts(rpr) || deEstilo((/<w:rStyle w:val="([^"]*)"/.exec(rpr) || [])[1], 0) || deEstilo(ps, 0) || deDoc);
          });
        });
      } else if (/\.pptx$/i.test(original.name)) {
        // Sin letra propia, el título usa la letra de títulos del tema y el resto, la del cuerpo.
        Object.keys(z).filter(function (n) { return /ppt\/slides\/slide\d+\.xml$/.test(n); }).forEach(function (n) {
          (leer(n).match(/<p:sp\b[\s\S]*?<\/p:sp>/g) || []).forEach(function (sp) {
            var titulo = /<p:ph[^>]*type="(?:title|ctrTitle)"/.test(sp);
            (sp.match(/<a:r>[\s\S]*?<\/a:r>/g) || []).forEach(function (r) {
              if (!/<a:t>[^<]*\S/.test(r)) return;
              var v = atr((/<a:latin\b[^>]*>/.exec(r) || [""])[0], "typeface");
              poner(v === "+mj-lt" ? letraTema("major") : v === "+mn-lt" || !v ? letraTema(v === "+mn-lt" ? "minor" : titulo ? "major" : "minor") : v);
            });
          });
        });
      } else {
        // Excel: las letras de los formatos que usan las celdas con algo escrito.
        var st = leer("xl/styles.xml"), fuentes = (st.match(/<font>[\s\S]*?<\/font>|<font\/>/g) || []).map(function (f) { return (/<name val="([^"]*)"/.exec(f) || [])[1]; });
        var xfs = ((/<cellXfs\b[\s\S]*?<\/cellXfs>/.exec(st) || [""])[0].match(/<xf\b[^>]*>/g) || []).map(function (x) { return +(atr(x, "fontId") || 0); }), usados = {};
        Object.keys(z).filter(function (n) { return /xl\/worksheets\/[^/]+\.xml$/.test(n); }).forEach(function (n) {
          (leer(n).match(/<c\b[^>]*>(?:(?!<\/c>)[\s\S])*?<(?:v|t)>[^<]/g) || []).forEach(function (c) { usados[+(atr(c.slice(0, c.indexOf(">") + 1), "s") || 0)] = 1; });
        });
        Object.keys(usados).forEach(function (i) { poner(fuentes[xfs[i] || 0]); });
      }
      var adentro = {}, nombres = {}, txt = dec.decode(new Uint8Array(bs[1])), re = /\/BaseFont\s*\/(?:[A-Z]{6}\+)?([^\s\/\]>]+)/g, m;
      while ((m = re.exec(txt))) { var nb = m[1].replace(/[-,].*$/, ""); adentro[normLetra(nb)] = 1; nombres[normLetra(nb)] = nb; }
      var faltan = Object.keys(pedidas).filter(function (n) { return !adentro[normLetra(n)]; }), explicadas = {};
      Object.keys(pedidas).forEach(function (n) { explicadas[normLetra(n)] = 1; });
      var res = faltan.map(function (n) { var par = LETRA_PARECIDA[normLetra(n)]; if (par && adentro[normLetra(par)]) { explicadas[normLetra(par)] = 1; return [n, par]; } return [n, null]; });
      // Una letra que falta y no tiene reemplazo conocido se nombra solo si en el PDF hay alguna letra que nadie pidió:
      // es la prueba de que algo se reemplazó. Si hay una sola así y falta una sola, se nombra cuál.
      // Las Noto de un alfabeto (Noto Sans CJK, Noto Sans Thai…) ponen los caracteres que ninguna otra letra tiene: no
      // reemplazan a nada. Noto Sans y Noto Serif a secas sí pueden ser el reemplazo.
      var otras = Object.keys(adentro).filter(function (k) { return !explicadas[k] && !/^noto(sans|serif|naskh|kufi)[a-z]/.test(k); }), sinPar = res.filter(function (x) { return !x[1]; });
      if (!otras.length) res = res.filter(function (x) { return x[1]; });
      else if (otras.length === 1 && sinPar.length === 1) sinPar[0][1] = nombres[otras[0]].replace(/([a-z])([A-Z])/g, "$1 $2");
      return res;
    }).catch(function () { return []; });
  }
  /* Excel a PDF: qué páginas del PDF salieron de cada hoja del libro (el PDF de una planilla trae un marcador por hoja)
     y de qué tamaño quedó la letra en la primera página de cada una (la mediana, en puntos). */
  function hojasCalc(x) {
    var doc;
    return abrirPdf(x).then(function (d) { doc = d; return d.getOutline(); }).then(function (arbol) {
      arbol = arbol || [];
      return Promise.all(arbol.map(function (it) {
        return (typeof it.dest === "string" ? doc.getDestination(it.dest) : Promise.resolve(it.dest)).then(function (dd) { return dd ? doc.getPageIndex(dd[0]) : -1; }).catch(function () { return -1; });
      })).then(function (idx) {
        var hs = arbol.map(function (it, i) { return { nombre: it.title, desde: idx[i] }; }).filter(function (h) { return h.desde >= 0; });
        hs.forEach(function (h, i) { h.hasta = i + 1 < hs.length ? hs[i + 1].desde - 1 : doc.numPages - 1; });
        return Promise.all(hs.map(function (h) {
          return doc.getPage(h.desde + 1).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
            var t = tc.items.filter(function (i) { return i.str && i.str.trim(); }).map(function (i) { return Math.hypot(i.transform[2], i.transform[3]); }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
            h.letra = t.length ? Math.round(t[t.length >> 1] * 2) / 2 : null; return h;
          });
        }));
      });
    });
  }
  /* ---------- Reconocer texto (OCR) ---------- */
  var IDIOMAS_OCR = { "Español": "spa", "Inglés": "eng", "Portugués": "por", "Francés": "fra", "Italiano": "ita", "Alemán": "deu", "Catalán": "cat", "Neerlandés": "nld", "Polaco": "pol", "Rumano": "ron",
    "Ruso": "rus", "Ucraniano": "ukr", "Griego": "ell", "Árabe": "ara", "Hebreo": "heb", "Hindi": "hin", "Chino simplificado": "chi_sim", "Chino tradicional": "chi_tra", "Japonés": "jpn", "Coreano": "kor",
    "Checo": "ces", "Eslovaco": "slk", "Sueco": "swe", "Turco": "tur", "Indonesio": "ind" };   // (08/12) los idiomas de la web que faltaban
  // Escritura que detecta Tesseract → idioma. Con escrituras que no son latinas va también el inglés: casi siempre hay
  // números, siglas o palabras en alfabeto latino mezcladas (una factura en hindi dice "GSTIN", "Total"…).
  var ESCRITURA_OCR = { Han: "chi_sim+eng", Japanese: "jpn+eng", Korean: "kor+eng", Hangul: "kor+eng", Cyrillic: "rus+ukr+eng", Greek: "ell+eng", Arabic: "ara+eng", Hebrew: "heb+eng", Devanagari: "hin+eng" };
  // Palabras muy comunes de cada idioma: con ellas se reconoce el idioma de una página (para "se detecta solo").
  var COMUNES_OCR = {
    spa: "de la que el en y los del se las por un para con no una su al es lo como más pero sus le ya este porque esta entre cuando muy sin sobre también",
    eng: "the of and to in is that for it with as was on be by this are or from at which have not you",
    por: "de que não da do em um para é com uma os no se na por mais as dos como mas ao das também",
    fra: "de la le et les des en un une du est que pour qui dans pas au sur par ne plus avec ce",
    ita: "di che il la per un non è una del in con le si da sono della al gli anche",
    deu: "der die und in den von zu das mit sich des auf für ist im dem nicht ein eine als auch",
    cat: "de la que el i a en les per un és amb del una els no al com més",
    nld: "de het een van en in is dat op te zijn met voor niet aan er ook",
    pol: "i w na z się nie do to że jest o jak po co ale od za",
    ron: "de și în la a cu nu pe că din pentru o un se mai este",
    // (08/12) Con el reconocedor inglés las letras con acento suelen salir sin él: van las dos formas.
    ces: "a je se na že ze to jako ale by pro jsou jak které ktere který ktery podle také take nebo není neni jeho byl také",
    slk: "a je sa na že ze to ako ale by pre sú su aj ktoré ktore ktorý ktory podľa podla alebo nie jeho bol",
    swe: "och i att det som en på pa är ar av för for med till den har de inte om ett han var men",
    tur: "ve bir bu da de için icin ile olarak çok cok daha ne gibi olan ama sonra kadar her şey sey",
    ind: "yang dan di dari ini itu dengan untuk tidak dalam akan pada juga ke ada oleh atau karena saya"
  };
  function idiomaDe(texto) {
    var pal = texto.toLowerCase().split(/[^a-zà-ÿąćęłńóśźżăâîșțčďěňřšťůžľĺŕığş]+/), mejor = "spa", mejorN = -1;
    Object.keys(COMUNES_OCR).forEach(function (l) {
      var c = {}; COMUNES_OCR[l].split(" ").forEach(function (w) { c[w] = 1; });
      var n = 0; pal.forEach(function (w) { if (c[w]) n++; });
      if (n > mejorN) { mejorN = n; mejor = l; }
    });
    return mejor;
  }
  var ocr = null, idiomasListos = {}, corte = 0;
  /* (22/11, traído de Imagomakk) Al instalarse una versión nueva de la web, el proceso del reconocedor que ya estaba abierto
     es el viejo: se descarta en el próximo arranque de un reconocimiento (ocrIniciar), si está libre, y se usa uno nuevo,
     sin tener que recargar la página. El proceso que arma los PDF no lo necesita: se crea uno nuevo en cada tarea. */
  var renovarOcr = false;
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("controllerchange", function () { renovarOcr = true; });
  /* (15/12, Marcelo: Cancelar responde en el acto) Corta de verdad lo que está trabajando: los procesos aparte del
     reconocedor, del dibujo de páginas y de las imágenes se terminan y quedan en null; el próximo uso los vuelve a crear y
     les manda de nuevo lo que necesitan (idiomas, detector de escritura, cada archivo: ese estado vive con ellos). Lo que
     esperaba respuesta de ellos falla con { codigo: "cancelado" } y no sigue en la página. corte sube con cada corte: los
     pasos largos de la página (imagenLimpia, las lecturas de una página floja) lo miran y no empiezan el siguiente. */
  function cortar() {
    corte++;
    var c = { codigo: "cancelado" }, rechazar = function (l) { Object.keys(l).forEach(function (k) { l[k].mal(c); }); };
    if (ocr && ocr.cerrar) { ocr.cerrar(c); ocr = null; }
    if (trDibujo) { try { trDibujo.terminate(); } catch (x) {} trDibujo = null; docIds = new WeakMap(); var d = dibPend; dibPend = {}; rechazar(d); }
    if (trAbrir) { try { trAbrir.terminate(); } catch (x) {} trAbrir = null; var a = abrirPend; abrirPend = {}; rechazar(a); }
  }
  function siCorte(e) { if (e && e.codigo === "cancelado") throw e; }
  function ocrMotor() {
    if (ocr) return Promise.resolve(ocr);
    var F = window.FOLIOMAKK_FUENTES;
    var conWorker = function (w) {
      var n = 0, esp = {};
      w.onmessage = function (e) { var p = esp[e.data.id]; if (!p) return; delete esp[e.data.id]; if (e.data.error) p[1]({ codigo: "ocr", detalle: e.data.error }); else p[0](e.data); };
      return { enviar: function (m, tr) { m.id = ++n; return new Promise(function (ok, mal) { esp[m.id] = [ok, mal]; w.postMessage(m, tr || []); }); },
        libre: function () { return !Object.keys(esp).length; },
        cerrar: function (motivo) { try { w.terminate(); } catch (x) {} var l = esp; esp = {}; Object.keys(l).forEach(function (k) { l[k][1](motivo || { codigo: "cancelado" }); }); } };
    };
    var enPagina = function () {
      if (!window.FMOcrLocal) { if (F) window.FOLIOMAKK_SCRIPT(F.ocrWorker); else return new Promise(function (ok, mal) { var s = document.createElement("script"); s.src = new URL("js/motores/ocr-worker.js", RAIZ).href; s.onload = function () { ok(enPagina()); }; s.onerror = mal; document.head.appendChild(s); }); }
      return { local: true, enviar: function (m) { return window.FMOcrLocal.manejar(m).catch(function (e) { throw { codigo: "ocr", detalle: String(e) }; }); } };
    };
    var nucleo = F ? null : new URL("vendor/tesseract/tesseract-core-simd.wasm.js", RAIZ).href;
    var p = !F ? Promise.resolve().then(function () { try { return conWorker(new Worker(new URL("js/motores/ocr-worker.js", RAIZ).href)); } catch (e) { return enPagina(); } })
      : window.FOLIOMAKK_WORKERS.then(function (si) {
        if (si) { try { return conWorker(new Worker(URL.createObjectURL(new Blob([F.ocrNucleo, "\n", F.ocrWorker], { type: "text/javascript" })))); } catch (e) {} }
        return enPagina();
      });
    return p.then(function (o) { o.nucleo = nucleo; o.nucleoTexto = F && o.local ? F.ocrNucleo : null; ocr = o; renovarOcr = false; return o; });
  }
  /* Trae el reconocedor de un idioma: la primera vez se descarga (con avance) y queda guardado en el navegador. */
  function idiomaOcr(l, avance) {
    if (idiomasListos[l]) return Promise.resolve(idiomasListos[l]);
    var F = window.FOLIOMAKK_FUENTES, gz;
    if (F) {
      if (!F.ocrIdiomas || !F.ocrIdiomas[l]) return Promise.reject({ codigo: "idioma-ocr", idioma: l });
      var b = atob(F.ocrIdiomas[l]); gz = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) gz[i] = b.charCodeAt(i);
      gz = Promise.resolve(gz);
    } else {
      var url = new URL("vendor/tesseract/idiomas/" + l + ".traineddata.gz", RAIZ).href;
      gz = (window.caches ? caches.open("foliomakk-ocr").catch(function () { return null; }) : Promise.resolve(null)).then(function (cache) {
        return (cache ? cache.match(url) : Promise.resolve(null)).then(function (r) {
          if (r) return r.arrayBuffer();
          return fetch(url).then(function (res) {
            if (!res.ok) throw { codigo: "idioma-ocr", idioma: l };
            var total = +res.headers.get("content-length") || 0, leidos = 0, partes = [], lector = res.body.getReader(), ultimoPc = -1;
            var leer = function () { return lector.read().then(function (x) {
              if (x.done) return;
              partes.push(x.value); leidos += x.value.length;
              var pc = total ? Math.round(leidos / total * 100) : 0; if (avance && total && pc !== ultimoPc) { ultimoPc = pc; avance(leidos, total); } return leer(); // (26/11) el texto cambia solo cuando cambia el %
            }); };
            return leer().then(function () {
              var todo = new Uint8Array(leidos), o = 0; partes.forEach(function (p) { todo.set(p, o); o += p.length; });
              if (cache) cache.put(url, new Response(todo.slice(0))).catch(function () {});
              return todo.buffer;
            });
          });
        });
      }).then(function (ab) { return new Uint8Array(ab); });
    }
    // (26/11) Se descomprime con DecompressionStream, que corre fuera de la página: gunzipSync trababa la página medio
    // segundo por idioma. Si el navegador no lo tiene, como antes.
    return gz.then(function (g) {
      var listo = function (d) { idiomasListos[l] = d; return d; };
      if (typeof DecompressionStream === "undefined") return listo(fflate.gunzipSync(g));
      return new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer().then(function (ab) { return listo(new Uint8Array(ab)); }, function () { return listo(fflate.gunzipSync(g)); });
    });
  }
  /* Prepara el reconocedor con esos idiomas ("spa+eng"). avance(texto) informa las descargas. */
  function ocrIniciar(idiomas, avance) {
    if (renovarOcr && ocr && ocr.libre && ocr.libre()) { ocr.cerrar(); ocr = null; renovarOcr = false; }
    // (26/11) Al proceso del reconocedor se le manda cada idioma una sola vez (lo guarda él): copiar 15 MB por cada
    // página trababa la página un cuarto de segundo.
    var lista = idiomas.split("+"), datos = [], cadena = ocrMotor().then(function (o) { motor = o; o.escritos = o.escritos || {}; }), motor = null;
    lista.forEach(function (l, i) {
      cadena = cadena.then(function () {
        if (motor.escritos[l]) return;
        var ya = !!idiomasListos[l];
        return idiomaOcr(l, function (h, t) { if (avance) avance("Descargando el reconocedor de texto (" + (i + 1) + " de " + lista.length + "): " + Math.round(h / t * 100) + " %."); })
          .then(function (d) { datos.push({ idioma: l, bytes: d }); delete idiomasListos[l]; if (!ya && avance) avance(""); }); // se pasa sin copiar (abajo)
      });
    });
    return cadena.then(function () {
      var o = motor;
      return o.enviar({ tipo: "iniciar", idiomas: idiomas, datos: datos, nucleo: o.nucleo, nucleoTexto: o.nucleoTexto }, datos.map(function (d) { return d.bytes.buffer; })).then(function (r) { datos.forEach(function (d) { o.escritos[d.idioma] = 1; }); return r; });
    });
  }
  /* "Se detecta solo": primero la escritura (detector de Tesseract); si es latina, se lee la página con el reconocedor
     inglés y se cuentan palabras comunes de cada idioma. Con cirílico se distingue ruso de ucraniano por sus letras propias. */
  function ocrIdiomaAuto(bytes, ancho, alto, avance) {
    // (26/11) El detector se le pasa al proceso una sola vez y sin copiarlo (lo guarda él).
    return ocrMotor().then(function (o) {
      var datos = o.osdListo ? Promise.resolve(null) : idiomaOcr("osd", function (h, t) { if (avance) avance("Descargando el detector de escritura: " + Math.round(h / t * 100) + " %."); });
      return datos.then(function (d) {
        if (d) delete idiomasListos.osd;
        return o.enviar({ tipo: "iniciar", soloNucleo: true, nucleo: o.nucleo, nucleoTexto: o.nucleoTexto }).then(function () {
          var img = bytes.slice(0); return o.enviar({ tipo: "escritura", imagen: img, datos: d }, d ? [d.buffer, img.buffer] : [img.buffer]);
        }).then(function (r) {
          o.osdListo = true;
          // (15/12) La trama de una foto de pantalla engaña al detector (la tabla de Marcelo salió leída como japonés y
          // chino). Se mira también la imagen suavizada y manda la respuesta más segura.
          return imagenLimpia(bytes, ancho / 1000).then(function (b) {
            return o.enviar({ tipo: "escritura", imagen: b, datos: null }, [b.buffer]);
          }).then(function (r2) { return r2 && r2.confianza > (r.confianza || 0) ? r2 : r; }, function () { return r; });
        });
      });
    }).then(function (r) {
      var l = ESCRITURA_OCR[r.escritura];
      if (l) return l;
      // Latina, o el detector no pudo decidir (le pasa con poco texto o con árabe, que tiene pocas letras sueltas):
      // se lee con el reconocedor inglés. Si lo entiende, se eligen idioma por palabras comunes; si no, no se adivina.
      return ocrIniciar("eng", avance).then(function () { return ocrReconocer(bytes.slice(0), ancho, alto); }).then(function (o) {
        var ps = o.palabras.filter(function (p) { return /[A-Za-zÀ-ÿ]{2,}/.test(p.t); }), conf = ps.length ? ps.reduce(function (s, p) { return s + p.conf; }, 0) / ps.length : 0;
        if (r.escritura !== "Latin" && (ps.length < 3 || conf < 60)) throw { codigo: "idioma-desconocido" };
        return idiomaDe(o.texto);
      });
    });
  }
  /* Rotar PDF, "Páginas acostadas o al revés: que se marquen solas" (20/11). Devuelve cuánto hay que girar la página
     (0, 90, 180 o 270, a la derecha) para que se lea derecha, o null si no se puede saber. Con texto: hacia dónde corre
     el texto tal como se ve. Sin texto (escaneos, fotos): el detector de orientación de Tesseract. */
  function orientacion(x, numPagina, avance) {
    var porTexto = x.tipo === "pdf" ? abrirPdf(x).then(function (doc) { return doc.getPage(numPagina + 1); }).then(function (pag) {
      var vp = pag.getViewport({ scale: 1, rotation: pag.rotate || 0 });
      return pag.getTextContent().then(function (tc) {
        var peso = [0, 0, 0, 0], total = 0;
        tc.items.forEach(function (it) {
          var n = (it.str || "").replace(/\s/g, "").length; if (!n || !it.transform) return;
          var m = pdfjsLib.Util.transform(vp.transform, it.transform), a = Math.atan2(m[1], m[0]) * 180 / Math.PI;
          peso[((Math.round(a / 90) % 4) + 4) % 4] += n; total += n;
        });
        if (total < 30) return undefined; // casi sin texto: se mira la imagen
        var mejor = peso.indexOf(Math.max.apply(null, peso));
        return peso[mejor] / total >= 0.6 ? (360 - mejor * 90) % 360 : null;
      });
    }) : Promise.resolve(undefined);
    return porTexto.then(function (g) {
      if (g !== undefined) return g;
      // (27/11) Una hoja apaisada se dibuja con la misma escala que una vertical (1000 px de lado corto): a 1000 px de ancho
      // la letra quedaba tan chica que el detector no se animaba (confianza 0,4 contra 8 a esta escala, escaneo de prueba).
      var lienzo = x.tipo === "pdf" ? dibujar(x, numPagina, 1000, 0).then(function (c) { return c.width > c.height * 1.05 ? dibujar(x, numPagina, Math.round(1000 * c.width / c.height), 0) : c; }) : (window.createImageBitmap ? createImageBitmap(x.file) : Promise.reject()).then(function (b) {
        var e = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement("canvas");
        c.width = Math.round(b.width * e); c.height = Math.round(b.height * e); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); return c;
      });
      return lienzo.then(function (c) { return new Promise(function (ok) { c.toBlob(ok, "image/png"); }); }).then(function (bl) { return bl.arrayBuffer(); }).then(function (buf) {
        return idiomaOcr("osd", function (h, t) { if (avance) avance(h, t); }).then(function (datos) {
          return ocrMotor().then(function (o) { return o.enviar({ tipo: "iniciar", soloNucleo: true, nucleo: o.nucleo, nucleoTexto: o.nucleoTexto }).then(function () { return o.enviar({ tipo: "escritura", imagen: new Uint8Array(buf), datos: datos }); }); });
        });
      }).then(function (r) {
        if (r.orientacion < 0 || r.confOrientacion < ORIENTACION_MIN) return null;
        return GIRO_OSD[r.orientacion];
      });
    }).catch(function () { return null; });
  }
  var ORIENTACION_MIN = 2, GIRO_OSD = [0, 270, 180, 90]; // medido con escaneos girados 0, 90, 180 y 270 (pruebas/rotar)
  /* Reconoce una imagen (PNG/JPG en bytes): palabras en fracciones de la imagen y el texto. */
  /* (15/12, Marcelo: una foto de la pantalla salió en Excel como basura) Una foto de un monitor trae una trama fina
     (muaré) que el reconocedor lee como miles de rayitas y signos, y las líneas de una tabla le cortan los números. Si la
     lectura sale floja (confianza media < 70), se vuelve a leer la imagen limpia (imagenLimpia), con suavizado y sin él,
     y queda la lectura con más palabras seguras. Una página que ya se lee bien no se toca. Las posiciones no cambian. */
  function calidadOcr(o) {
    var n = 0, suma = 0, seguras = 0;
    o.palabras.forEach(function (w) {
      var t = w.t.replace(/[^0-9A-Za-zÀ-ɏͰ-ϿЀ-ӿ֐-׿؀-ۿऀ-ॿ぀-ヿ㐀-鿿가-힯]/g, ""); if (!t.length) return;
      n += t.length; suma += w.conf * t.length; if (w.conf >= 60 && t.length >= 2) seguras += t.length;
    });
    return { media: n ? suma / n : 0, seguras: seguras };
  }
  /* La imagen "limpia" para leer de nuevo: suavizada (borra la trama), pasada a blanco y negro con un umbral que se
     adapta a la zona (la foto tiene luz despareja) y sin las líneas largas de las tablas (el reconocedor las lee como
     "|" y "]" y corta los números). Medido con la foto de la tabla de SOL de Marcelo, con el mismo motor: confianza
     media 23 → 85, y las 30 cifras de la tabla legibles. sigma 0 = sin suavizar (una tabla escaneada nítida). */
  function imagenLimpia(bytes, sigma) {
    var g0 = corte;
    return createImageBitmap(new Blob([bytes])).then(function (bm) {
      if (g0 !== corte) { if (bm.close) bm.close(); throw { codigo: "cancelado" }; } // (15/12) Cancelar: no se empieza el cálculo largo
      var W = bm.width, H = bm.height, c = document.createElement("canvas"); c.width = W; c.height = H;
      var ctx = c.getContext("2d", { willReadFrequently: true }); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
      if (sigma > 0) ctx.filter = "blur(" + sigma.toFixed(2) + "px)";
      ctx.drawImage(bm, 0, 0); if (bm.close) bm.close(); ctx.filter = "none";
      var id = ctx.getImageData(0, 0, W, H), d = id.data, n = W * H, k, x, y, neg = new Uint8Array(n);
      /* Texto de cualquier color sobre fondo de cualquier color (15/12). El brillo del fondo de cada zona (una grilla de
         bloques de 4x4) decide qué se busca: sobre fondo claro (brillo >= 100) el texto es lo más oscuro y se compara el
         canal verde (el texto oscuro sobre verde, amarillo o celeste conserva el contraste que el gris perdía, y el
         verde casi no se ensucia con las franjas de color de una foto de pantalla); sobre fondo oscuro el texto es lo más
         claro y se compara el mínimo de los tres canales (blanco sobre azul o rojo). En los dos casos, "es texto" es
         estar por debajo (o por encima) de la media de un cuadrado de W/20 de lado, medida con la imagen integral. */
      var f = 4, bw = Math.ceil(W / f), bh = Math.ceil(H / f), nb = bw * bh, rb = Math.max(2, Math.round(Math.max(8, Math.round(W / 40)) / f));
      var sY = new Float32Array(nb), cnt = new Float32Array(nb);
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var p = 4 * (y * W + x), bi = (y >> 2) * bw + (x >> 2);
        sY[bi] += (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; cnt[bi]++;
      }
      for (k = 0; k < nb; k++) sY[k] /= cnt[k];
      var IB = new Float64Array((bw + 1) * (bh + 1)), claro = new Uint8Array(nb), yy, xx;
      for (yy = 0; yy < bh; yy++) { var fb = 0; for (xx = 0; xx < bw; xx++) { fb += sY[yy * bw + xx]; IB[(yy + 1) * (bw + 1) + xx + 1] = IB[yy * (bw + 1) + xx + 1] + fb; } }
      for (yy = 0; yy < bh; yy++) {
        var by0 = Math.max(0, yy - rb), by1 = Math.min(bh, yy + rb + 1);
        for (xx = 0; xx < bw; xx++) {
          var bx0 = Math.max(0, xx - rb), bx1 = Math.min(bw, xx + rb + 1);
          claro[yy * bw + xx] = (IB[by1 * (bw + 1) + bx1] - IB[by0 * (bw + 1) + bx1] - IB[by1 * (bw + 1) + bx0] + IB[by0 * (bw + 1) + bx0]) / ((bx1 - bx0) * (by1 - by0)) >= 100 ? 1 : 0;
        }
      }
      sY = cnt = IB = null;
      var r = Math.max(8, Math.round(W / 40)), I = new Float64Array((W + 1) * (H + 1)), pasada;
      for (pasada = 0; pasada < 2; pasada++) { // 0: fondo claro (texto oscuro, canal verde), 1: fondo oscuro (texto claro, mínimo)
        for (y = 0; y < H; y++) { var fila = 0; for (x = 0; x < W; x++) { var q = 4 * (y * W + x); fila += pasada ? Math.min(d[q], d[q + 1], d[q + 2]) : d[q + 1]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + fila; } }
        for (y = 0; y < H; y++) {
          var y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
          for (x = 0; x < W; x++) {
            var cl = claro[(y >> 2) * bw + (x >> 2)]; if (cl === pasada) continue; // esa zona la resuelve la otra pasada
            var x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), q2 = 4 * (y * W + x);
            var media = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
            neg[y * W + x] = pasada ? (Math.min(d[q2], d[q2 + 1], d[q2 + 2]) > media + 10 ? 1 : 0) : (d[q2 + 1] < media - 10 ? 1 : 0);
          }
        }
      }
      I = null; claro = null;
      // Líneas: tramos oscuros seguidos de al menos W/30, horizontales o verticales; se borran con 2 px de margen.
      var L = Math.max(20, Math.round(W / 30)), linea = new Uint8Array(n), a;
      for (y = 0; y < H; y++) for (x = 0; x < W; ) { if (!neg[y * W + x]) { x++; continue; } a = x; while (x < W && neg[y * W + x]) x++; if (x - a >= L) for (var q = a; q < x; q++) linea[y * W + q] = 1; }
      for (x = 0; x < W; x++) for (y = 0; y < H; ) { if (!neg[y * W + x]) { y++; continue; } a = y; while (y < H && neg[y * W + x]) y++; if (y - a >= L) for (var q2 = a; q2 < y; q2++) linea[q2 * W + x] = 1; }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var v = neg[y * W + x];
        if (v) for (var dy = -2; dy <= 2 && v; dy++) { var yy = y + dy; if (yy < 0 || yy >= H) continue; for (var dx = -2; dx <= 2; dx++) { var xx = x + dx; if (xx >= 0 && xx < W && linea[yy * W + xx]) { v = 0; break; } } }
        var t = v ? 0 : 255; d[4 * (y * W + x)] = d[4 * (y * W + x) + 1] = d[4 * (y * W + x) + 2] = t; d[4 * (y * W + x) + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);
      return new Promise(function (ok) { c.toBlob(ok, "image/png"); });
    }).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return new Uint8Array(ab); });
  }
  function ocrReconocer(bytes, ancho, alto) {
    var g0 = corte;
    return ocrReconocerUna(bytes, ancho, alto).then(function (o) {
      var mejor = o, cal = calidadOcr(o);
      if (cal.media >= 70) return o;
      var pasos = [ancho / 1000, 0], cad = Promise.resolve(); // con suavizado (foto de pantalla) y sin (tabla escaneada nítida)
      pasos.forEach(function (sg) {
        cad = cad.then(function () {
          if (cal.media >= 70) return;
          if (g0 !== corte) throw { codigo: "cancelado" };
          return imagenLimpia(bytes, sg).then(function (b) { return ocrReconocerUna(b, ancho, alto); }).then(function (o2) {
            var c2 = calidadOcr(o2); if (c2.seguras > cal.seguras) { mejor = o2; cal = c2; }
          }, function (e) { siCorte(e); });
        });
      });
      return cad.then(function () { if (g0 !== corte) throw { codigo: "cancelado" }; return mejor; });
    });
  }
  function ocrReconocerUna(bytes, ancho, alto) {
    return ocrMotor().then(function (o) { return o.enviar({ tipo: "reconocer", imagen: bytes }); }).then(function (r) {
      var palabras = [];
      (r.tsv || "").split("\n").forEach(function (fila) {
        var c = fila.split("\t"); if (c.length < 12 || c[0] !== "5") return;
        var t = c.slice(11).join("\t").trim(); if (!t || +c[10] < 0) return;
        palabras.push({ t: t, x: +c[6] / ancho, y: +c[7] / alto, w: +c[8] / ancho, h: +c[9] / alto, conf: +c[10], renglon: c[2] + "." + c[3] + "." + c[4] });
      });
      // Dónde hay espacio lo decide el texto que arma Tesseract, no la distancia entre recuadros: en coreano, chino o
      // japonés el reconocedor corta por sílaba o por carácter, pero el texto sabe cuáles van pegados.
      var tx = r.texto || "", pos = 0;
      palabras.forEach(function (w) { var i = tx.indexOf(w.t, pos); if (i < 0) return; w.pegado = pos > 0 && i === pos; pos = i + w.t.length; });
      return { palabras: palabras, texto: sinCortesFalsos(tx.replace(/\n{3,}/g, "\n\n").trim(), palabras) };
    });
  }
  /* (27/11) Tesseract parte en "párrafos" renglones que en la hoja van seguidos, y el texto salía con renglones en blanco
     donde no los hay (PDF a texto de un escaneo). El renglón en blanco queda solo si en la hoja hay de verdad más espacio
     que entre dos renglones seguidos. Si los renglones del texto no coinciden con los reconocidos, queda como venía. */
  function sinCortesFalsos(tx, palabras) {
    var rs = [], por = {};
    palabras.forEach(function (w) { var r = por[w.renglon]; if (!r) { r = por[w.renglon] = { y0: w.y, y1: w.y + w.h }; rs.push(r); } r.y0 = Math.min(r.y0, w.y); r.y1 = Math.max(r.y1, w.y + w.h); });
    var lineas = tx.split("\n"), llenas = lineas.filter(function (l) { return l.trim(); });
    if (rs.length < 3 || llenas.length !== rs.length) return tx;
    var pasos = rs.slice(1).map(function (r, k) { return r.y0 - rs[k].y0; }).filter(function (d) { return d > 0; }).sort(function (a, b) { return a - b; });
    if (!pasos.length) return tx;
    var paso = pasos[Math.floor(pasos.length / 2)], out = [], k = -1, blanco = false;
    lineas.forEach(function (l) {
      if (!l.trim()) { blanco = true; return; }
      k++;
      if (k > 0 && blanco) out.push(rs[k].y0 - rs[k - 1].y0 > paso * 1.5 || rs[k].y0 < rs[k - 1].y0 ? "" : null);
      out.push(l); blanco = false;
    });
    return out.filter(function (x) { return x !== null; }).join("\n");
  }
  window.FMMotor = { cortar: cortar, enderezarParaOcr: enderezarParaOcr, girar90: girar90, inclinacionImagen: inclinacionImagen, _aImagenAfuera: aImagenAfuera, _aImagenEnPagina: aImagenEnPagina, girarImagen: girarImagen, recortarFoto: recortarFoto, bitmap: bitmap, formatoRaro: formatoRaro, abrirImagenRara: abrirImagenRara, ocrIdiomaAuto: ocrIdiomaAuto, estructura: estructura, officeAPdf: officeAPdf, officeA: officeA, officePrepararLetras: officePrepararLetras, letrasReemplazadas: letrasReemplazadas, csvAXlsx: csvAXlsx, hojasCalc: hojasCalc, officeDisponible: officeDisponible, ocrIniciar: ocrIniciar, ocrReconocer: ocrReconocer, idiomaDe: idiomaDe, IDIOMAS_OCR: IDIOMAS_OCR, renglones: renglones, palabras: palabras, radiografia: radiografia, inclinacion: inclinacion, imagenesPagina: imagenesPagina, textoPagina: textoPagina, anotaciones: anotaciones, aImagen: aImagen, marcadores: marcadores, titulos: titulos, adjuntos: adjuntos, contenido: contenido, medidas: medidasPagina, preparar: preparar, campos: campos, pdfjsListo: pdfjsListo, proteccion: proteccion, permisos: permisos, impresion: impresion, PERMISO: function () { return window.pdfjsLib.PermissionFlag; }, contarPaginas: contarPaginas, firmaDigital: firmaDigital, tieneCampos: tieneCampos, dibujar: dibujar, capas: capasPdf, textoComoDibujo: textoComoDibujo, enBlanco: enBlanco, orientacion: orientacion, ejecutar: ejecutar };
})();
