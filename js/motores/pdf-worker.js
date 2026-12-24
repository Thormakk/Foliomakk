/* Foliomakk — motor de PDF (corre en un Web Worker, fuera de la página: no la traba y se puede cancelar al instante).
   Recibe los archivos ya cargados y un plan de "salidas" armado por la herramienta; arma cada PDF con pdf-lib.
   Todo ocurre en la memoria de este equipo: no hay red. */
/* global PDFLib, fflate, importScripts */
if (typeof PDFLib === "undefined") importScripts("../../vendor/pdf-lib.min.js", "../../vendor/fflate.min.js");

var fuentes = []; // [{tipo:"pdf"|"img", doc?, bytes?, mime?, ancho?, alto?}]

function avance(hecho, total, texto) { self.postMessage({ tipo: "avance", hecho: hecho, total: total, texto: texto || "" }); }

/* Permisos del PDF (bits de /P, ISO 32000): qué deja hacer sin la contraseña del dueño. */
function permisosDe(bytes) {
  return PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }).then(function (d) {
    var e = d.context.trailerInfo.Encrypt && d.context.lookup(d.context.trailerInfo.Encrypt);
    if (!e) return null;
    var p = e.get(PDFLib.PDFName.of("P")); p = p ? p.asNumber() : -1;
    return { printing: !!(p & 4) ? ((p & 2048) ? "highResolution" : "lowResolution") : false, modifying: !!(p & 8), copying: !!(p & 16),
      annotating: !!(p & 32), fillingForms: !!(p & 256), contentAccessibility: !!(p & 512), documentAssembly: !!(p & 1024) };
  });
}

/* (29/11) Reparar: si se perdió el árbol de páginas (el archivo quedó cortado, o la lista de páginas está rota) pero las
   páginas siguen en el archivo, se arma un árbol nuevo con ellas, en el orden en que aparecen, y un catálogo nuevo. */
async function rearmarPaginas(doc) {
  try {
    var ctx = doc.context, N = PDFLib.PDFName, pags = [];
    ctx.enumerateIndirectObjects().forEach(function (par) { var o = par[1]; if (o instanceof PDFLib.PDFDict && String(o.get(N.of("Type"))) === "/Page") pags.push(par); });
    if (!pags.length) return null;
    pags.sort(function (x, y) { return x[0].objectNumber - y[0].objectNumber; });
    var arbol = ctx.obj({ Type: "Pages", Kids: pags.map(function (x) { return x[0]; }), Count: pags.length }), ref = ctx.register(arbol);
    pags.forEach(function (x) {
      var d = x[1], viejo = d.lookup(N.of("Parent"));
      // Lo que la página heredaba de su padre (tamaño, recursos), si el padre todavía se puede leer.
      ["MediaBox", "Resources", "CropBox", "Rotate"].forEach(function (k) { if (!d.get(N.of(k)) && viejo && viejo.get && viejo.get(N.of(k))) d.set(N.of(k), viejo.get(N.of(k))); });
      if (!d.get(N.of("MediaBox"))) d.set(N.of("MediaBox"), ctx.obj([0, 0, 595, 842]));
      d.set(N.of("Parent"), ref);
    });
    ctx.trailerInfo.Root = ctx.register(ctx.obj({ Type: "Catalog", Pages: ref }));
    ctx.trailerInfo.Encrypt = undefined;
    var bytes = await PDFLib.PDFWriter.forContext(ctx, 50).serializeToBuffer();
    return await PDFLib.PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: false, ignoreEncryption: true });
  } catch (e) { return null; }
}
async function cargar(archivos) {
  fuentes = [];
  for (var i = 0; i < archivos.length; i++) {
    var a = archivos[i];
    if (a.tipo === "pdf") {
      var doc, original = a.bytes.slice(0);
      if (a.tolerante) { // Reparar: se lee lo que se pueda; si no se puede, la página reconstruye desde pdf.js
        var bt = new Uint8Array(a.bytes), ini = 0;
        // (29/11) Basura antes de "%PDF-": pdf-lib no lo abría ("No PDF header found").
        for (var q = 0; q + 5 <= bt.length && q < 4096; q++) if (bt[q] === 37 && bt[q + 1] === 80 && bt[q + 2] === 68 && bt[q + 3] === 70 && bt[q + 4] === 45) { ini = q; break; }
        // (29/11) Archivo cortado (sin "%%EOF" al final): se lee hasta el último objeto completo. Con el objeto a medias,
        // pdf-lib se quedaba buscando su final para siempre (un PDF de fotos cortado colgaba "Procesando…").
        var buscarAtras = function (u, txt, desde, hasta) { for (var i = desde; i >= hasta; i--) { var k = 0; while (k < txt.length && u[i + k] === txt.charCodeAt(k)) k++; if (k === txt.length) return i; } return -1; };
        if (buscarAtras(bt, "%%EOF", bt.length - 5, Math.max(0, bt.length - 1024)) < 0) { var fin = buscarAtras(bt, "endobj", bt.length - 6, ini); if (fin > ini) bt = bt.slice(0, fin + 6); }
        var conCab = ini ? bt.slice(ini) : bt;
        if (!ini && !(bt[0] === 37 && bt[1] === 80 && bt[2] === 68 && bt[3] === 70)) { conCab = new Uint8Array(bt.length + 9); conCab.set([37, 80, 68, 70, 45, 49, 46, 55, 10]); conCab.set(bt, 9); } // sin "%PDF-": se le pone
        try { doc = await PDFLib.PDFDocument.load(conCab, { updateMetadata: false, throwOnInvalidObject: false, ignoreEncryption: true }); } catch (e) { doc = null; }
        var np = 0;
        if (doc) { try { np = doc.getPageCount(); } catch (e) { doc = await rearmarPaginas(doc); np = doc ? doc.getPageCount() : 0; } }
        fuentes.push({ tipo: "pdf", doc: doc, paginas: np, original: original, roto: !doc }); continue;
      }
      try { doc = await PDFLib.PDFDocument.load(a.bytes, a.clave != null ? { password: a.clave, updateMetadata: false } : { updateMetadata: false }); }
      catch (e) {
        var msj = String(e && e.message);
        if (/incorrect/i.test(msj)) throw { codigo: "clave-mal", archivo: a.nombre, indice: i };
        if (/encrypt/i.test(msj)) {
          // Algunos PDF solo tienen restricciones: se abren con la contraseña vacía.
          try { doc = await PDFLib.PDFDocument.load(original.slice(0), { password: "", updateMetadata: false }); }
          catch (e2) { throw { codigo: "contrasena", archivo: a.nombre, indice: i }; }
        } else throw { codigo: "danado", archivo: a.nombre, detalle: msj };
      }
      fuentes.push({ tipo: "pdf", doc: doc, paginas: doc.getPageCount(), original: original, clave: a.clave });
    } else {
      fuentes.push({ tipo: "img", bytes: a.bytes, mime: a.mime, ancho: a.ancho, alto: a.alto, escala: a.escala || 0.75, paginas: 1 });
    }
  }
  return fuentes.map(function (f) { return f.paginas; });
}

/* ---------- Texto en cualquier alfabeto (20/11/2026) ----------
   Las letras estándar de PDF (Helvetica, Times, Courier) solo tienen el latín básico de Europa occidental: un número,
   un encabezado o una marca de agua en ruso, japonés o árabe fallaba. Ese texto se arma ahora con HarfBuzz (el que usan
   los navegadores para unir y ordenar las letras del árabe, el hindi o el tailandés) y las letras Noto
   (vendor/letras-texto/texto.json dice cuál dibuja cada carácter), y se dibuja como contorno. Lo que entra en las letras
   estándar sigue saliendo como texto común, igual que antes. */
var WIN_ANSI = (function () {
  var s = new Set(), d = new TextDecoder("windows-1252");
  for (var i = 0x20; i <= 0xff; i++) { var c = d.decode(new Uint8Array([i])); if (!/[\u007f-\u009f]/.test(c)) s.add(c); }
  return s;
})();
function esEstandar(t) { for (var ch of String(t)) if (!WIN_ANSI.has(ch)) return false; return true; }
var VENDOR = (function () { try { var u = new URL("../../vendor/", self.location.href); return /^https?:/.test(u.href) ? u.href : null; } catch (e) { return null; } })();
var hbP = null, tablaTextoP = null, caras = {};
function harfbuzz() { if (!hbP) { hbP = import(VENDOR + "harfbuzz/index.mjs"); hbP.catch(function () { hbP = null; }); } return hbP; }
function tablaTexto() { if (!tablaTextoP) { tablaTextoP = fetch(VENDOR + "letras-texto/texto.json").then(function (r) { if (!r.ok) throw new Error("texto.json"); return r.json(); }); tablaTextoP.catch(function () { tablaTextoP = null; }); } return tablaTextoP; }
// Los archivos se guardan con la misma dirección que usa el conversor de Office, así se bajan una sola vez.
async function bytesLetra(dir, a) {
  var url = new URL("letras-texto/" + dir + a[0] + "?t=" + a[1], VENDOR).href, cache = null;
  try { cache = await caches.open("foliomakk-letras"); var r = await cache.match(url); if (r) return await r.arrayBuffer(); } catch (e) {}
  var res = await fetch(url); if (!res.ok) throw new Error("letra"); var b = await res.arrayBuffer();
  if (cache) cache.put(url, new Response(b.slice(0))).catch(function () {});
  return b;
}
async function caraHb(dir, a, indice) {
  var k = dir + a[0] + ":" + (indice || 0);
  if (!caras[k]) caras[k] = Promise.all([harfbuzz(), bytesLetra(dir, a)]).then(function (r) {
    var hb = r[0], face = new hb.Face(new hb.Blob(r[1]), indice || 0); return { hb: hb, face: face, font: new hb.Font(face), upem: face.upem };
  });
  return caras[k];
}
var RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]|\ud802[\udc00-\udfff]|\ud83a/;
function cjkCara(t) { return /[぀-ヿ]/.test(t) ? 0 : /[가-힯ᄀ-ᇿ㄰-㆏]/.test(t) ? 1 : 2; }
/* Arma el texto: corridas de una misma letra, en orden visual, con los glifos y sus avances (unidades de la letra). */
async function armarTexto(texto, familia, negrita) {
  var tabla = await tablaTexto(), r = tabla.rangos, w = negrita ? 1 : 0, cps = Array.from(String(texto));
  var letraDe = function (ch) {
    var c = ch.codePointAt(0), lo = 0, hi = r.length - 1;
    while (lo <= hi) { var m = (lo + hi) >> 1; if (c < r[m][0]) hi = m - 1; else if (c > r[m][1]) lo = m + 1; else return r[m][2]; }
    return 0;
  };
  var cara = function (i) {
    var f = tabla.fuentes[i], arch = f.archivos[w] || f.archivos[0];
    if (i === 0 && tabla.familias[familia]) arch = tabla.familias[familia][w];
    return caraHb(f.dir, arch, /CJK/.test(f.id) ? cjkCara(texto) : 0);
  };
  // Signos, números y espacios (comunes a todos los alfabetos) van con la letra de lo que los rodea si esa letra los
  // tiene; si no, con la de base. Los números, además, van siempre de izquierda a derecha, también dentro del árabe.
  var neutro = function (ch) { return ch.codePointAt(0) < 0x370 && !/[A-Za-zÀ-ɏ]/.test(ch); };
  var asig = cps.map(function (ch) { return neutro(ch) ? null : letraDe(ch); }), hfs = {};
  var usadas = [0].concat(asig.filter(function (x) { return x != null; }));
  for (var u = 0; u < usadas.length; u++) if (!hfs[usadas[u]]) hfs[usadas[u]] = await cara(usadas[u]);
  var ant = null;
  for (var q = 0; q < cps.length; q++) {
    if (asig[q] != null) { ant = asig[q]; continue; }
    var sig = null; for (var q2 = q + 1; q2 < cps.length && sig == null; q2++) sig = asig[q2];
    // Entre dos alfabetos distintos (un punto entre japonés y ruso) va con la letra de base, para que se vea parejo.
    var cp = cps[q].codePointAt(0), tiene = function (i) { return !!hfs[i].font.nominalGlyph(cp); };
    if (ant != null && (sig == null || sig === ant) && tiene(ant)) asig[q] = ant;
    else if (tiene(0)) asig[q] = 0;
    else asig[q] = ant != null ? ant : sig != null ? sig : 0;
  }
  var corr = [];
  cps.forEach(function (ch, q) {
    var i = asig[q], num = /[0-9]/.test(ch), ult = corr[corr.length - 1];
    if (ult && ult.i === i && ult.num === num) { ult.t += ch; return; }
    corr.push({ i: i, t: ch, num: num });
  });
  for (var k = 0; k < corr.length; k++) {
    var c = corr[k], hf = hfs[c.i], hb = hf.hb, buf = new hb.Buffer();
    buf.addText(c.t); buf.guessSegmentProperties(); if (c.num) buf.setDirection(hb.Direction.LTR); hb.shape(hf.font, buf);
    var inf = buf.getGlyphInfos(), pos = buf.getGlyphPositions(), ancho = 0;
    c.glifos = inf.map(function (g, j) { var p = pos[j], o = { d: hf.font.glyphToPath(g.codepoint), x: ancho + p.xOffset, y: p.yOffset }; ancho += p.xAdvance; return o; });
    c.ancho = ancho; c.upem = hf.upem; c.rtl = !c.num && RTL.test(c.t);
    if (buf.destroy) buf.destroy();
  }
  // Orden visual entre corridas (bidi simple, de dos niveles): el texto que empieza en árabe o hebreo va de derecha a izquierda.
  var base = corr.length && corr.find(function (x) { return /\p{L}/u.test(x.t); }), rtlBase = !!(base && base.rtl), orden = [];
  if (!rtlBase) { var pila = []; corr.forEach(function (x) { if (x.rtl) pila.push(x); else { orden = orden.concat(pila.reverse(), [x]); pila = []; } }); orden = orden.concat(pila.reverse()); }
  else { var grupo = []; corr.slice().reverse().forEach(function (x) { if (!x.rtl) grupo.unshift(x); else { orden = orden.concat(grupo, [x]); grupo = []; } }); orden = orden.concat(grupo); }
  return orden;
}
/* Texto listo para medir y dibujar, en la letra estándar o en la Noto que haga falta.
   dibujar(pag, x, y, { tam, angulo (grados, antihorario), color [r,g,b], opacidad }) pone la línea de base en (x, y). */
var estandarCache = new WeakMap();
async function textoPdf(doc, texto, familia, negrita) {
  familia = FUENTE_ED[familia] ? familia : "Helvetica";
  if (esEstandar(texto) || !VENDOR) {
    var mapa = estandarCache.get(doc); if (!mapa) estandarCache.set(doc, mapa = {});
    var k = familia + (negrita ? "b" : ""); if (!mapa[k]) mapa[k] = await doc.embedFont(PDFLib.StandardFonts[FUENTE_ED[familia][negrita ? 1 : 0]]);
    var fu = mapa[k], t = esEstandar(texto) ? texto : textoApto(fu, texto);
    return { ancho: function (tam) { return fu.widthOfTextAtSize(t, tam); },
      dibujar: function (pag, x, y, o) { pag.drawText(t, { x: x, y: y, size: o.tam, font: fu, rotate: PDFLib.degrees(o.angulo || 0), color: PDFLib.rgb(o.color[0], o.color[1], o.color[2]), opacity: o.opacidad == null ? 1 : o.opacidad }); } };
  }
  var corr = await armarTexto(texto, familia, negrita);
  var anchoEm = function (tam) { return corr.reduce(function (s, c) { return s + c.ancho * tam / c.upem; }, 0); };
  return { ancho: anchoEm,
    dibujar: function (pag, x, y, o) {
      var a = (o.angulo || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), avance = 0;
      corr.forEach(function (c) {
        var d = c.glifos.map(function (g) { return svgDesplazado(g.d, g.x, g.y); }).join(" ");
        if (d.trim()) pag.drawSvgPath(d, { x: x + cs * avance, y: y + sn * avance, scale: o.tam / c.upem, rotate: PDFLib.degrees(o.angulo || 0), color: PDFLib.rgb(o.color[0], o.color[1], o.color[2]), opacity: o.opacidad == null ? 1 : o.opacidad, borderWidth: 0 });
        avance += c.ancho * o.tam / c.upem;
      });
      // El contorno no se puede buscar ni copiar: encima va el mismo texto, invisible (como la capa de Reconocer texto).
      // En orden visual, como guardan el texto los PDF: lo de derecha a izquierda va al revés.
      var t = corr.map(function (c) { return c.rtl ? Array.from(c.t).reverse().join("") : c.t; }).join("") + " ", sq = 100 * avance / Math.max(1, t.length * 0.5 * o.tam), clave = pag.node.newFontDictionary("GlyphLessFont", letraSinDibujo(doc));
      pag.pushOperators(PDFLib.pushGraphicsState(), PDFLib.beginText(), PDFLib.setTextRenderingMode(PDFLib.TextRenderingMode.Invisible), PDFLib.setFontAndSize(clave, o.tam),
        PDFLib.setCharacterSqueeze(Math.max(5, Math.min(1000, sq))), PDFLib.setTextMatrix(cs, sn, -sn, cs, x, y), PDFLib.showText(PDFLib.PDFHexString.of(hexUtf16(t))),
        PDFLib.endText(), PDFLib.popGraphicsState());
    } };
}
// Contorno de un glifo (y hacia arriba, unidades de la letra) movido a (dx, dy) y con la y invertida, como lo espera drawSvgPath.
function svgDesplazado(d, dx, dy) {
  if (!d) return "";
  var t = d.match(/[MLQCZ]|-?[\d.]+(?:e-?\d+)?/g) || [], out = [], cmd = "", k = 0;
  for (var i = 0; i < t.length; i++) {
    if (/[MLQCZ]/.test(t[i])) { cmd = t[i]; k = 0; out.push(cmd); continue; }
    var v = +t[i]; out.push(k % 2 === 0 ? (v + dx) : -(v + dy)); k++;
  }
  return out.join(" ");
}

/* Texto sobre una página, ubicado como se VE (tiene en cuenta el giro propio de la página).
   t = { texto, h: "izq"|"centro"|"der", v: "arriba"|"abajo", margen (pt), tam (pt), color: [r,g,b] (0-1) } */
var fuenteCache = new WeakMap();
async function fuenteDe(doc) {
  if (!fuenteCache.has(doc)) fuenteCache.set(doc, await doc.embedFont(PDFLib.StandardFonts.Helvetica));
  return fuenteCache.get(doc);
}
async function textoEnPagina(doc, pag, t) {
  var caja = pag.getCropBox(), w = caja.width, h = caja.height, x0 = caja.x, y0 = caja.y;
  var r = ((pag.getRotation().angle % 360) + 360) % 360;
  var vw = r % 180 ? h : w, vh = r % 180 ? w : h;
  var tx = await textoPdf(doc, t.texto, t.familia, t.negrita);
  var tw = tx.ancho(t.tam), alto = t.tam * 0.718; // alto de las mayúsculas de Helvetica
  var vx = t.h === "izq" ? t.margen : t.h === "der" ? vw - t.margen - tw : (vw - tw) / 2;
  var vy = t.v === "arriba" ? vh - t.margen - alto : t.margen;
  var x, y;
  if (r === 0) { x = vx; y = vy; }
  else if (r === 90) { x = w - vy; y = vx; }
  else if (r === 180) { x = w - vx; y = h - vy; }
  else { x = vy; y = h - vx; }
  tx.dibujar(pag, x0 + x, y0 + y, { tam: t.tam, angulo: r, color: t.color, opacidad: t.opacidad });
}

/* Marca de agua: texto o imagen, al centro, en diagonal, repetida o en una esquina; ubicada como se ve la hoja.
   m = { modo, texto?, tam, color, opacidad, imagen? ({ bytes, mime, ancho, alto }), escala (ancho de la imagen / ancho de la hoja) } */
function aPagina(r, w, h, vx, vy) {
  if (r === 0) return [vx, vy];
  if (r === 90) return [w - vy, vx];
  if (r === 180) return [w - vx, h - vy];
  return [vy, h - vx];
}
/* ---------- PDF/A-2b (20/11) ----------
   paginasNoPdfa: páginas que no pueden quedar PDF/A tal cual (letras que no vienen dentro del archivo, o color CMYK, que
   con un perfil RGB no se admite). Esas se pasan a imagen con el texto invisible encima (lo hace la página).
   aplicarPdfa: identificación PDF/A en los metadatos (XMP), perfil de color sRGB, sin JavaScript ni adjuntos, y las
   anotaciones como las pide la norma. Se verifica con veraPDF en las pruebas. */
var SRGB_ICC = "AAACTGxjbXMEQAAAbW50clJHQiBYWVogB+oACwAUABEAKAA7YWNzcEFQUEwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1sY21zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALZGVzYwAAAQgAAAA2Y3BydAAAAUAAAABMd3RwdAAAAYwAAAAUY2hhZAAAAaAAAAAsclhZWgAAAcwAAAAUYlhZWgAAAeAAAAAUZ1hZWgAAAfQAAAAUclRSQwAAAggAAAAgZ1RSQwAAAggAAAAgYlRSQwAAAggAAAAgY2hybQAAAigAAAAkbWx1YwAAAAAAAAABAAAADGVuVVMAAAAaAAAAHABzAFIARwBCACAAYgB1AGkAbAB0AC0AaQBuAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAADAAAAAcAE4AbwAgAGMAbwBwAHkAcgBpAGcAaAB0ACwAIAB1AHMAZQAgAGYAcgBlAGUAbAB5WFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDEIAAAXe///zJQAAB5MAAP2Q///7of///aIAAAPcAADAblhZWiAAAAAAAABvoAAAOPUAAAOQWFlaIAAAAAAAACSfAAAPhAAAtsNYWVogAAAAAAAAYpcAALeHAAAY2XBhcmEAAAAAAAMAAAACZmYAAPKnAAANWQAAE9AAAApbY2hybQAAAAAAAwAAAACj1wAAVHsAAEzNAACZmgAAJmYAAA9c";
function bytesContenido(ctx, x) {
  var st = x instanceof PDFLib.PDFRef ? ctx.lookup(x) : x;
  try {
    if (st instanceof PDFLib.PDFRawStream) return PDFLib.decodePDFRawStream(st).decode();
    if (st.getUnencodedContents) return st.getUnencodedContents();
    if (st.getContents) return st.getContents();
  } catch (e) { return null; }
  return new Uint8Array(0);
}
function paginaNoPdfa(d, pag) {
  var ctx = d.context, N = PDFLib.PDFName, vistos = new Set(), mal = false;
  var dict = function (x) { var o = x instanceof PDFLib.PDFRef ? ctx.lookup(x) : x; return o instanceof PDFLib.PDFDict ? o : o && o.dict instanceof PDFLib.PDFDict ? o.dict : null; };
  var cmyk = function (b) { if (!b) return true; var t = ""; for (var i = 0; i < b.length; i += 65536) t += String.fromCharCode.apply(null, b.subarray(i, i + 65536)); return /(^|[\s\]])(-?[\d.]+\s+){4}[kK](\s|$)/.test(t); };
  var revisarFuente = function (f) {
    f = dict(f); if (!f) return;
    var sub = f.get(N.of("Subtype")); sub = sub && sub.toString();
    if (sub === "/Type3") { var r3 = f.get(N.of("Resources")); if (r3) revisarRec(r3); return; }
    if (sub === "/Type0") { var desc = f.get(N.of("DescendantFonts")); desc = desc && ctx.lookup(desc); f = desc ? dict(desc.get(0)) : null; if (!f) { mal = true; return; } }
    var fd = dict(f.get(N.of("FontDescriptor")));
    if (!fd || !(fd.has(N.of("FontFile")) || fd.has(N.of("FontFile2")) || fd.has(N.of("FontFile3")))) mal = true;
  };
  var revisarRec = function (res) {
    res = dict(res); if (!res || vistos.has(res)) return; vistos.add(res);
    var fs = dict(res.get(N.of("Font"))); if (fs) fs.keys().forEach(function (k) { revisarFuente(fs.get(k)); });
    var cs = dict(res.get(N.of("ColorSpace"))); if (cs) cs.keys().forEach(function (k) { var v = cs.get(k); if (/DeviceCMYK/.test(String(v instanceof PDFLib.PDFRef ? ctx.lookup(v) : v))) mal = true; });
    var xo = dict(res.get(N.of("XObject")));
    if (xo) xo.keys().forEach(function (k) {
      var ref = xo.get(k), st = ctx.lookup(ref), dd = st && st.dict; if (!dd) return;
      var sub = String(dd.get(N.of("Subtype")));
      if (sub === "/Image") { if (/DeviceCMYK/.test(String(dd.get(N.of("ColorSpace"))))) mal = true; }
      else if (sub === "/Form") { if (cmyk(bytesContenido(ctx, st))) mal = true; var r = dd.get(N.of("Resources")); if (r) revisarRec(r); }
    });
  };
  revisarRec(pag.node.Resources());
  var c = pag.node.Contents(), lista = c instanceof PDFLib.PDFArray ? c.asArray() : c ? [pag.node.get(N.of("Contents"))] : [];
  lista.forEach(function (r) { if (cmyk(bytesContenido(ctx, r))) mal = true; });
  return mal;
}
function paginasNoPdfa(d) { var out = []; d.getPages().forEach(function (p, i) { try { if (paginaNoPdfa(d, p)) out.push(i); } catch (e) { out.push(i); } }); return out; }
function aplicarPdfa(d, op) {
  var ctx = d.context, N = PDFLib.PDFName, cat = d.catalog;
  // Sin JavaScript, sin acciones automáticas, sin adjuntos ni XFA.
  ["OpenAction", "AA"].forEach(function (k) { var v = cat.get(N.of(k)); if (v && (k === "AA" || /JavaScript/.test(String(ctx.lookup(v) || v)))) cat.delete(N.of(k)); });
  var nm = cat.get(N.of("Names")); nm = nm && ctx.lookup(nm);
  if (nm instanceof PDFLib.PDFDict) { nm.delete(N.of("JavaScript")); nm.delete(N.of("EmbeddedFiles")); }
  var af = cat.get(N.of("AcroForm")); af = af && ctx.lookup(af);
  if (af instanceof PDFLib.PDFDict) { af.delete(N.of("XFA")); af.delete(N.of("NeedAppearances")); }
  // Anotaciones: se imprimen, se ven, y las que no son vínculos ni ventanas emergentes traen su dibujo; las que no, se quitan.
  d.getPages().forEach(function (pag) {
    pag.node.delete(N.of("AA"));
    var an = pag.node.Annots(); if (!an) return;
    var quedan = an.asArray().filter(function (r) {
      var a = ctx.lookup(r); if (!(a instanceof PDFLib.PDFDict)) return false;
      var sub = String(a.get(N.of("Subtype")));
      if (sub === "/FileAttachment" || sub === "/Movie" || sub === "/Sound" || sub === "/Screen" || sub === "/3D") return false;
      if (sub !== "/Popup" && sub !== "/Link" && !a.has(N.of("AP"))) return false;
      var f = a.get(N.of("F")), fv = f ? f.asNumber() : 0; fv = (fv | 4) & ~(1 | 2 | 32 | 256); a.set(N.of("F"), PDFLib.PDFNumber.of(fv));
      a.delete(N.of("AA")); var ac = a.get(N.of("A")); if (ac && /JavaScript|Launch|Sound|Movie|ResetForm|ImportData/.test(String(ctx.lookup(ac) || ac))) a.delete(N.of("A"));
      return true;
    });
    pag.node.set(N.of("Annots"), ctx.obj(quedan));
  });
  // Perfil de color.
  var icc = Uint8Array.from(atob(SRGB_ICC), function (c) { return c.charCodeAt(0); });
  var perfil = ctx.register(ctx.flateStream(icc, { N: 3 }));
  cat.set(N.of("OutputIntents"), ctx.obj([ctx.obj({ Type: "OutputIntent", S: "GTS_PDFA1", OutputConditionIdentifier: PDFLib.PDFString.of("sRGB IEC61966-2.1"), Info: PDFLib.PDFString.of("sRGB IEC61966-2.1"), DestOutputProfile: perfil })]));
  // Metadatos: lo mismo en el diccionario de información y en el XMP.
  var ahora = new Date(), titulo = d.getTitle() || op.titulo || "";
  d.setProducer("Foliomakk"); d.setCreator("Foliomakk"); d.setModificationDate(ahora); if (!d.getCreationDate()) d.setCreationDate(ahora);
  if (titulo) d.setTitle(titulo);
  var info = ctx.lookup(ctx.trailerInfo.Info); if (info instanceof PDFLib.PDFDict) ["Keywords", "Subject", "Author", "Trapped"].forEach(function (k) { info.delete(N.of(k)); });
  var fecha = function (x) { var z = function (n) { return (n < 10 ? "0" : "") + n; }; return x.getUTCFullYear() + "-" + z(x.getUTCMonth() + 1) + "-" + z(x.getUTCDate()) + "T" + z(x.getUTCHours()) + ":" + z(x.getUTCMinutes()) + ":" + z(x.getUTCSeconds()) + "Z"; };
  var escX = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  var creada = d.getCreationDate() || ahora;
  var xmp = '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
    '<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">' +
    "<pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>" +
    (titulo ? '<dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + escX(titulo) + "</rdf:li></rdf:Alt></dc:title>" : "") +
    "<xmp:CreateDate>" + fecha(creada) + "</xmp:CreateDate><xmp:ModifyDate>" + fecha(ahora) + "</xmp:ModifyDate><xmp:CreatorTool>Foliomakk</xmp:CreatorTool>" +
    "<pdf:Producer>Foliomakk</pdf:Producer></rdf:Description></rdf:RDF></x:xmpmeta>\n<?xpacket end=\"w\"?>";
  var xb = new TextEncoder().encode(xmp);
  cat.set(N.of("Metadata"), ctx.register(ctx.stream(xb, { Type: "Metadata", Subtype: "XML", Length: xb.length })));
  // Identificador del archivo (lo pide la norma).
  var id = PDFLib.PDFHexString.of(Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join(""));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
}
async function marcaEnPagina(doc, pag, m, cache) {
  /* Sin fijar (20/11): se dibuja en una página de paso con la misma medida y giro, y ese dibujo pasa a ser la apariencia
     de una anotación de marca de agua (Subtype /Watermark), que los lectores de PDF dejan ocultar o borrar. */
  if (m.fijar === false && !m.fondo) {
    var mb = pag.getMediaBox(), cb = pag.getCropBox(), paso = doc.addPage([mb.width, mb.height]);
    paso.setMediaBox(mb.x, mb.y, mb.width, mb.height); paso.setCropBox(cb.x, cb.y, cb.width, cb.height); paso.setRotation(pag.getRotation());
    await marcaEnPagina(doc, paso, Object.assign({}, m, { fijar: true }), cache);
    var ctx = doc.context, N = PDFLib.PDFName, cont = paso.node.Contents(), refs = cont instanceof PDFLib.PDFArray ? cont.asArray() : [paso.node.get(N.of("Contents"))];
    var partes = refs.map(function (r) { var st = ctx.lookup(r); return st.getContents ? (st.getUnencodedContents ? st.getUnencodedContents() : st.getContents()) : new Uint8Array(0); });
    var largo = partes.reduce(function (n, p) { return n + p.length + 1; }, 0), todo = new Uint8Array(largo), k = 0;
    partes.forEach(function (p) { todo.set(p, k); k += p.length; todo[k++] = 10; });
    var forma = ctx.flateStream(todo, { Type: "XObject", Subtype: "Form", BBox: [cb.x, cb.y, cb.x + cb.width, cb.y + cb.height], Resources: paso.node.Resources() });
    var an = ctx.obj({ Type: "Annot", Subtype: "Watermark", Rect: [cb.x, cb.y, cb.x + cb.width, cb.y + cb.height], F: 4, AP: { N: ctx.register(forma) } });
    pag.node.addAnnot(ctx.register(an));
    doc.removePage(doc.getPageCount() - 1);
    return;
  }
  var caja = pag.getCropBox(), w = caja.width, h = caja.height, x0 = caja.x, y0 = caja.y;
  var r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
  var ang = m.modo === "diagonal" || m.modo === "repetida" ? Math.atan2(vh, vw) * 180 / Math.PI : 0;
  var ancho, alto, dibujar, fx = m.factor || 1;
  if (m.fondo) { // hoja membretada: su primera página, a toda la hoja y DEBAJO del contenido
    if (!cache.fondo) cache.fondo = (await doc.embedPdf(m.fondo.bytes, [0]))[0];
    ancho = vw; alto = vh;
    var antes = pag.node.Contents(), prev = antes instanceof PDFLib.PDFArray ? antes.asArray().slice() : antes ? [pag.node.get(PDFLib.PDFName.of("Contents"))] : [];
    var p0 = aPagina(r, w, h, 0, 0);
    pag.drawPage(cache.fondo, { x: x0 + p0[0], y: y0 + p0[1], width: ancho, height: alto, rotate: PDFLib.degrees(r), opacity: m.opacidad });
    // Lo recién dibujado va primero: queda debajo de lo que ya tenía la página.
    var ahora = pag.node.Contents(), lista = ahora instanceof PDFLib.PDFArray ? ahora.asArray() : [pag.node.get(PDFLib.PDFName.of("Contents"))];
    var nuevos = lista.filter(function (x) { return prev.indexOf(x) < 0; });
    if (nuevos.length && prev.length) pag.node.set(PDFLib.PDFName.of("Contents"), doc.context.obj(nuevos.concat(prev)));
    return;
  }
  if (m.imagen) {
    if (!cache.img) cache.img = /jpe?g/.test(m.imagen.mime) ? await doc.embedJpg(m.imagen.bytes) : await doc.embedPng(m.imagen.bytes);
    ancho = vw * m.escala * fx; alto = ancho * m.imagen.alto / m.imagen.ancho;
    dibujar = function (x, y, a) { pag.drawImage(cache.img, { x: x0 + x, y: y0 + y, width: ancho, height: alto, rotate: PDFLib.degrees(a), opacity: m.opacidad }); };
  } else {
    if (!cache.texto || cache.textoDe !== m.texto) { cache.texto = await textoPdf(doc, m.texto, m.familia, m.negrita); cache.textoDe = m.texto; }
    var tx = cache.texto;
    // (28/11) Tope de alto: una palabra corta ("Copia") llenaba el largo y quedaba más alta que la hoja. Igual que decoMarca.
    if (m.rel) m = Object.assign({}, m, { tam: Math.min(m.rel * (m.modo === "diagonal" ? Math.hypot(vw, vh) : vw) / tx.ancho(1), topeMarca(tx.ancho(1), ang, vw, vh)) });
    if (fx !== 1) m = Object.assign({}, m, { tam: m.tam * fx });
    ancho = tx.ancho(m.tam); alto = m.tam * 0.72; // alto de mayúsculas de Helvetica
    dibujar = function (x, y, a) { tx.dibujar(pag, x0 + x, y0 + y, { tam: m.tam, angulo: a, color: m.color, opacidad: m.opacidad }); };
  }
  // Ubica el objeto por su centro (cx, cy) en coordenadas de lo que se ve, girado "ang" grados.
  function enCentro(cx, cy) {
    var t = ang * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var vx = cx - (c * ancho - s * alto) / 2, vy = cy - (s * ancho + c * alto) / 2;
    var p = aPagina(r, w, h, vx, vy); dibujar(p[0], p[1], r + ang);
  }
  if (m.modo === "esquina") { var mg = 28; enCentro(vw - mg - ancho / 2, mg + alto / 2); }
  else if (m.modo === "repetida") {
    var paso = Math.max(ancho, alto) * 1.6 + 40;
    for (var yy = -vh; yy < vh * 2; yy += paso * 0.6) for (var xx = -vw; xx < vw * 2; xx += paso) enCentro(xx + (Math.round(yy / (paso * 0.6)) % 2 ? paso / 2 : 0), yy);
  }
  else enCentro(vw / 2, vh / 2);
}

/* (28/11, Marcelo) El tamaño más grande con el que la marca, girada, entra entera en la hoja con un margen (90 %): una palabra
   corta llega de punta a punta del texto sin salirse de la hoja. Misma cuenta en herramientas.js (decoMarca). */
function topeMarca(a1, ang, vw, vh) {
  var t = ang * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.sin(Math.abs(t)), alto1 = 0.95; // mayúsculas y la cola de "p", "g"
  return Math.min(vw * 0.9 / (a1 * c + alto1 * s), vh * 0.9 / (a1 * s + alto1 * c));
}

/* Imagen ubicada por el usuario (firma): caja en fracciones de lo que se ve (x, y desde arriba a la izquierda, ancho). */
async function imagenEnPagina(doc, pag, m, cache) {
  var caja = pag.getCropBox(), w = caja.width, h = caja.height;
  var r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
  var clave = m.imagen.clave || "img"; // una imagen por clave (Firmar: la firma y las iniciales)
  if (!cache[clave]) cache[clave] = await doc.embedPng(m.imagen.bytes);
  var ancho = m.w * vw, alto = ancho * m.imagen.alto / m.imagen.ancho;
  var vx = m.x * vw, vy = vh - m.y * vh - alto;
  var p = aPagina(r, w, h, vx, vy);
  pag.drawImage(cache[clave], { x: caja.x + p[0], y: caja.y + p[1], width: ancho, height: alto, rotate: PDFLib.degrees(r) });
}

/* Cambios de Editar PDF: cada objeto viene en puntos de lo que se ve (desde arriba a la izquierda). Se dibujan con una matriz que
   lleva "lo que se ve" a la página (tiene en cuenta el giro propio), así el texto queda derecho. */
var FUENTE_ED = { Helvetica: ["Helvetica", "HelveticaBold"], Times: ["TimesRoman", "TimesRomanBold"], Courier: ["Courier", "CourierBold"] };
function textoApto(fuente, t) { // los caracteres que la letra no tiene se cambian por "?"
  var out = "";
  for (var ch of t) { try { fuente.encodeText(ch); out += ch; } catch (e) { out += "?"; } }
  return out;
}
/* Tilde y cruz de Rellenar formulario (20/11): el mismo trazo que en la vista (caminoMarca de herramientas.js). */
function caminoMarca(o) {
  var x = o.x, y = o.y, w = o.w, h = o.h;
  if (o.t === "tilde") return "M" + (x + w * 0.14) + " " + (y + h * 0.55) + " L" + (x + w * 0.4) + " " + (y + h * 0.82) + " L" + (x + w * 0.88) + " " + (y + h * 0.18);
  return "M" + (x + w * 0.2) + " " + (y + h * 0.2) + " L" + (x + w * 0.8) + " " + (y + h * 0.8) + " M" + (x + w * 0.8) + " " + (y + h * 0.2) + " L" + (x + w * 0.2) + " " + (y + h * 0.8);
}
/* (28/11) Editar PDF — "Corregir texto" y "Tapar": el texto que queda debajo se saca del archivo de verdad, no solo se tapa.
   Antes se pintaba un recuadro encima y el texto viejo seguía en el PDF: se podía copiar, buscar y leer con cualquier
   programa (medido: "1.1 Detalle" corregido a "1.1 Datos nuevos" seguía saliendo como "Detalle" al extraer el texto).
   Se recorre el contenido de la página letra por letra y se quitan las que caen adentro de los recuadros; en su lugar
   queda el mismo espacio (un número en TJ), así lo que sigue en el renglón no se corre. Lo que esté dentro de un
   formulario XObject o en una fuente Type3 no se toca (queda tapado, como antes). Devuelve cuántas letras quitó. */
function quitarTextoEn(doc, pag, rects) {
  if (!rects || !rects.length) return 0;
  var ctx = doc.context, N = PDFLib.PDFName, node = pag.node;
  var cont = node.get(N.of("Contents")); if (!cont) return 0;
  var partes = [], lista = cont instanceof PDFLib.PDFRef ? ctx.lookup(cont) : cont;
  if (lista instanceof PDFLib.PDFArray) { for (var i = 0; i < lista.size(); i++) partes.push(bytesContenido(ctx, lista.get(i))); }
  else partes.push(bytesContenido(ctx, cont));
  if (partes.some(function (p) { return !p; })) return 0;
  var largo = partes.reduce(function (a, p) { return a + p.length + 1; }, 0), B = new Uint8Array(largo), o = 0;
  partes.forEach(function (p) { B.set(p, o); o += p.length; B[o++] = 10; });

  var res = node.Resources ? node.Resources() : null, fdict = res && res.lookup(N.of("Font")), cacheF = {};
  var num = function (x) { return x && x.asNumber ? x.asNumber() : (typeof x === "number" ? x : 0); };
  var fuenteDe = function (nombre) {
    if (cacheF[nombre] !== undefined) return cacheF[nombre];
    var f = null;
    try {
      var fd = fdict && fdict.lookup(N.of(nombre));
      if (fd) {
        var sub = fd.get(N.of("Subtype")), st = sub ? sub.toString() : "";
        if (st === "/Type3") f = null;
        else if (st === "/Type0") {
          var desc = fd.lookup(N.of("DescendantFonts")), d0 = desc && desc.lookup(0), dw = d0 && d0.get(N.of("DW")) ? num(d0.get(N.of("DW"))) : 1000;
          var W = d0 && d0.lookup(N.of("W")), mapa = {};
          if (W) { var k = 0; while (k < W.size()) { var c0 = num(W.lookup(k)), sig = W.lookup(k + 1);
            if (sig instanceof PDFLib.PDFArray) { for (var q = 0; q < sig.size(); q++) mapa[c0 + q] = num(sig.lookup(q)); k += 2; }
            else { var c1 = num(sig), wv = num(W.lookup(k + 2)); for (var cc = c0; cc <= c1 && cc - c0 < 70000; cc++) mapa[cc] = wv; k += 3; } } }
          f = { bytes: 2, ancho: function (c) { return (mapa[c] !== undefined ? mapa[c] : dw) / 1000; } };
        } else {
          var fc = fd.get(N.of("FirstChar")) ? num(fd.get(N.of("FirstChar"))) : 0, ws = fd.lookup(N.of("Widths")), des = fd.lookup(N.of("FontDescriptor"));
          var falta = des && des.get(N.of("MissingWidth")) ? num(des.get(N.of("MissingWidth"))) : (ws ? 0 : 500);
          var arr = []; if (ws) for (var z = 0; z < ws.size(); z++) arr.push(num(ws.lookup(z)));
          var std = null;
          if (!ws) { // las 14 de siempre (Helvetica, Times, Courier…) no traen anchos: se toman de pdf-lib
            var bf = (fd.get(N.of("BaseFont")) || "").toString().replace(/^\//, "").replace(/^[A-Z]{6}\+/, "");
            var norma = bf.replace(/^Arial(MT)?/, "Helvetica").replace(/^TimesNewRoman(PS)?(MT)?/, "Times").replace(/^CourierNew(PS)?(MT)?/, "Courier").replace(/,/, "-");
            if (/^Times(-|$)/.test(norma) && !/Roman|Bold|Italic/.test(norma)) norma = "Times-Roman";
            try { std = PDFLib.StandardFontEmbedder.for(norma); } catch (e) { try { std = PDFLib.StandardFontEmbedder.for(norma.replace(/-.*/, "") === "Times" ? "Times-Roman" : norma.replace(/-.*/, "")); } catch (e2) { std = null; } }
          }
          var WIN = { 128: 8364, 130: 8218, 131: 402, 132: 8222, 133: 8230, 134: 8224, 135: 8225, 136: 710, 137: 8240, 138: 352, 139: 8249, 140: 338, 142: 381, 145: 8216, 146: 8217, 147: 8220, 148: 8221, 149: 8226, 150: 8211, 151: 8212, 152: 732, 153: 8482, 154: 353, 155: 8250, 156: 339, 158: 382, 159: 376 };
          var anchosStd = {};
          f = { bytes: 1, ancho: function (c) {
            var v = arr[c - fc]; if (v !== undefined) return v / 1000;
            if (std) { if (anchosStd[c] === undefined) { try { anchosStd[c] = std.widthOfTextAtSize(String.fromCharCode(WIN[c] || c), 1000); } catch (e) { anchosStd[c] = falta; } } return anchosStd[c] / 1000; }
            return falta / 1000; } };
        }
      }
    } catch (e) { f = null; }
    cacheF[nombre] = f; return f;
  };

  // ---- lector del contenido ----
  var p = 0, n = B.length, BLANCO = function (c) { return c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0; };
  var DELIM = function (c) { return c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37; };
  var token = function () {
    while (p < n) { if (BLANCO(B[p])) p++; else if (B[p] === 37) { while (p < n && B[p] !== 10 && B[p] !== 13) p++; } else break; }
    if (p >= n) return null;
    var s = p, c = B[p];
    if (c === 40) { // (cadena)
      var prof = 1, out = []; p++;
      while (p < n && prof > 0) {
        var ch = B[p++];
        if (ch === 92) { var e = B[p++];
          if (e === 110) out.push(10); else if (e === 114) out.push(13); else if (e === 116) out.push(9); else if (e === 98) out.push(8); else if (e === 102) out.push(12);
          else if (e >= 48 && e <= 55) { var v = e - 48, m = 1; while (m < 3 && B[p] >= 48 && B[p] <= 55) { v = v * 8 + B[p++] - 48; m++; } out.push(v & 255); }
          else if (e === 13) { if (B[p] === 10) p++; } else if (e === 10) {} else out.push(e);
        } else if (ch === 40) { prof++; out.push(ch); } else if (ch === 41) { prof--; if (prof) out.push(ch); } else out.push(ch);
      }
      return { t: "str", v: out, s: s, e: p };
    }
    if (c === 60 && B[p + 1] === 60) { p += 2; return { t: "<<", s: s, e: p }; }
    if (c === 62 && B[p + 1] === 62) { p += 2; return { t: ">>", s: s, e: p }; }
    if (c === 60) { p++; var hx = ""; while (p < n && B[p] !== 62) { var h = B[p++]; if (!BLANCO(h)) hx += String.fromCharCode(h); } p++; if (hx.length % 2) hx += "0";
      var bs = []; for (var j = 0; j < hx.length; j += 2) bs.push(parseInt(hx.substr(j, 2), 16) || 0); return { t: "str", v: bs, s: s, e: p }; }
    if (c === 91) { p++; return { t: "[", s: s, e: p }; }
    if (c === 93) { p++; return { t: "]", s: s, e: p }; }
    if (c === 47) { p++; while (p < n && !BLANCO(B[p]) && !DELIM(B[p])) p++; return { t: "name", v: String.fromCharCode.apply(null, B.subarray(s + 1, p)), s: s, e: p }; }
    while (p < n && !BLANCO(B[p]) && !DELIM(B[p])) p++;
    if (p === s) { p++; return { t: "op", v: String.fromCharCode(c), s: s, e: p }; }
    var w = String.fromCharCode.apply(null, B.subarray(s, p));
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) return { t: "num", v: parseFloat(w), s: s, e: p };
    return { t: "op", v: w, s: s, e: p };
  };

  // ---- estado ----
  var mul = function (a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; };
  var CTM = [1, 0, 0, 1, 0, 0], pila = [], Tm = [1, 0, 0, 1, 0, 0], Tlm = [1, 0, 0, 1, 0, 0];
  var Tc = 0, Tw = 0, Th = 1, TL = 0, Tfs = 0, Trise = 0, F = null, pilaT = [], inseguro = false;
  var dentro = function (x, y) { for (var i = 0; i < rects.length; i++) { var r = rects[i]; if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return true; } return false; };
  var hexDe = function (bs) { var s = "<"; for (var i = 0; i < bs.length; i++) s += (bs[i] < 16 ? "0" : "") + bs[i].toString(16); return s + ">"; };
  var cambios = [], quitadas = 0;
  // Muestra una lista de elementos (cadenas de bytes y números de TJ); devuelve el texto nuevo del operador o null si no cambia.
  var mostrar = function (elems) {
    // Sin fuente conocida no se sabe cuánto avanza: no se toca nada hasta el próximo cambio de renglón.
    if (!F || !Tfs || inseguro) { inseguro = true; return null; }
    var M = mul(Tm, CTM), ox = 0, sale = [], cambio = false, ajuste = 0, corrida = [];
    var cerrar = function () { if (corrida.length) { if (ajuste) { sale.push(+ajuste.toFixed(3)); ajuste = 0; } sale.push(hexDe(corrida)); corrida = []; } };
    elems.forEach(function (el) {
      if (typeof el === "number") { cerrar(); ajuste += el; ox -= el / 1000 * Tfs * Th; return; }
      for (var i = 0; i + F.bytes <= el.length; i += F.bytes) {
        var cod = F.bytes === 2 ? el[i] * 256 + el[i + 1] : el[i];
        var w0 = F.ancho(cod), adv = (w0 * Tfs + Tc + (F.bytes === 1 && cod === 32 ? Tw : 0)) * Th;
        var cx = ox + adv / 2, cy = Trise + Tfs * 0.3, ux = cx * M[0] + cy * M[2] + M[4], uy = cx * M[1] + cy * M[3] + M[5];
        if (dentro(ux, uy)) { cambio = true; quitadas++; if (corrida.length) cerrar(); ajuste -= adv * 1000 / (Tfs * Th); }
        else { if (ajuste) { sale.push(+ajuste.toFixed(3)); ajuste = 0; } corrida.push.apply(corrida, el.slice(i, i + F.bytes)); }
        ox += adv;
      }
    });
    cerrar(); if (ajuste) sale.push(+ajuste.toFixed(3));
    Tm = mul([1, 0, 0, 1, ox, 0], Tm);
    return cambio ? "[" + sale.join(" ") + "] TJ" : null;
  };

  var ops = [], inicio = -1, arr = null, prof = 0, t;
  while ((t = token())) {
    if (inicio < 0) inicio = t.s;
    if (t.t === "[") { if (prof === 0) arr = []; prof++; continue; }
    if (t.t === "]") { prof--; if (prof === 0) { ops.push(arr); arr = null; } continue; }
    if (prof > 0) { if (prof === 1 && (t.t === "str" || t.t === "num")) arr.push(t.t === "num" ? t.v : t.v); continue; }
    if (t.t === "<<") { var pd = 1; while (pd > 0 && (t = token())) { if (t.t === "<<") pd++; else if (t.t === ">>") pd--; } continue; }
    if (t.t !== "op") { ops.push(t.t === "num" ? t.v : t.t === "name" ? { nombre: t.v } : t.v); continue; }
    var op = t.v, a = ops, ini = inicio; ops = []; inicio = -1;
    if (op === "BI") { // imagen dentro del contenido: se saltea hasta EI
      while (p < n - 1 && !(B[p] === 73 && B[p + 1] === 68 && BLANCO(B[p + 2]))) p++;
      p += 3; while (p < n - 2 && !(BLANCO(B[p - 1]) && B[p] === 69 && B[p + 1] === 73 && (p + 2 >= n || BLANCO(B[p + 2]) || DELIM(B[p + 2])))) p++;
      p += 2; continue;
    }
    switch (op) {
      case "q": pila.push(CTM.slice()); pilaT.push([Tc, Tw, Th, TL, Tfs, Trise, F]); break;
      case "Q": if (pila.length) CTM = pila.pop(); if (pilaT.length) { var g = pilaT.pop(); Tc = g[0]; Tw = g[1]; Th = g[2]; TL = g[3]; Tfs = g[4]; Trise = g[5]; F = g[6]; } break;
      case "cm": if (a.length >= 6) CTM = mul(a.slice(-6), CTM); break;
      case "BT": inseguro = false; Tm = [1, 0, 0, 1, 0, 0]; Tlm = [1, 0, 0, 1, 0, 0]; break;
      case "Tc": Tc = +a[a.length - 1] || 0; break;
      case "Tw": Tw = +a[a.length - 1] || 0; break;
      case "Tz": Th = (+a[a.length - 1] || 100) / 100; break;
      case "TL": TL = +a[a.length - 1] || 0; break;
      case "Ts": Trise = +a[a.length - 1] || 0; break;
      case "Tf": if (a.length >= 2 && a[0] && a[0].nombre) { F = fuenteDe(a[0].nombre); Tfs = +a[1] || 0; } break;
      case "Td": inseguro = false; Tlm = mul([1, 0, 0, 1, +a[0] || 0, +a[1] || 0], Tlm); Tm = Tlm.slice(); break;
      case "TD": inseguro = false; TL = -(+a[1] || 0); Tlm = mul([1, 0, 0, 1, +a[0] || 0, +a[1] || 0], Tlm); Tm = Tlm.slice(); break;
      case "Tm": inseguro = false; if (a.length >= 6) { Tlm = a.slice(-6).map(Number); Tm = Tlm.slice(); } break;
      case "T*": inseguro = false; Tlm = mul([1, 0, 0, 1, 0, -TL], Tlm); Tm = Tlm.slice(); break;
      case "Tj": case "'": case "\"": case "TJ":
        var pre = "";
        if (op === "\"") { Tw = +a[0] || 0; Tc = +a[1] || 0; pre = Tw + " Tw " + Tc + " Tc "; }
        if (op === "'" || op === "\"") { inseguro = false; Tlm = mul([1, 0, 0, 1, 0, -TL], Tlm); Tm = Tlm.slice(); pre += "T* "; }
        var el = op === "TJ" ? (Array.isArray(a[a.length - 1]) ? a[a.length - 1] : []) : [a[a.length - 1]];
        el = el.filter(function (x) { return typeof x === "number" || Array.isArray(x); });
        var nuevo = mostrar(el);
        if (nuevo !== null) cambios.push({ s: ini, e: t.e, txt: pre + nuevo });
        break;
    }
  }
  if (!cambios.length) return 0;
  // ---- se reescribe el contenido con los cambios ----
  var trozos = [], prev = 0, enc = new TextEncoder();
  cambios.forEach(function (c) { trozos.push(B.subarray(prev, c.s)); trozos.push(enc.encode(" " + c.txt + " ")); prev = c.e; });
  trozos.push(B.subarray(prev));
  var tot = trozos.reduce(function (a, x) { return a + x.length; }, 0), out = new Uint8Array(tot), q2 = 0;
  trozos.forEach(function (x) { out.set(x, q2); q2 += x.length; });
  node.set(N.of("Contents"), ctx.register(ctx.flateStream(out)));
  return quitadas;
}

async function objetosEnPagina(doc, pag, lista, fotos, cache) {
  var caja = pag.getCropBox(), w = caja.width, h = caja.height, r = ((pag.getRotation().angle % 360) + 360) % 360, vh = r % 180 ? w : h;
  var M = r === 0 ? [1, 0, 0, 1, 0, 0] : r === 90 ? [0, 1, -1, 0, w, 0] : r === 180 ? [-1, 0, 0, -1, w, h] : [0, -1, 1, 0, 0, h];
  var rgb = function (c) { return PDFLib.rgb(c[0], c[1], c[2]); };
  var fuente = async function (f, negrita) { var k = f + (negrita ? "b" : ""); if (!cache[k]) cache[k] = await doc.embedFont(PDFLib.StandardFonts[FUENTE_ED[f || "Helvetica"][negrita ? 1 : 0]]); return cache[k]; };
  var notas = [];
  // (28/11) Lo que se corrige o se tapa sale del archivo, no queda solo debajo del recuadro.
  var aUsuario = function (x, y, ww, hh) {
    var ps = [[x, vh - y], [x + ww, vh - y], [x, vh - y - hh], [x + ww, vh - y - hh]].map(function (q) { return [q[0] * M[0] + q[1] * M[2] + M[4] + caja.x, q[0] * M[1] + q[1] * M[3] + M[5] + caja.y]; });
    var xs = ps.map(function (q) { return q[0]; }), ys = ps.map(function (q) { return q[1]; });
    return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
  };
  var zonas = lista.filter(function (o) { return o.t === "corregir" || o.t === "tapar"; }).map(function (o) { return o.t === "corregir" ? aUsuario(o.tapa[0], o.tapa[1], o.tapa[2], o.tapa[3]) : aUsuario(o.x, o.y, o.w, o.h); });
  if (zonas.length) { try { quitarTextoEn(doc, pag, zonas); } catch (e) { /* si el contenido no se puede leer, queda tapado como antes */ } }
  pag.pushOperators(PDFLib.pushGraphicsState(), PDFLib.concatTransformationMatrix(M[0], M[1], M[2], M[3], M[4] + caja.x, M[5] + caja.y));
  // Primero los renglones corregidos (son parte de la hoja), después lo resaltado (mezclado con la hoja) y al final lo demás,
  // igual que en la vista. (29/11) Antes el fondo de lo corregido tapaba el resaltado de ese renglón.
  var orden = lista.filter(function (o) { return o.t === "corregir"; }).concat(lista.filter(function (o) { return o.t === "resaltar"; }), lista.filter(function (o) { return o.t !== "resaltar" && o.t !== "corregir"; }));
  for (var i = 0; i < orden.length; i++) {
    var o = orden[i], c = o.color ? rgb(o.color) : undefined;
    if (o.t === "texto" || o.t === "corregir") {
      if (o.t === "corregir") pag.drawRectangle({ x: o.tapa[0], y: vh - o.tapa[1] - o.tapa[3], width: o.tapa[2], height: o.tapa[3], color: rgb(o.fondo) });
      var ls = (o.texto || "").split("\n");
      for (var j = 0; j < ls.length; j++) if (ls[j]) (await textoPdf(doc, ls[j], o.fuente, o.negrita)).dibujar(pag, o.x, vh - (o.y + o.tam * 0.8 + j * o.tam * 1.2), { tam: o.tam, color: o.color || [0, 0, 0] });
    } else if (o.t === "imagen") {
      var ft = fotos[o.img]; if (!ft) continue;
      if (!cache[o.img]) cache[o.img] = /jpe?g/.test(ft.mime) ? await doc.embedJpg(ft.bytes) : await doc.embedPng(ft.bytes);
      pag.drawImage(cache[o.img], { x: o.x, y: vh - o.y - o.h, width: o.w, height: o.h });
    } else if (o.t === "rect" || o.t === "tapar") {
      pag.drawRectangle({ x: o.x, y: vh - o.y - o.h, width: o.w, height: o.h, color: o.t === "tapar" || o.relleno ? c : undefined, borderColor: o.t === "rect" ? c : undefined, borderWidth: o.t === "rect" ? o.grosor : 0 });
    } else if (o.t === "elipse") {
      pag.drawEllipse({ x: o.x + o.w / 2, y: vh - o.y - o.h / 2, xScale: o.w / 2, yScale: o.h / 2, color: o.relleno ? c : undefined, borderColor: c, borderWidth: o.grosor });
    } else if (o.t === "linea" || o.t === "flecha") {
      pag.drawLine({ start: { x: o.x1, y: vh - o.y1 }, end: { x: o.x2, y: vh - o.y2 }, thickness: o.grosor, color: c, lineCap: PDFLib.LineCapStyle.Round });
      if (o.t === "flecha") {
        var a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = Math.max(8, o.grosor * 4.5), d = 0.42;
        pag.drawSvgPath("M" + o.x2 + " " + o.y2 + " L" + (o.x2 - L * Math.cos(a - d)) + " " + (o.y2 - L * Math.sin(a - d)) + " L" + (o.x2 - L * Math.cos(a + d)) + " " + (o.y2 - L * Math.sin(a + d)) + " Z", { x: 0, y: vh, color: c });
      }
    } else if (o.t === "mano") {
      var p = o.puntos, dd = "M" + p[0][0] + " " + p[0][1];
      for (var q = 1; q < p.length; q++) dd += " L" + p[q][0] + " " + p[q][1];
      pag.drawSvgPath(dd, { x: 0, y: vh, borderColor: c, borderWidth: o.grosor, borderLineCap: PDFLib.LineCapStyle.Round });
    } else if (o.t === "resaltar") {
      pag.drawRectangle({ x: o.x, y: vh - o.y - o.h, width: o.w, height: o.h, color: c, blendMode: PDFLib.BlendMode.Multiply });
    } else if (o.t === "subrayar" || o.t === "tachado") {
      var yy = vh - (o.y + o.h * (o.t === "subrayar" ? 0.95 : 0.6));
      pag.drawLine({ start: { x: o.x, y: yy }, end: { x: o.x + o.w, y: yy }, thickness: Math.max(0.8, o.h * 0.07), color: c });
    } else if (o.t === "sello") {
      var txs = await textoPdf(doc, o.texto || "", "Helvetica", true), sw = txs.ancho(o.tam) + o.tam * 1.2, sh = o.tam * 1.8, g = o.tam * 0.08, rr = o.tam * 0.3;
      var x0 = o.x + g, y0 = o.y + g, x1 = o.x + sw - g, y1 = o.y + sh - g;
      pag.drawSvgPath("M" + (x0 + rr) + " " + y0 + " H" + (x1 - rr) + " Q" + x1 + " " + y0 + " " + x1 + " " + (y0 + rr) + " V" + (y1 - rr) + " Q" + x1 + " " + y1 + " " + (x1 - rr) + " " + y1 + " H" + (x0 + rr) + " Q" + x0 + " " + y1 + " " + x0 + " " + (y1 - rr) + " V" + (y0 + rr) + " Q" + x0 + " " + y0 + " " + (x0 + rr) + " " + y0 + " Z",
        { x: 0, y: vh, borderColor: c, borderWidth: o.tam * 0.12 });
      txs.dibujar(pag, o.x + o.tam * 0.6, vh - (o.y + o.tam * 1.24), { tam: o.tam, color: o.color || [0, 0, 0] });
    } else if (o.t === "tilde" || o.t === "cruz") {
      pag.drawSvgPath(caminoMarca(o), { x: 0, y: vh, borderColor: c, borderWidth: Math.max(0.8, Math.min(o.w, o.h) * 0.12), borderLineCap: PDFLib.LineCapStyle.Round });
    } else if (o.t === "nota") notas.push(o);
  }
  pag.pushOperators(PDFLib.popGraphicsState());
  // Notas: comentarios de verdad (los muestra cualquier lector de PDF), con el ícono donde se ubicó.
  notas.forEach(function (o) {
    var a = aPagina(r, w, h, o.x, vh - o.y - 18), b = aPagina(r, w, h, o.x + 18, vh - o.y);
    var rect = [caja.x + Math.min(a[0], b[0]), caja.y + Math.min(a[1], b[1]), caja.x + Math.max(a[0], b[0]), caja.y + Math.max(a[1], b[1])];
    var ctx = doc.context, an = ctx.obj({ Type: "Annot", Subtype: "Text", Rect: rect, Contents: PDFLib.PDFHexString.fromText(o.texto || ""), Name: "Comment", C: [0.96, 0.78, 0.26], F: 28, M: PDFLib.PDFString.fromDate(new Date()) });
    pag.node.addAnnot(ctx.register(an));
  });
}

/* Campos nuevos de Crear formularios (en puntos de lo que se ve). El orden de la lista es el orden con la tecla Tab. */
async function camposEnDoc(d, lista) {
  var form = d.getForm(), pags = d.getPages(), fuentes = {}, grupos = {}, N = PDFLib.PDFName;
  var libre = function (nombre) { var n = nombre, k = 2; while (form.getFieldMaybe(n)) n = nombre + " " + k++; return n; };
  for (var i = 0; i < lista.length; i++) {
    var o = lista[i], pag = pags[o.pagina]; if (!pag) continue;
    var caja = pag.getCropBox(), w = caja.width, h = caja.height, r = ((pag.getRotation().angle % 360) + 360) % 360, vh = r % 180 ? w : h;
    var a = aPagina(r, w, h, o.x, vh - o.y - o.h), b = aPagina(r, w, h, o.x + o.w, vh - o.y);
    var x = caja.x + Math.min(a[0], b[0]), y = caja.y + Math.min(a[1], b[1]), an = Math.abs(b[0] - a[0]), al = Math.abs(b[1] - a[1]);
    var fk = o.fuente || "Helvetica"; if (!fuentes[fk]) fuentes[fk] = await d.embedFont(PDFLib.StandardFonts[FUENTE_ED[fk][0]]);
    var op = { x: x, y: y, width: an, height: al, rotate: PDFLib.degrees(r), font: fuentes[fk], borderColor: PDFLib.rgb(0.55, 0.55, 0.55), borderWidth: 0.6, backgroundColor: PDFLib.rgb(0.94, 0.96, 1) };
    var campo = null;
    if (o.t === "texto" || o.t === "fecha") {
      campo = form.createTextField(libre(o.nombre));
      campo.addToPage(pag, op);
      if (o.tam) campo.setFontSize(o.tam); else campo.setFontSize(0);
      if (o.h > 30 && o.t === "texto") campo.enableMultiline();
      if (o.t === "fecha") { // formato de fecha para los lectores que lo entienden (Acrobat muestra el calendario)
        var ctx = d.context, js = function (t) { return ctx.obj({ S: "JavaScript", JS: PDFLib.PDFHexString.fromText(t) }); };
        campo.acroField.dict.set(N.of("AA"), ctx.obj({ K: js('AFDate_KeystrokeEx("dd/mm/yyyy");'), F: js('AFDate_FormatEx("dd/mm/yyyy");') }));
      }
    } else if (o.t === "casilla") {
      campo = form.createCheckBox(libre(o.nombre)); campo.addToPage(pag, Object.assign({}, op, { font: undefined }));
    } else if (o.t === "lista") {
      campo = form.createDropdown(libre(o.nombre)); campo.addOptions(o.opciones && o.opciones.length ? o.opciones : [""]); campo.addToPage(pag, op);
      if (o.tam) campo.setFontSize(o.tam);
    } else if (o.t === "opcion") {
      var g = grupos[o.grupo]; if (!g) g = grupos[o.grupo] = form.createRadioGroup(libre(o.grupo));
      g.addOptionToPage(o.valor || ("Opción " + (i + 1)), pag, Object.assign({}, op, { font: undefined }));
      campo = g;
    } else if (o.t === "firma") { // campo de firma digital: sin dibujo propio, el lector lo muestra como lugar para firmar
      var ctx2 = d.context;
      var wid = ctx2.obj({ Type: "Annot", Subtype: "Widget", FT: "Sig", T: PDFLib.PDFHexString.fromText(libre(o.nombre)), Rect: [x, y, x + an, y + al], F: 4, P: pag.ref,
        MK: { BC: [0.55, 0.55, 0.55], BG: [0.94, 0.96, 1], R: r } });
      var ref = ctx2.register(wid); pag.node.addAnnot(ref); form.acroForm.addField(ref);
      if (o.ayuda) wid.set(N.of("TU"), PDFLib.PDFHexString.fromText(o.ayuda));
      if (o.obligatorio) wid.set(N.of("Ff"), PDFLib.PDFNumber.of(2));
      continue;
    }
    if (!campo) continue;
    if (o.obligatorio) campo.enableRequired();
    if (o.ayuda && o.t !== "opcion") campo.acroField.dict.set(N.of("TU"), PDFLib.PDFHexString.fromText(o.ayuda));
  }
}

/* Texto reconocido (OCR): invisible, debajo de lo que se ve, cada palabra estirada al ancho que ocupa en la imagen.
   Así se puede buscar, seleccionar y copiar sin que cambie cómo se ve la hoja. Palabras en fracciones de lo que se ve.
   La letra es una "sin dibujo" (el mismo recurso que usa Tesseract para sus PDF): cada código de la letra es el carácter
   Unicode tal cual, así que sirve para cualquier alfabeto (chino, árabe, ruso…) y pesa menos de 1 KB, sin descargar nada. */
var SIN_DIBUJO = "AAEAAAAKAIAAAwAgT1MvMkT/RUAAAAEoAAAAYGNtYXAADABzAAABkAAAADRnbHlmAAAAAAAAAcwAAAABaGVhZC1fJo4AAACsAAAANmhoZWED6QH2AAAA5AAAACRobXR4AfQAAAAAAYgAAAAGbG9jYQAAAAAAAAHEAAAABm1heHAAAwACAAABCAAAACBuYW1lGZ8ZNAAAAdAAAABycG9zdDIGAmcAAAJEAAAAKQABAAAAAQAAHbmJUV8PPPUAAwPoAAAAAOckctcAAAAA5yRy1wAAAAAAAAAAAAAAAwACAAAAAAAAAAEAAAPoAAAAAAH0AAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAEAAAACAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwH0AZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAPz8/PwAAACAAIAPoAAAAAAPoAAAAAAAAAAAAAAAAAAAAAAAgAAAB9AAAAAAAAAAAAAIAAAADAAAAFAADAAEAAAAUAAQAIAAAAAQABAABAAAAIP//AAAAIP///+EAAQAAAAAAAAAAAAAAAAAAAAAAAAAEADYAAQAAAAAAAQANAAAAAQAAAAAAAgAHAA0AAwABBAkAAQAaABQAAwABBAkAAgAOAC5HbHlwaExlc3NGb250UmVndWxhcgBHAGwAeQBwAGgATABlAHMAcwBGAG8AbgB0AFIAZQBnAHUAbABhAHIAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAECAmcxAAAA";
function letraSinDibujo(doc) {
  if (doc.__sinDibujo) return doc.__sinDibujo;
  var ctx = doc.context, N = PDFLib.PDFName, b = atob(SIN_DIBUJO), ttf = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) ttf[i] = b.charCodeAt(i);
  var mapa = new Uint8Array(65536 * 2); for (var k = 1; k < mapa.length; k += 2) mapa[k] = 1; // todo código va al glifo 1 (vacío)
  var archivo = ctx.register(ctx.flateStream(ttf, { Length1: ttf.length }));
  var cidAGlifo = ctx.register(ctx.flateStream(mapa));
  var cmap = "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n" +
    "1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
  var aUnicode = ctx.register(ctx.flateStream(new TextEncoder().encode(cmap)));
  var desc = ctx.register(ctx.obj({ Type: "FontDescriptor", FontName: "GlyphLessFont", Flags: 5, FontBBox: [0, 0, 500, 1000], ItalicAngle: 0, Ascent: 1000, Descent: 0, CapHeight: 1000, StemV: 80, FontFile2: archivo }));
  var cid = ctx.register(ctx.obj({ Type: "Font", Subtype: "CIDFontType2", BaseFont: "GlyphLessFont", CIDSystemInfo: { Registry: PDFLib.PDFString.of("Adobe"), Ordering: PDFLib.PDFString.of("Identity"), Supplement: 0 }, FontDescriptor: desc, DW: 500, CIDToGIDMap: cidAGlifo }));
  doc.__sinDibujo = ctx.register(ctx.obj({ Type: "Font", Subtype: "Type0", BaseFont: "GlyphLessFont", Encoding: "Identity-H", DescendantFonts: [cid], ToUnicode: aUnicode }));
  return doc.__sinDibujo;
}
/* Hebreo y árabe se escriben de derecha a izquierda: el texto va invertido (en orden visual), que es como los lectores
   de PDF lo esperan para devolverlo en el orden en que se lee. */
function ordenVisual(t) { return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(t) ? Array.from(t).reverse().join("") : t; }
function hexUtf16(t) { var h = ""; for (var i = 0; i < t.length; i++) h += ("000" + t.charCodeAt(i).toString(16)).slice(-4); return h; }
async function textoOcultoEnPagina(doc, pag, palabras, cache) {
  var ref = letraSinDibujo(doc), caja = pag.getCropBox(), w = caja.width, h = caja.height, r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
  var M = r === 0 ? [1, 0, 0, 1, 0, 0] : r === 90 ? [0, 1, -1, 0, w, 0] : r === 180 ? [-1, 0, 0, -1, w, h] : [0, -1, 1, 0, 0, h];
  var clave = pag.node.newFontDictionary("GlyphLessFont", ref), ops = [PDFLib.pushGraphicsState(), PDFLib.concatTransformationMatrix(M[0], M[1], M[2], M[3], M[4] + caja.x, M[5] + caja.y), PDFLib.beginText(), PDFLib.setTextRenderingMode(PDFLib.TextRenderingMode.Invisible)];
  // Por renglón, como hace Tesseract en sus PDF: todas las palabras sobre la misma línea de base y con el mismo tamaño.
  // Si cada palabra tuviera su propia base (en chino o japonés cada carácter mide distinto), los lectores de PDF las
  // toman como renglones sueltos que se pisan y descartan algunas al copiar o buscar.
  var renglones = {}, orden = [];
  palabras.forEach(function (p) { var k = p.r || ("p" + p.y.toFixed(3)); if (!renglones[k]) { renglones[k] = []; orden.push(k); } renglones[k].push(p); });
  orden.forEach(function (k) {
    var cj = /[\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF]/, ps = [];
    // Chino y japonés se escriben sin espacios: las "palabras" seguidas del reconocedor se juntan en una sola, para que
    // "营业执照" se encuentre entero (con espacios en el medio no se encontraría).
    renglones[k].filter(function (p) { return (p.t || "").trim() && p.h > 0; }).forEach(function (p) {
      var u = ps[ps.length - 1], t = p.t.trim();
      // Pegadas: si Tesseract no puso espacio entre ellas, o si las dos son chino o japonés (que nunca llevan espacios,
      // aunque Tesseract los ponga igual).
      var pegado = u && (p.pegado || (cj.test(u.t.slice(-1)) && cj.test(t.charAt(0))));
      if (pegado) { var x1 = Math.max(u.x + u.w, p.x + p.w); u.t += t; u.y = Math.min(u.y, p.y); u.h = Math.max(u.h, p.h); u.w = x1 - u.x; }
      else ps.push({ t: t, x: p.x, y: p.y, w: p.w, h: p.h });
    });
    if (!ps.length) return;
    var base = Math.max.apply(null, ps.map(function (p) { return p.y + p.h; })) * vh, alto = Math.max.apply(null, ps.map(function (p) { return p.h; })) * vh, tam = alto * 0.85;
    ps.forEach(function (p, i) {
      var t = p.t.trim(), sig = ps[i + 1], ancho = (sig ? sig.x - p.x : p.w) * vw; // hasta la palabra siguiente: el espacio queda adentro
      t += " "; // también al final del renglón: sin el espacio, algunos lectores pierden el último carácter
      var natural = t.length * 0.5 * tam || 1; // cada código mide medio cuadratín
      ops.push(PDFLib.setFontAndSize(clave, tam), PDFLib.setCharacterSqueeze(Math.max(5, Math.min(1000, 100 * Math.max(ancho, p.w * vw) / natural))),
        PDFLib.setTextMatrix(1, 0, 0, 1, p.x * vw, vh - base + alto * 0.12), PDFLib.showText(PDFLib.PDFHexString.of(hexUtf16(ordenVisual(t)))));
    });
  });
  ops.push(PDFLib.endText(), PDFLib.popGraphicsState());
  pag.pushOperators.apply(pag, ops);
}

/* Hojas nuevas armadas con pedazos de páginas (varias por hoja, cuadernillo, póster, cortar en dos, una sola larga).
   hoja = { ancho, alto, piezas: [{ f, p, src: [x, y, w, h] (fracción de lo que se ve, desde arriba a la izquierda), dst: [x, y, w, h] (pt, desde abajo a la izquierda) }], lineas: [[x1, y1, x2, y2]] } */
async function paginaFuente(out, f, p, cache) {
  var k = f + ":" + p; if (cache[k]) return cache[k];
  var fu = fuentes[f], pag;
  if (fu.tipo === "pdf") pag = fu.doc.getPage(p);
  else { // una imagen se vuelve primero una página
    if (!fu.docImg) {
      fu.docImg = await PDFLib.PDFDocument.create();
      var im = /jpe?g/.test(fu.mime) ? await fu.docImg.embedJpg(fu.bytes) : await fu.docImg.embedPng(fu.bytes);
      var pi = fu.docImg.addPage([fu.ancho * fu.escala, fu.alto * fu.escala]); pi.drawImage(im, { x: 0, y: 0, width: fu.ancho * fu.escala, height: fu.alto * fu.escala });
      await fu.docImg.flush(); // sin esto la imagen no queda escrita y la página se copiaría en blanco
    }
    pag = fu.docImg.getPage(0);
  }
  return (cache[k] = pag);
}
async function pieza(out, hojaPag, pz, cache) {
  var pag = await paginaFuente(out, pz.f, pz.p, cache);
  var caja = pag.getCropBox(), w = caja.width, h = caja.height;
  var r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
  // Región vista -> región de la página sin girar
  var vx0 = pz.src[0] * vw, vx1 = (pz.src[0] + pz.src[2]) * vw, vy1 = vh - pz.src[1] * vh, vy0 = vh - (pz.src[1] + pz.src[3]) * vh;
  var a = aPagina(r, w, h, vx0, vy0), b = aPagina(r, w, h, vx1, vy1);
  var bb = { left: caja.x + Math.min(a[0], b[0]), right: caja.x + Math.max(a[0], b[0]), bottom: caja.y + Math.min(a[1], b[1]), top: caja.y + Math.max(a[1], b[1]) };
  var emb = await out.embedPage(pag, bb), d = pz.dst, op;
  if (r === 0) op = { x: d[0], y: d[1], width: d[2], height: d[3] };
  else if (r === 90) op = { x: d[0], y: d[1] + d[3], width: d[3], height: d[2], rotate: PDFLib.degrees(-90) };
  else if (r === 180) op = { x: d[0] + d[2], y: d[1] + d[3], width: d[2], height: d[3], rotate: PDFLib.degrees(180) };
  else op = { x: d[0] + d[2], y: d[1], width: d[3], height: d[2], rotate: PDFLib.degrees(90) };
  if (pz.ang || pz.escala2) {
    // Giro fino (enderezar) y/o agrandar, alrededor del centro del lugar de destino.
    var cx = d[0] + d[2] / 2, cy = d[1] + d[3] / 2, a = (pz.ang || 0) * Math.PI / 180, k = pz.escala2 || 1;
    var ox = (op.x - cx) * k, oy = (op.y - cy) * k;
    op.x = cx + ox * Math.cos(a) - oy * Math.sin(a); op.y = cy + ox * Math.sin(a) + oy * Math.cos(a);
    op.width *= k; op.height *= k; op.rotate = PDFLib.degrees((op.rotate ? op.rotate.angle : 0) + (pz.ang || 0));
  }
  hojaPag.drawPage(emb, op);
}

/* Adjuntos: quitar por nombre (árbol de nombres EmbeddedFiles y lista /AF) y agregar nuevos. */
function quitarAdjuntos(doc, nombres) {
  if (!nombres || !nombres.length) return;
  var ctx = doc.context, N = PDFLib.PDFName, cat = doc.catalog;
  var nombreDe = function (fs) {
    fs = ctx.lookup(fs); if (!fs || !fs.get) return null;
    var uf = fs.get(N.of("UF")) || fs.get(N.of("F")); return uf ? (uf.decodeText ? uf.decodeText() : String(uf)) : null;
  };
  var sale = function (clave, fs) {
    if (nombres[0] === "*") return true;
    var k = clave && (clave.decodeText ? clave.decodeText() : String(clave)); return nombres.indexOf(k) >= 0 || nombres.indexOf(nombreDe(fs)) >= 0;
  };
  var podar = function (nodo) {
    nodo = ctx.lookup(nodo); if (!nodo) return;
    var arr = nodo.get(N.of("Names"));
    if (arr) { arr = ctx.lookup(arr); var nuevo = [];
      for (var i = 0; i + 1 < arr.size(); i += 2) if (!sale(arr.get(i), arr.get(i + 1))) { nuevo.push(arr.get(i), arr.get(i + 1)); }
      nodo.set(N.of("Names"), ctx.obj(nuevo)); }
    var kids = nodo.get(N.of("Kids")); if (kids) { kids = ctx.lookup(kids); for (var k = 0; k < kids.size(); k++) podar(kids.get(k)); }
  };
  var names = cat.get(N.of("Names")); names = names && ctx.lookup(names);
  if (names) { var ef = names.get(N.of("EmbeddedFiles")); if (ef) podar(ef); }
  var af = cat.get(N.of("AF")); if (af) { af = ctx.lookup(af); var queda = []; for (var j = 0; j < af.size(); j++) if (nombres[0] !== "*" && nombres.indexOf(nombreDe(af.get(j))) < 0) queda.push(af.get(j)); cat.set(N.of("AF"), ctx.obj(queda)); }
}

/* Marcadores: reemplaza el árbol de marcadores. lista = [{ titulo, pagina, nivel }] en orden. */
function escribirMarcadores(doc, lista) {
  var ctx = doc.context, N = PDFLib.PDFName, pags = doc.getPages(), raiz = { hijos: [] }, pila = [raiz];
  lista.forEach(function (m) {
    while (pila.length - 1 > m.nivel) pila.pop();
    var nodo = { titulo: m.titulo, pagina: m.pagina, hijos: [] };
    pila[pila.length - 1].hijos.push(nodo); pila.push(nodo);
  });
  var total = function (n) { return n.hijos.reduce(function (t, h) { return t + 1 + total(h); }, 0); };
  var ref = ctx.nextRef();
  var crear = function (nodos, padre) {
    var refs = nodos.map(function () { return ctx.nextRef(); });
    nodos.forEach(function (n, i) {
      var pg = pags[Math.max(0, Math.min(pags.length - 1, n.pagina))];
      var d = ctx.obj({ Parent: padre, Dest: [pg.ref, "XYZ", null, null, null] });
      d.set(N.of("Title"), PDFLib.PDFHexString.fromText(n.titulo || " "));
      if (i > 0) d.set(N.of("Prev"), refs[i - 1]);
      if (i < nodos.length - 1) d.set(N.of("Next"), refs[i + 1]);
      if (n.hijos.length) { var h = crear(n.hijos, refs[i]); d.set(N.of("First"), h[0]); d.set(N.of("Last"), h[h.length - 1]); d.set(N.of("Count"), PDFLib.PDFNumber.of(total(n))); }
      ctx.assign(refs[i], d);
    });
    return refs;
  };
  if (!lista.length) { doc.catalog.delete(N.of("Outlines")); return; }
  var top = crear(raiz.hijos, ref);
  ctx.assign(ref, ctx.obj({ Type: "Outlines", First: top[0], Last: top[top.length - 1], Count: total(raiz) }));
  doc.catalog.set(N.of("Outlines"), ref);
  doc.catalog.set(N.of("PageMode"), N.of("UseOutlines"));
}
/* Página(s) de índice al principio, con el número de página de cada marcador y un enlace a cada uno. */
async function agregarIndice(doc, lista, titulo) {
  var fu = await doc.embedFont(PDFLib.StandardFonts.Helvetica), fb = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var primera = doc.getPage(0), tam = primera.getSize(), W = Math.min(tam.width, tam.height) === tam.width ? tam.width : 595.28, H = tam.width < tam.height ? tam.height : 841.89;
  var porHoja = Math.floor((H - 160) / 20), hojas = Math.max(1, Math.ceil(lista.length / porHoja));
  for (var k = 0; k < hojas; k++) {
    var p = doc.insertPage(k, [W, H]);
    if (k === 0) (await textoPdf(doc, titulo, "Helvetica", true)).dibujar(p, 60, H - 80, { tam: 22, color: [0, 0, 0] });
    var deHoja = lista.slice(k * porHoja, (k + 1) * porHoja);
    for (var i = 0; i < deHoja.length; i++) {
      var m = deHoja[i], y = H - 120 - i * 20, x = 60 + m.nivel * 16, num = String(m.pagina + 1 + hojas), tw = fu.widthOfTextAtSize(num, 11);
      // El título en cualquier alfabeto (textoPdf); si no entra, se acorta con "…".
      var t = m.titulo, tx = await textoPdf(doc, t, "Helvetica", false), lim = W - 140 - x;
      for (var vuelta = 0; vuelta < 6 && t.length > 3 && tx.ancho(11) > lim; vuelta++) { t = Array.from(t).slice(0, Math.max(3, Math.floor(Array.from(t).length * lim / tx.ancho(11)) - 1)).join("") + "…"; tx = await textoPdf(doc, t, "Helvetica", false); }
      tx.dibujar(p, x, y, { tam: 11, color: [0, 0, 0] });
      // Línea de puntos hasta el número (cada punto en su lugar, para que no se pase).
      for (var px = Math.ceil((x + tx.ancho(11) + 8) / 5) * 5; px < W - 60 - tw - 6; px += 5) p.drawText(".", { x: px, y: y, size: 11, font: fu, color: PDFLib.rgb(0.6, 0.6, 0.6) });
      p.drawText(num, { x: W - 60 - tw, y: y, size: 11, font: fu });
      var destino = doc.getPage(m.pagina + hojas), ctx = doc.context;
      var link = ctx.register(ctx.obj({ Type: "Annot", Subtype: "Link", Rect: [x, y - 4, W - 60, y + 13], Border: [0, 0, 0], Dest: [destino.ref, "XYZ", null, null, null] }));
      var annots = p.node.get(PDFLib.PDFName.of("Annots"));
      if (!annots) { annots = ctx.obj([]); p.node.set(PDFLib.PDFName.of("Annots"), annots); }
      annots.push(link);
    }
  }
  return hojas;
}

/* Quitar anotaciones por tipo y fijar (aplanar) las que quedan: su dibujo pasa a ser parte de la página. */
var TIPOS_ANOT = {
  comentarios: ["Text", "FreeText", "Popup"],
  resaltados: ["Highlight", "Underline", "StrikeOut", "Squiggly"],
  dibujos: ["Ink", "Square", "Circle", "Line", "Polygon", "PolyLine", "Stamp"],
  enlaces: ["Link"]
};
function limpiarDoc(doc, op) {
  var N = PDFLib.PDFName, ctx = doc.context, fuera = [];
  (op.quitar || []).forEach(function (k) { fuera = fuera.concat(TIPOS_ANOT[k] || []); });
  if (op.aplanar) { try { doc.getForm().flatten(); } catch (e) {} }
  doc.getPages().forEach(function (pag) {
    var lista = pag.node.get(N.of("Annots")); if (!lista) return;
    lista = ctx.lookup(lista); var quedan = [];
    for (var i = 0; i < lista.size(); i++) {
      var ref = lista.get(i), a = ctx.lookup(ref); if (!a || !a.get) continue;
      var tipo = a.get(N.of("Subtype")); tipo = tipo ? tipo.asString().replace(/^\//, "") : "";
      if (fuera.indexOf(tipo) >= 0) continue;
      if (op.aplanar && tipo !== "Widget" && tipo !== "Link" && tipo !== "Popup" && aplanarAnotacion(pag, a)) continue;
      quedan.push(ref);
    }
    // Los globos (Popup) de anotaciones que ya no están se van también.
    quedan = quedan.filter(function (ref) {
      var a = ctx.lookup(ref), t = a.get(N.of("Subtype")); if (!t || t.asString() !== "/Popup") return true;
      var padre = a.get(N.of("Parent")); return !!padre && quedan.some(function (r) { return r === padre || (r.toString && padre.toString && r.toString() === padre.toString()); });
    });
    if (quedan.length) pag.node.set(N.of("Annots"), ctx.obj(quedan)); else pag.node.delete(N.of("Annots"));
  });
}
function aplanarAnotacion(pag, a) {
  var N = PDFLib.PDFName, ctx = pag.doc.context;
  var flags = a.get(N.of("F")); if (flags && (flags.asNumber() & 2)) return true; // oculta: se va
  var ap = a.get(N.of("AP")); if (!ap) return false;
  ap = ctx.lookup(ap); var nref = ap.get(N.of("N")); if (!nref) return false;
  var n = ctx.lookup(nref);
  if (n && !(n instanceof PDFLib.PDFStream) && n.get) { // varios estados: el elegido (AS)
    var as = a.get(N.of("AS")); if (!as) return false; nref = n.get(as); n = ctx.lookup(nref); if (!nref) return false;
  }
  if (!(n instanceof PDFLib.PDFStream)) return false;
  var rect = ctx.lookup(a.get(N.of("Rect"))).asRectangle ? ctx.lookup(a.get(N.of("Rect"))).asRectangle() : null; if (!rect) return false;
  var bb = n.dict.get(N.of("BBox")); bb = bb ? ctx.lookup(bb).asRectangle() : { x: 0, y: 0, width: rect.width, height: rect.height };
  var m = n.dict.get(N.of("Matrix")), M = m ? ctx.lookup(m).asArray().map(function (v) { return v.asNumber(); }) : [1, 0, 0, 1, 0, 0];
  var pts = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(function (q) { return [M[0] * q[0] + M[2] * q[1] + M[4], M[1] * q[0] + M[3] * q[1] + M[5]]; });
  var tx0 = Math.min.apply(null, pts.map(function (q) { return q[0]; })), tx1 = Math.max.apply(null, pts.map(function (q) { return q[0]; }));
  var ty0 = Math.min.apply(null, pts.map(function (q) { return q[1]; })), ty1 = Math.max.apply(null, pts.map(function (q) { return q[1]; }));
  if (tx1 - tx0 <= 0 || ty1 - ty0 <= 0) return false;
  var sx = rect.width / (tx1 - tx0), sy = rect.height / (ty1 - ty0);
  var nombre = pag.node.newXObject("Fm", nref);
  pag.pushOperators(PDFLib.pushGraphicsState(), PDFLib.concatTransformationMatrix(sx, 0, 0, sy, rect.x - tx0 * sx, rect.y - ty0 * sy), PDFLib.drawObject(nombre), PDFLib.popGraphicsState());
  return true;
}

/* Colores sin perder el texto: un rectángulo del tamaño de la hoja con un modo de fusión (como en el diseño gráfico).
   Gris: Saturación con gris · Invertir: Diferencia con blanco · Fondo: Multiplicar con el color · Texto: Trama con el color · Brillo: Trama/Multiplicar con gris. */
var FUSION = { grises: "Saturation", invertir: "Difference", fondo: "Multiply", texto: "Screen", aclarar: "Screen", oscurecer: "Multiply" };
function coloresEnPagina(pag, c) {
  var caja = pag.getCropBox();
  { // (28/11) en todos los modos, no solo al invertir: sin un fondo pintado, la escala de grises dejaba la hoja gris
    // La hoja de los visores es "papel" sin pintar: se pinta de blanco por debajo de todo para que también se invierta.
    var ctx = pag.doc.context;
    var blanco = ctx.register(ctx.contentStream([PDFLib.pushGraphicsState(), PDFLib.setFillingGrayscaleColor(1), PDFLib.rectangle(caja.x, caja.y, caja.width, caja.height), PDFLib.fill(), PDFLib.popGraphicsState()]));
    pag.node.normalizedEntries(); var cont = pag.node.Contents();
    if (cont instanceof PDFLib.PDFArray) cont.insert(0, blanco);
  }
  // (28/11) pdf-lib solo acepta sus 12 modos de fusión y "Saturation" (escala de grises) no está: el estado gráfico se arma a
  // mano con el modo que sea. Antes la escala de grises salía como un rectángulo gris liso que tapaba toda la hoja.
  var gs = pag.node.newExtGState("GS", pag.doc.context.obj({ Type: "ExtGState", BM: FUSION[c.modo] }));
  pag.pushOperators(PDFLib.pushGraphicsState(), PDFLib.setGraphicsState(gs), PDFLib.setFillingRgbColor(c.color[0], c.color[1], c.color[2]),
    PDFLib.rectangle(caja.x, caja.y, caja.width, caja.height), PDFLib.fill(), PDFLib.popGraphicsState());
}

/* Colores (20/11): "Blanco y negro puro" y "Brillo, contraste y saturación" cambian los colores por dentro del PDF,
   no con una capa encima: se reescriben los operadores de color del contenido (g, rg, k, cs, sc, scn y los de trazo),
   se recolorea cada imagen (también las metidas en el contenido, BI…EI, que pasan a ser imágenes comunes), los
   degradados (sh, patrones de degradado y de dibujo), las tintas planas (Separation, DeviceN) y las anotaciones de las
   páginas elegidas. El texto sigue siendo texto y se puede seleccionar.
   Las cuentas son las de los filtros de CSS de la vista previa: saturate(s) contrast(c) brightness(b), en ese orden. */
function funcionColor(c) {
  var lim = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  if (c.modo === "bn") return function (r, g, b) { var v = 0.2126 * r + 0.7152 * g + 0.0722 * b >= 0.5 ? 1 : 0; return [v, v, v]; };
  var s = c.sat, k = c.con, br = c.bri;
  return function (r, g, b) {
    var r1 = lim((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b);
    var g1 = lim((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b);
    var b1 = lim((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b);
    var ct = function (x) { return lim(lim((x - 0.5) * k + 0.5) * br); };
    return [ct(r1), ct(g1), ct(b1)];
  };
}
function colorEnEspacio(f, n, v) { // v: componentes de un espacio de n canales (1 gris, 3 RGB, 4 CMYK); vuelve en el mismo
  if (n === 1) return [f(v[0], v[0], v[0])[0]];
  if (n === 3) return f(v[0], v[1], v[2]);
  var kk = v[3], o = f((1 - v[0]) * (1 - kk), (1 - v[1]) * (1 - kk), (1 - v[2]) * (1 - kk)), K = 1 - Math.max(o[0], o[1], o[2]);
  if (K >= 1) return [0, 0, 0, 1];
  return [(1 - o[0] - K) / (1 - K), (1 - o[1] - K) / (1 - K), (1 - o[2] - K) / (1 - K), K];
}
function numPdf(x) { var t = (Math.round(x * 10000) / 10000).toString(); return t === "-0" ? "0" : t; }
function numsDe(a) { return a ? a.asArray().map(function (x) { return x.asNumber(); }) : null; }

/* Funciones de PDF (tipos 0, 2, 3 y 4), para los degradados y las tintas planas. */
function evalFuncion(ctx, fn, xs) {
  var N = PDFLib.PDFName; fn = fn instanceof PDFLib.PDFRef ? ctx.lookup(fn) : fn;
  if (fn instanceof PDFLib.PDFArray) return fn.asArray().map(function (g) { return evalFuncion(ctx, g, xs)[0]; });
  var d = fn instanceof PDFLib.PDFStream ? fn.dict : fn, tipo = d.lookup(N.of("FunctionType")).asNumber(), dom = numsDe(d.lookup(N.of("Domain"))) || [0, 1], rango = numsDe(d.lookup(N.of("Range")));
  xs = xs.map(function (x, i) { return Math.min(Math.max(x, dom[2 * i]), dom[2 * i + 1]); });
  var out;
  if (tipo === 2) {
    var c0 = numsDe(d.lookup(N.of("C0"))) || [0], c1 = numsDe(d.lookup(N.of("C1"))) || [1], ne = d.lookup(N.of("N")).asNumber(), p = Math.pow(xs[0], ne);
    out = c0.map(function (a, j) { return a + p * (c1[j] - a); });
  } else if (tipo === 3) {
    var fs = d.lookup(N.of("Functions")).asArray(), lim = numsDe(d.lookup(N.of("Bounds"))) || [], enc = numsDe(d.lookup(N.of("Encode"))), x = xs[0], k = 0;
    while (k < lim.length && x >= lim[k]) k++;
    var a0 = k === 0 ? dom[0] : lim[k - 1], a1 = k === lim.length ? dom[1] : lim[k];
    var e = a1 === a0 ? enc[2 * k] : enc[2 * k] + (x - a0) * (enc[2 * k + 1] - enc[2 * k]) / (a1 - a0);
    out = evalFuncion(ctx, fs[k], [e]);
  } else if (tipo === 0) {
    if (!fn.__muestras) {
      var tam = numsDe(d.lookup(N.of("Size"))), bps = d.lookup(N.of("BitsPerSample")).asNumber(), byts = bytesContenido(ctx, fn), nOut = rango.length / 2, total = tam.reduce(function (t, x) { return t * x; }, 1) * nOut, m = new Float64Array(total), max = Math.pow(2, bps) - 1;
      for (var q = 0, bit = 0; q < total; q++) { var v = 0; for (var b = 0; b < bps; b++, bit++) v = v * 2 + ((byts[bit >> 3] >> (7 - (bit & 7))) & 1); m[q] = v / max; }
      fn.__muestras = { tam: tam, m: m, nOut: nOut };
    }
    var M = fn.__muestras, encd = numsDe(d.lookup(N.of("Encode"))), deco = numsDe(d.lookup(N.of("Decode"))) || rango, idx = 0, paso = 1, t0 = null, fr = 0;
    for (var i = 0; i < xs.length; i++) {
      var e0 = encd ? encd[2 * i] : 0, e1 = encd ? encd[2 * i + 1] : M.tam[i] - 1, ex = e0 + (xs[i] - dom[2 * i]) * (e1 - e0) / ((dom[2 * i + 1] - dom[2 * i]) || 1);
      ex = Math.min(Math.max(ex, 0), M.tam[i] - 1);
      if (i === 0 && xs.length === 1) { t0 = Math.floor(ex); fr = ex - t0; }
      idx += Math.round(ex) * paso; paso *= M.tam[i];
    }
    out = [];
    for (var j = 0; j < M.nOut; j++) {
      var s = t0 !== null ? M.m[t0 * M.nOut + j] * (1 - fr) + (fr > 0 ? M.m[Math.min(t0 + 1, M.tam[0] - 1) * M.nOut + j] * fr : 0) : M.m[idx * M.nOut + j];
      out.push(deco[2 * j] + s * (deco[2 * j + 1] - deco[2 * j]));
    }
  } else if (tipo === 4) {
    if (!fn.__ps) fn.__ps = psCompilar(new TextDecoder("latin1").decode(bytesContenido(ctx, fn)));
    out = psCorrer(fn.__ps, xs.slice());
  } else out = xs;
  if (rango) out = out.map(function (v, j) { return rango[2 * j] == null ? v : Math.min(Math.max(v, rango[2 * j]), rango[2 * j + 1]); });
  return out;
}
function psCompilar(t) {
  var toks = t.replace(/[{}]/g, function (x) { return " " + x + " "; }).trim().split(/\s+/), i = 0;
  var bloque = function () { var b = []; while (i < toks.length) { var k = toks[i++]; if (k === "{") b.push(bloque()); else if (k === "}") return b; else b.push(isNaN(+k) ? k : +k); } return b; };
  var r = bloque(); return r.length === 1 && Array.isArray(r[0]) ? r[0] : r;
}
function psCorrer(prog, s) {
  var F = {
    add: function () { var b = s.pop(); s.push(s.pop() + b); }, sub: function () { var b = s.pop(); s.push(s.pop() - b); }, mul: function () { s.push(s.pop() * s.pop()); },
    div: function () { var b = s.pop(); s.push(s.pop() / b); }, idiv: function () { var b = s.pop(); s.push(Math.trunc(s.pop() / b)); }, mod: function () { var b = s.pop(); s.push(s.pop() % b); },
    neg: function () { s.push(-s.pop()); }, abs: function () { s.push(Math.abs(s.pop())); }, ceiling: function () { s.push(Math.ceil(s.pop())); }, floor: function () { s.push(Math.floor(s.pop())); },
    round: function () { s.push(Math.round(s.pop())); }, truncate: function () { s.push(Math.trunc(s.pop())); }, sqrt: function () { s.push(Math.sqrt(s.pop())); },
    sin: function () { s.push(Math.sin(s.pop() * Math.PI / 180)); }, cos: function () { s.push(Math.cos(s.pop() * Math.PI / 180)); },
    atan: function () { var b = s.pop(), a = s.pop(), r = Math.atan2(a, b) * 180 / Math.PI; s.push(r < 0 ? r + 360 : r); },
    exp: function () { var b = s.pop(); s.push(Math.pow(s.pop(), b)); }, ln: function () { s.push(Math.log(s.pop())); }, log: function () { s.push(Math.log10(s.pop())); },
    cvi: function () { s.push(Math.trunc(s.pop())); }, cvr: function () {},
    eq: function () { s.push(s.pop() === s.pop()); }, ne: function () { s.push(s.pop() !== s.pop()); },
    gt: function () { var b = s.pop(); s.push(s.pop() > b); }, ge: function () { var b = s.pop(); s.push(s.pop() >= b); }, lt: function () { var b = s.pop(); s.push(s.pop() < b); }, le: function () { var b = s.pop(); s.push(s.pop() <= b); },
    and: function () { var b = s.pop(), a = s.pop(); s.push(typeof a === "boolean" ? a && b : a & b); }, or: function () { var b = s.pop(), a = s.pop(); s.push(typeof a === "boolean" ? a || b : a | b); },
    xor: function () { var b = s.pop(), a = s.pop(); s.push(typeof a === "boolean" ? a !== b : a ^ b); }, not: function () { var a = s.pop(); s.push(typeof a === "boolean" ? !a : ~a); },
    bitshift: function () { var b = s.pop(), a = s.pop(); s.push(b >= 0 ? a << b : a >> -b); }, true: function () { s.push(true); }, false: function () { s.push(false); },
    pop: function () { s.pop(); }, exch: function () { var b = s.pop(), a = s.pop(); s.push(b, a); }, dup: function () { s.push(s[s.length - 1]); },
    copy: function () { var n = s.pop(); s.push.apply(s, s.slice(s.length - n)); }, index: function () { var n = s.pop(); s.push(s[s.length - 1 - n]); },
    roll: function () { var j = s.pop(), n = s.pop(); if (!n) return; var p = s.splice(s.length - n, n); j = ((j % n) + n) % n; s.push.apply(s, p.slice(n - j).concat(p.slice(0, n - j))); }
  };
  var correr = function (p) {
    for (var i = 0; i < p.length; i++) {
      var x = p[i];
      if (typeof x === "number" || Array.isArray(x)) { s.push(x); continue; }
      if (x === "if") { var b = s.pop(); if (s.pop()) correr(b); continue; }
      if (x === "ifelse") { var b2 = s.pop(), b1 = s.pop(); correr(s.pop() ? b1 : b2); continue; }
      if (F[x]) F[x]();
    }
  };
  correr(prog); return s.map(Number);
}

/* Qué es un espacio de color y cómo se pasa a RGB. n = componentes; aRgb(v) con v en el rango del espacio;
   inicial = el color que pone "cs" solo; convertir = no es gris/RGB/CMYK: el contenido se pasa a DeviceRGB. */
function infoCs(ctx, cs, res, prof) {
  var N = PDFLib.PDFName; prof = prof || 0; if (prof > 5) return null;
  if (cs instanceof PDFLib.PDFRef) cs = ctx.lookup(cs);
  var id = function (v) { return v.slice(); };
  var gris = { n: 1, dev: "DeviceGray", aDest: id, aRgb: function (v) { return [v[0], v[0], v[0]]; } }, rgb = { n: 3, dev: "DeviceRGB", aDest: id, aRgb: function (v) { return v.slice(0, 3); } };
  var cmyk = { n: 4, dev: "DeviceCMYK", aDest: id, aRgb: function (v) { return [(1 - v[0]) * (1 - v[3]), (1 - v[1]) * (1 - v[3]), (1 - v[2]) * (1 - v[3])]; } };
  gris.dest = gris; rgb.dest = rgb; cmyk.dest = cmyk;
  if (cs instanceof PDFLib.PDFName) {
    var nm = cs.asString(), F = { "/DeviceGray": gris, "/G": gris, "/CalGray": gris, "/DeviceRGB": rgb, "/RGB": rgb, "/CalRGB": rgb, "/DeviceCMYK": cmyk, "/CMYK": cmyk };
    if (F[nm]) return F[nm];
    var tabla = res && res.lookup && res.lookup(N.of("ColorSpace")), x = tabla && tabla.lookup && tabla.lookup(N.of(nm.slice(1)));
    return x ? infoCs(ctx, x, res, prof + 1) : null;
  }
  if (!(cs instanceof PDFLib.PDFArray) || !cs.size()) return null;
  var t = cs.lookup(0); t = t && t.asString ? t.asString() : "";
  if (t === "/CalGray") return gris;
  if (t === "/CalRGB") return rgb;
  if (t === "/ICCBased") { var st = cs.lookup(1), nn = st && st.dict && st.dict.lookup(N.of("N")); nn = nn ? nn.asNumber() : 0; return nn === 1 ? gris : nn === 3 ? rgb : nn === 4 ? cmyk : null; }
  if (t === "/Indexed" || t === "/I") {
    var base = infoCs(ctx, cs.get(1), res, prof + 1), alto = cs.lookup(2).asNumber(), tab = cs.lookup(3), tb;
    if (!base) return null;
    if (tab instanceof PDFLib.PDFHexString || tab instanceof PDFLib.PDFString) tb = tab.asBytes(); else if (tab && tab.dict) tb = bytesContenido(ctx, tab); else return null;
    var entrada = function (v) { var i = Math.min(Math.max(Math.round(v[0]), 0), alto), c = []; for (var q = 0; q < base.n; q++) c.push((tb[i * base.n + q] || 0) / 255); return c; };
    return { n: 1, indexado: true, base: base, alto: alto, inicial: [0], convertir: true, dest: base.dest,
      aDest: function (v) { return base.aDest(entrada(v)); }, aRgb: function (v) { return base.aRgb(entrada(v)); } };
  }
  if (t === "/Separation" || t === "/DeviceN") {
    var n = t === "/Separation" ? 1 : cs.lookup(1).size(), alt = infoCs(ctx, cs.get(2), res, prof + 1), tinta = cs.get(3);
    var nombre = t === "/Separation" ? cs.lookup(1).asString() : null;
    if (!alt) return null;
    var cache = new Map(), ini = []; for (var q2 = 0; q2 < n; q2++) ini.push(1);
    var enAlt = function (v) { // la tinta en el espacio alternativo (lo que muestran los visores)
      var k = v.join(","), r = cache.get(k); if (r) return r;
      if (nombre === "/None") r = null; else try { r = evalFuncion(ctx, tinta, v); } catch (e) { r = null; }
      if (cache.size < 70000) cache.set(k, r); return r;
    };
    return { n: n, inicial: ini, convertir: true, dest: alt.dest,
      aDest: function (v) { var a = enAlt(v); return a ? alt.aDest(a) : alt.dest.aDest(alt.dest.n === 4 ? [0, 0, 0, 0] : alt.dest.n === 3 ? [1, 1, 1] : [1]); },
      aRgb: function (v) { var a = enAlt(v); return a ? alt.aRgb(a) : [1, 1, 1]; } };
  }
  return null;
}

/* En blanco y negro lo que es CMYK se escribe en gris: un negro CMYK (K=100) se ve gris muy oscuro, no negro. */
var GRIS_BN = { n: 1, dev: "DeviceGray" }, MODO_BN = false;
function destDe(info) { return MODO_BN && info.dest.n === 4 ? GRIS_BN : info.dest; }
function valsDest(info, v) { if (destDe(info) === GRIS_BN) { var c = info.aRgb(v); return [0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]]; } return info.aDest(v); }
var COLOR_OPS = { g: [1, 0, "DeviceGray"], G: [1, 1, "DeviceGray"], rg: [3, 0, "DeviceRGB"], RG: [3, 1, "DeviceRGB"], k: [4, 0, "DeviceCMYK"], K: [4, 1, "DeviceCMYK"] };
var ABREV_IMG = { BPC: "BitsPerComponent", CS: "ColorSpace", D: "Decode", DP: "DecodeParms", F: "Filter", H: "Height", IM: "ImageMask", I: "Interpolate", W: "Width", L: "Length" };
var ABREV_VAL = { G: "DeviceGray", RGB: "DeviceRGB", CMYK: "DeviceCMYK", I: "Indexed", AHx: "ASCIIHexDecode", A85: "ASCII85Decode", LZW: "LZWDecode", Fl: "FlateDecode", RL: "RunLengthDecode", CCF: "CCITTFaxDecode", DCT: "DCTDecode" };
async function recolorearContenido(ctx, bytes, res, f, prefijo, nuevasImg) {
  var N = PDFLib.PDFName, n = bytes.length, i = 0, partes = [], desde = 0, ops = [], esp = [null, null], pila = [];
  var GRIS = infoCs(ctx, N.of("DeviceGray"));
  esp = [GRIS, GRIS];
  var ws = function (c) { return c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32; };
  var delim = function (c) { return c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37; };
  var texto = function (a, b) { var t = ""; for (var q = a; q < b; q++) t += String.fromCharCode(bytes[q]); return t; };
  var enc = new TextEncoder();
  var reemplazar = function (ini, fin, nuevo) { partes.push(bytes.subarray(desde, ini), enc.encode(nuevo)); desde = fin; };
  var destOp = function (inf, v, trazo) { return colorEnEspacio(f, destDe(inf).n, valsDest(inf, v)).map(numPdf).join(" ") + (trazo ? " SC" : " sc"); };
  if (prefijo) partes.push(enc.encode(prefijo));
  while (i < n) {
    var c = bytes[i];
    if (ws(c)) { i++; continue; }
    if (c === 37) { while (i < n && bytes[i] !== 10 && bytes[i] !== 13) i++; continue; }
    if (c === 40) { var dep = 0, s0 = i; for (; i < n; i++) { if (bytes[i] === 92) { i++; continue; } if (bytes[i] === 40) dep++; else if (bytes[i] === 41 && --dep === 0) { i++; break; } } ops.push({ i: s0 }); continue; }
    if (c === 60 && bytes[i + 1] === 60) { ops.push({ i: i }); i += 2; continue; }
    if (c === 62 && bytes[i + 1] === 62) { i += 2; continue; }
    if (c === 60) { var s1 = i; while (i < n && bytes[i] !== 62) i++; i++; ops.push({ i: s1 }); continue; }
    if (c === 91 || c === 93 || c === 123 || c === 125) { if (c === 91) ops.push({ i: i }); i++; continue; }
    if (c === 47) { var s2 = i; i++; while (i < n && !ws(bytes[i]) && !delim(bytes[i])) i++; ops.push({ i: s2, nombre: texto(s2, i) }); continue; }
    var s3 = i; while (i < n && !ws(bytes[i]) && !delim(bytes[i])) i++;
    if (i === s3) { i++; continue; }
    var tok = texto(s3, i);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(tok)) { ops.push({ i: s3, v: parseFloat(tok) }); continue; }
    if (tok === "BI") { // imagen metida en el contenido: pasa a ser una imagen común (con su nombre en los recursos) y se recolorea como las demás
      var j = i, m = null;
      while (j < n - 1) { if (bytes[j] === 73 && bytes[j + 1] === 68 && ws(bytes[j - 1]) && (j + 2 >= n || ws(bytes[j + 2]))) { m = j; break; } j++; }
      if (m === null) { i = n; break; }
      var dictTxt = texto(i, m), ini = m + 3, largo = null, md = /\/(?:L|Length)\s+(\d+)/.exec(dictTxt);
      if (md) largo = +md[1];
      var fin = largo != null ? ini + largo : null;
      if (fin == null) { var e = ini; while (e < n - 1 && !(bytes[e] === 69 && bytes[e + 1] === 73 && ws(bytes[e - 1]) && (e + 2 >= n || ws(bytes[e + 2]) || delim(bytes[e + 2])))) e++; fin = e - 1; }
      var finEI = fin; while (finEI < n - 1 && !(bytes[finEI] === 69 && bytes[finEI + 1] === 73)) finEI++;
      var dic = {}, tk = dictTxt.match(/\/[^\s\/\[\]<>()]+|\[[^\]]*\]|[-+.\d]+|true|false/g) || [];
      for (var q = 0; q + 1 < tk.length; q += 2) {
        var clave = tk[q].slice(1); clave = ABREV_IMG[clave] || clave;
        var val = tk[q + 1], conv = function (x) { if (x[0] === "/") { var y = x.slice(1); return N.of(ABREV_VAL[y] || y); } if (x === "true") return true; if (x === "false") return false; return +x; };
        if (val[0] === "[") { var inner = val.slice(1, -1).match(/\/[^\s\/\[\]]+|[-+.\d]+/g) || []; dic[clave] = ctx.obj(inner.map(conv)); }
        else dic[clave] = conv(val);
      }
      var cs0 = dic.ColorSpace; // un nombre de los recursos se resuelve ahí
      if (cs0 instanceof PDFLib.PDFName && !/^\/Device/.test(cs0.asString()) && !/^\/Indexed/.test(cs0.asString())) { var tbl = res && res.lookup(N.of("ColorSpace")), rcs = tbl && tbl.get(N.of(cs0.asString().slice(1))); if (rcs) dic.ColorSpace = rcs; }
      delete dic.Length; dic.Type = "XObject"; dic.Subtype = "Image";
      var stImg = PDFLib.PDFRawStream.of(ctx.obj(dic), bytes.slice(ini, Math.max(ini, fin)));
      var ref = ctx.register(stImg), nombreImg = "FmIn" + (nuevasImg.length + 1) + "x" + ref.objectNumber;
      nuevasImg.push([nombreImg, ref]);
      reemplazar(s3, Math.min(n, finEI + 2), "/" + nombreImg + " Do");
      i = Math.min(n, finEI + 2); ops = []; continue;
    }
    var op = COLOR_OPS[tok], cual = null;
    if (op) { cual = op[1]; var io = infoCs(ctx, N.of(op[2])); esp[cual] = destDe(io) !== io.dest ? Object.assign({}, io, { convertir: true }) : io; }
    else if (tok === "cs" || tok === "CS") {
      cual = tok === "cs" ? 0 : 1; var on = ops.length && ops[ops.length - 1]; var info = on && on.nombre ? infoCs(ctx, N.of(on.nombre.slice(1)), res) : null;
      if (on && on.nombre === "/Pattern") info = null;
      esp[cual] = info;
      if (info && info.convertir) { reemplazar(on.i, i, "/" + destDe(info).dev + " " + tok + " " + destOp(info, info.inicial, cual === 1)); }
      else if (info && destDe(info) !== info.dest) { info = Object.assign({}, info, { convertir: true }); esp[cual] = info; reemplazar(on.i, i, "/DeviceGray " + tok + " " + destOp(info, [0, 0, 0, 1], cual === 1)); }
      ops = []; continue;
    }
    else if (tok === "sc" || tok === "scn" || tok === "SC" || tok === "SCN") cual = tok[0] === "s" ? 0 : 1;
    else if (tok === "q") pila.push(esp.slice());
    else if (tok === "Q") { if (pila.length) esp = pila.pop(); }
    var inf = cual !== null ? esp[cual] : null;
    if (inf && ops.length >= inf.n) {
      var ult = ops.slice(-inf.n);
      if (ult.every(function (o) { return o.v != null; })) {
        var vals = ult.map(function (o) { return o.v; });
        if (inf.convertir) reemplazar(ult[0].i, i, op ? destOp(inf, vals, cual === 1).replace(/ (sc|SC)$/, cual === 1 ? " G" : " g") : destOp(inf, vals, cual === 1)); // k en blanco y negro pasa a g
        else reemplazar(ult[0].i, i, colorEnEspacio(f, inf.n, vals).map(numPdf).join(" ") + " " + tok);
      }
    }
    ops = [];
  }
  partes.push(bytes.subarray(desde));
  var tot = partes.reduce(function (t, x) { return t + x.length; }, 0), out = new Uint8Array(tot), o2 = 0;
  partes.forEach(function (x) { out.set(x, o2); o2 += x.length; });
  return out;
}
function streamNuevo(ctx, viejo, bytes) {
  var ns = ctx.flateStream(bytes);
  viejo.dict.entries().forEach(function (e) { var k = e[0].asString(); if (k !== "/Filter" && k !== "/DecodeParms" && k !== "/Length") ns.dict.set(e[0], e[1]); });
  return ns;
}
/* Quita el predictor PNG o TIFF de unos datos ya descomprimidos (pdf-lib no lo hace). */
function sinPredictor(b, dp, anchoMuestras, comps, bpc) {
  var N = PDFLib.PDFName, pred = dp && dp.lookup(N.of("Predictor")); pred = pred ? pred.asNumber() : 1;
  if (pred < 2) return b;
  var col = dp.lookup(N.of("Columns")), co = dp.lookup(N.of("Colors")), bp = dp.lookup(N.of("BitsPerComponent"));
  var cols = col ? col.asNumber() : anchoMuestras, nc = co ? co.asNumber() : comps, bb = bp ? bp.asNumber() : bpc;
  var bpp = Math.max(1, Math.ceil(nc * bb / 8)), fila = Math.ceil(cols * nc * bb / 8);
  if (pred === 2) { if (bb !== 8) return b; var o = b.slice(); for (var r = 0; r * fila < o.length; r++) for (var x = bpp; x < fila; x++) o[r * fila + x] = (o[r * fila + x] + o[r * fila + x - bpp]) & 255; return o; }
  var filas = Math.floor(b.length / (fila + 1)), out = new Uint8Array(filas * fila), prev = new Uint8Array(fila);
  for (var r2 = 0; r2 < filas; r2++) {
    var t = b[r2 * (fila + 1)], src = r2 * (fila + 1) + 1, cur = out.subarray(r2 * fila, (r2 + 1) * fila);
    for (var x2 = 0; x2 < fila; x2++) {
      var a = x2 >= bpp ? cur[x2 - bpp] : 0, up = prev[x2], c = x2 >= bpp ? prev[x2 - bpp] : 0, v = b[src + x2], p;
      if (t === 0) p = 0; else if (t === 1) p = a; else if (t === 2) p = up; else if (t === 3) p = (a + up) >> 1;
      else { var pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[x2] = (v + p) & 255;
    }
    prev = cur;
  }
  return out;
}
/* JPEG 2000: lo abre el decodificador de pdf.js (el mismo que dibuja las vistas previas). */
var decodificadores = null;
function cargarDecodificadores() {
  if (!decodificadores) {
    var base = new URL("../../vendor/", self.location.href).href;
    decodificadores = import(base + "pdf.image_decoders.min.mjs").then(function (m) { m.JpxImage.setOptions({ useWasm: true, useWorkerFetch: true, wasmUrl: base + "wasm/" }); return m; });
    decodificadores.catch(function () { decodificadores = null; });
  }
  return decodificadores;
}
async function recolorearJpx(ctx, ref, st, f) {
  var N = PDFLib.PDFName, d = st.dict, w = d.lookup(N.of("Width")).asNumber(), h = d.lookup(N.of("Height")).asNumber(), smEnDatos = d.lookup(N.of("SMaskInData"));
  var m; try { m = await cargarDecodificadores(); } catch (e) { return; }
  var datos; try { datos = await m.JpxImage.instance.decode(st.contents, { numComponents: 4, smaskInData: !!(smEnDatos && smEnDatos.asNumber()) }); } catch (e) { return; }
  var nc = Math.round(datos.length / (w * h)); if (nc < 1 || nc > 4 || datos.length < w * h * nc) return;
  var cv = new OffscreenCanvas(w, h), x = cv.getContext("2d"), img = x.createImageData(w, h), px = img.data, alfa = nc === 4 && smEnDatos && smEnDatos.asNumber() ? new Uint8Array(w * h) : null;
  for (var i = 0, j = 0; i < w * h; i++, j += nc) {
    if (nc >= 3) { px[i * 4] = datos[j]; px[i * 4 + 1] = datos[j + 1]; px[i * 4 + 2] = datos[j + 2]; } else px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = datos[j];
    px[i * 4 + 3] = 255; if (alfa) alfa[i] = datos[j + 3];
  }
  aplicarPixeles(px, f); x.putImageData(img, 0, 0);
  var nuevo = ctx.stream(new Uint8Array(await (await cv.convertToBlob({ type: "image/jpeg", quality: 0.92 })).arrayBuffer()), { Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode" });
  if (alfa) nuevo.dict.set(N.of("SMask"), ctx.register(ctx.flateStream(alfa, { Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceGray", BitsPerComponent: 8 })));
  ["SMask", "Mask", "Interpolate", "Intent"].forEach(function (k) { var vv = d.get(N.of(k)); if (vv) nuevo.dict.set(N.of(k), vv); });
  ctx.assign(ref, nuevo);
}
async function recolorearImagen(ctx, ref, st, f, res) {
  var N = PDFLib.PDFName, d = st.dict, cs = d.lookup(N.of("ColorSpace"));
  if (d.lookup(N.of("ImageMask"))) return; // máscara: se pinta con el color de relleno, que ya cambió
  var fj = d.lookup(N.of("Filter")); fj = fj instanceof PDFLib.PDFArray ? fj.lookup(fj.size() - 1) : fj;
  if (fj && fj.asString() === "/JPXDecode") return recolorearJpx(ctx, ref, st, f);
  var info = infoCs(ctx, cs, res);
  if (!info) return;
  var bpcO = d.lookup(N.of("BitsPerComponent")), bpc = bpcO ? bpcO.asNumber() : 8, w = d.lookup(N.of("Width")).asNumber(), h = d.lookup(N.of("Height")).asNumber();
  var fo = d.lookup(N.of("Filter")), filtros = !fo ? [] : fo instanceof PDFLib.PDFArray ? fo.asArray().map(function (x) { return x.asString(); }) : [fo.asString()], ultimo = filtros[filtros.length - 1];
  var deco = numsDe(d.lookup(N.of("Decode")));
  if (info.indexado) { // paleta: se cambian solo sus colores, en el espacio de su base
    var nd = destDe(info).n, tb = new Uint8Array((info.alto + 1) * nd);
    for (var p = 0; p <= info.alto; p++) { var o = colorEnEspacio(f, nd, valsDest(info, [p])); for (var q0 = 0; q0 < nd; q0++) tb[p * nd + q0] = Math.round(o[q0] * 255); }
    d.set(N.of("ColorSpace"), ctx.obj([N.of("Indexed"), N.of(destDe(info).dev), info.alto, PDFLib.PDFHexString.of(Array.from(tb, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""))]));
    return;
  }
  if (bpc === 1 && info.n === 1 && !info.convertir) { // blanco y negro de 1 bit (escaneos, fax): alcanza con cambiar los dos tonos; la compresión queda
    var dd = deco || [0, 1], a0 = f(dd[0], dd[0], dd[0])[0], a1 = f(dd[1], dd[1], dd[1])[0];
    d.set(N.of("Decode"), ctx.obj([a0, a1])); return;
  }
  var px, rgbAImg = null, base = { Type: "XObject", Subtype: "Image", Width: w, Height: h, BitsPerComponent: 8 }, nuevo;
  if (ultimo === "/DCTDecode") { // JPG (también CMYK): lo abre el navegador
    var jpg = st.contents, previos = filtros.slice(0, -1);
    if (previos.length) { var d2 = d.clone(ctx); d2.set(N.of("Filter"), ctx.obj(previos.map(function (x) { return x.slice(1); }))); d2.delete(N.of("DecodeParms")); jpg = PDFLib.decodePDFRawStream(PDFLib.PDFRawStream.of(d2, st.contents)).decode(); }
    var bm; try { bm = await createImageBitmap(new Blob([jpg], { type: "image/jpeg" })); } catch (e) { return; }
    var cv = new OffscreenCanvas(bm.width, bm.height), x = cv.getContext("2d"); x.drawImage(bm, 0, 0); if (bm.close) bm.close();
    var dt = x.getImageData(0, 0, cv.width, cv.height); px = dt.data;
    // CMYK: el navegador ya lo abre con los colores bien (también los invertidos de Adobe, que en el PDF llevan Decode [1 0…]).
    w = cv.width; h = cv.height; base.Width = w; base.Height = h;
    aplicarPixeles(px, f);
    x.putImageData(dt, 0, 0);
    base.ColorSpace = "DeviceRGB"; base.Filter = "DCTDecode";
    nuevo = ctx.stream(new Uint8Array(await (await cv.convertToBlob({ type: "image/jpeg", quality: 0.92 })).arrayBuffer()), base);
  } else {
    if (filtros.some(function (x) { return ["/JBIG2Decode", "/CCITTFaxDecode"].indexOf(x) >= 0; })) return; // son de 1 bit: ya se cambiaron arriba
    var d3 = d.clone(ctx); d3.delete(N.of("DecodeParms"));
    var crudo = filtros.length ? PDFLib.decodePDFRawStream(PDFLib.PDFRawStream.of(d3, st.contents)).decode() : st.contents;
    var dpo = d.lookup(N.of("DecodeParms")); if (dpo instanceof PDFLib.PDFArray) dpo = dpo.lookup(dpo.size() - 1);
    crudo = sinPredictor(crudo, dpo, w, info.n, bpc);
    var nc = info.n, nd2 = destDe(info).n, max = Math.pow(2, bpc) - 1, fila = Math.ceil(w * nc * bpc / 8), dc = deco || []; px = new Uint8Array(w * h * nd2);
    var cache = new Map(), v = new Array(nc);
    for (var yy = 0; yy < h; yy++) {
      var bit = yy * fila * 8;
      for (var xx = 0; xx < w; xx++) {
        var clave = 0;
        for (var k = 0; k < nc; k++) {
          var s;
          if (bpc === 8) { s = crudo[(bit >> 3)]; bit += 8; }
          else if (bpc === 16) { s = (crudo[bit >> 3] << 8) | crudo[(bit >> 3) + 1]; bit += 16; }
          else { s = 0; for (var bb = 0; bb < bpc; bb++, bit++) s = (s << 1) | ((crudo[bit >> 3] >> (7 - (bit & 7))) & 1); }
          clave = clave * (max + 1) + s;
          v[k] = dc.length ? dc[2 * k] + s * (dc[2 * k + 1] - dc[2 * k]) / max : s / max;
        }
        var r = nc <= 3 && bpc <= 8 ? cache.get(clave) : undefined;
        if (r === undefined) { var o3 = colorEnEspacio(f, nd2, valsDest(info, v)); r = 0; for (var q5 = 0; q5 < nd2; q5++) r = r * 256 + Math.round(o3[q5] * 255); if (nc <= 3 && bpc <= 8 && cache.size < 300000) cache.set(clave, r); }
        var q4 = (yy * w + xx) * nd2; for (var q6 = nd2 - 1, rr = r; q6 >= 0; q6--, rr = Math.floor(rr / 256)) px[q4 + q6] = rr % 256;
      }
    }
    var raw = px, dev = destDe(info).dev;
    if (nd2 === 3) { // RGB que quedó gris (blanco y negro, saturación −100): un solo canal
      var gris = true; for (var j = 0; j < px.length; j += 3) if (px[j] !== px[j + 1] || px[j] !== px[j + 2]) { gris = false; break; }
      if (gris) { raw = new Uint8Array(w * h); for (var a = 0, b = 0; a < px.length; a += 3) raw[b++] = px[a]; dev = "DeviceGray"; }
    }
    base.ColorSpace = dev;
    nuevo = ctx.flateStream(raw, base);
  }
  ["SMask", "Mask", "Interpolate", "Intent", "SMaskInData"].forEach(function (k) { var vv = d.get(N.of(k)); if (vv) nuevo.dict.set(N.of(k), vv); });
  ctx.assign(ref, nuevo);
}
function aplicarPixeles(px, f) {
  var cache = new Map();
  for (var i = 0; i < px.length; i += 4) {
    var clave = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2], r = cache.get(clave);
    if (r === undefined) { var o = f(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255); r = (Math.round(o[0] * 255) << 16) | (Math.round(o[1] * 255) << 8) | Math.round(o[2] * 255); if (cache.size < 300000) cache.set(clave, r); }
    px[i] = r >> 16 & 255; px[i + 1] = r >> 8 & 255; px[i + 2] = r & 255;
  }
}
/* Degradado: su función se reemplaza por una tabla de 256 colores ya cambiados, en RGB. */
function recolorearDegradado(ctx, sh, res, f, hechos) {
  var N = PDFLib.PDFName, obj = sh instanceof PDFLib.PDFRef ? ctx.lookup(sh) : sh; if (!obj || hechos.has(obj)) return; hechos.add(obj);
  var esSt = obj instanceof PDFLib.PDFStream, d = esSt ? obj.dict : obj, info = infoCs(ctx, d.lookup(N.of("ColorSpace")), res); if (!info) return;
  var tipo = d.lookup(N.of("ShadingType")); tipo = tipo ? tipo.asNumber() : 0;
  var fn = d.get(N.of("Function"));
  var bg = numsDe(d.lookup(N.of("Background")));
  var nd = destDe(info).n;
  if (bg) d.set(N.of("Background"), ctx.obj(colorEnEspacio(f, nd, valsDest(info, bg))));
  var rango = []; for (var r0 = 0; r0 < nd; r0++) rango.push(0, 1);
  if (!fn && tipo >= 4) { if (sh instanceof PDFLib.PDFRef && esSt) recolorearMalla(ctx, sh, obj, d, info, f, tipo); return; }
  if (!fn) return;
  if (tipo === 1) { // función de dos variables: tabla de 64 × 64
    var dom1 = numsDe(d.lookup(N.of("Domain"))) || [0, 1, 0, 1], T = 64, mu1 = new Uint8Array(T * T * nd);
    for (var yy = 0; yy < T; yy++) for (var xx = 0; xx < T; xx++) {
      var o1 = colorEnEspacio(f, nd, valsDest(info, evalFuncion(ctx, fn, [dom1[0] + (dom1[1] - dom1[0]) * xx / (T - 1), dom1[2] + (dom1[3] - dom1[2]) * yy / (T - 1)]))), q1 = (yy * T + xx) * nd;
      for (var c1 = 0; c1 < nd; c1++) mu1[q1 + c1] = Math.round(o1[c1] * 255);
    }
    d.set(N.of("Function"), ctx.register(ctx.stream(mu1, { FunctionType: 0, Domain: dom1, Range: rango, Size: [T, T], BitsPerSample: 8 })));
    d.set(N.of("ColorSpace"), N.of(destDe(info).dev)); return;
  }
  var dom = numsDe(d.lookup(N.of("Domain"))); if (!dom) { var f0 = ctx.lookup(fn); if (f0 instanceof PDFLib.PDFArray) f0 = ctx.lookup(f0.get(0)); dom = numsDe((f0 instanceof PDFLib.PDFStream ? f0.dict : f0).lookup(N.of("Domain"))) || [0, 1]; }
  var M = 256, mu = new Uint8Array(M * nd);
  for (var k = 0; k < M; k++) { var o = colorEnEspacio(f, nd, valsDest(info, evalFuncion(ctx, fn, [dom[0] + (dom[1] - dom[0]) * k / (M - 1)]))); for (var c2 = 0; c2 < nd; c2++) mu[k * nd + c2] = Math.round(o[c2] * 255); }
  d.set(N.of("Function"), ctx.register(ctx.stream(mu, { FunctionType: 0, Domain: [dom[0], dom[1]], Range: rango, Size: [M], BitsPerSample: 8 })));
  d.set(N.of("ColorSpace"), N.of(destDe(info).dev));
}
/* Mallas (tipos 4 a 7) sin función: el color va en los datos de cada vértice; se reescriben ahí, en el mismo espacio
   cuando es gris, RGB o CMYK. Las de tintas planas o paleta sin función quedan como están (no hay forma de cambiar el espacio sin rehacer los datos). */
function recolorearMalla(ctx, ref, st, d, info, f, tipo) {
  var N = PDFLib.PDFName; if (info.convertir || !st.dict) return;
  var bpco = d.lookup(N.of("BitsPerCoordinate")).asNumber(), bpcc = d.lookup(N.of("BitsPerComponent")).asNumber(), bpf = d.lookup(N.of("BitsPerFlag")), deco = numsDe(d.lookup(N.of("Decode")));
  bpf = bpf ? bpf.asNumber() : 0; var nc = info.n, b = bytesContenido(ctx, st); if (!b) return; b = b.slice();
  var vpf = d.lookup(N.of("VerticesPerRow"));
  var verts = function (flag) { if (tipo === 4) return 1; if (tipo === 5) return 1; if (tipo === 6) return flag ? 8 : 12; return flag ? 12 : 16; };
  var colores = function (flag) { if (tipo === 4 || tipo === 5) return 1; return flag ? 2 : 4; };
  var bit = 0, leer = function (n) { var v = 0; for (var i = 0; i < n; i++, bit++) v = v * 2 + ((b[bit >> 3] >> (7 - (bit & 7))) & 1); return v; };
  var escribir = function (pos, n, v) { for (var i = n - 1; i >= 0; i--, v = Math.floor(v / 2)) { var p = pos + i; if (v & 1) b[p >> 3] |= 1 << (7 - (p & 7)); else b[p >> 3] &= ~(1 << (7 - (p & 7))); } };
  var maxC = Math.pow(2, bpcc) - 1, total = b.length * 8;
  while (bit + 8 < total) {
    var flag = 0;
    if (tipo !== 5) { flag = leer(bpf); }
    var nv = tipo <= 5 ? 1 : verts(flag), ncol = tipo <= 5 ? 1 : colores(flag);
    if (tipo <= 5) { leer(bpco * 2); var pos = bit, v = []; for (var k = 0; k < nc; k++) v.push(deco[4 + 2 * k] + leer(bpcc) * (deco[5 + 2 * k] - deco[4 + 2 * k]) / maxC);
      var o = colorEnEspacio(f, nc, v); for (var k2 = 0; k2 < nc; k2++) escribir(pos + k2 * bpcc, bpcc, Math.round((o[k2] - deco[4 + 2 * k2]) / ((deco[5 + 2 * k2] - deco[4 + 2 * k2]) || 1) * maxC));
      if (tipo === 4) bit = Math.ceil(bit / 8) * 8; continue; }
    leer(bpco * 2 * nv);
    for (var cc = 0; cc < ncol; cc++) { var pos2 = bit, v2 = []; for (var k3 = 0; k3 < nc; k3++) v2.push(deco[4 + 2 * k3] + leer(bpcc) * (deco[5 + 2 * k3] - deco[4 + 2 * k3]) / maxC);
      var o2 = colorEnEspacio(f, nc, v2); for (var k4 = 0; k4 < nc; k4++) escribir(pos2 + k4 * bpcc, bpcc, Math.round((o2[k4] - deco[4 + 2 * k4]) / ((deco[5 + 2 * k4] - deco[4 + 2 * k4]) || 1) * maxC)); }
    bit = Math.ceil(bit / 8) * 8;
  }
  ctx.assign(ref, streamNuevo(ctx, st, b));
}
async function recolorearForma(ctx, ref, st, f, resPadre, hechos) { // un dibujo aparte (Form XObject, patrón de dibujo o apariencia de anotación)
  var N = PDFLib.PDFName, r2 = st.dict.lookup(N.of("Resources")) || resPadre, by = bytesContenido(ctx, st), nuevas = [];
  if (!by) return;
  var nb = await recolorearContenido(ctx, by, r2, f, "", nuevas);
  var ns = streamNuevo(ctx, st, nb); if (ref) ctx.assign(ref, ns);
  agregarImagenes(ctx, r2, nuevas);
  await recolorearRecursos(ctx, r2, f, hechos);
  return ns;
}
function agregarImagenes(ctx, res, nuevas) {
  if (!nuevas.length || !res) return;
  var N = PDFLib.PDFName, xo = res.lookup(N.of("XObject")); if (!xo) { xo = ctx.obj({}); res.set(N.of("XObject"), xo); }
  nuevas.forEach(function (x) { xo.set(N.of(x[0]), x[1]); });
}
async function recolorearRecursos(ctx, res, f, hechos) {
  var N = PDFLib.PDFName; if (!res || !res.lookup || hechos.has(res)) return; hechos.add(res);
  var xo = res.lookup(N.of("XObject"));
  if (xo && xo.keys) for (var claves = xo.keys(), k = 0; k < claves.length; k++) {
    var ref = xo.get(claves[k]); if (!(ref instanceof PDFLib.PDFRef) || hechos.has(ref.tag)) continue;
    hechos.add(ref.tag);
    var st = ctx.lookup(ref); if (!st || !st.dict) continue;
    if (!(st instanceof PDFLib.PDFRawStream) && st.getContents) st = PDFLib.PDFRawStream.of(st.dict, st.getContents()); // los que arma pdf-lib
    var sub = st.dict.lookup(N.of("Subtype")); sub = sub && sub.asString();
    if (sub === "/Image") await recolorearImagen(ctx, ref, st, f, res);
    else if (sub === "/Form") await recolorearForma(ctx, ref, st, f, res, hechos);
    if (self.ceder) await self.ceder();
  }
  var sh = res.lookup(N.of("Shading"));
  if (sh && sh.keys) sh.keys().forEach(function (k2) { try { recolorearDegradado(ctx, sh.get(k2), res, f, hechos); } catch (e) {} });
  var pat = res.lookup(N.of("Pattern"));
  if (pat && pat.keys) for (var pk = pat.keys(), q = 0; q < pk.length; q++) {
    var pr = pat.get(pk[q]), po = ctx.lookup(pr); if (!po) continue;
    var pd = po instanceof PDFLib.PDFStream ? po.dict : po, pt = pd.lookup(N.of("PatternType")); pt = pt && pt.asNumber();
    if (pt === 2) { try { recolorearDegradado(ctx, pd.get(N.of("Shading")), res, f, hechos); } catch (e) {} }
    else if (pt === 1 && po instanceof PDFLib.PDFStream && !(pr instanceof PDFLib.PDFRef && hechos.has(pr.tag))) {
      if (pr instanceof PDFLib.PDFRef) hechos.add(pr.tag);
      var pnt = pd.lookup(N.of("PaintType")); if (pnt && pnt.asNumber() === 2) continue; // sin color propio: lo pone quien lo usa
      var pst = po instanceof PDFLib.PDFRawStream ? po : PDFLib.PDFRawStream.of(po.dict, po.getContents());
      await recolorearForma(ctx, pr instanceof PDFLib.PDFRef ? pr : null, pst, f, res, hechos);
    }
  }
}
async function recolorearAnotaciones(ctx, pag, f, hechos) {
  var N = PDFLib.PDFName, lista = pag.node.lookup(N.of("Annots")); if (!lista || !lista.size) return;
  for (var i = 0; i < lista.size(); i++) {
    var a = lista.lookup(i); if (!a || !a.lookup) continue;
    ["C", "IC"].forEach(function (k) { var c = numsDe(a.lookup(N.of(k))); if (c && (c.length === 1 || c.length === 3 || c.length === 4)) a.set(N.of(k), ctx.obj(colorEnEspacio(f, c.length, c))); });
    var ap = a.lookup(N.of("AP")); if (!ap) continue;
    var apN = ap.get(N.of("N")), lista2 = [];
    if (apN instanceof PDFLib.PDFRef) lista2.push(apN);
    else if (apN && apN.keys) apN.keys().forEach(function (k) { var r = apN.get(k); if (r instanceof PDFLib.PDFRef) lista2.push(r); });
    for (var j = 0; j < lista2.length; j++) {
      var r = lista2[j]; if (hechos.has(r.tag)) continue; hechos.add(r.tag);
      var st = ctx.lookup(r); if (!st || !st.dict) continue;
      if (!(st instanceof PDFLib.PDFRawStream) && st.getContents) st = PDFLib.PDFRawStream.of(st.dict, st.getContents());
      await recolorearForma(ctx, r, st, f, pag.node.Resources(), hechos);
    }
  }
}
async function recolorearPaginas(doc, c) {
  var ctx = doc.context, f = funcionColor(c), pags = doc.getPages(), hechos = new Set(), negro = f(0, 0, 0)[0];
  MODO_BN = c.modo === "bn";
  for (var k = 0; k < c.paginas.length; k++) {
    var pag = pags[c.paginas[k]]; if (!pag) continue;
    pag.node.normalizedEntries();
    var res = pag.node.Resources(), cont = pag.node.Contents(), lista = cont instanceof PDFLib.PDFArray ? cont.asArray() : cont ? [cont] : [], trozos = [];
    lista.forEach(function (x) { var b = bytesContenido(ctx, x); if (b) trozos.push(b, new Uint8Array([10])); });
    var tot = trozos.reduce(function (t, x) { return t + x.length; }, 0), todo = new Uint8Array(tot), o = 0;
    trozos.forEach(function (x) { todo.set(x, o); o += x.length; });
    // Sin color puesto, se pinta en negro: ese negro también cambia.
    // El papel también: si el blanco deja de ser blanco (menos brillo, contraste), se pinta la hoja de ese color, como en la vista previa.
    var papel = f(1, 1, 1), caja = pag.getCropBox(), fondo = papel.every(function (v) { return v > 0.999; }) ? "" : "q " + papel.map(numPdf).join(" ") + " rg " + [caja.x, caja.y, caja.width, caja.height].map(numPdf).join(" ") + " re f Q\n";
    var nuevas = [], nuevo = await recolorearContenido(ctx, todo, res, f, fondo + numPdf(negro) + " g " + numPdf(negro) + " G\n", nuevas);
    pag.node.set(PDFLib.PDFName.of("Contents"), ctx.register(ctx.flateStream(nuevo)));
    agregarImagenes(ctx, res, nuevas);
    await recolorearRecursos(ctx, res, f, hechos);
    await recolorearAnotaciones(ctx, pag, f, hechos);
    if (self.ceder) await self.ceder();
  }
}
async function aplicarColores(doc, c) {
  await doc.flush(); // las imágenes que se acaban de agregar se escriben recién ahora: sin esto no están para recolorear
  if (c.modo === "bn" || c.modo === "bcs") return recolorearPaginas(doc, c);
  var pc = doc.getPages(); c.paginas.forEach(function (k) { if (pc[k]) coloresEnPagina(pc[k], c); });
}

/* Comprimir: vuelve a guardar las fotos (JPG) más chicas y con menos calidad; lo demás queda igual.
   nivel = { lado (px máximo), calidad (0-1) } · grises · quitarDatos */
async function bitmapDe(st, N) {
  var d = st.dict, f = d.lookup(N.of("Filter")), filtros = !f ? [] : f instanceof PDFLib.PDFArray ? f.asArray().map(function (x) { return x.asString(); }) : [f.asString()];
  var w = d.lookup(N.of("Width")).asNumber(), h = d.lookup(N.of("Height")).asNumber(), bpc = d.lookup(N.of("BitsPerComponent")), cs = d.lookup(N.of("ColorSpace"));
  if (d.lookup(N.of("ImageMask")) || d.lookup(N.of("Decode")) || (bpc && bpc.asNumber() !== 8)) return null;
  var csn = cs && cs.asString ? cs.asString() : null, SIMPLES = ["/FlateDecode", "/ASCII85Decode", "/ASCIIHexDecode", "/LZWDecode", "/RunLengthDecode"];
  if (filtros.length && filtros[filtros.length - 1] === "/DCTDecode") {
    if (csn === "/DeviceCMYK") return null; // los JPG en CMYK se dejan como están
    var previos = filtros.slice(0, -1), jpg = st.contents;
    if (previos.length) { // por ejemplo ASCII85 + DCT: se saca primero la envoltura
      if (!previos.every(function (x) { return SIMPLES.indexOf(x) >= 0; }) || d.lookup(N.of("DecodeParms"))) return null;
      var d2 = d.clone(st.dict.context); d2.set(N.of("Filter"), st.dict.context.obj(previos.map(function (x) { return x.slice(1); })));
      jpg = PDFLib.decodePDFRawStream(PDFLib.PDFRawStream.of(d2, st.contents)).decode();
    }
    return { bm: await createImageBitmap(new Blob([jpg], { type: "image/jpeg" })), w: w, h: h };
  }
  if (filtros.length && filtros.every(function (x) { return SIMPLES.indexOf(x) >= 0; }) && !d.lookup(N.of("DecodeParms")) && (csn === "/DeviceRGB" || csn === "/DeviceGray")) {
    var crudo = PDFLib.decodePDFRawStream(st).decode(), n = csn === "/DeviceRGB" ? 3 : 1;
    if (crudo.length < w * h * n) return null;
    var rgba = new Uint8ClampedArray(w * h * 4);
    for (var i = 0, j = 0; i < w * h; i++, j += n) { rgba[i * 4] = crudo[j]; rgba[i * 4 + 1] = crudo[n === 3 ? j + 1 : j]; rgba[i * 4 + 2] = crudo[n === 3 ? j + 2 : j]; rgba[i * 4 + 3] = 255; }
    return { bm: await createImageBitmap(new ImageData(rgba, w, h)), w: w, h: h };
  }
  return null;
}
async function comprimirDoc(doc, op) {
  var ctx = doc.context, N = PDFLib.PDFName, lista = ctx.enumerateIndirectObjects();
  for (var k = 0; k < lista.length; k++) {
    var ref = lista[k][0], st = lista[k][1];
    if (!(st instanceof PDFLib.PDFRawStream)) continue;
    var sub = st.dict.lookup(N.of("Subtype")); if (!sub || sub.asString() !== "/Image") continue;
    var im; try { im = await bitmapDe(st, N); } catch (e) { im = null; }
    if (!im) continue;
    var e = Math.min(1, op.lado / Math.max(im.w, im.h)), nw = Math.max(1, Math.round(im.w * e)), nh = Math.max(1, Math.round(im.h * e));
    var c = new OffscreenCanvas(nw, nh), x = c.getContext("2d"); x.drawImage(im.bm, 0, 0, nw, nh); if (im.bm.close) im.bm.close();
    if (op.grises) { var dt = x.getImageData(0, 0, nw, nh), p = dt.data; for (var i = 0; i < p.length; i += 4) { var g = Math.round(p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114); p[i] = p[i + 1] = p[i + 2] = g; } x.putImageData(dt, 0, 0); }
    var b = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: op.calidad })).arrayBuffer());
    if (b.length >= st.contents.length * 0.95 && e === 1 && !op.grises) continue; // no achica: queda la original
    var dic = { Type: "XObject", Subtype: "Image", Width: nw, Height: nh, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode" };
    var nuevo = ctx.stream(b, dic), smask = st.dict.get(N.of("SMask")); if (smask) nuevo.dict.set(N.of("SMask"), smask);
    ctx.assign(ref, nuevo);
    if (self.ceder) await self.ceder();
  }
  if (op.grises) doc.getPages().forEach(function (pg) { coloresEnPagina(pg, { modo: "grises", color: [0.5, 0.5, 0.5] }); });
  if (op.quitarDatos) {
    var info = ctx.trailerInfo.Info; if (info) { var di = ctx.lookup(info); if (di && di.keys) di.keys().forEach(function (kk) { di.delete(kk); }); }
    doc.catalog.delete(N.of("Metadata")); doc.catalog.delete(N.of("PieceInfo"));
  }
}

/* Radiografía → Limpiar: saca lo marcado. Guardar de nuevo ya descarta las versiones anteriores. */
function quitarExif(st) { // borra los bloques APP1 (Exif, con la ubicación) de un JPEG, sin tocar la imagen
  var b = st.contents; if (b[0] !== 0xFF || b[1] !== 0xD8) return null;
  var out = [b.subarray(0, 2)], i = 2, cambio = false;
  while (i + 4 <= b.length && b[i] === 0xFF) {
    var m = b[i + 1]; if (m === 0xDA) break;
    var largo = (b[i + 2] << 8) | b[i + 3];
    if (m === 0xE1) cambio = true; else out.push(b.subarray(i, i + 2 + largo));
    i += 2 + largo;
  }
  if (!cambio) return null;
  out.push(b.subarray(i)); var tot = out.reduce(function (t, x) { return t + x.length; }, 0), r = new Uint8Array(tot), o = 0;
  out.forEach(function (x) { r.set(x, o); o += x.length; }); return r;
}
// (29/11) Capas ocultas: lo que está en una capa apagada se borra del archivo y la capa sale de la lista.
// Solo las apagadas (las mismas que lista la radiografía), así que lo que se ve no cambia.
/* (29/11) Texto a dibujo. "paginas" viene de FMMotor.textoComoDibujo: por cada página, en orden, una entrada por cada
   operación que muestra texto (Tj, TJ, ', "), contando también las de los formularios XObject que se dibujan (Do).
   { p: caminos } reemplaza la operación por esos caminos (fuera del bloque de texto: ET q … Q BT); { k: matriz } la deja
   como texto, con su lugar puesto a mano. Si la cuenta no coincide con la de pdf.js, la página queda como estaba.
   Devuelve cuántas páginas quedaron sin convertir. */
function textoADibujo(doc, datos) {
  var paginas = datos.paginas, glifos = datos.glifos, formasLetra = {}, nLetra = 0;
  var ctx = doc.context, N = PDFLib.PDFName, formas = {}, fallas = 0, resTocados = [];
  // Si ninguna letra queda como texto, también salen los Tf (elegir letra): sin ellos las fuentes ya no hacen falta.
  var todoDibujo = paginas.every(function (E) { return !E || E.every(function (e) { return e.p !== undefined; }); });
  var lat = function (t) { var u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i) & 255; return u; };
  var BL = function (x) { return x === 32 || x === 10 || x === 13 || x === 9 || x === 12 || x === 0; };
  var DL = function (x) { return x === 40 || x === 41 || x === 60 || x === 62 || x === 91 || x === 93 || x === 123 || x === 125 || x === 47 || x === 37; };
  var num = function (v) { var t = (Math.round(v * 1000000) / 1000000).toString(); return t === "-0" ? "0" : t; };
  // Cada letra, una sola vez: un formulario XObject con su camino (en milésimas) y cómo se pinta (f, S o B).
  function letra(clave, m) {
    var c = clave + "\u0000" + m, x = formasLetra[c]; if (x) return x;
    var st = ctx.flateStream(lat(glifos[clave] + "\n" + m), { Type: "XObject", Subtype: "Form", BBox: [-2000, -2000, 4000, 4000] });
    x = formasLetra[c] = { ref: ctx.register(st), nombre: "FMl" + (nLetra++) }; return x;
  }
  function ponerX(recursos, x) {
    if (!recursos || !recursos.lookup) return false;
    var xo = recursos.lookup(N.of("XObject")); if (!xo) { xo = ctx.obj({}); recursos.set(N.of("XObject"), xo); }
    if (!xo.get(N.of(x.nombre))) xo.set(N.of(x.nombre), x.ref); return true;
  }
  function procesar(B, recursos, E, k, pend) {
    var p = 0, n = B.length, ops = [], piezas = [], desde = 0, enBT = false;
    var xobj = recursos && recursos.lookup ? recursos.lookup(N.of("XObject")) : null;
    while (p < n) {
      var ch = B[p];
      if (BL(ch)) { p++; continue; }
      if (ch === 37) { while (p < n && B[p] !== 10 && B[p] !== 13) p++; continue; }
      var ini = p;
      if (ch === 40) { var prof = 1; p++; while (p < n && prof) { if (B[p] === 92) p += 2; else { if (B[p] === 40) prof++; else if (B[p] === 41) prof--; p++; } } ops.push({ t: "s", i: ini, f: p }); continue; }
      if (ch === 60 && B[p + 1] === 60) { p += 2; ops.push({ t: "<<", i: ini, f: p }); continue; }
      if (ch === 62 && B[p + 1] === 62) { p += 2; ops.push({ t: ">>", i: ini, f: p }); continue; }
      if (ch === 60) { while (p < n && B[p] !== 62) p++; p++; ops.push({ t: "s", i: ini, f: p }); continue; }
      if (ch === 91 || ch === 93 || ch === 123 || ch === 125) { p++; ops.push({ t: String.fromCharCode(ch), i: ini, f: p }); continue; }
      if (ch === 47) { p++; while (p < n && !BL(B[p]) && !DL(B[p])) p++; ops.push({ t: "n", v: String.fromCharCode.apply(null, B.subarray(ini + 1, p)), i: ini, f: p }); continue; }
      while (p < n && !BL(B[p]) && !DL(B[p])) p++;
      var w = String.fromCharCode.apply(null, B.subarray(ini, p));
      if (w === "BI") { while (p < n - 2 && !(BL(B[p]) && B[p + 1] === 69 && B[p + 2] === 73 && (p + 3 >= n || BL(B[p + 3]) || DL(B[p + 3])))) p++; p += 3; ops = []; continue; }
      if (!/^[A-Za-z'"*]+$/.test(w) || /^(true|false|null)$/.test(w)) { ops.push({ t: "x", i: ini, f: p }); continue; }
      var ini0 = ops.length ? ops[0].i : ini;
      if (w === "Tf" && todoDibujo) { piezas.push(B.subarray(desde, ini0)); desde = p; }
      else if (w === "BT") enBT = true;
      else if (w === "ET") enBT = false;
      else if (w === "Tj" || w === "TJ" || w === "'" || w === '"') {
        var e = E[k++]; if (!e) return null;
        var txt = function (o) { return String.fromCharCode.apply(null, B.subarray(o.i, o.f)); };
        var pre = "";
        if (w === '"') { if (ops.length < 3) return null; pre = txt(ops[0]) + " Tw " + txt(ops[1]) + " Tc "; }
        var cuerda = ops.length ? String.fromCharCode.apply(null, B.subarray(w === '"' ? ops[2].i : ops[0].i, ops[ops.length - 1].f)) : "";
        var rep;
        if (e.p !== undefined) {
          var usos = [];
          for (var u = 0; u < e.p.length; u++) { var x = letra(e.p[u][0], e.m); if (!ponerX(recursos, x)) return null; usos.push("q " + e.p[u].slice(1).map(num).join(" ") + " cm /" + x.nombre + " Do Q"); }
          rep = pre + (usos.length ? (enBT ? "ET q\n" : "q\n") + usos.join("\n") + (enBT ? "\nQ BT\n" : "\nQ\n") : "");
        }
        else { rep = pre + (enBT ? e.k.map(num).join(" ") + " Tm " : "") + cuerda + (w === "TJ" ? " TJ\n" : " Tj\n"); }
        piezas.push(B.subarray(desde, ini0), lat(rep)); desde = p;
      } else if (w === "Do" && ops.length && ops[ops.length - 1].t === "n" && xobj) {
        var ref = xobj.get(N.of(ops[ops.length - 1].v)), st = ref ? ctx.lookup(ref) : null;
        if (st && st.dict && st.dict.get(N.of("Subtype")) && st.dict.get(N.of("Subtype")).toString() === "/Form") {
          if (!(ref instanceof PDFLib.PDFRef)) return null;
          var clave = ref.toString();
          if (formas[clave] != null) k += formas[clave];
          else {
            var bf = bytesContenido(ctx, st); if (!bf) return null;
            var rf = st.dict.lookup(N.of("Resources")) || recursos, sub = procesar(bf, rf, E, k, pend); if (!sub) return null;
            formas[clave] = sub.k - k; k = sub.k; if (sub.cambio) pend.push({ ref: ref, st: st, bytes: sub.bytes, res: rf });
          }
        }
      }
      ops = [];
    }
    if (!piezas.length) return { bytes: B, k: k, cambio: false };
    piezas.push(B.subarray(desde));
    var tot = piezas.reduce(function (a, x) { return a + x.length; }, 0), R = new Uint8Array(tot), o = 0;
    piezas.forEach(function (x) { R.set(x, o); o += x.length; });
    return { bytes: R, k: k, cambio: true };
  }
  doc.getPages().forEach(function (pag, i) {
    var E = paginas[i]; if (!E || !E.length) return;
    var cont = pag.node.get(N.of("Contents")); if (!cont) { fallas++; return; }
    var partes = [], l = cont instanceof PDFLib.PDFRef ? ctx.lookup(cont) : cont;
    if (l instanceof PDFLib.PDFArray) { for (var j = 0; j < l.size(); j++) partes.push(bytesContenido(ctx, l.get(j))); } else partes.push(bytesContenido(ctx, cont));
    if (partes.some(function (q) { return !q; })) { fallas++; return; }
    var largo = partes.reduce(function (a, q) { return a + q.length + 1; }, 0), B = new Uint8Array(largo), o = 0;
    partes.forEach(function (q) { B.set(q, o); o += q.length; B[o++] = 10; });
    var guardaFormas = Object.assign({}, formas), pend = [], recursos = pag.node.Resources ? pag.node.Resources() : null, r = null;
    try { r = procesar(B, recursos, E, 0, pend); } catch (e) { r = null; }
    if (!r || r.k !== E.length) { formas = guardaFormas; fallas++; return; }
    if (r.cambio) pag.node.set(N.of("Contents"), ctx.register(ctx.flateStream(r.bytes)));
    pend.forEach(function (x) { ctx.assign(x.ref, streamNuevo(ctx, x.st, x.bytes)); resTocados.push(x.res); });
    resTocados.push(recursos);
  });
  // Sin ninguna letra que haya quedado como texto, las fuentes ya no hacen falta: salen de los recursos (y del archivo).
  if (!fallas && todoDibujo) resTocados.forEach(function (rs) { if (rs && rs.delete) rs.delete(N.of("Font")); });
  return fallas;
}
/* (29/11) Saca del archivo los objetos que ya nadie usa (letras de un texto que pasó a dibujo, lo de una capa quitada). */
function quitarSinUso(doc) {
  var ctx = doc.context, N = PDFLib.PDFName, visto = new Set(), cola = [];
  if (ctx.trailerInfo.Encrypt) return;
  ["Root", "Info", "ID"].forEach(function (k) { if (ctx.trailerInfo[k]) cola.push(ctx.trailerInfo[k]); });
  while (cola.length) {
    var x = cola.pop();
    if (x instanceof PDFLib.PDFRef) { var c = x.toString(); if (visto.has(c)) continue; visto.add(c); var v = ctx.lookup(x); if (v) cola.push(v); continue; }
    if (x instanceof PDFLib.PDFDict) { x.values().forEach(function (y) { cola.push(y); }); continue; }
    if (x instanceof PDFLib.PDFArray) { for (var i = 0; i < x.size(); i++) cola.push(x.get(i)); continue; }
    if (x instanceof PDFLib.PDFStream) { cola.push(x.dict); continue; }
  }
  ctx.enumerateIndirectObjects().forEach(function (par) { if (!visto.has(par[0].toString())) ctx.delete(par[0]); });
}

// (29/11) Con "ajustes" (Aplanar y limpiar): { estados: { "12 0 R": "visible" | "oculta" | "quitar" }, fijar }. Se quita lo
// de las capas marcadas "quitar" y, si se fijan, lo de las que quedan ocultas; después la lista ya no tiene capas.
function quitarCapasOcultas(doc, ajustes) {
  var ctx = doc.context, N = PDFLib.PDFName, cat = doc.catalog, ocp = cat.lookup(N.of("OCProperties"));
  if (!ocp) return 0;
  var ocgs = ocp.lookup(N.of("OCGs")), D = ocp.lookup(N.of("D")); if (!ocgs) return 0;
  var clave = function (x) { return x instanceof PDFLib.PDFRef ? x.toString() : null; };
  var lista = function (d, k) { var a = d && d.lookup(N.of(k)), r = {}; if (a && a.size) for (var i = 0; i < a.size(); i++) { var c = clave(a.get(i)); if (c) r[c] = 1; } return r; };
  var base = D && D.get(N.of("BaseState")) ? D.get(N.of("BaseState")).toString() : "/ON", on = lista(D, "ON"), off = lista(D, "OFF"), oculto = {}, cuantas = 0;
  var visibleFinal = {};
  for (var i = 0; i < ocgs.size(); i++) {
    var c = clave(ocgs.get(i)); if (!c) continue;
    var apagada = !!(off[c] || (base === "/OFF" && !on[c])), est = ajustes && ajustes.estados ? ajustes.estados[c] : null;
    visibleFinal[c] = est ? est === "visible" : !apagada;
    var fuera = ajustes ? (est === "quitar" || (ajustes.fijar && !visibleFinal[c])) : apagada;
    if (fuera) { oculto[c] = 1; cuantas++; }
  }
  if (!cuantas && !ajustes) return 0;
  var esOculto = function (x) { return !!(x && oculto[clave(x)]); };
  var vistos = {};
  var limpiarFlujo = function (dueno, recursos, esPagina) {
    var props = recursos && recursos.lookup(N.of("Properties")), xobj = recursos && recursos.lookup(N.of("XObject")), sinDo = {};
    if (xobj && xobj.keys) xobj.keys().forEach(function (k) {
      var ref = xobj.get(k), st = ctx.lookup(ref), c = clave(ref); if (!st || !st.dict) return;
      if (esOculto(st.dict.get(N.of("OC")))) sinDo[k.toString().slice(1)] = 1;
      if (c && vistos[c]) return; if (c) vistos[c] = 1;
      if (esOculto(st.dict.get(N.of("OC")))) { if (st.dict.get(N.of("Subtype")).toString() === "/Form") { var nuevo = ctx.flateStream(new Uint8Array(0), {}); st.dict.entries().forEach(function (e) { if (!/^\/(Length|Filter|DecodeParms)$/.test(e[0].toString())) nuevo.dict.set(e[0], e[1]); }); nuevo.dict.delete(N.of("OC")); if (c) ctx.assign(ref, nuevo); } return; }
      if (st.dict.get(N.of("Subtype")).toString() === "/Form") limpiarFlujo({ ref: ref, st: st }, st.dict.lookup(N.of("Resources")), false);
    });
    var B, partes = [];
    if (esPagina) { var cont = dueno.node.get(N.of("Contents")); if (!cont) return; var l = cont instanceof PDFLib.PDFRef ? ctx.lookup(cont) : cont;
      if (l instanceof PDFLib.PDFArray) { for (var j = 0; j < l.size(); j++) partes.push(bytesContenido(ctx, l.get(j))); } else partes.push(bytesContenido(ctx, cont)); }
    else partes.push(bytesContenido(ctx, dueno.st));
    if (partes.some(function (q) { return !q; })) return;
    var largo = partes.reduce(function (a, q) { return a + q.length + 1; }, 0), o = 0; B = new Uint8Array(largo);
    partes.forEach(function (q) { B.set(q, o); o += q.length; B[o++] = 10; });
    var p = 0, n = B.length, BL = function (x) { return x === 32 || x === 10 || x === 13 || x === 9 || x === 12 || x === 0; };
    var DL = function (x) { return x === 40 || x === 41 || x === 60 || x === 62 || x === 91 || x === 93 || x === 123 || x === 125 || x === 47 || x === 37; };
    var toks = [], pila = [], quitar = [];
    while (p < n) {
      var ch = B[p];
      if (BL(ch)) { p++; continue; }
      if (ch === 37) { while (p < n && B[p] !== 10 && B[p] !== 13) p++; continue; }
      var ini = p;
      if (ch === 40) { var prof = 1; p++; while (p < n && prof) { if (B[p] === 92) p += 2; else { if (B[p] === 40) prof++; else if (B[p] === 41) prof--; p++; } } toks.push({ t: "s", i: ini }); continue; }
      if (ch === 60 && B[p + 1] === 60) { p += 2; toks.push({ t: "<<", i: ini }); continue; }
      if (ch === 62 && B[p + 1] === 62) { p += 2; toks.push({ t: ">>", i: ini }); continue; }
      if (ch === 60) { while (p < n && B[p] !== 62) p++; p++; toks.push({ t: "s", i: ini }); continue; }
      if (ch === 91 || ch === 93 || ch === 123 || ch === 125) { p++; toks.push({ t: String.fromCharCode(ch), i: ini }); continue; }
      if (ch === 47) { p++; while (p < n && !BL(B[p]) && !DL(B[p])) p++; toks.push({ t: "n", v: String.fromCharCode.apply(null, B.subarray(ini, p)), i: ini }); continue; }
      while (p < n && !BL(B[p]) && !DL(B[p])) p++;
      var w = String.fromCharCode.apply(null, B.subarray(ini, p));
      if (w === "ID") { p++; while (p < n - 2 && !(BL(B[p]) && B[p + 1] === 69 && B[p + 2] === 73 && (p + 3 >= n || BL(B[p + 3]) || DL(B[p + 3])))) p++; p += 3; toks = []; continue; }
      if (w === "BDC" || w === "BMC") {
        var desde = toks.length ? toks[0].i : ini, oc = false;
        if (w === "BDC" && toks.length >= 2 && toks[0].t === "n" && toks[0].v === "/OC" && toks[1].t === "n" && props) oc = esOculto(props.get(N.of(toks[1].v.slice(1))));
        pila.push({ i: desde, oc: oc });
      } else if (w === "EMC") {
        var m = pila.pop(); if (m && m.oc && !pila.some(function (x) { return x.oc; })) quitar.push([m.i, p]);
      } else if (w === "Do" && toks.length && toks[toks.length - 1].t === "n" && sinDo[toks[toks.length - 1].v.slice(1)] && !pila.some(function (x) { return x.oc; })) quitar.push([toks[toks.length - 1].i, p]);
      if (/^[A-Za-z'"*]+$/.test(w) && !/^(true|false|null)$/.test(w)) toks = []; else toks.push({ t: "x", i: ini });
    }
    if (!quitar.length) return;
    var out = [], a = 0; quitar.forEach(function (r) { out.push(B.subarray(a, r[0])); a = r[1]; }); out.push(B.subarray(a));
    var tot = out.reduce(function (x, q) { return x + q.length; }, 0), R = new Uint8Array(tot); o = 0; out.forEach(function (q) { R.set(q, o); o += q.length; });
    if (esPagina) dueno.node.set(N.of("Contents"), ctx.register(ctx.flateStream(R)));
    else { var ns = ctx.flateStream(R); dueno.st.dict.entries().forEach(function (e) { if (!/^\/(Length|Filter|DecodeParms)$/.test(e[0].toString())) ns.dict.set(e[0], e[1]); }); ctx.assign(dueno.ref, ns); }
  };
  doc.getPages().forEach(function (pag) {
    try { limpiarFlujo(pag, pag.node.Resources ? pag.node.Resources() : null, true); } catch (e) {}
    var an = pag.node.lookup(N.of("Annots"));
    if (an && an.size) { var deja = []; for (var k = 0; k < an.size(); k++) { var a1 = an.lookup(k); if (!(a1 && a1.get && esOculto(a1.get(N.of("OC"))))) deja.push(an.get(k)); } if (deja.length !== an.size()) pag.node.set(N.of("Annots"), ctx.obj(deja)); }
  });
  var filtrar = function (arr) { var r = []; if (!arr || !arr.size) return r; for (var k = 0; k < arr.size(); k++) { var x = arr.get(k), v = ctx.lookup(x); if (v instanceof PDFLib.PDFArray) { var sub = filtrar(v); if (sub.length) r.push(ctx.obj(sub)); } else if (!esOculto(x)) r.push(x); } return r; };
  var quedan = filtrar(ocgs);
  if (!quedan.length || (ajustes && ajustes.fijar)) cat.delete(N.of("OCProperties"));
  else {
    ocp.set(N.of("OCGs"), ctx.obj(quedan)); if (D) ["ON", "OFF", "Order", "RBGroups", "Locked"].forEach(function (k) { var v = D.lookup(N.of(k)); if (v) D.set(N.of(k), ctx.obj(filtrar(v))); });
    // Mostrar u ocultar: cómo se ven al abrir el archivo.
    if (ajustes && D) { var apag = quedan.filter(function (r) { return !visibleFinal[clave(r)]; }); D.set(N.of("BaseState"), N.of("ON")); D.delete(N.of("ON")); D.set(N.of("OFF"), ctx.obj(apag)); }
  }
  return cuantas;
}
function limpiarRadiografia(doc, op) {
  var ctx = doc.context, N = PDFLib.PDFName, cat = doc.catalog;
  if (op.datos) { var info = ctx.trailerInfo.Info; if (info) { var di = ctx.lookup(info); if (di && di.keys) di.keys().forEach(function (k) { di.delete(k); }); } cat.delete(N.of("Metadata")); cat.delete(N.of("PieceInfo")); }
  if (op.adjuntos) { var nombres = []; var names = cat.lookup(N.of("Names")); var ef = names && names.lookup(N.of("EmbeddedFiles")); quitarAdjuntos(doc, ["*"]); if (names) names.delete(N.of("EmbeddedFiles")); cat.delete(N.of("AF")); }
  if (op.comentarios) limpiarDoc(doc, { quitar: ["comentarios", "resaltados", "dibujos"] });
  if (op.capas) quitarCapasOcultas(doc);
  if (op.codigo) {
    var nm = cat.lookup(N.of("Names")); if (nm) nm.delete(N.of("JavaScript"));
    var oa = cat.lookup(N.of("OpenAction")); if (oa && oa.get && oa.get(N.of("S")) && /JavaScript/.test(oa.get(N.of("S")).asString())) cat.delete(N.of("OpenAction"));
    cat.delete(N.of("AA")); doc.getPages().forEach(function (p) { p.node.delete(N.of("AA")); });
    limpiarDoc(doc, { quitar: ["enlaces"] });
  }
  if (op.formularios) { try { doc.getForm().getFields().forEach(function (f) { if (f instanceof PDFLib.PDFTextField) f.setText(undefined); else if (f instanceof PDFLib.PDFCheckBox) f.uncheck(); else if (f.clear) f.clear(); }); } catch (e) {} }
  if (op.escondido && op.escondido.length) {
    // (29/11) El texto que no se ve (tapado, del color del fondo o diminuto) sale del archivo; lo que se ve no cambia.
    var pags = doc.getPages(), porPag = {};
    op.escondido.forEach(function (e) { (porPag[e.p] = porPag[e.p] || []).push(e); });
    Object.keys(porPag).forEach(function (k) {
      var pag = pags[+k]; if (!pag) return;
      var caja = pag.getCropBox(), w = caja.width, h = caja.height, r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
      var M = r === 0 ? [1, 0, 0, 1, 0, 0] : r === 90 ? [0, 1, -1, 0, w, 0] : r === 180 ? [-1, 0, 0, -1, w, h] : [0, -1, 1, 0, 0, h];
      var rects = porPag[k].map(function (e) {
        var x = e.x * vw - 1, y = e.y * vh - 1, ww = e.w * vw + 2, hh = e.h * vh + 2;
        var ps = [[x, vh - y], [x + ww, vh - y], [x, vh - y - hh], [x + ww, vh - y - hh]].map(function (q) { return [q[0] * M[0] + q[1] * M[2] + M[4] + caja.x, q[0] * M[1] + q[1] * M[3] + M[5] + caja.y]; });
        var xs = ps.map(function (q) { return q[0]; }), ys = ps.map(function (q) { return q[1]; });
        return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
      });
      try { quitarTextoEn(doc, pag, rects); } catch (e) {}
    });
  }
  if (op.poner) {
    // (28/11) Datos que el usuario escribió en "Cambiar": se escriben; uno vaciado se borra.
    var di0 = ctx.trailerInfo.Info ? ctx.lookup(ctx.trailerInfo.Info) : null;
    Object.keys(op.poner).forEach(function (k) {
      var v = op.poner[k];
      if (!v) { if (di0 && di0.delete) di0.delete(N.of(k)); return; }
      if (k === "Author") doc.setAuthor(v); else if (k === "Title") doc.setTitle(v); else if (k === "Subject") doc.setSubject(v);
      else if (k === "Creator") doc.setCreator(v); else if (k === "Producer") doc.setProducer(v);
      else if (k === "Keywords") doc.setKeywords([v]); // tal cual se escribió, con sus comas
      else if (k === "CreationDate" || k === "ModDate") { var f = new Date(v); if (!isNaN(f)) { if (k === "CreationDate") doc.setCreationDate(f); else doc.setModificationDate(f); } }
    });
    cat.delete(N.of("Metadata")); // el XMP viejo diría otra cosa que lo que se escribió
  }
  if (op.gps) ctx.enumerateIndirectObjects().forEach(function (par) {
    var st = par[1]; if (!(st instanceof PDFLib.PDFRawStream)) return;
    var f = st.dict.lookup(N.of("Filter")); if (!f || f.asString() !== "/DCTDecode") return;
    var nuevo = quitarExif(st); if (nuevo) ctx.assign(par[0], PDFLib.PDFRawStream.of(st.dict, nuevo));
  });
}

/* Unir a PDF, "Formularios: conservarlos completables" (20/11). Al copiar páginas se copian los campos (los widgets
   y sus padres), pero el documento nuevo no sabe que son un formulario: hay que anotarlos en su /AcroForm. Si dos
   archivos traen un campo con el mismo nombre, el segundo se renombra ("nombre_2"): con el mismo nombre serían un
   solo campo y escribir en uno cambiaría el otro. */
function conservarFormularios(out, items) {
  var N = PDFLib.PDFName, ctx = out.context, raices = [], vistas = new Set(), nombres = {};
  out.getPages().forEach(function (pg) {
    var an = pg.node.Annots(); if (!an) return;
    for (var i = 0; i < an.size(); i++) {
      var ref = an.get(i), d = ctx.lookup(ref);
      if (!d || !d.get || !d.get(N.of("Subtype")) || d.get(N.of("Subtype")).asString() !== "/Widget") continue;
      var raiz = ref, dr = d;
      while (dr.get(N.of("Parent"))) { raiz = dr.get(N.of("Parent")); dr = ctx.lookup(raiz); }
      var clave = raiz.toString(); if (vistas.has(clave)) continue; vistas.add(clave); raices.push([raiz, dr]);
    }
  });
  if (!raices.length) return;
  raices.forEach(function (x) {
    var t = x[1].get(N.of("T")); if (!t) return;
    var nombre = t.decodeText ? t.decodeText() : String(t), n = nombre, k = 1;
    while (nombres[n]) n = nombre + "_" + (++k);
    nombres[n] = 1; if (n !== nombre) x[1].set(N.of("T"), PDFLib.PDFHexString.fromText(n));
  });
  var dr2 = null;
  items.forEach(function (it) {
    var f = !it.blanco && fuentes[it.f]; if (dr2 || !f || f.tipo !== "pdf") return;
    var af = f.doc.catalog.lookup(N.of("AcroForm")); var r = af && af.get(N.of("DR"));
    if (r) dr2 = PDFLib.PDFObjectCopier.for(f.doc.context, ctx).copy(r);
  });
  var acro = ctx.obj({ Fields: raices.map(function (x) { return x[0]; }), NeedAppearances: true });
  if (dr2) acro.set(N.of("DR"), dr2);
  out.catalog.set(N.of("AcroForm"), ctx.register(acro));
}

/* Agrega una página del plan (de un PDF, una imagen o en blanco) al documento de salida. */
/* (29/11) Copia de una vez las páginas de cada PDF que va a usar agregarItem (que las toma en orden). */
async function copiarJuntas(out, items, cache) {
  var porFuente = {};
  items.forEach(function (it) { if (!it.blanco && fuentes[it.f].tipo === "pdf") (porFuente[it.f] = porFuente[it.f] || []).push(it.p); });
  for (var fk in porFuente) cache["pdf" + fk] = await out.copyPages(fuentes[fk].doc, porFuente[fk]);
}
async function agregarItem(out, it, cacheImg) {
  var pagina;
  if (it.blanco) {
    pagina = out.addPage([it.ancho || 595.28, it.alto || 841.89]);
  } else {
    var f = fuentes[it.f];
    if (f.tipo === "pdf") {
      var cola = cacheImg["pdf" + it.f], copia = cola && cola.length ? [cola.shift()] : await out.copyPages(f.doc, [it.p]);
      pagina = out.addPage(copia[0]);
    } else {
      var img = cacheImg[it.f];
      if (!img) img = cacheImg[it.f] = /jpe?g/.test(f.mime) ? await out.embedJpg(f.bytes) : await out.embedPng(f.bytes);
      var w = f.ancho * f.escala, h = f.alto * f.escala; // píxeles a puntos (96 ppp, o la resolución conocida)
      pagina = out.addPage([w, h]);
      pagina.drawImage(img, { x: 0, y: 0, width: w, height: h });
    }
  }
  if (it.giro) pagina.setRotation(PDFLib.degrees(((pagina.getRotation().angle + it.giro) % 360 + 360) % 360));
  return pagina;
}

/* Plan: salidas = [{ nombre, items: [{ f, p, giro } | { blanco: true, ancho, alto }] }] */
async function componer(salidas, zip, nombreZip) {
  var total = 0, hecho = 0, res = [];
  salidas.forEach(function (s) { total += s.jpgOriginales != null ? 1 : s.reparar != null ? Math.max(1, fuentes[s.reparar].paginas) : s.comprimir ? fuentes[s.comprimir.doc].paginas : s.hojas ? s.hojas.length : s.doc != null ? fuentes[s.doc].paginas : s.items.length; });
  for (var i = 0; i < salidas.length; i++) {
    var s = salidas[i];
    if (s.reparar != null) {
      // Se copian las páginas de a una a un PDF nuevo: lo que falla queda afuera y se informa.
      var fr = fuentes[s.reparar], nuevo = await PDFLib.PDFDocument.create(), ok = 0;
      // Una página cuyo contenido se perdió (el archivo quedó cortado antes) no cuenta como recuperada: saldría en blanco.
      var conContenido = function (pg) { try { var c = pg.node.get(PDFLib.PDFName.of("Contents")); if (!c) return true; var v = fr.doc.context.lookup(c); if (!v) return false; if (v instanceof PDFLib.PDFArray) { for (var i = 0; i < v.size(); i++) if (!fr.doc.context.lookup(v.get(i))) return false; } return true; } catch (e) { return false; } };
      if (fr.doc) for (var pr2 = 0; pr2 < fr.paginas; pr2++) { try { if (!conContenido(fr.doc.getPage(pr2))) continue; var cp = await nuevo.copyPages(fr.doc, [pr2]); nuevo.addPage(cp[0]); ok++; } catch (e) {} }
      hecho += Math.max(1, fr.paginas); avance(hecho, total);
      res.push({ nombre: s.nombre, bytes: ok ? await nuevo.save() : new Uint8Array(0), recuperadas: ok, leidas: fr.paginas });
      continue;
    }
    // (29/11, Marcelo) Extraer imágenes, "Formato: Original": las fotos JPG del PDF tal como están guardadas, byte por byte.
    // Devuelve una entrada por imagen JPG de cada página, en orden: nombre "p<página>-<ancho>x<alto>".
    if (s.jpgOriginales != null) {
      var dj = fuentes[s.jpgOriginales].doc, Nj = PDFLib.PDFName, cj = dj.context, vistasJ = {};
      var juntar = function (recursos, pag, enCadena) {
        var xo = recursos && recursos.lookup(Nj.of("XObject")); if (!(xo instanceof PDFLib.PDFDict)) return;
        xo.entries().forEach(function (e) {
          var ref = e[1], st = cj.lookup(ref); if (!(st instanceof PDFLib.PDFRawStream) || enCadena.indexOf(st) >= 0) return;
          var d = st.dict, sub = d.lookup(Nj.of("Subtype")); sub = sub && sub.asString();
          if (sub === "/Form") { juntar(d.lookup(Nj.of("Resources")), pag, enCadena.concat([st])); return; }
          if (sub !== "/Image") return;
          var fo = d.lookup(Nj.of("Filter")), filtros = !fo ? [] : fo instanceof PDFLib.PDFArray ? fo.asArray().map(function (x) { return x.asString(); }) : [fo.asString()];
          if (filtros[filtros.length - 1] !== "/DCTDecode" || d.has(Nj.of("SMask")) || d.has(Nj.of("Mask")) || d.has(Nj.of("Decode"))) return;
          var cs = d.lookup(Nj.of("ColorSpace")), csTxt = cs ? String(cs) : "";
          if (/CMYK|Indexed|Separation|DeviceN|Lab/.test(csTxt)) return; // esas no se ven igual fuera del PDF: van en PNG
          var clave = pag + ":" + String(ref); if (vistasJ[clave]) return; vistasJ[clave] = 1;
          var jpg = st.contents, previos = filtros.slice(0, -1);
          if (previos.length) { var d2 = d.clone(cj); d2.set(Nj.of("Filter"), cj.obj(previos.map(function (x) { return x.slice(1); }))); d2.delete(Nj.of("DecodeParms")); try { jpg = PDFLib.decodePDFRawStream(PDFLib.PDFRawStream.of(d2, st.contents)).decode(); } catch (er) { return; } }
          res.push({ nombre: "p" + pag + "-" + d.lookup(Nj.of("Width")).asNumber() + "x" + d.lookup(Nj.of("Height")).asNumber(), bytes: new Uint8Array(jpg) });
        });
      };
      dj.getPages().forEach(function (pg, k) { if (!s.paginas || s.paginas.indexOf(k) >= 0) juntar(pg.node.Resources(), k, []); });
      continue;
    }
    if (s.comprimir) {
      var cz = s.comprimir, fz = fuentes[cz.doc], mejor = null;
      // (29/11) Una imagen se vuelve primero una página (como dice la página: "se convierte en PDF y se comprime en el
      // mismo paso") y siempre se entrega: el resultado es otro tipo de archivo.
      if (fz.tipo !== "pdf") {
        if (!fz.docImg) await paginaFuente(null, cz.doc, 0, {});
        var bi = await fz.docImg.save({ useObjectStreams: true });
        fz = { original: bi.buffer.slice(bi.byteOffset, bi.byteOffset + bi.byteLength), paginas: 1, clave: null, antes: fuentes[cz.doc].bytes ? fuentes[cz.doc].bytes.byteLength : bi.length, img: true };
      }
      for (var nv = 0; nv < cz.niveles.length; nv++) {
        var dz = await PDFLib.PDFDocument.load(fz.original.slice(0), fz.clave != null ? { password: fz.clave, updateMetadata: false } : { updateMetadata: false });
        if (cz.niveles[nv]) await comprimirDoc(dz, Object.assign({ grises: cz.grises, quitarDatos: cz.quitarDatos }, cz.niveles[nv]));
        else if (cz.grises || cz.quitarDatos) await comprimirDoc(dz, { lado: 1e9, calidad: 1, grises: cz.grises, quitarDatos: cz.quitarDatos, soloSiAchica: true });
        var bz = await dz.save({ useObjectStreams: true });
        if (!mejor || bz.length < mejor.length) mejor = bz;
        if (!cz.objetivo || bz.length <= cz.objetivo) break;
      }
      hecho += fz.paginas; avance(hecho, total);
      // (22/11) Si no se achicó (y no se pidió grises ni quitar datos), no se entrega una copia igual o más pesada.
      if (fz.img) { res.push({ nombre: s.nombre, bytes: mejor, antes: fz.antes }); continue; }
      if (!cz.grises && !cz.quitarDatos && mejor.length >= fz.original.byteLength) {
        if (cz.siempre) { res.push({ nombre: s.nombre, bytes: new Uint8Array(fz.original.slice(0)), antes: fz.original.byteLength }); continue; } res.push({ nombre: s.nombre, bytes: new Uint8Array(0), antes: fz.original.byteLength, igual: true }); continue; }
      res.push({ nombre: s.nombre, bytes: mejor, antes: fz.original.byteLength });
      continue;
    }
    if (s.hojas) {
      var o = await PDFLib.PDFDocument.create(), cachePg = {};
      for (var hh = 0; hh < s.hojas.length; hh++) {
        var hj = s.hojas[hh], hp = o.addPage([hj.ancho, hj.alto]);
        for (var z = 0; z < hj.piezas.length; z++) await pieza(o, hp, hj.piezas[z], cachePg);
        if (hj.giro) hp.setRotation(PDFLib.degrees(((hj.giro % 360) + 360) % 360)); // (28/11) Enderezar: la página acostada o al revés, parada
        (hj.rects || []).forEach(function (r) { hp.drawRectangle({ x: r[0], y: r[1], width: r[2], height: r[3], color: PDFLib.rgb(r[4][0], r[4][1], r[4][2]), opacity: 0.35 }); });
        for (var qt = 0; qt < (hj.textos || []).length; qt++) { var tt = hj.textos[qt]; (await textoPdf(o, tt[2], "Helvetica", false)).dibujar(hp, tt[0], tt[1], { tam: tt[3] || 10, color: [0.35, 0.35, 0.35] }); }
        (hj.lineas || []).forEach(function (l) { hp.drawLine({ start: { x: l[0], y: l[1] }, end: { x: l[2], y: l[3] }, thickness: 0.5, color: PDFLib.rgb(0.6, 0.6, 0.6) }); });
        hecho++; avance(hecho, total); if (self.ceder) await self.ceder();
      }
      if (s.grises) o.getPages().forEach(function (pg) { coloresEnPagina(pg, { modo: "grises", color: [0.5, 0.5, 0.5] }); });
      res.push({ nombre: s.nombre, bytes: await o.save() });
      continue;
    }
    if (s.doc != null) {
      var sinAparienciaNueva = false;
      // El documento entero tal cual (conserva marcadores, formularios y datos); solo cambia su protección.
      // (28/11) Una imagen no trae documento: se vuelve primero una página (como en las hojas). Sin esto, Poner contraseña
      // a una foto fallaba con "No se pudo terminar".
      if (!fuentes[s.doc].doc && fuentes[s.doc].tipo !== "pdf") { await paginaFuente(null, s.doc, 0, {}); fuentes[s.doc].doc = fuentes[s.doc].docImg; }
      var d = fuentes[s.doc].doc, c = s.cifrar;
      if (c && c.conservarPermisos) c.permissions = (await permisosDe(fuentes[s.doc].original.slice(0))) || {};
      var sinDibujo = 0;
      if (s.limpiar) {
        // (29/11) El texto pasa a dibujo antes de aplanar: la cuenta de operaciones es la del archivo original.
        if (s.limpiar.dibujo) sinDibujo = textoADibujo(d, s.limpiar.dibujo);
        limpiarDoc(d, s.limpiar);
        if (s.limpiar.capas) quitarCapasOcultas(d, s.limpiar.capas);
        if (s.limpiar.dibujo || s.limpiar.capas) quitarSinUso(d);
      }
      if (s.radiografia) limpiarRadiografia(d, s.radiografia);
      if (s.colores) await aplicarColores(d, s.colores);
      if (s.marcadores) {
        var lm = s.marcadores.lista.slice();
        if (s.marcadores.indice && lm.length) {
          var hj = await agregarIndice(d, lm, s.marcadores.tituloIndice || "Índice");
          lm = lm.map(function (m) { return { titulo: m.titulo, nivel: m.nivel, pagina: m.pagina + hj }; });
          lm.unshift({ titulo: s.marcadores.tituloIndice || "Índice", pagina: 0, nivel: 0 });
        }
        escribirMarcadores(d, lm);
      }
      if (s.adjuntos) {
        quitarAdjuntos(d, s.adjuntos.quitar);
        for (var q7 = 0; q7 < (s.adjuntos.agregar || []).length; q7++) { var ad = s.adjuntos.agregar[q7]; await d.attach(new Uint8Array(ad.bytes), ad.nombre, { mimeType: ad.mime || "application/octet-stream" }); }
      }
      if (s.recortes) {
        var pr = d.getPages();
        s.recortes.forEach(function (rc) {
          var pag = pr[rc.pagina]; if (!pag) return;
          var caja = pag.getCropBox(), w = caja.width, h = caja.height, r = ((pag.getRotation().angle % 360) + 360) % 360, vw = r % 180 ? h : w, vh = r % 180 ? w : h;
          var vx0 = rc.src[0] * vw, vx1 = (rc.src[0] + rc.src[2]) * vw, vy1 = vh - rc.src[1] * vh, vy0 = vh - (rc.src[1] + rc.src[3]) * vh;
          var a = aPagina(r, w, h, vx0, vy0), b = aPagina(r, w, h, vx1, vy1), x = caja.x + Math.min(a[0], b[0]), y = caja.y + Math.min(a[1], b[1]);
          pag.setCropBox(x, y, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        });
      }
      if (s.formulario) {
        var form = d.getForm(), vals = s.formulario.valores, raros = [], le = s.formulario.letra, fLe = null, N3 = PDFLib.PDFName;
        /* Letra elegida (20/11): tamaño, color y tipo también para lo escrito en los campos. El tamaño se achica a lo que
           entra en el campo (en los de una línea). */
        if (le) fLe = await d.embedFont(PDFLib.StandardFonts[FUENTE_ED[le.fuente || "Helvetica"][le.negrita ? 1 : 0]]);
        var ponerLetra = function (f) {
          if (!fLe) return;
          var ws = f.acroField.getWidgets(), alto = ws.length ? ws[0].getRectangle().height : 20;
          var multi = f instanceof PDFLib.PDFTextField && f.isMultiline(), tamL = multi ? le.tam : Math.min(le.tam, Math.max(4, alto * 0.7));
          var da = "/Helv " + (+tamL.toFixed(2)) + " Tf " + le.color.map(function (x) { return +x.toFixed(3); }).join(" ") + " rg";
          f.acroField.setDefaultAppearance(da); ws.forEach(function (wd) { if (wd.dict.has(N3.of("DA"))) wd.dict.set(N3.of("DA"), PDFLib.PDFString.of(da)); });
          try { f.updateAppearances(fLe); } catch (e) {}
        };
        Object.keys(vals).forEach(function (nom) {
          var f; try { f = form.getField(nom); } catch (e) { return; }
          var v = vals[nom];
          if (f instanceof PDFLib.PDFTextField) { f.setText(v || undefined); if (v && !esEstandar(v)) raros.push({ f: f, v: String(v) }); else if (v) ponerLetra(f); }
          else if (f instanceof PDFLib.PDFCheckBox) { if (v) f.check(); else f.uncheck(); }
          else if (f instanceof PDFLib.PDFRadioGroup) { if (v) f.select(v); else f.clear(); }
          else if (f instanceof PDFLib.PDFDropdown || f instanceof PDFLib.PDFOptionList) { if (v) { f.select(v); if (esEstandar(v)) ponerLetra(f); } else f.clear(); }
        });
        /* Lo escrito en otro alfabeto (20/11): la letra de los campos es Helvetica, que solo tiene latín básico.
           Fijado, se dibuja con textoPdf donde estaba el campo. Completable, se deja que el lector lo dibuje con su
           letra (NeedAppearances): el valor queda guardado tal cual. */
        if (raros.length) {
          form.updateFieldAppearances();
          var N2 = PDFLib.PDFName, pgsF = d.getPages();
          for (var qr = 0; qr < raros.length; qr++) {
            var rf = raros[qr], ws = rf.f.acroField.getWidgets();
            if (s.formulario.fijar) {
              for (var qw = 0; qw < ws.length; qw++) {
                var wd = ws[qw], rc = wd.getRectangle(), pw = null, pref = wd.P();
                pgsF.forEach(function (pg) { if (pref ? pg.ref === pref : (pg.node.Annots() && pg.node.Annots().asArray().some(function (x) { return d.context.lookup(x) === wd.dict; }))) pw = pg; });
                if (!pw) continue;
                var da = (rf.f.acroField.getDefaultAppearance() || "").match(/([\d.]+)\s+Tf/), tamF = da && +da[1] ? +da[1] : Math.min(12, rc.height * 0.65);
                if (le) tamF = Math.min(le.tam, rc.height * 0.7);
                var txF = await textoPdf(d, rf.v.split("\n")[0], le ? le.fuente : "Helvetica", le ? le.negrita : false);
                if (txF.ancho(tamF) > rc.width - 4) tamF = Math.max(4, tamF * (rc.width - 4) / txF.ancho(tamF));
                txF.dibujar(pw, rc.x + 2, rc.y + (rc.height - tamF * 0.72) / 2, { tam: tamF, color: le ? le.color : [0, 0, 0] });
              }
              form.removeField(rf.f);
            } else {
              ws.forEach(function (wd) { wd.dict.delete(N2.of("AP")); });
              form.acroForm.dict.set(N2.of("NeedAppearances"), PDFLib.PDFBool.True);
              sinAparienciaNueva = true;
            }
          }
        }
        if (s.formulario.fijar) form.flatten();
      }
      if (s.textoOculto) { var pto = d.getPages(), cto = {}; for (var qt = 0; qt < s.textoOculto.length; qt++) { var to = s.textoOculto[qt]; if (pto[to.pagina]) await textoOcultoEnPagina(d, pto[to.pagina], to.palabras, cto); } }
      if (s.camposNuevos && s.camposNuevos.length) await camposEnDoc(d, s.camposNuevos);
      if (s.objetos && s.objetos.length) {
        var pob = d.getPages(), porPag = {}, cob = {};
        s.objetos.forEach(function (o) { (porPag[o.pagina] = porPag[o.pagina] || []).push(o); });
        for (var nob in porPag) if (pob[nob]) { await objetosEnPagina(d, pob[nob], porPag[nob], s.fotos || {}, cob); if (self.ceder) await self.ceder(); }
      }
      if (s.textos && s.textos.length) {
        var pags = d.getPages();
        for (var q = 0; q < s.textos.length; q++) { var tx = s.textos[q]; if (pags[tx.pagina]) await textoEnPagina(d, pags[tx.pagina], tx); }
      }
      if (s.marcas && s.marcas.length) {
        var pg2 = d.getPages(), mc = {};
        for (var q3 = 0; q3 < s.marcas.length; q3++) { var mk = s.marcas[q3]; if (pg2[mk.pagina]) await marcaEnPagina(d, pg2[mk.pagina], mk, mc); if (self.ceder) await self.ceder(); }
      }
      if (s.imagenes && s.imagenes.length) {
        var pg3 = d.getPages(), ic = {};
        for (var q5 = 0; q5 < s.imagenes.length; q5++) { var im = s.imagenes[q5]; if (pg3[im.pagina]) await imagenEnPagina(d, pg3[im.pagina], im, ic); }
      }
      var sinPdfa = s.pdfaRevisar ? paginasNoPdfa(d) : null;
      if (s.pdfa) aplicarPdfa(d, s.pdfa);
      if (c) d.encrypt({ userPassword: c.usuario, ownerPassword: c.dueno, permissions: c.permissions });
      hecho += d.getPageCount(); avance(hecho, total);
      res.push({ nombre: s.nombre, sinPdfa: sinPdfa, sinDibujo: sinDibujo, bytes: await d.save(sinAparienciaNueva ? { updateFieldAppearances: false } : undefined) });
      continue;
    }
    if (s.porPeso) {
      /* Dividir por peso máximo (20/11): cada parte se arma con la mayor cantidad de páginas seguidas que entran en el
         máximo, medido guardando la parte de verdad (lo que comparten las páginas, como las letras, va una sola vez por
         parte, así que sumar páginas sueltas no sirve). Se prueba duplicando la cantidad y después a la mitad: unas
         pocas pruebas por parte. Una página que sola ya pasa el máximo sale sola, y se avisa. */
      var its = s.items, ini = 0, nParte = 0, max = s.porPeso;
      var armar = async function (desde, cant) {
        var o = await PDFLib.PDFDocument.create(), ci = {};
        await copiarJuntas(o, its.slice(desde, desde + cant), ci);
        for (var q = desde; q < desde + cant; q++) { await agregarItem(o, its[q], ci); if (self.ceder) await self.ceder(); }
        return await o.save({ useObjectStreams: true });
      };
      while (ini < its.length) {
        var resto = its.length - ini, bien = 1, mejor = await armar(ini, 1);
        if (mejor.length <= max) {
          var mal = resto + 1, prueba = 2;
          while (prueba <= resto) { var bp = await armar(ini, prueba); if (bp.length <= max) { bien = prueba; mejor = bp; prueba *= 2; } else { mal = prueba; break; } }
          if (prueba > resto && bien < resto) { var bt = await armar(ini, resto); if (bt.length <= max) { bien = resto; mejor = bt; } else mal = resto; }
          while (mal - bien > 1) { var medio = (bien + mal) >> 1, bm = await armar(ini, medio); if (bm.length <= max) { bien = medio; mejor = bm; } else mal = medio; }
        }
        nParte++;
        res.push({ nombre: s.nombre + nParte + ".pdf", bytes: mejor, pesada: bien === 1 && mejor.length > max ? { parte: nParte, peso: mejor.length } : null });
        ini += bien; hecho += bien; avance(hecho, total);
      }
      continue;
    }
    var out = await PDFLib.PDFDocument.create(), cacheImg = {};
    // Unir a PDF, "Formularios: fijarlos como texto": el formulario de cada PDF se fija antes de copiar sus páginas.
    if (s.formularios === "fijar") s.items.forEach(function (it) { var f = !it.blanco && fuentes[it.f]; if (f && f.tipo === "pdf" && !f.fijado) { try { f.doc.getForm().flatten(); } catch (e) {} f.fijado = true; } });
    // (29/11) Las páginas de cada PDF se copian en UNA sola llamada: copyPages solo reconoce lo compartido dentro de la
    // misma llamada, y página por página duplicaba una imagen que usan todas (10-pesado-fotos: 3,9 MB → 31,5 MB).
    await copiarJuntas(out, s.items, cacheImg);
    for (var k = 0; k < s.items.length; k++) {
      await agregarItem(out, s.items[k], cacheImg);
      hecho++;
      avance(hecho, total);
      if (self.ceder) await self.ceder();
    }
    if (s.formularios === "conservar") conservarFormularios(out, s.items);
    if (s.marcadoresLista) escribirMarcadores(out, s.marcadoresLista);
    if (s.imagenes && s.imagenes.length) {
      var pi = out.getPages(), ic2 = {};
      for (var q6 = 0; q6 < s.imagenes.length; q6++) { var im2 = s.imagenes[q6]; if (pi[im2.pagina]) await imagenEnPagina(out, pi[im2.pagina], im2, ic2); }
    }
    if (s.marcas && s.marcas.length) {
      var pm = out.getPages(), mc2 = {};
      for (var q4 = 0; q4 < s.marcas.length; q4++) { var mk2 = s.marcas[q4]; if (pm[mk2.pagina]) await marcaEnPagina(out, pm[mk2.pagina], mk2, mc2); }
    }
    if (s.textos && s.textos.length) {
      var po = out.getPages();
      for (var q2 = 0; q2 < s.textos.length; q2++) { var t2 = s.textos[q2]; if (po[t2.pagina]) await textoEnPagina(out, po[t2.pagina], t2); }
    }
    if (s.textoOculto) { var pto2 = out.getPages(), cto2 = {}; for (var qt2 = 0; qt2 < s.textoOculto.length; qt2++) { var to2 = s.textoOculto[qt2]; if (pto2[to2.pagina]) await textoOcultoEnPagina(out, pto2[to2.pagina], to2.palabras, cto2); } }
    if (s.camposNuevos && s.camposNuevos.length) await camposEnDoc(out, s.camposNuevos);
    if (s.objetos && s.objetos.length) { // Rellenar formulario sobre una imagen o un escaneo (20/11)
      var poi = out.getPages(), ppi = {}, coi = {};
      s.objetos.forEach(function (o) { (ppi[o.pagina] = ppi[o.pagina] || []).push(o); });
      for (var noi in ppi) if (poi[noi]) await objetosEnPagina(out, poi[noi], ppi[noi], s.fotos || {}, coi);
    }
    if (s.grises) out.getPages().forEach(function (pg) { coloresEnPagina(pg, { modo: "grises", color: [0.5, 0.5, 0.5] }); });
    if (s.colores) await aplicarColores(out, s.colores); // Colores sobre imágenes (20/11)
    if (s.pdfa) aplicarPdfa(out, s.pdfa);
    res.push({ nombre: s.nombre, bytes: await out.save() });
  }
  var pesadas = res.map(function (r) { return r.pesada; }).filter(Boolean);
  var iguales = res.filter(function (r) { return r.igual; }).map(function (r) { return r.nombre; }), llenos = res.filter(function (r) { return r.bytes && r.bytes.length; });
  if (zip && llenos.length > 1) {
    var mapa = {};
    llenos.forEach(function (r) { mapa[r.nombre] = [r.bytes, { level: 0 }]; }); // los PDF ya vienen comprimidos; los vacíos no entran
    res = [{ nombre: nombreZip, bytes: fflate.zipSync(mapa), antes: res.reduce(function (t, r) { return t + (r.antes || 0); }, 0) }];
  }
  if (iguales.length) res[0].iguales = iguales;
  if (pesadas.length) res[0].pesadas = pesadas;
  res.forEach(function (r) { delete r.pesada; });
  return res;
}

/* (05/12/2026, Marcelo: "no vamos a saltear ninguna regla") Restricciones de un PDF y contraseña de permisos.
   Un PDF puede traer restricciones (no imprimir, no copiar, no editar, no unir…) que pone quien lo protegió con la
   "contraseña de permisos" (en la norma, la del propietario). Foliomakk no las saltea: si el PDF las tiene, para
   procesarlo hace falta esa contraseña. Esto la comprueba según la norma (ISO 32000-1 algoritmos 2, 3, 5 y 7;
   ISO 32000-2 algoritmos 2.B y 12), sin depender de que el lector la acepte como contraseña para abrir. */
var DUENO_PAD = new Uint8Array([0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
  0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A]);
function duenoMd5(datos) {
  var K = [], S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  for (var i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
  var n = datos.length, largo = ((n + 8) >> 6) + 1 << 6, m = new Uint8Array(largo);
  m.set(datos); m[n] = 0x80; var bits = n * 8;
  for (i = 0; i < 4; i++) m[largo - 8 + i] = (bits >>> (8 * i)) & 255;
  m[largo - 4] = Math.floor(n / 536870912) & 255;
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476, W = new Uint32Array(16);
  for (var off = 0; off < largo; off += 64) {
    for (i = 0; i < 16; i++) W[i] = m[off + 4 * i] | (m[off + 4 * i + 1] << 8) | (m[off + 4 * i + 2] << 16) | (m[off + 4 * i + 3] << 24);
    var A = a0, B = b0, C = c0, D = d0, F, g;
    for (i = 0; i < 64; i++) {
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      var t = D; D = C; C = B;
      var x = (A + F + K[i] + W[g]) >>> 0;
      B = (B + ((x << S[i]) | (x >>> (32 - S[i])))) >>> 0; A = t;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  var r = new Uint8Array(16), v = [a0, b0, c0, d0];
  for (i = 0; i < 16; i++) r[i] = (v[i >> 2] >>> (8 * (i & 3))) & 255;
  return r;
}
function duenoRc4(clave, datos) {
  var s = new Uint8Array(256), i, j = 0, t;
  for (i = 0; i < 256; i++) s[i] = i;
  for (i = 0; i < 256; i++) { j = (j + s[i] + clave[i % clave.length]) & 255; t = s[i]; s[i] = s[j]; s[j] = t; }
  var r = new Uint8Array(datos.length); i = 0; j = 0;
  for (var k = 0; k < datos.length; k++) { i = (i + 1) & 255; j = (j + s[i]) & 255; t = s[i]; s[i] = s[j]; s[j] = t; r[k] = datos[k] ^ s[(s[i] + s[j]) & 255]; }
  return r;
}
function duenoUnir() { var n = 0, i; for (i = 0; i < arguments.length; i++) n += arguments[i].length; var r = new Uint8Array(n), o = 0; for (i = 0; i < arguments.length; i++) { r.set(arguments[i], o); o += arguments[i].length; } return r; }
function duenoIguales(a, b, n) { if (a.length < n || b.length < n) return false; for (var i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; }
function duenoRellenar(pw) { var r = new Uint8Array(32), n = Math.min(32, pw.length); r.set(pw.subarray(0, n)); r.set(DUENO_PAD.subarray(0, 32 - n), n); return r; }
/* Algoritmos 2 y 5 (R 2 a 4): ¿esta contraseña (ya rellenada) es la del usuario? */
function duenoEsUsuario(rel, E) {
  var n = E.R === 2 ? 5 : E.largo, p = E.P >>> 0;
  var h = duenoMd5(duenoUnir(rel, E.O.subarray(0, 32), new Uint8Array([p & 255, (p >>> 8) & 255, (p >>> 16) & 255, (p >>> 24) & 255]), E.id,
    E.R >= 4 && !E.metadatos ? new Uint8Array([255, 255, 255, 255]) : new Uint8Array(0)));
  if (E.R >= 3) for (var i = 0; i < 50; i++) h = duenoMd5(h.subarray(0, n));
  var clave = h.subarray(0, n);
  if (E.R === 2) return duenoIguales(duenoRc4(clave, DUENO_PAD), E.U, 32);
  var x = duenoRc4(clave, duenoMd5(duenoUnir(DUENO_PAD, E.id)));
  for (var k = 1; k <= 19; k++) { var c = new Uint8Array(n); for (var q = 0; q < n; q++) c[q] = clave[q] ^ k; x = duenoRc4(c, x); }
  return duenoIguales(x, E.U, 16);
}
async function duenoHash2B(pw, sal, udata) {
  var sub = crypto.subtle, K = new Uint8Array(await sub.digest("SHA-256", duenoUnir(pw, sal, udata))), i = 0, E;
  while (true) {
    var uno = duenoUnir(pw, K, udata), K1 = new Uint8Array(uno.length * 64);
    for (var r = 0; r < 64; r++) K1.set(uno, r * uno.length);
    var k = await sub.importKey("raw", K.subarray(0, 16), { name: "AES-CBC" }, false, ["encrypt"]);
    E = new Uint8Array(await sub.encrypt({ name: "AES-CBC", iv: K.subarray(16, 32) }, k, K1)).subarray(0, K1.length);
    var suma = 0; for (r = 0; r < 16; r++) suma += E[r];
    K = new Uint8Array(await sub.digest(["SHA-256", "SHA-384", "SHA-512"][suma % 3], E));
    i++;
    if (i >= 64 && E[E.length - 1] <= i - 32) break;
  }
  return K.subarray(0, 32);
}
/* Lee el diccionario de cifrado. null si el PDF no está cifrado. */
function duenoCifrado(d) {
  var N = PDFLib.PDFName, ctx = d.context, ref = ctx.trailerInfo.Encrypt; if (!ref) return null;
  var e = ctx.lookup(ref); if (!e || !e.get) return null;
  var num = function (k, def) { var v = e.get(N.of(k)); v = v && ctx.lookup(v); return v && v.asNumber ? v.asNumber() : def; };
  var bytes = function (k) { var v = e.get(N.of(k)); v = v && ctx.lookup(v); return v && v.asBytes ? v.asBytes() : new Uint8Array(0); };
  var id = ctx.trailerInfo.ID; id = id && ctx.lookup(id); var id0 = id && id.get ? ctx.lookup(id.get(0)) : null;
  var meta = e.get(N.of("EncryptMetadata")); meta = meta && ctx.lookup(meta);
  return { R: num("R", 2), V: num("V", 0), P: num("P", -1), largo: num("Length", 40) / 8, O: bytes("O"), U: bytes("U"),
    id: id0 && id0.asBytes ? id0.asBytes() : new Uint8Array(0), metadatos: !(meta && meta.asBoolean && meta.asBoolean() === false) };
}
/* ¿Trae restricciones? Bits de /P (ISO 32000-1, tabla 22): imprimir, modificar, copiar, anotar, formularios, armar, imprimir bien. */
function duenoRestringido(E) {
  if (!E) return false;
  var p = E.P | 0, bits = [4, 8, 16, 32, 256, 1024]; if (E.R >= 3) bits.push(2048);
  return bits.some(function (b) { return !(p & b); });
}
/* ¿clave es la contraseña de permisos (del propietario)? */
async function duenoEsClave(E, clave) {
  clave = clave || "";
  if (E.R >= 5) {
    var pw = new TextEncoder().encode(clave.normalize("NFKC")).subarray(0, 127), sal = E.O.subarray(32, 40), ud = E.U.subarray(0, 48);
    var h = E.R === 5 ? new Uint8Array(await crypto.subtle.digest("SHA-256", duenoUnir(pw, sal, ud))) : await duenoHash2B(pw, sal, ud);
    return duenoIguales(h, E.O, 32);
  }
  var pb = new Uint8Array(clave.length); for (var i = 0; i < clave.length; i++) pb[i] = clave.charCodeAt(i) & 255;
  var n = E.R === 2 ? 5 : E.largo, h2 = duenoMd5(duenoRellenar(pb));
  if (E.R >= 3) for (i = 0; i < 50; i++) h2 = duenoMd5(h2.subarray(0, n));
  var llave = h2.subarray(0, n), x;
  if (E.R === 2) x = duenoRc4(llave, E.O.subarray(0, 32));
  else { x = E.O.subarray(0, 32); for (var k = 19; k >= 0; k--) { var c = new Uint8Array(n); for (var q = 0; q < n; q++) c[q] = llave[q] ^ k; x = duenoRc4(c, x); } }
  return duenoEsUsuario(x, E);
}
async function duenoRevisar(bytes, clave) {
  var d = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  var E = duenoCifrado(d);
  if (!duenoRestringido(E)) return { restringido: false, dueno: true };
  return { restringido: true, dueno: await duenoEsClave(E, clave) };
}

self.onmessage = async function (e) {
  var m = e.data;
  try {
    if (m.op === "dueno") {
      var rv = await duenoRevisar(m.bytes, m.clave);
      self.postMessage({ tipo: "dueno", restringido: rv.restringido, dueno: rv.dueno });
    } else if (m.op === "cargar") {
      var paginas = await cargar(m.archivos);
      self.postMessage({ tipo: "cargado", paginas: paginas });
    } else if (m.op === "componer") {
      var res = await componer(m.salidas, m.zip, m.nombreZip);
      self.postMessage({ tipo: "listo", salidas: res }, res.map(function (r) { return r.bytes.buffer; }));
    }
  } catch (err) {
    self.postMessage({ tipo: "error", error: err && err.codigo ? err : { codigo: "error", detalle: String(err && err.message || err) } });
  }
};
