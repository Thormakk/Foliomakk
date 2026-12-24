/* Foliomakk — aplicación: tema, archivos (compartidos entre pantallas), grilla, navegación sin recargar,
   pantallas de herramienta y páginas de texto. El contenido viene de window.FOLIOMAKK (js/contenido.js). */
(function () {
  "use strict";
  var C = window.FOLIOMAKK;
  var raiz = document.documentElement;

  /* ---------- Carga en dos tiempos (20/11, Marcelo) ----------
     La página se muestra apenas llegan este archivo y el contenido: la portada completa, con sus anuncios. El resto
     (pdf.js, el motor, las herramientas, Secuencias: ~1 MB) se baja después, en segundo plano y con prioridad baja.
     Si la persona hace algo que lo necesita (suelta un archivo, entra a una herramienta o a Secuencias, llega con
     archivos de otra página), se pide en el acto y con prioridad alta; si ya se estaba bajando, se espera eso.
     En la vista previa de un solo archivo ya viene todo adentro. */
  var RAIZ_WEB = (function () { try { var src = document.currentScript && document.currentScript.src; if (src) return new URL("../", src).href; } catch (e) {} return ""; })();
  var PIEZAS = ["vendor/fflate.min.js", "js/motor.js", "js/ooxml.js", "js/herramientas.js", "js/secuencias.js"];
  var cargaTodo = null;
  function cargarTodo(alta) {
    if (window.FMHerramientas || !RAIZ_WEB) return Promise.resolve();
    if (cargaTodo) return cargaTodo;
    var prioridad = alta ? "high" : "low";
    var mod = document.createElement("script"); mod.type = "module"; mod.src = RAIZ_WEB + "vendor/pdfjs-carga.mjs"; mod.fetchPriority = prioridad;
    document.head.appendChild(mod);
    cargaTodo = Promise.all(PIEZAS.map(function (p) {
      return new Promise(function (ok, mal) {
        var s = document.createElement("script"); s.src = RAIZ_WEB + p; s.async = false; s.fetchPriority = prioridad; // async=false: se ejecutan en este orden
        s.onload = ok; s.onerror = function () { mal(new Error("No se pudo bajar " + p)); };
        document.head.appendChild(s);
      });
    }));
    cargaTodo.catch(function () { cargaTodo = null; }); // si falló la red, la próxima acción lo vuelve a pedir
    return cargaTodo;
  }
  window.FOLIOMAKK_CARGAR = function () { return cargarTodo(true); }; // app de escritorio: visor, buscar en una carpeta
  function cargarEnFondo() {
    var ir = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(function () { cargarTodo(false); }); };
    if (document.readyState === "complete") ir(); else window.addEventListener("load", ir, { once: true });
  }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  // (30/11) Nombre de archivo en el idioma de la página (js/i18n.js); en español y en la app de escritorio no cambia nada.
  function NOMBRE(n) { return window.FM_NOMBRE ? window.FM_NOMBRE(n) : n; }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Tema ---------- */
  $("#boton-tema").addEventListener("click", function () {
    var t = raiz.dataset.tema === "tinta" ? "papel" : "tinta";
    raiz.dataset.tema = t;
    try { localStorage.setItem("foliomakk-tema", t); } catch (e) {}
  });

  /* ---------- Archivos (viven en la memoria de esta pestaña) ---------- */
  var archivos = [], siguienteId = 1;
  var zona = $("#zona"), lista = $("#lista"), selector = $("#selector"), estado = $("#estado"), nota = $("#nota");
  var OFFICE = /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf|txt|csv)$/i;
  function tipoDe(f) {
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) return "pdf";
    if (window.FMMotor && FMMotor.formatoRaro(f)) return "img"; // HEIC, TIFF o RAW: se abren con su lector (ver abrirImagenes)
    if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif|svg)$/i.test(f.name)) return "img";
    if (OFFICE.test(f.name)) return "office";
    return "otro";
  }
  var NOMBRE_TIPO = { pdf: "PDF", img: "imágenes", office: "documentos de Word, Excel o PowerPoint", otro: "otros archivos" };
  /* (30/11) Frases armadas con partes (un nombre, un número, un archivo): el traductor solo reconoce frases enteras, así
     que se traduce el molde ("{0} trabaja con {1} archivos…") y después se ponen las partes, cada una traducida si es
     un texto de la web (el nombre de una herramienta) y tal cual si no (el nombre de un archivo, un número). */
  function F(molde, partes) {
    var tr = window.TR || function (x) { return x; }, t = tr(molde);
    (partes || []).forEach(function (p, i) { t = t.split("{" + i + "}").join(typeof p === "string" ? tr(p) : String(p)); });
    return t;
  }
  window.FM_F = F;
  function listaTipos(acepta) {
    var tr = window.TR || function (x) { return x; };
    var l = acepta.map(function (t) { return NOMBRE_TIPO[t]; });
    if (acepta.indexOf("pdf") >= 0 && !AISLADA) l.push("archivos de texto"); // un .txt se pasa a PDF al soltarlo (ver loUsa)
    l = l.map(function (x) { return tr(x); });
    if (l.length < 2) return l.join("");
    var u = l.pop();
    if ((window.FM_LANG || "es") === "es") return l.join(", ") + (/^[ií]/i.test(u) ? " e " : " y ") + u;
    return F("{0} y {1}", [l.join(", "), { toString: function () { return u; } }]);
  }
  /* ¿La herramienta puede usar este archivo? Cuenta el tipo con que llega y en el que se convierte al soltarlo: un .txt
     se pasa a PDF; HEIC, TIFF, RAW y SVG, a imagen; Word, Excel y PowerPoint, a PDF donde el conversor anda. */
  function loUsa(h, f) {
    var t = tipoDe(f), raro = t === "img" && window.FMMotor && FMMotor.formatoRaro(f);
    if (h.acepta.indexOf(t) >= 0) return true;
    if (raro === "txt" || (t === "office" && window.FMMotor && FMMotor.officeDisponible())) return h.acepta.indexOf("pdf") >= 0;
    return false;
  }
  function peso(b) {
    var mb = b / 1048576;
    // Los pesos chicos, exactos (punto 7 de Imagomakk, 21/11): antes todo lo menor a 1 KB decía "1 KB".
    if (b < 1024) return b + " bytes";
    if (b < 10240) return (b / 1024).toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", { maximumFractionDigits: 1 }) + " KB";
    if (mb < 0.1) return Math.round(b / 1024) + " KB";
    return mb.toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " MB";
  }
  function agregarArchivo(f) {
    var t = tipoDe(f), raro = t === "img" && window.FMMotor && FMMotor.formatoRaro(f);
    // Mientras se abre, no es todavía una imagen para las herramientas (no tiene qué dibujar).
    archivos.push({ id: siguienteId++, file: f, tipo: raro ? "otro" : t, raro: raro, url: t === "img" && !raro ? URL.createObjectURL(f) : null, clave: f._clave != null ? f._clave : undefined });
  }
  /* Opción C del 21/11: en una herramienta, lo que soltó el usuario y la herramienta no usa ni entra a la lista; se
     dice en el acto. (Lo que llega de otra página sigue entrando, con su motivo: no se le pierde nada al usuario.) */
  var avisoRechazo = "";
  function agregar(files, deUsuario) {
    files = Array.prototype.slice.call(files);
    // (30/11) El nombre de los archivos del usuario no se traduce al armar el de los resultados (FM_NOMBRE).
    if (window.FM_NOMBRE_PROPIO) files.forEach(function (f) { if (f && f.name) window.FM_NOMBRE_PROPIO(f.name); });
    if (!window.FMMotor && RAIZ_WEB) { // todavía no llegó el motor: se pide ya, con prioridad, y se sigue cuando esté
      estado.textContent = "Preparando…";
      cargarTodo(true).then(function () { estado.textContent = ""; agregar(files, deUsuario); }, function () { estado.textContent = "No se pudo terminar de cargar la página. Revisá la conexión y probá de nuevo."; });
      return;
    }
    avisoRechazo = "";
    var h = deUsuario && ruta.tipo === "herramienta" && C.herramientas[ruta.slug];
    if (h) {
      var fuera = files.filter(function (f) { return !loUsa(h, f); });
      if (fuera.length) {
        files = files.filter(function (f) { return fuera.indexOf(f) < 0; });
        var nombres = fuera.map(function (f) { return f.name; }), u = nombres.pop();
        var quien = nombres.length ? F("{0} y {1}", [nombres.join(", "), u]) : u;
        avisoRechazo = F("{0}: esta herramienta acepta {1}.", [quien, listaTipos(h.acepta)]);
      }
    }
    // (26/11, de Imagomakk: "nada en dos fases") Las herramientas con vista previa avisan con FM.esperarPrevia(promesa):
    // la lista no se pinta enseguida, se espera la vista (hasta 2 s) y las dos aparecen en el mismo momento. Lo que la
    // herramienta pinta al terminar pasa por FM.junto, que lo guarda hasta ese momento.
    if (herrActual && herrActual.conPrevia && files.length) {
      esperas = []; juntar = juntar || [];
      files.forEach(agregarArchivo);
      try { avisarArchivos(); } finally { var ps = esperas; esperas = null; }
      var tope = new Promise(function (r) { setTimeout(r, 2000); });
      Promise.race([Promise.all(ps.map(function (q) { return Promise.resolve(q).catch(function () {}); })), tope]).then(function () {
        var cola = juntar || []; juntar = null;
        sinAvisar = true; try { pintar(); } finally { sinAvisar = false; }
        lista.scrollTop = lista.scrollHeight; cola.forEach(function (f) { f(); });
        abrirImagenes(); convertirOffice();
      });
      return;
    }
    files.forEach(agregarArchivo); pintar(); lista.scrollTop = lista.scrollHeight; abrirImagenes(); convertirOffice();
  }
  var esperas = null, juntar = null;
  function esperarPrevia(p) { if (esperas) esperas.push(p); }
  function junto(fn) { if (juntar) juntar.push(fn); else fn(); }
  /* HEIC, TIFF y RAW se pasan a una imagen común apenas se agregan (como Office a PDF). Un TIFF de varias páginas se
     vuelve una imagen por página, en el mismo lugar de la lista. */
  var abriendo = false;
  function abrirImagenes() {
    if (abriendo || !window.FMMotor) return;
    var pend = archivos.filter(function (a) { return a.raro && !a.fallo; }); if (!pend.length) return;
    abriendo = true;
    var capa = capaEspera(), cancelo = false, cadena = Promise.resolve(), errores = [];
    // (15/12, Marcelo: Cancelar responde en el acto) La capa se cierra ya y se corta la apertura en curso.
    var listo = false, terminar = function () {
      if (listo) return; listo = true;
      capa.cerrar(); abriendo = false;
      // Lo que no se pudo abrir sale de la lista: no hay herramienta que pueda trabajar con eso.
      archivos = archivos.filter(function (a) { return !(a.raro && (a.fallo || cancelo) && !a.url); });
      if (cancelo) aviso("Cancelado. Las imágenes que faltaba abrir se quitaron de la lista.");
      else if (errores.length) aviso(errores.map(function (e) { return (TEXTO_ERROR[e.codigo] || TEXTO_ERROR.imagen)(e); }).join(" "));
      pintar();
    };
    capa.alCancelar(function () { cancelo = true; if (FMMotor.cortar) FMMotor.cortar(); terminar(); });
    pend.forEach(function (a, i) {
      cadena = cadena.then(function () {
        if (cancelo || archivos.indexOf(a) < 0) return;
        capa.texto("Abriendo " + a.file.name + "…" + (pend.length > 1 ? " (" + (i + 1) + " de " + pend.length + ")" : ""));
        return FMMotor.abrirImagenRara(a.file).then(function (fs) {
          if (cancelo || archivos.indexOf(a) < 0) return;
          var nuevos = fs.map(function (f, k) { var pdf = f.type === "application/pdf"; return { id: k ? siguienteId++ : a.id, file: f, tipo: pdf ? "pdf" : "img", original: k ? null : a.file, url: pdf ? null : URL.createObjectURL(f), ppp: f.fmPpp }; });
          if (fs.length === 1) nuevos[0].original = a.file;
          archivos.splice.apply(archivos, [archivos.indexOf(a), 1].concat(nuevos));
        }, function (e) { if (cancelo) return; a.fallo = true; errores.push(e); });
      });
    });
    cadena.then(terminar);
  }
  /* Word, Excel y PowerPoint se pasan a PDF apenas se agregan; desde ahí, todas las herramientas los tratan como un PDF. */
  var convirtiendo = false;
  function convertirOffice() {
    if (convirtiendo || !window.FMMotor || !FMMotor.officeDisponible()) return;
    var pend = archivos.filter(function (a) { return a.tipo === "office" && !a.fallo; }); if (!pend.length) return;
    convirtiendo = true;
    var capa = capaEspera(), ctrl = window.AbortController ? new AbortController() : null, cancelo = false, cadena = Promise.resolve(), letrasAviso = [];
    // (15/12, Marcelo: Cancelar responde en el acto) La capa se cierra ya. La conversión que esté en marcha dentro del
    // conversor no se puede cortar a mitad: termina sola y su resultado se descarta.
    var avisado = false, cerrarYa = function () { if (avisado) return; avisado = true; capa.cerrar(); if (cancelo) aviso("Cancelado. Los documentos de Word, Excel o PowerPoint quedaron sin convertir."); pintar(); };
    capa.alCancelar(function () { cancelo = true; if (ctrl) ctrl.abort(); cerrarYa(); });
    // Las letras de todos los documentos de la tanda se anotan antes, así el conversor arranca una sola vez.
    cadena = FMMotor.officePrepararLetras(pend.map(function (a) { return a.file; }));
    pend.forEach(function (a, i) {
      cadena = cadena.then(function () {
        if (cancelo || archivos.indexOf(a) < 0) return;
        var texto = "Convirtiendo " + a.file.name + " a PDF…" + (pend.length > 1 ? " (" + (i + 1) + " de " + pend.length + ")" : "");
        capa.texto(texto);
        var filtro = herrActual && herrActual.filtroOffice ? herrActual.filtroOffice() : "", h0 = herrActual;
        var avance = function (h, t, que) { capa.texto(h < 0 ? texto : h >= t ? "Preparando el conversor de documentos…" : (que === "letras" ? "Descargando las letras de otros alfabetos: " : "Descargando el conversor de documentos: ") + Math.floor(h / t * 100) + " %."); };
        // Excel a PDF prepara antes el libro (hojas elegidas, ajuste al ancho, cuadrícula): ver entradaOffice en herramientas.js.
        var entrada;
        return (h0 && h0.entradaOffice ? h0.entradaOffice(a, avance, ctrl && ctrl.signal) : Promise.resolve(a.file)).then(function (f) {
          entrada = f; return FMMotor.officeAPdf(f, avance, ctrl && ctrl.signal, filtro);
        }).then(function (pdf) {
          if (cancelo) return;
          if (!a.original) a.original = a.file;
          a.file = pdf; a.tipo = "pdf"; a.filtro = claveOffice(h0, a, filtro); a.lienzo = null; a.dibujando = false;
          // Aviso de letras reemplazadas (lo prometen las preguntas de Word, Excel y PowerPoint a PDF).
          return FMMotor.letrasReemplazadas(entrada, pdf).then(function (ls) {
            if (ls.length) letrasAviso.push(a.original.name + ": se reemplazaron letras que no están disponibles por otras parecidas: " +
              ls.map(function (x) { return x[0] + " por " + (x[1] || "otra"); }).join(", ") + ".");
          });
        }, function (e) { a.fallo = true; if (!cancelo) aviso(e.codigo === "office-error" ? a.file.name + " no se pudo convertir a PDF." : e.codigo === "office-descarga" ? "No se pudo descargar el conversor de documentos." : ""); });
      });
    });
    cadena.then(function () { convirtiendo = false; if (cancelo) return; cerrarYa(); if (letrasAviso.length) aviso(letrasAviso.join(" ")); });
  }
  /* Vuelve a convertir los documentos de Office con otras opciones de exportación (comentarios, notas…). */
  function claveOffice(h, a, filtro) { return h && h.claveOffice ? h.claveOffice(a, filtro || "") : (filtro || ""); }
  function reconvertirOffice(filtro) {
    var h0 = herrActual;
    var pend = archivos.filter(function (a) { return a.original && (a.filtro || "") !== claveOffice(h0, a, filtro); });
    if (!pend.length || convirtiendo) return Promise.resolve();
    convirtiendo = true;
    var capa = capaEspera(), cadena = Promise.resolve(), cancelo = false, cerrada = false;
    var cerrarYa = function () { if (!cerrada) { cerrada = true; capa.cerrar(); pintar(); } };
    // (15/12) Cancelar cierra en el acto; los documentos quedan con la conversión anterior.
    capa.alCancelar(function () { cancelo = true; cerrarYa(); });
    pend.forEach(function (a) {
      cadena = cadena.then(function () {
        if (cancelo) return;
        capa.texto("Convirtiendo " + a.original.name + " a PDF…");
        return (h0 && h0.entradaOffice ? h0.entradaOffice(a) : Promise.resolve(a.original)).then(function (f) { return FMMotor.officeAPdf(f, null, null, filtro); })
          .then(function (pdf) { if (cancelo) return; a.file = pdf; a.filtro = claveOffice(h0, a, filtro); a.lienzo = null; a.dibujando = false; }, function () {});
      });
    });
    return cadena.then(function () { convirtiendo = false; cerrarYa(); });
  }
  /* Capa de espera (pantalla oscurecida, spinner y el texto de lo que se está haciendo). */
  function capaEspera() {
    var capa = document.createElement("div");
    capa.className = "procesando"; capa.setAttribute("role", "alertdialog"); capa.setAttribute("aria-live", "polite");
    capa.innerHTML = '<div class="proc-caja"><span class="spinner" aria-hidden="true"></span><p class="proc-texto"></p><button type="button" class="boton-borde">Cancelar</button></div>';
    document.body.appendChild(capa);
    requestAnimationFrame(function () { capa.classList.add("visible"); });
    return {
      texto: function (t) { $(".proc-texto", capa).textContent = t; },
      alCancelar: function (f) { $("button", capa).addEventListener("click", f); },
      cerrar: function () { capa.classList.remove("visible"); setTimeout(function () { capa.remove(); }, QUIETO ? 0 : DUR); }
    };
  }
  function quitar(id) {
    avisoRechazo = "";
    if (pidiendo === id) { pidiendo = null; aviso(""); } // se quitó el PDF cuya contraseña se estaba pidiendo
    archivos = archivos.filter(function (a) { if (a.id === id && a.url) URL.revokeObjectURL(a.url); return a.id !== id; });
    pintar();
  }
  var MANIJA = '<svg viewBox="0 0 14 18" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.5"/><circle cx="10" cy="4" r="1.5"/><circle cx="4" cy="9" r="1.5"/><circle cx="10" cy="9" r="1.5"/><circle cx="4" cy="14" r="1.5"/><circle cx="10" cy="14" r="1.5"/></svg>';
  function mini(a) {
    var m;
    if (a.url && window.FMMotor && FMMotor.bitmap) { // (26/11) achicada fuera de la página: la lista no necesita la foto entera
      m = document.createElement("span");
      FMMotor.bitmap(a.file, 96).then(function (b) {
        var c = document.createElement("canvas"), e = a.ppp ? 72 / a.ppp : 0.75; c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0);
        c.dataset.anchoPt = b.ancho * e; c.dataset.altoPt = b.alto * e;
        var el = $('li[data-id="' + a.id + '"] .mini', lista); if (el) { el.textContent = ""; el.appendChild(c); decorarMini(el, a); }
      }, function () {});
    }
    else if (a.url) { // imagen: con su medida en puntos, para que lo que agrega la herramienta se vea encima (20/11)
      m = document.createElement("span"); var im = document.createElement("img"); im.alt = ""; m.appendChild(im);
      im.onload = function () { var e = a.ppp ? 72 / a.ppp : 0.75; im.dataset.anchoPt = im.naturalWidth * e; im.dataset.altoPt = im.naturalHeight * e; var el = $('li[data-id="' + a.id + '"] .mini', lista); if (el) decorarMini(el, a); };
      im.src = a.url;
    }
    else if (a.tipo === "pdf" && window.FMMotor) {
      // Primera página real del PDF (se dibuja una sola vez y se reutiliza).
      m = document.createElement("span"); m.className = "mini mini-pdf"; m.textContent = "PDF";
      if (a.lienzo) { m.textContent = ""; m.appendChild(a.lienzo); setTimeout(function () { decorarMini(m, a); }, 0); }
      else if (!a.dibujando) {
        a.dibujando = true;
        FMMotor.dibujar(a, 0, 48, 0).then(function (c) {
          a.lienzo = c; var el = $('li[data-id="' + a.id + '"] .mini', lista);
          if (el) { el.textContent = ""; el.appendChild(c); decorarMini(el, a); }
        }).catch(function () {});
      }
      return m;
    }
    else { m = document.createElement("span"); m.textContent = (a.file.name.split(".").pop() || "").slice(0, 4).toUpperCase(); }
    m.className = "mini"; return m;
  }
  /* Lo que la herramienta agrega a la hoja (número, marca) se ve también en la miniatura de la lista. */
  function decorarMini(el, a) {
    var c = $("canvas", el) || $("img", el); if (c && c.tagName === "IMG" && !c.dataset.anchoPt) c = null;
    $$(".deco", el).forEach(function (d) { d.remove(); });
    if (c) c.style.transform = "";
    if (!herrActual || !c) return;
    var arch = archivos.indexOf(a); if (arch < 0) return;
    if (herrActual.giroMini) { var gm = herrActual.giroMini(arch); c.style.transform = gm ? "rotate(" + (-gm) + "deg) scale(1.1)" : ""; }
    if (!herrActual.decorar) return;
    var d = herrActual.decorar(arch, 0); if (d) el.appendChild(FMDeco(d, c));
  }
  window.FMDecorarLista = function () { $$("#lista li").forEach(function (li) { var a = archivos.filter(function (x) { return x.id === +li.dataset.id; })[0]; if (a) decorarMini($(".mini", li), a); }); };
  /* Firma digital (21/11, opción C): se mira una vez por archivo; si la tiene, lleva su etiqueta en la lista y, en las
     herramientas que arman un PDF nuevo, el aviso junto al botón. */
  function revisarFirmas() {
    if (!window.FMMotor || !FMMotor.firmaDigital) return;
    archivos.forEach(function (a) {
      if (a.tipo !== "pdf" || a.firmada !== undefined || (a.original && OFFICE.test(a.original.name))) return;
      a.firmada = null;
      FMMotor.firmaDigital(a.file).then(function (si) { a.firmada = si; if (si && archivos.indexOf(a) >= 0) pintar(); }, function () { a.firmada = false; });
    });
  }
  // Las que no arman un PDF a partir del que se suelta: lo leen, lo muestran o sacan otra cosa de él.
  var NO_TOCAN_EL_PDF = ["pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "pdf-a-png", "pdf-a-imagen", "pdf-a-texto", "preparar-para-la-ia", "extraer-imagenes", "comparar-pdf"];
  function avisoFirma() {
    var el = $("#aviso-firma"); if (!el) return;
    var fs = ruta.tipo === "herramienta" && NO_TOCAN_EL_PDF.indexOf(ruta.slug) < 0 ? archivos.filter(function (a) { return a.firmada; }) : [];
    var t = "";
    if (fs.length) {
      var ns = fs.map(function (a) { return a.file.name; }), u = ns.pop();
      t = (ns.length ? ns.join(", ") + " y " + u + " tienen" : u + " tiene") + " firma digital: el PDF que se descarga no " + (ns.length ? "las" : "la") + " conserva.";
    }
    if (FM_ES(el) === t) return;
    el.textContent = t;
    if (t && el.hidden) { el.hidden = false; expandir(el); } else if (!t && !el.hidden) el.hidden = true;
  }
  var sinAvisar = false;
  /* (01/12, regla común con Imagomakk) Mientras corre una secuencia, la lista de Secuencias sigue mostrando los archivos
     que soltó la persona (los de cada paso pasan por la herramienta escondida). Las herramientas se enteran igual. */
  var congelada = false;
  function pintar() {
    if (congelada) { actualizarEstado(); if (!sinAvisar) avisarArchivos(); return; }
    var previo = lista.scrollTop;
    rotuloTrabajo();
    revisarFirmas();
    lista.innerHTML = "";
    archivos.forEach(function (a, i) {
      var li = document.createElement("li");
      li.draggable = true; li.dataset.id = a.id;
      li.innerHTML = '<span class="manija" title="Arrastrar para cambiar el orden">' + MANIJA + '<span class="num">' + (i + 1) + "</span></span>";
      li.appendChild(mini(a));
      var nom = document.createElement("span"); nom.className = "nombre"; nom.textContent = (a.original || a.file).name;
      if (a.firmada) { // nombre y etiqueta juntos: en pantalla angosta la etiqueta pasa abajo del nombre
        var caja = document.createElement("span"); caja.className = "nombre-caja"; caja.appendChild(nom);
        var ef = document.createElement("span"); ef.className = "etq-firma"; ef.textContent = "Firma digital"; caja.appendChild(ef); li.appendChild(caja);
      } else li.appendChild(nom);
      var pe = document.createElement("span"); pe.className = "peso"; pe.textContent = peso((a.original || a.file).size); li.appendChild(pe); // peso del archivo del usuario, no el de su conversión (24/11)
      var q = document.createElement("button"); q.type = "button"; q.className = "quitar"; q.textContent = "Quitar";
      q.setAttribute("aria-label", "Quitar " + (a.original || a.file).name);
      q.addEventListener("click", function () { quitar(a.id); });
      li.appendChild(q); lista.appendChild(li);
    });
    if (herrActual && herrActual.marcarLista) herrActual.marcarLista(lista); // grupos (Documento de identidad)
    zona.classList.toggle("con-archivos", archivos.length > 0);
    // "Quitar todos" solo con dos archivos o más (con uno solo está su propio "Quitar"); se va con fundido.
    var qt = $("#quitar-todos"), uno = archivos.length < 2;
    qt.classList.toggle("oculto", uno); qt.tabIndex = uno ? -1 : 0; if (uno) qt.setAttribute("aria-hidden", "true"); else qt.removeAttribute("aria-hidden");
    // (27/11) Una herramienta de un solo archivo (Ordenar páginas) con su archivo ya cargado no ofrece "Agregar más archivos".
    var hc = ruta && ruta.tipo === "herramienta" && C.herramientas[ruta.slug], lleno = !!(hc && hc.cantidad && archivos.length >= hc.cantidad);
    zona.classList.toggle("lleno", lleno); // Comparar con sus dos archivos: "Quitar todos" sí, "Agregar más archivos" no
    zona.classList.toggle("sin-agregar", lleno && archivos.length < 2); // con un solo archivo tampoco está "Quitar todos": la fila de acciones no va
    marcarElegido();
    lista.classList.toggle("desborda", lista.scrollHeight > lista.clientHeight);
    lista.scrollTop = previo;
    actualizarEstado();
    marcarGrilla();
    ubicarAnuncio();
    if (!sinAvisar) avisarArchivos();
    document.dispatchEvent(new CustomEvent("foliomakk-archivos")); // Secuencias rehace «Procesar: Los N archivos cargados»
  }
  /* Ir a las páginas de un archivo (punto 4 de Imagomakk, 21/11): con dos archivos o más y una grilla de páginas, tocar
     un renglón (o Enter) lleva la grilla a la primera página de ese archivo y lo marca: fondo suave, número y nombre en
     ámbar. */
  var elegidoId = null;
  function conGrilla() { var g = $("#trabajo .pag-grilla"); return ruta.tipo === "herramienta" && !!g && g.getClientRects().length > 0 && archivos.length > 1; }
  // (23/11, de Imagomakk) Con resultados a la vista, el renglón del archivo que se está comparando queda marcado, y tocar
  // otro renglón muestra el suyo. El comparador avisa con FM.comparando({ id, ir }) y se va con FM.comparando(null).
  var comparando = null;
  function marcarElegido() {
    var marcar = conGrilla() || (!!comparando && archivos.length > 1);
    if (comparando) elegidoId = comparando.id;
    if (!archivos.some(function (a) { return a.id === elegidoId; })) elegidoId = null;
    $$("li", lista).forEach(function (li) {
      var si = marcar && +li.dataset.id === elegidoId;
      li.classList.toggle("elegido", si); li.classList.toggle("elegible", marcar);
      if (marcar) { li.tabIndex = 0; if (si) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current"); }
      else { li.removeAttribute("tabindex"); li.removeAttribute("aria-current"); }
    });
  }
  function irAArchivo(id) {
    if (comparando && archivos.length > 1) { comparando.ir(id); return; }
    if (!conGrilla()) return;
    elegidoId = id; marcarElegido();
    var p = $('#trabajo .pag[data-aid="' + id + '"]');
    if (p) p.scrollIntoView({ behavior: QUIETO ? "auto" : "smooth", block: "center", inline: "nearest" });
  }
  lista.addEventListener("click", function (e) {
    if (e.target.closest(".quitar, .manija, .etq-firma")) return;
    var li = e.target.closest("li"); if (li && li.classList.contains("elegible")) irAArchivo(+li.dataset.id);
  });
  lista.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var li = e.target.closest("li"); if (li && e.target === li && li.classList.contains("elegible")) { e.preventDefault(); irAArchivo(+li.dataset.id); }
  });
  /* Reordenar arrastrando */
  var arrastrandoId = null;
  lista.addEventListener("dragstart", function (e) {
    var li = e.target.closest("li"); if (!li) return;
    arrastrandoId = +li.dataset.id; li.classList.add("arrastrado");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", "foliomakk-orden"); } catch (x) {}
  });
  lista.addEventListener("dragover", function (e) {
    if (arrastrandoId === null) return;
    e.preventDefault();
    var li = e.target.closest("li");
    $$("li", lista).forEach(function (x) { x.classList.toggle("destino", x === li); });
  });
  lista.addEventListener("drop", function (e) {
    if (arrastrandoId === null) return;
    e.preventDefault(); e.stopPropagation();
    var li = e.target.closest("li");
    if (li) {
      var desde = archivos.findIndex(function (a) { return a.id === arrastrandoId; });
      var hacia = archivos.findIndex(function (a) { return a.id === +li.dataset.id; });
      archivos.splice(hacia, 0, archivos.splice(desde, 1)[0]);
    }
    arrastrandoId = null; pintar();
  });
  lista.addEventListener("dragend", function () { arrastrandoId = null; pintar(); });
  /* Soltar archivos en cualquier parte de la página */
  function esArchivos(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  ["dragenter", "dragover"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (!esArchivos(e)) return; e.preventDefault(); zona.classList.add("arrastrando"); });
  });
  document.addEventListener("dragleave", function (e) { if (!e.relatedTarget) zona.classList.remove("arrastrando"); });
  document.addEventListener("drop", function (e) {
    if (!esArchivos(e)) return;
    e.preventDefault(); zona.classList.remove("arrastrando");
    // (22/11, de Imagomakk) Si sueltan una carpeta, entran los archivos que tiene adentro (también los de sus subcarpetas),
    // ordenados por nombre como en el Explorador (hoja-2 antes que hoja-10). Antes entraba la carpeta como un archivo de 0 bytes.
    var items = e.dataTransfer.items, entradas = [];
    if (items && items.length && items[0].webkitGetAsEntry) for (var i = 0; i < items.length; i++) { var en = items[i].webkitGetAsEntry && items[i].webkitGetAsEntry(); if (en) entradas.push(en); }
    if (!entradas.some(function (x) { return x.isDirectory; })) { agregar(e.dataTransfer.files, true); return; }
    Promise.all(entradas.map(leerEntrada)).then(function (l) { agregar([].concat.apply([], l), true); });
  });
  var porNombre = new Intl.Collator("es", { numeric: true, sensitivity: "base" });
  function leerEntrada(en) {
    if (en.isFile) return new Promise(function (ok) { en.file(function (f) { ok([f]); }, function () { ok([]); }); });
    if (!en.isDirectory) return Promise.resolve([]);
    var lector = en.createReader(), todas = [];
    return new Promise(function (ok) {
      (function leer() {   // readEntries entrega de a tandas: se pide hasta que venga vacía
        lector.readEntries(function (t) {
          if (!t.length) {
            todas.sort(function (a, b) { return porNombre.compare(a.name, b.name); });
            Promise.all(todas.map(leerEntrada)).then(function (l) { ok([].concat.apply([], l)); });
          } else { todas = todas.concat(Array.prototype.slice.call(t)); leer(); }
        }, function () { ok([]); });
      })();
    });
  }
  $$("[data-elegir]").forEach(function (b) { b.addEventListener("click", function () { selector.click(); }); });
  // (02/12, Marcelo) En el celular: sacar una foto con la cámara y procesarla como cualquier archivo.
  var camara = $("#camara");
  if (camara) {
    // (02/12) Cámara propia de la página (js/camara.js, se descarga recién al tocar): abre la cámara directo, sin que
    // Android pregunte con qué app. Si el navegador no la permite, queda el selector del teléfono (#camara).
    var camaraLista = null;
    function abrirCamara() {
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { camara.click(); return; }
      camaraLista = camaraLista || new Promise(function (ok, mal) {
        var s = document.createElement("script"); s.src = "/js/camara.js"; s.onload = ok; s.onerror = function () { camaraLista = null; mal(); };
        document.head.appendChild(s);
      });
      camaraLista.then(function () { return window.CAMARA_ABRIR(); })
        .then(function (f) { if (f) agregar([f], true); })
        .catch(function () { camara.click(); });
    }
    $$("[data-camara]").forEach(function (b) { b.addEventListener("click", abrirCamara); });
    camara.addEventListener("change", function () { agregar(camara.files, true); camara.value = ""; });
  }
  selector.addEventListener("change", function () { agregar(selector.files, true); selector.value = ""; });
  $("#quitar-todos").addEventListener("click", function () {
    archivos.forEach(function (a) { if (a.url) URL.revokeObjectURL(a.url); });
    if (pidiendo !== null) { pidiendo = null; aviso(""); }
    archivos = []; avisoRechazo = ""; pintar();
  });

  /* ---------- Reglas de cada herramienta ---------- */
  function motivo(slug) {
    var h = C.herramientas[slug]; if (!h || !archivos.length) return "";
    var cant = h.cantidad || 0;
    if (cant && archivos.length !== cant) return cant === 1 ? F("{0} trabaja con un archivo. Soltaste {1}.", [h.nombre, archivos.length]) : F("{0} trabaja con {1} archivos. Soltaste {2}.", [h.nombre, cant, archivos.length]); // (25/11) Ordenar páginas: uno solo
    // (22/11) Lo que todavía se está abriendo (un .txt, HEIC, TIFF o RAW que pasa a PDF o a imagen) no cuenta: antes, mientras
    // se abría, el aviso decía que "no entra" y a los segundos se borraba.
    var fuera = archivos.filter(function (a) { return !(a.raro && !a.fallo) && h.acepta.indexOf(AISLADA && a.original && OFFICE.test(a.original.name) ? "office" : a.tipo) < 0; });
    if (!fuera.length) return "";
    var tipos = listaTipos(h.acepta), nombres = fuera.map(function (a) { return a.file.name; }).join(", ");
    return F(fuera.length > 1 ? "{0} recibe solo {1}: {2} no entran." : "{0} recibe solo {1}: {2} no entra.", [h.nombre, { toString: function () { return tipos; } }, { toString: function () { return nombres; } }]) +
      (fuera.some(function (a) { return a.tipo === "office"; }) ? " " + F("Los documentos de Word, Excel, PowerPoint y similares se pasan a PDF en sus propias páginas.") : "");
  }
  function marcarGrilla() {
    var hay = archivos.length > 0;
    nota.hidden = !hay;
    $$(".motivo", $("#grilla")).forEach(function (m) { m.remove(); });
    $$("#grilla .herr").forEach(function (a) {
      var m = hay ? motivo(a.dataset.slug) : "";
      a.classList.toggle("marcada", hay && !m);
      a.classList.toggle("gris", hay && !!m);
      a.dataset.motivo = m;
      if (m) a.setAttribute("aria-disabled", "true"); else a.removeAttribute("aria-disabled");
    });
    marcarActual();
    pintarSugeridas();
  }
  /* La herramienta de esta página, en ámbar; tocarla solo cierra el panel (no vuelve a cargar la misma página). */
  function marcarActual() {
    $$("#grilla .herr").forEach(function (a) {
      var es = ruta.tipo === "herramienta" && a.dataset.slug === ruta.slug;
      a.classList.toggle("actual", es);
      if (es) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  /* Portada (20/11, traído de Imagomakk): con archivos soltados, debajo de la zona van todas las herramientas: primero
     las que pueden con esos archivos y al final, en gris, las que no (al tocarlas, el motivo). */
  var sugeridas = $("#sugeridas");
  function pintarSugeridas() {
    var ver = ruta.tipo === "portada" && archivos.length > 0;
    var html = ver ? $$("#grilla .herr.marcada").concat($$("#grilla .herr.gris")).map(function (a) { return a.outerHTML; }).join("") : "";
    if (!ver) { if (!sugeridas.hidden) contraer(sugeridas, function () { sugeridas.hidden = true; sugeridas.innerHTML = ""; sugeridas.style.overflow = ""; }); return; }
    if (sugeridas.innerHTML === html) return;
    var nuevo = sugeridas.hidden;
    if (nuevo) { sugeridas.innerHTML = html; sugeridas.hidden = false; expandir(sugeridas); }
    else cambiarAlto(sugeridas, function () { sugeridas.innerHTML = html; });
  }
  sugeridas.addEventListener("click", function (e) {
    var a = e.target.closest(".herr");
    if (!a || !a.dataset.motivo) return;
    e.preventDefault();
    var previo = a.nextElementSibling;
    if (previo && previo.classList.contains("motivo")) { quitarSuave(previo); return; }
    $$(".motivo", sugeridas).forEach(function (m) { quitarSuave(m); });
    var p = document.createElement("p"); p.className = "motivo"; p.setAttribute("role", "status"); p.textContent = a.dataset.motivo;
    a.insertAdjacentElement("afterend", p);
  });
  /* Panel de herramientas de la barra superior (20/11, traído de Imagomakk): se apoya sobre la página sin empujarla y
     se cierra al elegir, al tocar afuera, con Esc, con el mismo botón o al cambiar de página. La grilla sigue escrita
     en el HTML, así el buscador la recorre igual. El enlace "Herramientas" del pie también lo abre. */
  var botonHerr = $("#boton-herr"), panel = $("#panel-herr");
  function abrirPanel() {
    if (!panel.hidden) return;
    panel.hidden = false; botonHerr.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("panel-herr-abierto"); // (27/11, de Imagomakk) la barra marca Herramientas
    expandir(panel);
    // (07/12, Marcelo — todas las webs) El menú ocupa su lugar y empuja la página: si no está arriba, sube sola y
    // debajo del menú se ve el título.
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function cerrarPanel() {
    if (panel.hidden || panel.dataset.cerrando) return;
    botonHerr.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("panel-herr-abierto");
    panel.dataset.cerrando = "1";
    contraer(panel, function () { panel.hidden = true; panel.style.overflow = ""; delete panel.dataset.cerrando; $$(".motivo", panel).forEach(function (m) { m.remove(); }); cerrarPase(); });
  }
  window.FMPanel = { abrir: abrirPanel, cerrar: cerrarPanel };
  /* (28/11, Marcelo) La barra de arriba se esconde al bajar y vuelve apenas se sube (ver el CSS). */
  (function () {
    var cab = $(".cabecera"); if (!cab) return;
    var ult = window.scrollY, espera = 0, foco = false;
    var medir = function () { raiz.style.setProperty("--cab-h", cab.offsetHeight + "px"); };
    // Al final de la página la columna fija sube con el final de su bloque: mientras está corrida hacia arriba (y se ve),
    // la barra no vuelve, porque la taparía. Vuelve cuando la columna recupera su lugar (de Imagomakk, 28/11).
    var empujada = function () {
      return $$(".h-opciones, [data-anuncio=\"columna\"] .anuncio-columna, .mk-hoja, .texto-lado").some(function (el) {
        if (!el.offsetParent) return false;
        // Dónde podría estar como mucho: el final de su bloque menos su alto. Si con la barra visible no le alcanza para
        // quedar debajo de ella, la barra no vuelve.
        var r = el.getBoundingClientRect(), pa = el.parentElement, techo = pa.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(pa).paddingBottom) || 0) - (parseFloat(getComputedStyle(pa).borderBottomWidth) || 0) - el.offsetHeight;
        return r.bottom > 0 && techo < cab.offsetHeight + 23.5;
      });
    };
    var ver = function () {
      espera = 0;
      var y = window.scrollY, h = cab.offsetHeight, quieta = raiz.classList.contains("panel-herr-abierto") || foco;
      raiz.classList.toggle("cab-pegada", y > 0);
      if (quieta || y <= h) raiz.classList.remove("cab-oculta");
      else if (y > ult + 4) raiz.classList.add("cab-oculta");
      else if (y < ult - 4 && !empujada()) raiz.classList.remove("cab-oculta");
      if (Math.abs(y - ult) > 4 || y <= h) ult = y;
    };
    window.addEventListener("scroll", function () { if (!espera) espera = requestAnimationFrame(ver); }, { passive: true });
    window.addEventListener("resize", medir);
    cab.addEventListener("focusin", function () { foco = true; raiz.classList.remove("cab-oculta"); });
    cab.addEventListener("focusout", function () { foco = false; });
    medir(); ver();
  })();
  /* (27/11, de Imagomakk) Cada opción de la barra guarda el ancho que ocupa en negrita: cuando la marca pasa de una a otra,
     el menú no se corre. Se mide con la letra ya cargada. */
  (function () {
    var medir = function () {
      $$(".cabecera .nav > a, .cabecera .nav-herr, .cabecera .nav-grupo > a, .cabecera .par-centro > a").forEach(function (el) {
        el.style.minWidth = ""; var antes = el.style.fontWeight; el.style.fontWeight = "500";
        var w = el.getBoundingClientRect().width; el.style.fontWeight = antes;
        if (w) el.style.minWidth = Math.ceil(w) + "px";
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir); else medir();
  })();
  botonHerr.addEventListener("click", function () { if (panel.hidden) abrirPanel(); else cerrarPanel(); });
  /* (29/11, de Imagomakk, aprobado por Marcelo) Buscador arriba de la lista de «Herramientas». Filtra mientras se escribe
     (sin tildes ni mayúsculas; por el nombre en el idioma de la página y en español) y esconde los grupos vacíos. Al abrir
     la lista queda el cursor ahí; Ctrl K la abre desde cualquier página; Enter abre la primera que queda; al cerrar la
     lista se vacía. En la app de escritorio no va: tiene el suyo. */
  if (!window.FOLIOMAKK_ESCRITORIO && panel && $("#grilla", panel)) (function () {
    var env = $(".envoltura", panel), grilla = $("#grilla", panel);
    var sin = function (t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    env.insertAdjacentHTML("afterbegin", '<label class="buscar-herr"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>' +
      '<input type="search" placeholder="Herramientas" aria-label="Buscar una herramienta" autocomplete="off"><kbd data-no-traducir>Ctrl K</kbd></label><p class="buscar-nada" role="status" hidden></p>');
    var inp = $(".buscar-herr input", env), nada = $(".buscar-nada", env);
    function filtrar() {
      var q = sin(inp.value.trim()), hay = 0;
      $$(".herr", grilla).forEach(function (a) {
        var h = C.herramientas && C.herramientas[a.dataset.slug]; // solo por el nombre (con la descripción traía de más)
        var si = !q || sin(a.textContent + " " + (h ? h.nombre : "")).indexOf(q) >= 0; a.classList.toggle("oculta-busq", !si); if (si) hay++;
      });
      $$(".grupo", grilla).forEach(function (g) { g.classList.toggle("oculta-busq", !!q && !$(".herr:not(.oculta-busq)", g)); });
      nada.hidden = !q || hay > 0;
      if (q && !hay) { var m = "No hay herramientas con «{0}»."; nada.textContent = (window.TR ? TR(m) : m).split("{0}").join(inp.value.trim()); }
    }
    inp.addEventListener("input", filtrar);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (inp.value) { inp.value = ""; filtrar(); e.stopPropagation(); } }
      else if (e.key === "Enter") { var a = $(".herr:not(.oculta-busq):not(.fuera-pase)", grilla); if (a) { e.preventDefault(); a.click(); } }
    });
    // (02/12, Marcelo) Al abrir Herramientas NO se pone el cursor en el buscador: en el celular desplegaba el teclado.
    // El buscador toma el foco solo si la persona lo toca (o con el atajo de teclado de abajo).
    new MutationObserver(function () { if (panel.hidden && inp.value) { inp.value = ""; filtrar(); } }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
        e.preventDefault(); abrirPanel(); setTimeout(function () { inp.focus({ preventScroll: true }); inp.select(); }, 60);
      }
    });
  })();
  /* (07/12, Marcelo — todas las webs) Al elegir otra herramienta el menú NO se cierra acá (la navegación cortaba la
     animación a la mitad): la página nueva nace con el menú abierto (ver "menu-viene" en el <head>) y lo cierra ella,
     a la misma velocidad con que bajó. Elegir la herramienta en la que ya estás, o un enlace que no cambia de página,
     lo cierra con la animación de siempre. */
  panel.addEventListener("click", function (e) {
    var a = e.target.closest(".herr");
    if (!a || a.dataset.motivo) return;
    var vaAOtra = !e.defaultPrevented && !VISTA && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && !e.button;
    if (vaAOtra) { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { try { sessionStorage.setItem("foliomakk-menu", "1"); } catch (x) {} } return; }
    cerrarPanel();
  });
  if (raiz.classList.contains("menu-viene")) {
    panel.hidden = false; botonHerr.setAttribute("aria-expanded", "true");
    raiz.classList.add("panel-herr-abierto");
    raiz.classList.remove("menu-viene");
    requestAnimationFrame(function () {
      var fin = window.FOLIOMAKK_VT;
      if (fin && fin.then) fin.then(cerrarPanel, cerrarPanel); else setTimeout(cerrarPanel, 60);
    });
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-abrir-herr]")) { e.preventDefault(); e.stopPropagation(); abrirPanel(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    if (!panel.hidden && !panel.contains(e.target) && !botonHerr.contains(e.target)) cerrarPanel();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { cerrarPanel(); botonHerr.focus(); }
  });
  $$("#grilla .herr").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (pase) { e.preventDefault(); var f = pase; cerrarPanel(); pasar(a.dataset.slug, f); return; }
      if (!a.dataset.motivo && a.classList.contains("actual")) { e.preventDefault(); cerrarPanel(); return; }
      if (!a.dataset.motivo) return;
      e.preventDefault();
      var previo = a.nextElementSibling;
      if (previo && previo.classList.contains("motivo")) { quitarSuave(previo); return; }
      var p = document.createElement("p"); p.className = "motivo"; p.setAttribute("role", "status"); p.textContent = a.dataset.motivo;
      a.insertAdjacentElement("afterend", p);
    });
  });
  function actualizarEstado() {
    var n = archivos.length;
    if (ruta.tipo === "herramienta" && enVentana) { avisoPeso(); avisoFirma(); return; } // la lista de Secuencias no cambia de texto
    if (ruta.tipo === "herramienta") {
      var m = motivo(ruta.slug) || avisoRechazo;
      estado.innerHTML = m ? esc(m) : "";
      estado.classList.toggle("estado-aviso", !!m);
      avisoPeso(); avisoFirma();
      return;
    }
    estado.classList.remove("estado-aviso");
    estado.innerHTML = n === 0 ? "" : n === 1
      ? "<b>1 archivo listo.</b> Elegí abajo la herramienta con la que querés procesarlo."
      : "<b>" + n + " archivos listos.</b> Elegí abajo la herramienta con la que querés procesarlos.";
  }

  /* ---------- Una página por herramienta (decidido 20/11) ----------
     Cada herramienta y cada texto tiene su propia página (/unir-a-pdf/), generada por generador/paginas.py: el anuncio
     se carga con la página y cada una puede aparecer sola en el buscador. Los archivos cargados pasan de una página a la
     otra por la memoria del navegador (el trabajador de servicio, sw.js): no van al disco ni a la red, y recargar los
     borra. Word, Excel y PowerPoint a PDF son páginas aisladas (las necesita el conversor) y no llevan anuncios.
     En la vista previa de un solo archivo (sin servidor) todo sigue dentro de la misma página, con #/. */
  var AISLADA = raiz.hasAttribute("data-aislada");
  /* App de escritorio (23/11, como Imagomakk): una sola página como la vista previa (se navega con #/herramienta, los
     archivos quedan en memoria), con los motores, sin anuncios, sin trabajador de servicio y sin hablar con el servidor
     de la web. Toda la app va aislada (la sirve main.rs); Word, Excel y PowerPoint a PDF se portan igual que en la web
     marcando data-aislada solo mientras están a la vista (ver mostrar). */
  var ESCRITORIO = !!window.FOLIOMAKK_ESCRITORIO;
  // (22/12) Páginas aisladas de Office (sin AdSense): avisos propios de KeyArmor en los mismos dos lugares que los anuncios (franja 728×90 y cuadro 300×250). No van en la app de escritorio.
  var KA_URL = "https://play.google.com/store/apps/details?id=com.thormakk.keyarmor&referrer=utm_source%3Dfoliomakk%26utm_medium%3Daviso%26utm_campaign%3Doficina";
  function KA_INSIGNIA() {
    var l = (document.documentElement.lang || "es").toLowerCase().slice(0, 2);
    var m = { es: "es-419", pt: "pt-br", zh: "zh-cn", uk: "en" };
    var f = m[l] || l; // (22/12) el botón en inglés trae margen transparente (564 de 646 px) y los demás no: se achican para que todos se vean del mismo tamaño que el inglés.
    return '<img class="ap-gp' + (f === "en" ? "" : " ap-gp-n") + '" src="/img/gp/' + f + '.png" alt="Google Play" width="646" height="250">';
  }
  var KA_TX = {"en":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"With Premium: backup to Google Drive, Time Machine, and an app disguised as a calculator","Gestor de contraseñas para Android":"Password Manager for Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - password manager for Android. No account. Your data encrypted on your phone. Free plan with unlimited passwords. With Premium: Google Drive backup, Time Machine to go back, and an app that disguises itself as a calculator.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: your passwords only on your phone. No account, and unlimited passwords for free.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: your passwords only on your phone. No account. Free.","Plan gratuito con contraseñas ilimitadas":"Free plan with unlimited passwords","Sin cuenta":"No account","Tus contraseñas, solo en tu teléfono":"Your passwords, only on your phone","Tus datos cifrados en tu teléfono":"Your encrypted data on your phone"},"cs":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"S Premium: záloha do Google Drive, Time Machine a aplikace maskovaná jako kalkulačka","Gestor de contraseñas para Android":"Správce hesel pro Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - správce hesel pro Android. Bez účtu. Vaše data zašifrovaná ve vašem telefonu. Bezplatný tarif s neomezeným počtem hesel. S Premium: záloha na Google Drive, Time Machine pro návrat zpět a aplikace, která se maskuje jako kalkulačka.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: vaše hesla jen ve vašem telefonu. Bez účtu a s neomezeným počtem hesel zdarma.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: hesla pouze na telefonu. Žádný účet. Zdarma.","Plan gratuito con contraseñas ilimitadas":"Bezplatný plán s neomezeným počtem hesel","Sin cuenta":"Bez účtu","Tus contraseñas, solo en tu teléfono":"Vaše hesla, jen ve vašem telefonu","Tus datos cifrados en tu teléfono":"Vaše zašifrovaná data na telefonu"},"de":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Mit Premium: Backup auf Google Drive, Time Machine und eine App, die als Taschenrechner getarnt ist","Gestor de contraseñas para Android":"Passwortmanager für Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Passwortmanager für Android. Ohne Konto. Ihre Daten verschlüsselt auf Ihrem Handy. Kostenloser Plan mit unbegrenzt vielen Passwörtern. Mit Premium: Backup in Google Drive, Time Machine zum Zurückgehen und eine App, die sich als Taschenrechner tarnt.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: Ihre Passwörter nur auf Ihrem Handy. Ohne Konto und mit unbegrenzt vielen Passwörtern kostenlos.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: Ihre Passwörter nur auf Ihrem Handy. Kein Konto. Kostenlos.","Plan gratuito con contraseñas ilimitadas":"Kostenloser Tarif mit unbegrenzten Passwörtern","Sin cuenta":"Kein Konto","Tus contraseñas, solo en tu teléfono":"Ihre Passwörter nur auf Ihrem Handy","Tus datos cifrados en tu teléfono":"Ihre verschlüsselten Daten auf Ihrem Handy"},"fr":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Avec Premium : sauvegarde sur Google Drive, Time Machine et une application déguisée en calculatrice","Gestor de contraseñas para Android":"Gestionnaire de mots de passe pour Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - gestionnaire de mots de passe pour Android. Sans compte. Vos données chiffrées sur votre téléphone. Offre gratuite avec mots de passe illimités. Avec Premium : sauvegarde sur Google Drive, Time Machine pour revenir en arrière et une application qui se déguise en calculatrice.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor : vos mots de passe uniquement sur votre téléphone. Sans compte, et mots de passe illimités gratuitement.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor : vos mots de passe uniquement sur votre téléphone. Pas de compte. Gratuit.","Plan gratuito con contraseñas ilimitadas":"Plan gratuit avec mots de passe illimités","Sin cuenta":"Sans compte","Tus contraseñas, solo en tu teléfono":"Vos mots de passe, uniquement sur votre téléphone","Tus datos cifrados en tu teléfono":"Vos données chiffrées sur votre téléphone"},"hi":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Premium में: Google Drive में बैकअप, Time Machine और कैलकुलेटर का रूप लेने वाला ऐप","Gestor de contraseñas para Android":"Android के लिए पासवर्ड मैनेजर","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Android के लिए पासवर्ड मैनेजर। बिना खाते के। आपका डेटा आपके फ़ोन में एन्क्रिप्ट रहता है। मुफ़्त प्लान में असीमित पासवर्ड। Premium में: Google Drive में बैकअप, पीछे लौटने के लिए Time Machine और कैलकुलेटर का रूप लेने वाला ऐप।","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: आपके पासवर्ड सिर्फ़ आपके फ़ोन में। बिना खाते के, और मुफ़्त में असीमित पासवर्ड।","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: आपके पासवर्ड सिर्फ़ आपके फ़ोन में। बिना खाते के। मुफ़्त।","Plan gratuito con contraseñas ilimitadas":"मुफ़्त प्लान में असीमित पासवर्ड","Sin cuenta":"बिना खाते के","Tus contraseñas, solo en tu teléfono":"आपके पासवर्ड, सिर्फ़ आपके फ़ोन में","Tus datos cifrados en tu teléfono":"आपके फोन पर आपका एन्क्रिप्टेड डेटा"},"id":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Dengan Premium: cadangan ke Google Drive, Time Machine, dan aplikasi yang disamarkan sebagai kalkulator","Gestor de contraseñas para Android":"Manajer Kata Sandi untuk Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - pengelola kata sandi untuk Android. Tanpa akun. Data Anda terenkripsi di ponsel Anda. Paket gratis dengan kata sandi tak terbatas. Dengan Premium: cadangan di Google Drive, Time Machine untuk kembali ke sebelumnya, dan aplikasi yang menyamar sebagai kalkulator.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: kata sandi Anda hanya di ponsel Anda. Tanpa akun dan kata sandi tak terbatas secara gratis.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: kata sandi hanya di ponsel. Tidak ada akun. Gratis.","Plan gratuito con contraseñas ilimitadas":"Paket gratis dengan kata sandi tanpa batas","Sin cuenta":"Tanpa akun","Tus contraseñas, solo en tu teléfono":"Kata sandi Anda, hanya di ponsel Anda","Tus datos cifrados en tu teléfono":"Data terenkripsi Anda di ponsel Anda"},"it":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Con Premium: backup su Google Drive, Time Machine e un'app mascherata da calcolatrice","Gestor de contraseñas para Android":"Password Manager per Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - gestore di password per Android. Senza account. I tuoi dati cifrati sul tuo telefono. Piano gratuito con password illimitate. Con Premium: backup su Google Drive, Time Machine per tornare indietro e un'app che si traveste da calcolatrice.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: le tue password solo sul tuo telefono. Senza account e con password illimitate gratis.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: le tue password solo sul telefono. Nessun account. Gratis.","Plan gratuito con contraseñas ilimitadas":"Piano gratuito con password illimitate","Sin cuenta":"Senza account","Tus contraseñas, solo en tu teléfono":"Le tue password, solo sul tuo telefono","Tus datos cifrados en tu teléfono":"I tuoi dati crittografati sul tuo telefono"},"ja":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Premium：Google Driveへのバックアップ、Time Machine、電卓に偽装するアプリ","Gestor de contraseñas para Android":"Android用パスワードマネージャー","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Android用パスワードマネージャー。アカウント不要。データはスマートフォン内で暗号化。無料プランはパスワード無制限。Premiumでは、Google Driveへのバックアップ、元に戻せるTime Machine、電卓に偽装するアプリが使えます。","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor：パスワードはスマートフォンの中だけに。アカウント不要で、無料でパスワード無制限。","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor：パスワードはスマートフォンの中だけに。アカウント不要。無料。","Plan gratuito con contraseñas ilimitadas":"無料プランはパスワード無制限","Sin cuenta":"アカウント不要","Tus contraseñas, solo en tu teléfono":"パスワードは、あなたのスマートフォンの中だけに保管","Tus datos cifrados en tu teléfono":"あなたのスマートフォンの暗号化されたデータ"},"ko":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Premium: Google Drive 백업, Time Machine, 계산기로 위장하는 앱","Gestor de contraseñas para Android":"안드로이드용 비밀번호 관리자","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Android용 비밀번호 관리자. 계정 없음. 데이터는 휴대폰에서 암호화됩니다. 무료 플랜은 비밀번호 무제한. Premium에서는 Google Drive 백업, 이전으로 되돌리는 Time Machine, 계산기로 위장하는 앱을 쓸 수 있습니다.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: 비밀번호는 내 휴대폰에만. 계정 없이, 무료로 비밀번호 무제한.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: 비밀번호는 내 휴대폰에만. 계정 없음. 무료.","Plan gratuito con contraseñas ilimitadas":"무료 플랜은 비밀번호 무제한","Sin cuenta":"계정 없음","Tus contraseñas, solo en tu teléfono":"비밀번호는 내 휴대폰에만","Tus datos cifrados en tu teléfono":"휴대폰에 저장된 암호화된 데이터"},"nl":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Met Premium: back-up naar Google Drive, Time Machine en een app vermomd als rekenmachine","Gestor de contraseñas para Android":"Wachtwoordmanager voor Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - wachtwoordmanager voor Android. Zonder account. Je gegevens versleuteld op je telefoon. Gratis abonnement met onbeperkt wachtwoorden. Met Premium: back-up in Google Drive, Time Machine om terug te gaan en een app die zich vermomt als rekenmachine.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: je wachtwoorden alleen op je telefoon. Zonder account en gratis onbeperkt wachtwoorden.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: je wachtwoorden alleen op je telefoon. Geen account. Gratis.","Plan gratuito con contraseñas ilimitadas":"Gratis abonnement met onbeperkte wachtwoorden","Sin cuenta":"Geen account","Tus contraseñas, solo en tu teléfono":"Je wachtwoorden, alleen op je telefoon","Tus datos cifrados en tu teléfono":"Je versleutelde gegevens op je telefoon"},"pl":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Z Premium: kopia zapasowa na Google Drive, Time Machine oraz aplikację ukrytą jako kalkulator","Gestor de contraseñas para Android":"Menedżer haseł na Androida","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - menedżer haseł na Androida. Bez konta. Twoje dane zaszyfrowane na Twoim telefonie. Darmowy plan z nieograniczoną liczbą haseł. W Premium: kopia zapasowa w Google Drive, Time Machine do cofania zmian i aplikacja, która udaje kalkulator.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: Twoje hasła tylko na Twoim telefonie. Bez konta i z nieograniczoną liczbą haseł za darmo.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: hasła tylko na telefonie. Brak konta. Za darmo.","Plan gratuito con contraseñas ilimitadas":"Darmowy plan z nieograniczoną liczbą haseł","Sin cuenta":"Bez konta","Tus contraseñas, solo en tu teléfono":"Twoje hasła, tylko na Twoim telefonie","Tus datos cifrados en tu teléfono":"Twoje zaszyfrowane dane na telefonie"},"pt":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Com Premium: backup para Google Drive, Time Machine e um aplicativo disfarçado de calculadora","Gestor de contraseñas para Android":"Gerenciador de senhas para Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - gerenciador de senhas para Android. Sem conta. Seus dados criptografados no seu celular. Plano gratuito com senhas ilimitadas. Com o Premium: backup no Google Drive, Time Machine para voltar atrás e um app que se disfarça de calculadora.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: suas senhas só no seu celular. Sem conta e com senhas ilimitadas de graça.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: suas senhas somente no celular. Sem conta. Grátis.","Plan gratuito con contraseñas ilimitadas":"Plano gratuito com senhas ilimitadas","Sin cuenta":"Sem conta","Tus contraseñas, solo en tu teléfono":"Suas senhas, só no seu celular","Tus datos cifrados en tu teléfono":"Seus dados criptografados no seu telefone"},"ru":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"С Premium: резервное копирование в Google Drive, Time Machine и приложение, замаскированное под калькулятор","Gestor de contraseñas para Android":"Менеджер паролей для Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - менеджер паролей для Android. Без аккаунта. Ваши данные зашифрованы на вашем телефоне. Бесплатный тариф с неограниченным числом паролей. В Premium: резервная копия в Google Drive, Time Machine для возврата назад и приложение, которое маскируется под калькулятор.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: ваши пароли только на вашем телефоне. Без аккаунта и с неограниченным числом паролей бесплатно.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: ваши пароли только на вашем телефоне. Без аккаунта. Бесплатно.","Plan gratuito con contraseñas ilimitadas":"Бесплатный тариф с неограниченным количеством паролей","Sin cuenta":"Без аккаунта","Tus contraseñas, solo en tu teléfono":"Ваши пароли только на вашем телефоне","Tus datos cifrados en tu teléfono":"Ваши зашифрованные данные на телефоне"},"sk":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"S Premium: záloha na Google Drive, Time Machine a aplikáciu maskovanú ako kalkulačka","Gestor de contraseñas para Android":"Správca hesiel pre Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - správca hesiel pre Android. Bez účtu. Vaše údaje zašifrované vo vašom telefóne. Bezplatný plán s neobmedzeným počtom hesiel. S Premium: záloha na Google Drive, Time Machine na návrat späť a aplikácia, ktorá sa maskuje ako kalkulačka.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: vaše heslá iba vo vašom telefóne. Bez účtu a s neobmedzeným počtom hesiel zadarmo.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: vaše heslá iba v telefóne. Žiadny účet. Zadarmo.","Plan gratuito con contraseñas ilimitadas":"Bezplatný plán s neobmedzeným počtom hesiel","Sin cuenta":"Bez účtu","Tus contraseñas, solo en tu teléfono":"Vaše heslá, iba vo vašom telefóne","Tus datos cifrados en tu teléfono":"Vaše zašifrované dáta vo vašom telefóne"},"sv":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Med Premium: backup till Google Drive, Time Machine och en app förklädd till en miniräknare","Gestor de contraseñas para Android":"Lösenordshanterare för Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - lösenordshanterare för Android. Utan konto. Dina data krypterade i din telefon. Gratisplan med obegränsat antal lösenord. Med Premium: säkerhetskopia i Google Drive, Time Machine för att gå tillbaka och en app som förklär sig till en miniräknare.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: dina lösenord bara i din telefon. Utan konto och med obegränsat antal lösenord gratis.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: dina lösenord endast på din telefon. Inget konto. Gratis.","Plan gratuito con contraseñas ilimitadas":"Gratis abonnemang med obegränsade lösenord","Sin cuenta":"Utan konto","Tus contraseñas, solo en tu teléfono":"Dina lösenord, bara i din telefon","Tus datos cifrados en tu teléfono":"Dina krypterade data på din telefon"},"tr":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"Premium ile: Google Drive, Time Machine ve hesap makinesi kılığında bir uygulamaya yedekleme","Gestor de contraseñas para Android":"Android için Şifre Yöneticisi","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Android için şifre yöneticisi. Hesap gerekmez. Verileriniz telefonunuzda şifrelenir. Sınırsız şifre içeren ücretsiz plan. Premium ile: Google Drive'da yedekleme, geri dönmek için Time Machine ve hesap makinesi gibi görünen bir uygulama.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: şifreleriniz yalnızca telefonunuzda. Hesapsız ve ücretsiz sınırsız şifre.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: şifreleriniz yalnızca telefonunuzda. Hesap gerekmez. Ücretsiz.","Plan gratuito con contraseñas ilimitadas":"Sınırsız şifre içeren ücretsiz plan","Sin cuenta":"Hesap gerekmez","Tus contraseñas, solo en tu teléfono":"Şifreleriniz yalnızca telefonunuzda","Tus datos cifrados en tu teléfono":"Telefonunuzdaki şifrelenmiş verileriniz"},"uk":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"З Premium: резервне копіювання на Google Drive, Time Machine та додаток, замаскований під калькулятор","Gestor de contraseñas para Android":"Менеджер паролів для Android","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - менеджер паролів для Android. Без облікового запису. Ваші дані зашифровані у вашому телефоні. Безкоштовний план із необмеженою кількістю паролів. У Premium: резервна копія в Google Drive, Time Machine для повернення назад і застосунок, що маскується під калькулятор.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor: ваші паролі лише у вашому телефоні. Без облікового запису та з необмеженою кількістю паролів безкоштовно.","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor: ваші паролі лише у вашому телефоні. Без облікового запису. Безкоштовно.","Plan gratuito con contraseñas ilimitadas":"Безкоштовний план з необмеженою кількістю паролів","Sin cuenta":"Без облікового запису","Tus contraseñas, solo en tu teléfono":"Ваші паролі лише у вашому телефоні","Tus datos cifrados en tu teléfono":"Ваші зашифровані дані на телефоні"},"zh":{"Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora":"升级 Premium 后：Google Drive 备份、Time Machine，以及伪装成计算器的应用","Gestor de contraseñas para Android":"安卓密码管理器","KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.":"KeyArmor - Android 密码管理器。无需账号。数据在手机上加密。免费版可存无限个密码。升级 Premium 后可使用：Google Drive 备份、可回到过去的 Time Machine，以及伪装成计算器的应用。","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.":"KeyArmor：密码只保存在你的手机上。无需账号，免费无限存储密码。","KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.":"KeyArmor：密码只保存在你的手机上。无需账号。免费。","Plan gratuito con contraseñas ilimitadas":"免费套餐，密码无限","Sin cuenta":"无需账号","Tus contraseñas, solo en tu teléfono":"你的密码，只在你的手机上","Tus datos cifrados en tu teléfono":"你手机上加密的数据"}};
  function KT(t) { var l = (document.documentElement.lang || "es").toLowerCase().slice(0, 2); var x = KA_TX[l]; return (x && x[t]) || t; }
  var KA_ENLACE = ' href="' + KA_URL + '" target="_blank" rel="noopener"';
  function KA_FRANJA() { return '<a class="ap-franja"' + KA_ENLACE + '><span class="ap-texto">' + KT("KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + '</span></a>'; }
  function KA_CAJA() { return '<a class="ap-caja"' + KA_ENLACE + '><b class="ap-titulo">' + KT("Tus contraseñas, solo en tu teléfono") + '</b><span class="ap-texto">' + KT("KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + '</span></a>'; }
  function KA_CHICA() { return '<a class="ap-chica"' + KA_ENLACE + '><span class="ap-texto">' + KT("KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + '</span></a>'; }
  function KA_COLUMNA() { return '<a class="ap-col"' + KA_ENLACE + '><span class="ap-ic"></span><b class="ap-tit">' + KT("Tus contraseñas, solo en tu teléfono") + '</b><span class="ap-sep"></span><span class="ap-it">' + KT("Gestor de contraseñas para Android") + '</span><span class="ap-it">' + KT("Sin cuenta") + '</span><span class="ap-it">' + KT("Tus datos cifrados en tu teléfono") + '</span><span class="ap-it">' + KT("Plan gratuito con contraseñas ilimitadas") + '</span><span class="ap-sep"></span><span class="ap-pr">' + KT("Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora") + '</span><span class="ap-boton">' + KA_INSIGNIA() + '</span></a>'; }
  var AVISO_FRANJA = '<aside class="aviso-propio ap-franja-lugar" aria-label="Publicidad">' + KA_FRANJA() + '</aside>';
  var AVISO_CAJA = '<div class="aviso-propio ap-caja-lugar">' + KA_CAJA() + '</div>';
  /* (22/12) Interruptor único de los espacios de anuncio: "propios" = avisos de KeyArmor en todos los espacios; "google" = bloques de AdSense. */
  var ANUNCIOS_DE = "propios";
  var VISTA = ESCRITORIO || !!window.FOLIOMAKK_FUENTES || !/^https?:$/.test(location.protocol);
  var OFFICE_SLUGS = ["word-a-pdf", "excel-a-pdf", "powerpoint-a-pdf"];
  var ALIAS = { "ppt-a-pdf": "powerpoint-a-pdf" }; // "PPT a PDF" se busca así: va a la de PowerPoint
  // Herramientas a las que se puede llevar el PDF que sale de Word, Excel o PowerPoint a PDF (aprobadas 19/11).
  var DESTINOS_OFFICE = ["unir-a-pdf", "dividir-en-pdf", "ordenar-paginas", "borrar-paginas", "extraer-paginas", "rotar", "ajustar-a-la-hoja", "recortar",
    "firmar", "rellenar-formulario", "crear-formularios", "numerar-paginas", "marca-de-agua", "colores", "marcadores-e-indice",
    "poner-contrasena", "tachar-datos", "comparar-pdf", "comprimir-a-pdf", "listo-para-el-tramite", "pdf-a-pdfa", "preparar-para-la-ia",
    "pdf-a-jpg", "pdf-a-png", "pdf-a-imagen", "extraer-imagenes", "pdf-a-texto"];
  /* (24/11) Idiomas (js/i18n.js): la lógica usa siempre la dirección en español; FM_URL la pasa a la del idioma que se ve
     ("/es/unir-a-pdf/" o "/merge-pdf/") y FM_RUTA lee la actual en español. Sin i18n.js (app, vista previa) quedan igual. */
  var FM_URL = window.FM_URL || function (r) { return r; }, FM_RUTA = window.FM_RUTA || function () { return location.pathname; };
  var FM_ES = window.FM_ES || function (el) { return el ? el.textContent : ""; };
  function direccion(slug) { return VISTA ? "#/" + slug : FM_URL("/" + (slug ? slug + "/" : "")); }
  function slugDe(href) { return href.replace(/^#\/?/, "").replace(/^\//, "").replace(/\/$/, ""); }
  // En la vista previa de un solo archivo, los enlaces escritos en el HTML (/herramienta/) pasan a #/herramienta: hay
  // visores que atajan todo enlace a otra dirección antes que la página y lo abren afuera (pasó en el de Claude, 20/11).
  if (VISTA) $$('a[href^="/"]').forEach(function (a) { var h = a.getAttribute("href"); if (!/^\/\//.test(h)) a.setAttribute("href", direccion(slugDe(h))); });

  /* Pase de archivos entre páginas: la que se va se los deja al trabajador de servicio con una clave de un solo uso
     (en sessionStorage, que es de la pestaña), y la que llega se los pide. Si en 30 s nadie los pide, se borran. */
  var CLAVE_PASE = "foliomakk-entrega", saliendoConArchivos = false;
  if (!VISTA && "serviceWorker" in navigator) {
    try { navigator.serviceWorker.register("/sw.js").catch(function () {}); } catch (e) {}
    // (26/11, de Imagomakk) Lo que es para usar la web sin conexión (las páginas de este idioma, lo propio de las
    // herramientas y las librerías livianas) se pide con la página quieta, no durante la primera carga; con el ahorro
    // de datos activado no se pide: solo se guarda lo que se usa.
    var conexion = navigator.connection;
    if (!(conexion && conexion.saveData)) {
      var pedirResto = function () {
        navigator.serviceWorker.ready.then(function (reg) {
          setTimeout(function () {
            var pedir = function () { if (reg.active) reg.active.postMessage({ tipo: "resto", idioma: window.FM_LANG === "es" ? "es" : "en" }); };
            if (window.requestIdleCallback) requestIdleCallback(pedir, { timeout: 10000 }); else pedir();
          }, 8000);
        });
      };
      if (document.readyState === "complete") pedirResto(); else window.addEventListener("load", pedirResto);
    }
  }
  function trabajadorListo() {
    if (VISTA || !("serviceWorker" in navigator)) return Promise.resolve(null);
    if (navigator.serviceWorker.controller) return Promise.resolve(navigator.serviceWorker.controller);
    return Promise.race([navigator.serviceWorker.ready.then(function () { return navigator.serviceWorker.controller; }),
      new Promise(function (r) { setTimeout(function () { r(null); }, 1500); })]);
  }
  function hablar(sw, msj) {
    return new Promise(function (ok) {
      var c = new MessageChannel(), t = setTimeout(function () { ok(null); }, 3000);
      c.port1.onmessage = function (ev) { clearTimeout(t); ok(ev.data); };
      try { sw.postMessage(msj, [c.port2]); } catch (e) { clearTimeout(t); ok(null); }
    });
  }
  function paquete() { // cada archivo tal como está en la lista (convertido o no), para que la otra página lo reciba igual
    return archivos.filter(function (a) { return !a.fallo; }).map(function (a) { return { file: a.file, original: a.original || null, tipo: a.tipo, ppp: a.ppp || null, filtro: a.filtro || null, raro: !!a.raro, clave: a.clave != null ? a.clave : null }; });
  }
  function recibirPaquete(lista) {
    lista.forEach(function (x) {
      archivos.push({ id: siguienteId++, file: x.file, original: x.original || undefined, tipo: x.tipo, ppp: x.ppp || undefined, filtro: x.filtro || undefined, raro: x.raro, clave: x.clave != null ? x.clave : undefined,
        url: x.tipo === "img" ? URL.createObjectURL(x.file) : null });
    });
    pintar(); abrirImagenes(); convertirOffice();
  }
  function irA(href) {
    var extra = window.FMSecuencia && FMSecuencia.estado ? FMSecuencia.estado() : null; // una secuencia en curso sigue en la página siguiente
    if (!archivos.length && !extra) { location.href = href; return; }
    var clave = Date.now().toString(36) + Math.random().toString(36).slice(2);
    trabajadorListo().then(function (sw) {
      return sw ? hablar(sw, { tipo: "guardar", clave: clave, archivos: paquete(), extra: extra }) : null;
    }).then(function (r) {
      if (r && r.ok) { try { sessionStorage.setItem(CLAVE_PASE, clave); } catch (e) {} }
      saliendoConArchivos = true;
      setTimeout(function () { // si se quedó en la página (canceló la salida), se deshace
        saliendoConArchivos = false;
        try { if (sessionStorage.getItem(CLAVE_PASE) === clave) sessionStorage.removeItem(CLAVE_PASE); } catch (e) {}
        trabajadorListo().then(function (sw) { if (sw) hablar(sw, { tipo: "soltar", clave: clave }); });
      }, 1500);
      location.href = href;
    });
  }
  function recibirEntrega() {
    var clave = null;
    try { clave = sessionStorage.getItem(CLAVE_PASE); sessionStorage.removeItem(CLAVE_PASE); } catch (e) {}
    if (!clave || VISTA || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    hablar(navigator.serviceWorker.controller, { tipo: "pedir", clave: clave }).then(function (r) {
      if (r && r.archivos && r.archivos.length) recibirPaquete(r.archivos);
      if (r && r.extra && window.FMSecuencia && FMSecuencia.restaurar) FMSecuencia.restaurar(r.extra, ruta.tipo === "herramienta" ? ruta.slug : "");
    });
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) saliendoConArchivos = false; });
  // Irse por otro camino (cerrar la pestaña, escribir otra dirección): el navegador pregunta. Por un enlace de la web,
  // los archivos pasan y no pregunta; los resultados no pasan, así que con resultados sí pregunta.
  window.addEventListener("beforeunload", function (e) {
    var res = resultados || []; // (al arrancar con una dirección vieja todavía no existe)
    if (VISTA || (!archivos.length && !res.length)) return;
    if (saliendoConArchivos && !res.length) return;
    e.preventDefault(); e.returnValue = "";
  });
  // Enlaces viejos con #/herramienta: a la página de verdad.
  function deHashViejo() { if (VISTA) return; var v = (location.hash || "").match(/^#\/([a-z0-9-]*)$/); if (v) location.replace(direccion(ALIAS[v[1]] || v[1])); }
  deHashViejo(); window.addEventListener("hashchange", deHashViejo);
  /* ---------- Qué se muestra (en la web, según la dirección; en la vista previa, según #/) ---------- */
  var ruta = { tipo: "portada" };
  /* (02/12, Marcelo; de Imagomakk) En pantallas angostas (celular) las opciones y el botón van enseguida después de la vista de
     trabajo, antes de "Cómo se hace" y las preguntas; los resultados, debajo del botón. En la PC quedan a la derecha. */
  var angosta = window.matchMedia("(max-width:779px)");
  function ubicarOpciones() {
    var v = $("#vista-herramienta"); if (!v) return;
    var o = $(".h-opciones", v), r = $("#resultados", v), cuerpo = $(".h-cuerpo", v); if (!o || !r || !cuerpo) return;
    var marca = r.parentNode && r.parentNode !== o && !r._marca ? (r._marca = document.createComment("resultados")) : r._marca;
    if (marca && !marca.parentNode) r.parentNode.insertBefore(marca, r);
    var bot = $("#procesar", o);
    if (angosta.matches) {
      if (o.parentNode !== r.parentNode || o.nextSibling === r) r.parentNode.insertBefore(o, r);
      if (bot && bot.nextSibling !== r) o.insertBefore(r, bot.nextSibling);
    } else {
      if (r.parentNode === o && marca && marca.parentNode) marca.parentNode.insertBefore(r, marca.nextSibling);
      if (o.parentNode !== cuerpo) cuerpo.appendChild(o);
    }
  }
  if (angosta.addEventListener) angosta.addEventListener("change", ubicarOpciones);
  var vistas = { portada: $("#vista-portada"), herramienta: $("#vista-herramienta"), texto: $("#vista-texto"), secuencias: $("#vista-secuencias") };
  var cargasAnuncio = 1;
  var textoZonaPortada = [FM_ES($("#zona .zona-titulo")), FM_ES($("#zona .boton-elegir"))];
  var destino = null; // ruta pedida por un toque (no depende de que el visor permita cambiar la dirección)
  /* (01/12 17:08, Marcelo; regla común con Imagomakk) Secuencias abre las herramientas en una VENTANA sobre su página, sin
     cambiar de página ni renovar el anuncio: "opciones" (elegir las de un paso), "mano" (un paso que necesita el trabajo
     de la persona) y "proceso" (la herramienta trabaja escondida, detrás de la pantalla de espera). */
  var enVentana = null, cerrandoVentana = false;
  function leerRuta() {
    var h = destino !== null ? destino : VISTA ? (location.hash || "").replace(/^#\/?/, "") : slugDe(FM_RUTA());
    if (ALIAS[h]) h = ALIAS[h];
    if (!h) return { tipo: "portada" };
    if (h === "secuencias") return { tipo: "secuencias", slug: h };
    if (C.herramientas[h]) return { tipo: "herramienta", slug: h };
    if (C.paginas[h] || h === "preguntas-frecuentes" || h === "escribinos") return { tipo: "texto", slug: h };
    return { tipo: "portada", error: true }; // una dirección que no existe: la página de error (404)
  }
  /* (05/12, revisión de AdSense, Marcelo) Sin anuncios en las pantallas sin contenido propio: la página de error (una
     dirección que no existe) y las de trámite (privacidad, términos, código abierto, el formulario de contacto, "Sin
     anuncios"). Google pone como ejemplo de pantalla sin contenido las de error, salida y agradecimiento. */
  var SIN_ANUNCIO_AQUI = { "politica-de-privacidad": 1, "terminos-y-condiciones": 1, "codigo-abierto": 1, "escribinos": 1, "sin-anuncios": 1 };
  var ANUNCIO_INICIAL = document.documentElement.dataset.anuncio;
  /* (05/12, Marcelo) La vista de trabajo vacía (Convertir, Ajustar, Quitar contraseña, Radiografía, Comparar sin archivos)
     no suma su margen: así el anuncio de abajo queda a 56 px del bloque de arriba en todas las herramientas. */
  var obsTrabajo = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (x) { x.target.classList.toggle("vacio", !x.target.offsetHeight); }); }) : null;
  function vigilarTrabajo() { var t = document.getElementById("trabajo"); if (obsTrabajo && t && !t._vigilado) { t._vigilado = 1; obsTrabajo.observe(t); } }
  function marcarSinAnuncio() {
    var d = document.documentElement;
    d.classList.toggle("sin-anuncio-pagina", !!(ruta.error || (ruta.tipo === "texto" && SIN_ANUNCIO_AQUI[ruta.slug])));
    // La página de error es la portada: sin anuncios, se arma como con la clave "Sin anuncios" (sin la columna).
    if (ruta.error) d.dataset.anuncio = "ninguno";
    else if (!d.classList.contains("sin-anuncios")) { if (ANUNCIO_INICIAL) d.dataset.anuncio = ANUNCIO_INICIAL; else delete d.dataset.anuncio; }
  }

  /* (27/11) Secuencias: el cuerpo se muestra recién cuando la zona y el armador están en su lugar (ver el CSS). */
  function marcarSecArmada() { if ($("#lugar-zona-sec #zona") && $("#panel-sec .sec-herrs")) raiz.classList.add("sec-armada"); }
  /* (04/12, Marcelo) Una sola h1 por página: el título de cada vista oculta pasa a h2 (con data-h1, para que se vea
     igual: ver el CSS) y vuelve a h1 cuando la vista se muestra. Antes cada página tenía tres h1 (la portada y
     Secuencias, ocultas, además de la suya) y el buscador las leía todas. publicar.py hace lo mismo en las páginas. */
  function unaH1() {
    Object.keys(vistas).forEach(function (k) {
      var v = vistas[k]; if (!v) return;
      var ver = !v.hidden;
      $$(ver ? "h2[data-h1]" : "h1", v).forEach(function (h) {
        var n = document.createElement(ver ? "h1" : "h2");
        for (var i = 0; i < h.attributes.length; i++) n.setAttribute(h.attributes[i].name, h.attributes[i].value);
        if (ver) n.removeAttribute("data-h1"); else n.setAttribute("data-h1", "");
        while (h.firstChild) n.appendChild(h.firstChild);
        h.parentNode.replaceChild(n, h);
      });
    });
  }
  function mostrar() {
    var anterior = ruta, pedida = leerRuta();
    ruta = pedida;
    marcarSinAnuncio();
    if (ESCRITORIO) { AISLADA = ruta.tipo === "herramienta" && OFFICE_SLUGS.indexOf(ruta.slug) >= 0; if (AISLADA) raiz.setAttribute("data-aislada", ""); else raiz.removeAttribute("data-aislada"); }
    Object.keys(vistas).forEach(function (k) { vistas[k].hidden = k !== ruta.tipo && !(enVentana && k === "secuencias"); });
    unaH1();
    if (ruta.tipo !== "herramienta" && herrActual) { herrActual = null; oyentesArchivos = []; oyentesOpcion = []; if (window.FMDecorarLista) FMDecorarLista(); }
    if (ruta.tipo === "portada") {
      $("#lugar-zona-portada").insertBefore(zona, sugeridas);
      $("#lugar-zona-portada").insertBefore(estado, sugeridas);
      $("#zona .zona-titulo").textContent = textoZonaPortada[0];
      $("#zona .boton-elegir").textContent = textoZonaPortada[1];
      document.title = "Foliomakk — Tus PDF, resueltos en tu propio equipo";
    } else if (ruta.tipo === "secuencias") {
      $("#lugar-zona-sec").appendChild(zona);
      $("#lugar-zona-sec").appendChild(estado);
      marcarSecArmada();
      $("#zona .zona-titulo").textContent = textoZonaPortada[0];
      $("#zona .boton-elegir").textContent = textoZonaPortada[1];
      document.title = "Secuencias — Foliomakk";
      var sf = $("#sec-faq"); // las preguntas comunes, del mismo lugar que en las herramientas
      if (sf && !sf.dataset.comunes) { sf.dataset.comunes = "1"; sf.insertAdjacentHTML("beforeend", faqHtml(["¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?"].map(comun).filter(Boolean))); }
    } else if (ruta.tipo === "herramienta") {
      pintarHerramienta(C.herramientas[ruta.slug]); vigilarTrabajo();
      if (!enVentana) {
        document.title = C.herramientas[ruta.slug].titulo + " — Foliomakk";
        // El anuncio se renueva solo cuando el usuario cambia de herramienta (regla aprobada). La ventana de Secuencias no.
        if (!cerrandoVentana && (anterior.tipo !== "herramienta" || anterior.slug !== ruta.slug)) renovarAnuncio();
      }
    } else {
      pintarTexto(ruta.slug);
    }
    cerrarPanel(); pedirAnuncios(false);
    if (ESCRITORIO) document.dispatchEvent(new CustomEvent("foliomakk-ruta")); // la app marca su panel de la izquierda
    if (enVentana) { actualizarEstado(); return; } // la barra y la página de Secuencias quedan como estaban
    $$(".nav-sec").forEach(function (a) { if (ruta.tipo === "secuencias") a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    // (22/11, de Imagomakk) En la barra de arriba queda resaltada la sección donde estás parado.
    $$(".cabecera .nav-actual").forEach(function (x) { x.classList.remove("nav-actual"); });
    (function () {
      var el = null;
      if (ruta.tipo === "secuencias") el = $(".cabecera .nav-sec");
      else if (ruta.tipo === "herramienta") el = $("#boton-herr");
      else if (ruta.tipo === "portada") el = $(".cabecera .nav-inicio");
      else if (/^\/preguntas-frecuentes\//.test(FM_RUTA())) el = $(".cabecera .nav-faq");
      else if (/^\/sin-anuncios\//.test(FM_RUTA())) el = $(".cabecera .nav-sa");
      if (el) el.classList.add("nav-actual");
    })();
    actualizarEstado(); marcarGrilla(); ubicarAnuncio();
    if (!primeraCarga && !cerrandoVentana) window.scrollTo(0, 0);
  }
  /* Portada: el anuncio de la columna nace a la altura de la bajada y baja hasta casi la línea del pie. */
  function ubicarAnuncio() {
    var capa = $("#capa-anuncio"); if (!capa || ruta.tipo !== "portada") return;
    // (20/11, como Imagomakk) La portada mide por lo menos lo que necesita el anuncio de la columna (nace en la bajada,
    // alto 600, y queda 24 px antes del pie); el anuncio horizontal va al fondo, apoyado en la línea del pie.
    var env = capa.parentNode, anc = $(".anuncio-columna", capa);
    env.style.minHeight = "";
    if (getComputedStyle(capa).display !== "none") {
      var b0 = env.getBoundingClientRect(), t0 = $("#vista-portada .bajada").getBoundingClientRect();
      env.style.minHeight = Math.ceil(t0.top - b0.top + (anc.offsetHeight || 600) + 24 - (parseFloat(getComputedStyle($(".pie")).marginTop) || 0)) + "px";
    }
    var base = capa.parentNode.getBoundingClientRect(), t = $("#vista-portada .bajada").getBoundingClientRect(),
        pie = $(".pie").getBoundingClientRect();
    // Nace a la altura del texto que está debajo del título…
    capa.style.top = Math.round(t.top - base.top) + "px";
    // …y puede bajar hasta 24 px antes de la línea que separa el pie (legales).
    capa.style.bottom = Math.round(base.bottom - pie.top + 24) + "px";
    // Al bajar queda centrado en la pantalla, salvo que eso lo corra de donde nace (pantallas muy altas).
    var anuncio = $(".anuncio-columna", capa), alto = anuncio.offsetHeight || 600;
    var nace = Math.round(t.top + window.scrollY);
    anuncio.style.top = Math.max(16, Math.min(nace, Math.round(window.innerHeight / 2 - alto / 2))) + "px";
  }
  window.addEventListener("resize", ubicarAnuncio);
  window.addEventListener("load", ubicarAnuncio);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ubicarAnuncio);
  function renovarAnuncio() {
    if (!primeraCarga) cargasAnuncio++;
    if (!document.documentElement.classList.contains("produccion")) $$("[data-anuncio-carga]").forEach(function (e) { e.textContent = "Carga " + cargasAnuncio; });
    pedirAnuncios(true);
  }
  /* (01/12) Bloques de AdSense: solo en el sitio publicado (clase "produccion"), sin "sin-anuncios" y sin aislamiento.
     Cada marco vacío recibe el bloque de su medida; la franja usa 728×90 o 468×60 según el ancho que tenga.
     renovar = el usuario cambió de pantalla (regla de renovación de cada web): se vuelven a pedir los visibles.
     Sin renovar solo se llenan los marcos visibles que todavía no tienen bloque (pantalla nueva, cambio de ancho). */
  var ADS_BLOQUES = {"300x250": "5032001567", "160x600": "2976683860", "728x90": "9298549638", "468x60": "6648335562"};
  var ADS_CLIENTE = "ca-pub-1961541553388127";
  var adsRenovar = false, adsProgramado = 0;
  function anunciosReales() {
    var d = document.documentElement;
    return d.classList.contains("produccion") && !d.classList.contains("sin-anuncios") && !d.classList.contains("sin-anuncio-pagina") && !self.crossOriginIsolated;
  }
  function medidaAnuncio(caja) {
    var a = caja.parentElement;
    if (a.classList.contains("anuncio-columna")) return "160x600";
    if (a.classList.contains("anuncio-herr")) return "300x250";
    var w = caja.offsetWidth;
    return w >= 728 ? "728x90" : w >= 468 ? "468x60" : "";
  }
  var AVISOS_POR_MEDIDA = { "728x90": KA_FRANJA, "468x60": KA_CHICA, "300x250": KA_CAJA, "160x600": KA_COLUMNA };
  function llenarPropios() {
    var d = document.documentElement;
    if (ESCRITORIO || d.classList.contains("sin-anuncios") || d.classList.contains("sin-anuncio-pagina")) return;
    $$(".anuncio > div").forEach(function (caja) {
      if (!caja.getClientRects().length || !caja.offsetWidth) return;
      var m = medidaAnuncio(caja) || (caja.offsetWidth >= 240 ? "468x60" : ""), h = AVISOS_POR_MEDIDA[m];
      if (!h || caja.getAttribute("data-ap") === m) return;
      caja.setAttribute("data-ap", m); caja.className = (caja.className + " ap-x").trim(); caja.innerHTML = h();
    });
  }
  function llenarAnuncios(renovar) {
    if (ANUNCIOS_DE === "propios") return llenarPropios();
    if (!anunciosReales()) return;
    $$(".anuncio > div").forEach(function (caja) {
      if (!caja.getClientRects().length || !caja.offsetWidth) return; // oculto: se llena cuando se vea
      var m = medidaAnuncio(caja), ins = caja.querySelector("ins.adsbygoogle");
      if (!m || !ADS_BLOQUES[m]) { if (ins) caja.removeChild(ins); return; }
      if (ins && !renovar && ins.dataset.medida === m) return;
      var p = m.split("x");
      ins = document.createElement("ins");
      ins.className = "adsbygoogle"; ins.dataset.medida = m;
      ins.style.cssText = "display:inline-block;flex:none;margin:-1px;width:" + p[0] + "px;height:" + p[1] + "px";
      ins.setAttribute("data-ad-client", ADS_CLIENTE); ins.setAttribute("data-ad-slot", ADS_BLOQUES[m]);
      caja.textContent = ""; caja.appendChild(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }
  function pedirAnuncios(renovar) {
    if (renovar) adsRenovar = true;
    if (adsProgramado) return;
    adsProgramado = setTimeout(function () { var r = adsRenovar; adsRenovar = false; adsProgramado = 0; llenarAnuncios(r); }, 0);
  }
  var adsAncho = 0;
  window.addEventListener("resize", function () { clearTimeout(adsAncho); adsAncho = setTimeout(function () { pedirAnuncios(false); }, 250); });

  var primeraCarga = true;
  function ir(slug) {
    if (ALIAS[slug]) slug = ALIAS[slug];
    if (!VISTA) { irA(direccion(slug)); return; }
    destino = slug;
    try { history.pushState({ r: slug }, "", "#/" + slug); } catch (e) {}
    mostrar();
  }
  window.FOLIOMAKK_IR = ir;
  window.FOLIOMAKK_VENTANA = function (slug, modo) {
    var b = document.body;
    if (slug) {
      var nueva = !enVentana;
      enVentana = modo || "opciones";
      b.classList.add("sec-ventana"); b.classList.toggle("sec-ventana-oculta", enVentana === "proceso");
      if (nueva) b.classList.remove("sec-ventana-sale");
      if (ruta.tipo === "herramienta" && ruta.slug === slug) return; // misma herramienta: solo cambia el modo
      destino = slug;
      mostrar();
      vistas.herramienta.scrollTop = 0;
      return;
    }
    if (!enVentana) return;
    var cerrar = function () {
      herrActual = null; oyentesArchivos = []; oyentesOpcion = []; captura = null; enVentana = null; destino = null;
      vistas.herramienta.hidden = true; vistas.herramienta.innerHTML = "";
      b.classList.remove("sec-ventana", "sec-ventana-oculta", "sec-ventana-sale");
      // En la app, Secuencias es una pantalla aparte (Mi equipo) sobre la que se veía antes: esa vuelve a dibujarse.
      if (VISTA) { cerrandoVentana = true; try { mostrar(); } finally { cerrandoVentana = false; } return; }
      ruta = leerRuta(); vistas.secuencias.hidden = false;
      if (window.FMDecorarLista) FMDecorarLista();
      actualizarEstado(); marcarGrilla();
    };
    if (enVentana === "proceso" || QUIETO) { cerrar(); return; }
    b.classList.add("sec-ventana-sale"); setTimeout(cerrar, DUR);
  };
  window.FOLIOMAKK_EN_VENTANA = function () { return enVentana || (cerrandoVentana ? "cerrando" : null); };
  window.FOLIOMAKK_RUTA = function () { return ruta.slug || ""; };
  if (VISTA) {
    window.addEventListener("popstate", function () { destino = null; mostrar(); });
    window.addEventListener("hashchange", function () { destino = null; mostrar(); });
  }
  /* Enlaces internos (/herramienta/): en la web, con archivos cargados, se pasan a la página nueva; en la vista
     previa de un solo archivo, se resuelven dentro de la página. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="/"], a[href^="#/"]');
    if (!a || e.defaultPrevented || a.target || /^\/\//.test(a.getAttribute("href")) || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute("href");
    if (VISTA) { e.preventDefault(); ir(slugDe(href)); return; }
    if (!archivos.length) return;
    e.preventDefault(); irA(href);
  });

  /* ---------- Pantalla de herramienta ---------- */
  function boton(h) {
    var paso = (sec(h, "Cómo se hace") || { l: [] }).l.join(" ");
    // El primer "Tocá "X"" que no sea el de la tarjeta de resultados ("Revisá el resultado y tocá "Descargar"").
    var re = /[Tt]ocá "([^"]+)"/g, m;
    while ((m = re.exec(paso))) if (m[1] !== "Descargar" && m[1] !== "Guardar en la carpeta") return m[1]; // el segundo, en la app de escritorio
    return "Procesar";
  }
  function sec(h, t) { return h.secciones.filter(function (s) { return s.t === t; })[0]; }
  function lineaOpcion(l, i, todas) {
    var m = l.match(/^([^:]{2,60}):\s*(.*)$/);
    var gancho = window.FMHerramientas && FMHerramientas[ruta.slug] && FMHerramientas[ruta.slug].opcion;
    var mg = l.match(/^([^:]{2,160}):\s*(.*)$/);
    // "Nombre del archivo final: a elección." es un campo; vacío, el archivo sale con el nombre de siempre (20/11).
    if (m && m[1] === "Nombre del archivo final") return { html: '<label class="opc-nombre"><span class="opc-rotulo">Nombre del archivo final:</span><input type="text" id="nombre-final" spellcheck="false" autocomplete="off"></label>', saltar: 0 };
    if (mg && gancho) {
      var propio = gancho(mg[1], mg[2], { grupo: function (r, items, tal) { return grupo(r, items, false, false, tal); },
        varias: function (r, items, todas) { return grupo(r, items, true, !todas); } });
      if (propio === "") return { html: "", saltar: 0 };
      if (propio) return { html: propio, saltar: 0 };
    }
    if (m && !m[2] && todas[i + 1] && /^·/.test(todas[i + 1])) {
      var crudos = []; for (var j = i + 1; j < todas.length && /^·/.test(todas[j]); j++) crudos.push(todas[j].replace(/^·\s*/, ""));
      var items = crudos.map(function (x) { return x.replace(/[;.]$/, ""); });
      // Si cada opción trae su explicación ("Opción: explicación"), van a la vista, con la explicación siempre visible.
      if (crudos.every(function (it) { return /^[^:]{2,60}: /.test(it); })) return { html: grupoVisible(m[1], crudos), saltar: crudos.length };
      return { html: grupo(m[1], items, false), saltar: items.length };
    }
    if (m && m[2].indexOf(" · ") > 0 && !/\([^)]*·/.test(m[2])) {
      var resto = m[2].replace(/\.$/, ""), multi = /Elegí (los|las) que quieras/.test(resto), ninguna = /o ningun[ao]/.test(resto);
      resto = resto.replace(/\.?\s*Elegí (los|las) que quieras[^.]*\.?$/, "");
      return { html: grupo(m[1], resto.split(" · "), multi, ninguna), saltar: 0 };
    }
    if (m) return { html: '<p class="opc-texto"><span class="opc-rotulo">' + esc(m[1]) + ":</span> " + esc(m[2]) + "</p>", saltar: 0 };
    return { html: '<p class="opc-texto">' + esc(l) + "</p>", saltar: 0 };
  }
  var nGrupo = 0;
  var OPCION_INICIAL = { "borrar-paginas": "Eliminar" }; // misma pantalla que Extraer páginas, con "Eliminar" ya elegida
  function grupoVisible(rotulo, items) {
    nGrupo++;
    var inicial = OPCION_INICIAL[ruta.slug], hay = items.some(function (it) { return it.split(":")[0] === inicial; });
    return '<fieldset class="opc-visible"><legend>' + esc(rotulo.replace(/:$/, "")) + "</legend>" + items.map(function (it, k) {
      var partes = it.split(/: (.+)/), marcado = hay ? partes[0] === inicial : k === 0;
      var expl = (partes[1] || "").replace(/;$/, "."); expl = expl.charAt(0).toUpperCase() + expl.slice(1);
      return '<label><input type="radio" name="g' + nGrupo + '" value="' + k + '"' + (marcado ? " checked" : "") + '><span><b>' + esc(partes[0]) + "</b><small>" + esc(expl) + "</small></span></label>";
    }).join("") + "</fieldset>";
  }
  /* Cada opción es una fila compacta "Rótulo: valor ▾"; al tocarla se despliega la lista y al elegir se cierra. */
  function grupo(rotulo, items, multi, ninguna, tal) {
    nGrupo++;
    var id = "op" + nGrupo;
    // (22/11, de Imagomakk) Los valores van de menor a mayor; el que arranca elegido, si no es el primero, viene con "*".
    var pre = 0;
    items = items.map(function (it, k) { if (it.charAt(0) === "*") { pre = k; it = it.slice(1); } return it; });
    if (!tal) items = items.map(function (it) { return it.charAt(0).toUpperCase() + it.slice(1); });
    // (08/12, Marcelo: todos los selectores de idioma como el de Verbomakk) Una lista de idiomas del reconocedor se
    // abre como panel ancho: bandera y nombre en su propio idioma, en el orden de Verbomakk.
    var esIdiomas = items.length > 6 && items.every(function (it) { return it === "Se detecta solo" || IDIOMA_UI[it]; });
    if (esIdiomas) items = items.slice().sort(function (a, b) { return ordenIdioma(a) - ordenIdioma(b); });
    if (esIdiomas && !multi) pre = 0;
    var valor = multi ? (ninguna ? "Ninguna" : items.join(", ")) : items[pre];
    if (esIdiomas) return grupoIdiomas(id, rotulo, items, multi, ninguna, pre);
    return '<div class="desp" data-multi="' + (multi ? 1 : 0) + '">' +
      '<button type="button" class="desp-boton" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + '">' +
      '<span class="desp-texto"><span class="desp-rotulo">' + esc(rotulo) + '</span> <span class="desp-valor">' + esc(valor) + '</span></span>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<ul class="desp-lista" id="' + id + '" role="listbox"' + (multi ? ' aria-multiselectable="true"' : "") + ' aria-label="' + esc(rotulo) + '" hidden>' +
      items.map(function (it, k) {
        var sel = multi ? !ninguna : k === pre;
        return '<li role="option" tabindex="-1" aria-selected="' + sel + '">' + esc(it) + "</li>";
      }).join("") + "</ul></div>";
  }
  var IDIOMA_UI = { "Indonesio": ["Indonesia", "banderas/id"], "Catalán": ["Català", "paises/es-ct"], "Checo": ["Čeština", "banderas/cs"],
    "Alemán": ["Deutsch", "banderas/de"], "Inglés": ["English", "banderas/en"], "Español": ["Español", "banderas/es"], "Francés": ["Français", "banderas/fr"],
    "Italiano": ["Italiano", "banderas/it"], "Neerlandés": ["Nederlands", "banderas/nl"], "Polaco": ["Polski", "banderas/pl"], "Portugués": ["Português", "banderas/pt"],
    "Rumano": ["Română", "paises/ro"], "Eslovaco": ["Slovenčina", "banderas/sk"], "Sueco": ["Svenska", "banderas/sv"], "Turco": ["Türkçe", "banderas/tr"],
    "Griego": ["Ελληνικά", "paises/gr"], "Ruso": ["Русский", "banderas/ru"], "Ucraniano": ["Українська", "banderas/uk"], "Hebreo": ["עברית", "paises/il"],
    "Árabe": ["العربية", "paises/arabe"], "Hindi": ["हिन्दी", "banderas/hi"], "Chino simplificado": ["简体中文", "banderas/zh"],
    "Chino tradicional": ["繁體中文", "paises/chino-tradicional"], "Japonés": ["日本語", "banderas/ja"], "Coreano": ["한국어", "banderas/ko"] };
  var ORDEN_IDIOMA = Object.keys(IDIOMA_UI);
  function ordenIdioma(it) { var k = ORDEN_IDIOMA.indexOf(it); return k < 0 ? -1 : k; }
  var GLOBO = '<svg class="li-bandera" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18M12 3c2.6 2.8 2.6 15.2 0 18M12 3c-2.6 2.8-2.6 15.2 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  // data-es-fijo: el nombre en su idioma no se traduce, y el código sigue leyendo el nombre en español (data-es).
  function liIdioma(it, sel) {
    var u = IDIOMA_UI[it];
    // "Se detecta solo" sí se traduce: el renglón lleva además el original en español fijo (el traductor solo lo anota en
    // renglones que tienen únicamente texto, y este tiene el globo).
    if (!u) return '<li role="option" tabindex="-1" aria-selected="' + sel + '" data-es="' + esc(it) + '" data-es-fijo="">' + GLOBO + "<span>" + esc(it) + "</span></li>";
    return '<li role="option" tabindex="-1" aria-selected="' + sel + '" data-es="' + esc(it) + '" data-es-fijo=""><img class="li-bandera" src="/img/' + u[1] + '.svg" alt="" width="20" height="20" loading="lazy">' +
      '<span data-no-traducir="">' + esc(u[0]) + "</span></li>";
  }
  function grupoIdiomas(id, rotulo, items, multi, ninguna, pre) {
    // (09/12, Marcelo) Varios idiomas con "Se detecta solo" primero: arranca elegido solo ese.
    var auto = multi && items[0] === "Se detecta solo";
    if (auto) ninguna = false;
    var v = items[pre], u = !multi && IDIOMA_UI[v];
    var valor = auto ? '<span class="desp-valor">' + esc(items[0]) + "</span>" : multi ? '<span class="desp-valor">' + (ninguna ? "Ninguna" : esc(items.map(function (x) { return IDIOMA_UI[x] ? IDIOMA_UI[x][0] : x; }).join(", "))) + "</span>"
      : u ? '<span class="desp-valor" data-es="' + esc(v) + '" data-es-fijo="" data-no-traducir="">' + esc(u[0]) + "</span>" : '<span class="desp-valor">' + esc(v) + "</span>";
    return '<div class="desp" data-multi="' + (multi ? 1 : 0) + '">' +
      '<button type="button" class="desp-boton" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + '">' +
      '<span class="desp-texto"><span class="desp-rotulo">' + esc(rotulo) + "</span> " + valor + "</span>" +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<ul class="desp-lista vp" id="' + id + '" role="listbox"' + (multi ? ' aria-multiselectable="true"' : "") + ' aria-label="' + esc(rotulo) + '" hidden>' +
      items.map(function (it, k) { return liIdioma(it, auto ? k === 0 : multi ? !ninguna : k === pre); }).join("") + "</ul></div>";
  }
  /* Aparecer y desaparecer con suavidad (regla del sitio: nada se abre ni se cierra de golpe).
     Tiempos de AnimatedVisibility de Compose: resorte StiffnessMediumLow (400) sin rebote, ≈460 ms hasta asentarse,
     expandir/contraer en alto + fundido. */
  var QUIETO = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var RESORTE = "linear(0.000 0.0%, 0.057 4.2%, 0.179 8.3%, 0.319 12.5%, 0.453 16.7%, 0.571 20.8%, 0.669 25.0%, 0.748 29.2%, 0.811 33.3%, 0.859 37.5%, 0.895 41.7%, 0.923 45.8%, 0.944 50.0%, 0.959 54.2%, 0.970 58.3%, 0.979 62.5%, 0.985 66.7%, 0.989 70.8%, 0.992 75.0%, 0.994 79.2%, 0.996 83.3%, 0.997 87.5%, 0.998 91.7%, 0.999 95.8%, 1 100%)", DUR = 460;
  if (!(window.CSS && CSS.supports && CSS.supports("transition-timing-function", RESORTE))) RESORTE = "cubic-bezier(.22,.8,.25,1)";
  /* (26/11, de Imagomakk) Aparecer e irse en un solo movimiento: se animan juntos el alto, los márgenes, los rellenos y
     los bordes (antes solo el alto, y al final el resto saltaba de golpe), y en una columna con separación también el
     hueco. Si la página estuvo ocupada, se espera a que el reloj de las animaciones se ponga al día. */
  function medidasCaja(el) {
    var c = getComputedStyle(el);
    return { height: el.offsetHeight + "px", opacity: 1, marginTop: c.marginTop, marginBottom: c.marginBottom, paddingTop: c.paddingTop,
      paddingBottom: c.paddingBottom, borderTopWidth: c.borderTopWidth, borderBottomWidth: c.borderBottomWidth };
  }
  var CERO = { height: "0px", opacity: 0, marginTop: "0px", marginBottom: "0px", paddingTop: "0px", paddingBottom: "0px", borderTopWidth: "0px", borderBottomWidth: "0px" };
  function cero(el) {
    var z = Object.assign({}, CERO), p = el.parentElement; if (!p) return z;
    var c = getComputedStyle(p), g = 0;
    if (/grid/.test(c.display) || (/flex/.test(c.display) && /column/.test(c.flexDirection))) g = parseFloat(c.rowGap) || 0;
    if (!g) return z;
    var otros = Array.prototype.filter.call(p.children, function (x) { return x !== el && !x.hidden && getComputedStyle(x).display !== "none"; });
    if (!otros.length) return z;
    var ultimo = !Array.prototype.some.call(p.children, function (x) { return x !== el && !x.hidden && getComputedStyle(x).display !== "none" && (el.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING); });
    if (ultimo) z.marginTop = -g + "px"; else z.marginBottom = -g + "px";
    return z;
  }
  function visible(el) { return el.offsetParent !== null || getComputedStyle(el).position === "fixed"; }
  function relojAtrasado() { return document.timeline && document.timeline.currentTime != null && performance.now() - document.timeline.currentTime > 60; }
  function expandir(el) {
    if (QUIETO || !el.animate || !visible(el)) return;
    var lleno = medidasCaja(el), bs = el.style.boxSizing;
    el.style.overflow = "hidden"; el.style.boxSizing = "border-box";
    var animar = function () {
      el.animate([cero(el), lleno], { duration: DUR, easing: RESORTE })
        .onfinish = function () { el.style.overflow = ""; el.style.boxSizing = bs; };
    };
    if (!relojAtrasado()) { animar(); return; }
    var espera = el.animate([cero(el), cero(el)], { duration: 100000 }), n = 0;
    (function aguardar() { if (relojAtrasado() && n++ < 30) { requestAnimationFrame(aguardar); return; } espera.cancel(); animar(); })();
  }
  function contraer(el, alTerminar) {
    if (QUIETO || !el.animate || !visible(el)) { if (alTerminar) alTerminar(); return; }
    var lleno = medidasCaja(el), bs = el.style.boxSizing;
    el.style.overflow = "hidden"; el.style.boxSizing = "border-box";
    // fill "forwards": cerrado hasta que alTerminar lo saque (sin él, un cuadro volvía a verse lleno antes de irse).
    var an = el.animate([lleno, cero(el)], { duration: DUR, easing: RESORTE, fill: "forwards" });
    an.onfinish = function () { el.style.boxSizing = bs; if (alTerminar) alTerminar(); if (el.isConnected) an.cancel(); };
  }
  /* Cambia el contenido de un bloque animando su alto (como AnimatedContent/animateContentSize). */
  function cambiarAlto(el, cambio) {
    if (QUIETO || !el.animate) { cambio(); return; }
    var h0 = el.offsetHeight; cambio(); var h1 = el.offsetHeight;
    el.style.overflow = "hidden";
    el.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: DUR, easing: RESORTE }).onfinish = function () { el.style.overflow = ""; };
    Array.prototype.forEach.call(el.children, function (c) { c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: RESORTE }); });
  }
  function enFlujo(el) { return el.classList.contains("desp-lista") && !el.classList.contains("vp") && !!el.closest('.desp[data-multi="1"]'); }
  function mostrarSuave(el) {
    if (!el.hidden && !el.classList.contains("saliendo")) return;
    /* (28/11, Marcelo) La lista de varias opciones va dentro del panel y empuja lo de abajo (los campos que aparecen al
       marcar "Iniciales" o "Texto libre" quedaban tapados): se abre y se cierra animando el alto. */
    if (enFlujo(el)) { el.classList.remove("saliendo"); el.hidden = false; expandir(el); return; }
    el.classList.remove("saliendo"); el.hidden = false; el.classList.add("entrando");
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove("entrando"); }); });
  }
  function ocultarSuave(el, alTerminar) {
    if (el.hidden) { if (alTerminar) alTerminar(); return; }
    if (QUIETO) { el.hidden = true; if (alTerminar) alTerminar(); return; }
    if (enFlujo(el)) { if (el.classList.contains("saliendo")) return; el.classList.add("saliendo"); contraer(el, function () { el.hidden = true; el.classList.remove("saliendo"); if (alTerminar) alTerminar(); }); return; }
    el.classList.add("saliendo");
    setTimeout(function () { if (el.classList.contains("saliendo")) { el.hidden = true; el.classList.remove("saliendo"); } if (alTerminar) alTerminar(); }, DUR);
  }
  function quitarSuave(el) { contraer(el, function () { el.remove(); }); }
  /* (07/12, Marcelo) Una lista desplegable nunca tapa un anuncio ni lo mueve. Si abierta hacia abajo quedaría encima de
     uno, se abre hacia arriba; si hacia arriba la taparía la barra superior o quedaría fuera de la pantalla, el bloque de
     opciones que la contiene (anuncio incluido) baja lo justo, dejando 14 px con la barra, y vuelve al cerrarla. */
  function altoLista(ul) {
    var vis = ul.style.visibility, oculto = ul.hidden;
    ul.style.visibility = "hidden"; ul.hidden = false; var h = ul.offsetHeight; ul.hidden = oculto; ul.style.visibility = vis;
    return h;
  }
  function tapariaAnuncio(boton, ul) {
    var h = altoLista(ul), r = boton.getBoundingClientRect(), top = r.bottom, bot = top + h;
    return $$('.anuncio, [aria-label="Publicidad"]').some(function (an) {
      if (!an.offsetParent) return false;
      var q = an.getBoundingClientRect();
      return q.width > 0 && q.height > 0 && q.left < r.right && q.right > r.left && q.top < bot && q.bottom > top;
    });
  }
  var empujado = null, ESPACIO_BARRA = 14;
  function empujarSiHaceFalta(caja, boton, ul) {
    var bloque = caja.closest(".h-opciones"); if (!bloque) return;
    var h = altoLista(ul), cab = $(".cabecera"), rc = cab ? cab.getBoundingClientRect() : null;
    var techo = (rc && rc.bottom > 0 ? rc.bottom : 0) + ESPACIO_BARRA;
    var falta = techo - (boton.getBoundingClientRect().top - h);
    if (falta <= 0) return;
    bloque.style.transition = "transform " + DUR + "ms " + RESORTE;
    bloque.style.transform = "translateY(" + Math.ceil(falta) + "px)"; empujado = bloque;
  }
  function soltarEmpuje() { if (empujado) { empujado.style.transform = ""; empujado = null; } }
  function orientarLista(caja, boton, ul) {
    soltarEmpuje();
    // (07/12, Marcelo) En la columna de opciones que tiene el anuncio debajo, las listas se abren siempre hacia arriba
    // (aunque abiertas hacia abajo no lo llegaran a tapar). Fuera de esa columna, solo si lo taparían.
    var col = caja.closest(".h-opciones"), anuncioAbajo = !!col && $$(".anuncio", col).some(function (an) {
      return an.offsetParent && an.getBoundingClientRect().top >= boton.getBoundingClientRect().bottom;
    });
    caja.classList.toggle("arriba", anuncioAbajo || tapariaAnuncio(boton, ul));
    if (caja.classList.contains("arriba")) empujarSiHaceFalta(caja, boton, ul);
  }
  window.FMOrientarLista = orientarLista; window.FMSoltarEmpuje = soltarEmpuje; // los usan también los cuadros de selección (más abajo)
  function cerrarDesplegables(excepto) {
    if (!excepto) soltarEmpuje();
    $$(".desp").forEach(function (d) {
      if (d === excepto) return;
      var ul = $(".desp-lista", d);
      if (!ul.hidden) ocultarSuave(ul);
      $(".desp-boton", d).setAttribute("aria-expanded", "false");
    });
  }
  function valorMulti(d) {
    /* (28/11, Marcelo) Cerrada, la lista dice qué se eligió y no cuántas ("1 de 3" no deja ver cuál). */
    var el = $$('li[aria-selected="true"]', d).map(function (li) { return li.textContent.trim(); });
    return el.length ? el.join(", ") : "Ninguna";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".desp-boton");
    var li = e.target.closest && e.target.closest(".desp-lista li");
    if (b) {
      var d = b.parentNode, ul = $(".desp-lista", d), abrir = ul.hidden || ul.classList.contains("saliendo");
      cerrarDesplegables(d);
      if (abrir) { if (d.dataset.multi !== "1" || ul.classList.contains("vp")) orientarLista(d, b, ul); mostrarSuave(ul); } else { soltarEmpuje(); ocultarSuave(ul); }
      b.setAttribute("aria-expanded", abrir ? "true" : "false");
      if (abrir) { var s = $('li[aria-selected="true"]', ul) || $("li", ul); s.focus(); }
      return;
    }
    if (li) { elegir(li); return; }
    if (!(e.target.closest && e.target.closest(".desp"))) cerrarDesplegables();
  });
  function elegir(li) {
    var d = li.closest(".desp"), multi = d.dataset.multi === "1";
    if (multi) {
      li.setAttribute("aria-selected", li.getAttribute("aria-selected") === "true" ? "false" : "true");
      // (09/12, Marcelo) "Se detecta solo" excluye a los idiomas: elegirlo los quita, elegir un idioma lo quita a él,
      // y si no queda ninguno vuelve a detectarse solo.
      var auto = $('li[data-es="Se detecta solo"]', d);
      if (auto) {
        if (li === auto) { $$("li", d).forEach(function (o) { o.setAttribute("aria-selected", o === auto ? "true" : "false"); }); }
        else {
          auto.setAttribute("aria-selected", "false");
          if (!$('li[aria-selected="true"]', d)) auto.setAttribute("aria-selected", "true");
        }
      }
      $(".desp-valor", d).textContent = valorMulti(d);
      condicionarOpciones(); oyentesOpcion.forEach(function (f) { f(); }); botonSegunOpcion();
      return; // la lista de varias opciones queda abierta hasta tocar afuera
    }
    $$("li", d).forEach(function (o) { o.setAttribute("aria-selected", o === li ? "true" : "false"); });
    var dv = $(".desp-valor", d);
    if (li.dataset.esFijo != null) { dv.textContent = li.textContent.trim(); dv.dataset.es = li.dataset.es; dv.dataset.esFijo = ""; dv.setAttribute("data-no-traducir", ""); }
    else { delete dv.dataset.esFijo; dv.removeAttribute("data-no-traducir"); dv.textContent = FM_ES(li); }
    ocultarSuave($(".desp-lista", d)); soltarEmpuje();
    var b = $(".desp-boton", d); b.setAttribute("aria-expanded", "false"); b.focus();
    condicionarOpciones(); oyentesOpcion.forEach(function (f) { f(); }); botonSegunOpcion(); // después de cerrar: un error en una herramienta no deja la lista abierta
  }
  document.addEventListener("keydown", function (e) {
    var li = e.target.closest && e.target.closest(".desp-lista li");
    if (e.key === "Escape") { var d = e.target.closest && e.target.closest(".desp"); cerrarDesplegables(); if (d) $(".desp-boton", d).focus(); return; }
    if (!li) return;
    if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(li); }
  });
  function lista_(l) {
    var html = "", enLista = false, ol = false;
    l.forEach(function (x) {
      if (/^\d+\.\s/.test(x)) { if (!enLista) { html += "<ol>"; enLista = true; ol = true; } html += "<li>" + esc(x.replace(/^\d+\.\s*/, "")) + "</li>"; return; }
      if (/^·\s/.test(x)) { if (!enLista) { html += "<ul>"; enLista = true; ol = false; } html += "<li>" + esc(x.replace(/^·\s*/, "")) + "</li>"; return; }
      if (enLista) { html += ol ? "</ol>" : "</ul>"; enLista = false; }
      var m = x.match(/^([^:]{2,50}):\s(.+)$/);
      html += m ? '<p><span class="opc-rotulo">' + esc(m[1]) + ":</span> " + esc(m[2]) + "</p>" : "<p>" + esc(x) + "</p>";
    });
    if (enLista) html += ol ? "</ol>" : "</ul>";
    return html;
  }
  var EQUIV = { "¿El resultado es un PDF?": "¿El resultado es siempre un PDF?" };
  function comun(p) {
    p = EQUIV[p] || p;
    return C.comunes.filter(function (q) { return q.p === p; })[0];
  }
  /* (29/11, Marcelo) El nombre de una herramienta, en una respuesta, es un enlace a su página: igual que en las páginas
     generadas (generador/i18n.py). Se enlaza sobre el texto ya traducido, para que cada respuesta se traduzca entera.
     Solo nombres de dos palabras o más, con su mayúscula; nunca a la misma página. */
  var nombresFaq = null;
  function enlazarNombres(t) {
    var T = window.TR || function (x) { return x; };
    if (!nombresFaq) nombresFaq = Object.keys(C.herramientas).filter(function (s) { return C.herramientas[s].nombre.split(" ").length >= 2; });
    var lista = nombresFaq.filter(function (s) { return !ruta || s !== ruta.slug; }).map(function (s) { return { s: s, n: T(C.herramientas[s].nombre) }; }).sort(function (a, b) { return b.n.length - a.n.length; });
    if (!lista.length) return esc(t);
    var rx = new RegExp(lista.map(function (x) { return x.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "g"), out = "", desde = 0, m;
    while ((m = rx.exec(t))) { var x = lista.filter(function (y) { return y.n === m[0]; })[0]; out += esc(t.slice(desde, m.index)) + '<a href="' + direccion(x.s) + '">' + esc(m[0]) + "</a>"; desde = m.index + m[0].length; }
    return out + esc(t.slice(desde));
  }
  function faqHtml(lista) {
    var T = window.TR || function (x) { return x; };
    return lista.map(function (q) {
      return "<details><summary>" + esc(q.p) + "</summary>" + q.r.map(function (r) { return "<p>" + enlazarNombres(T(r)) + "</p>"; }).join("") + "</details>";
    }).join("");
  }
  /* (22/11, de Imagomakk) "Vista previa" donde lo que se ve arriba ya muestra cómo va a quedar; "Original" donde se ve
     el archivo tal cual (el resultado es otro formato o no se ve en la hoja). */
  var SIN_PREVIA = ["pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "pdf-a-png", "pdf-a-imagen", "pdf-a-texto", "reconocer-texto-ocr", "preparar-para-la-ia",
    "comprimir-a-pdf", "reparar-pdf", "poner-contrasena", "quitar-contrasena", "radiografia", "comparar-pdf", "extraer-imagenes",
    "adjuntos", "marcadores-e-indice", "listo-para-el-tramite", "pdf-a-pdfa"];
  // El rótulo va solo arriba de las hojas: en las herramientas que muestran otra cosa (un informe, una lista) no va.
  function rotuloTrabajo() {
    var rt = $("#rotulo-trabajo"); if (!rt) return;
    var g = $$("#trabajo .pag-grilla, #trabajo .aj-hojas").filter(function (x) { return !x.hidden && x.childElementCount; })[0];
    rt.hidden = !(archivos.length && g);
  }
  // Las hojas las dibuja cada herramienta cuando puede (a veces después de abrir el archivo): se mira el área de trabajo.
  var miraTrabajo = null, rotuloPedido = false;
  function mirarTrabajo() {
    if (miraTrabajo) miraTrabajo.disconnect();
    var t = $("#trabajo"); if (!t || !window.MutationObserver) return;
    miraTrabajo = new MutationObserver(function () { if (rotuloPedido) return; rotuloPedido = true; requestAnimationFrame(function () { rotuloPedido = false; rotuloTrabajo(); }); });
    miraTrabajo.observe(t, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }
  /* "Restablecer": se vuelve a armar la herramienta con los mismos archivos; opciones, marcas, recuadros, firmas y todo lo
     hecho sobre las hojas vuelven a como estaban al abrir la página. Los resultados ya hechos no se tocan. */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".restablecer"); if (!b || ruta.tipo !== "herramienta") return;
    restablecerHerramienta();
  });
  function restablecerHerramienta() {
    var y = window.scrollY;
    pintarHerramienta(C.herramientas[ruta.slug]);
    if (window.FMSecuencia) FMSecuencia.alMostrar(ruta.slug);
    actualizarEstado(); pintar(); avisarArchivos();
    window.scrollTo(0, y);
  }
  function pintarHerramienta(h) {
    var v = vistas.herramienta;
    var opciones = sec(h, "Opciones"), como = sec(h, "Cómo se hace");
    var otras = h.secciones.filter(function (s) { return s.t !== "Opciones" && s.t !== "Cómo se hace"; });
    var opHtml = "";
    // "Orden: arrastrá los archivos…" no va en las opciones: el orden se cambia con la manija de la lista (Marcelo, 18/11).
    if (opciones) opciones = { t: opciones.t, l: opciones.l.filter(function (x) { return !/^Orden:/.test(x); }) };
    // Cada opción va en su caja (data-opc = su rótulo), para poder mostrarla u ocultarla según se pueda usar (21/11).
    if (opciones) for (var i = 0; i < opciones.l.length; i++) {
      var r = lineaOpcion(opciones.l[i], i, opciones.l), rot = (opciones.l[i].match(/^([^:]{2,160}):/) || ["", ""])[1];
      if (r.html) opHtml += '<div class="opc" data-opc="' + esc(rot) + '">' + r.html + "</div>";
      i += r.saltar;
    }
    var faq = h.faq.slice();
    (h.comunes || []).forEach(function (p) { var q = comun(p); if (q && !faq.some(function (f) { return f.p === q.p; })) faq.push(q); });
    v.innerHTML =
      '<div class="envoltura h-cuerpo">' +
      '<header class="h-cabeza">' +
        '<div class="h-linea"><span></span>' + // (28/11, Marcelo) sin "← Todas las herramientas": lo hace la barra de arriba
        "<h1>" + esc(h.titulo) + "</h1><span></span></div>" +
        '<p class="bajada">' + esc(h.bajada) + "</p>" +
      "</header>" +
      '<div class="h-principal">' +
        '<div id="lugar-zona-herr"></div>' +
        // (22/11, de Imagomakk) Rótulo de lo que se ve arriba y "Restablecer" (vuelve todo a como estaba al abrir la página).
        (window.FMHerramientas && FMHerramientas[ruta.slug] ? '<p class="visor-rotulo" id="rotulo-trabajo" hidden>' + (SIN_PREVIA.indexOf(ruta.slug) < 0 ? "Vista previa" : "Original") + '<button type="button" class="restablecer">Restablecer</button></p>' : "") +
        (window.FMHerramientas && FMHerramientas[ruta.slug] ? '<div class="trabajo-paginas" id="trabajo"></div>' :
        '<div class="trabajo" aria-hidden="true"><span>Vista de trabajo de ' + esc(h.nombre) + "</span><small>Se diseña herramienta por herramienta.</small></div>") +
        '<div id="resultados"></div>' +
        // (23/11, de Imagomakk) Franja 728×90 quieta al pie de la zona de trabajo (no en las páginas aisladas de Office).
        (AISLADA ? (ESCRITORIO ? "" : AVISO_FRANJA) : '<aside class="anuncio anuncio-franja-herr" aria-label="Publicidad"><div><b data-medida="728 × 90"></b><small data-anuncio-carga></small></div></aside>') +
        otras.map(function (s) { return '<section class="h-sec"><h2>' + esc(s.t) + "</h2>" + (s.llano ? s.l.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") : lista_(s.l)) + "</section>"; }).join("") +
        (como ? '<section class="h-sec"><h2>Cómo se hace</h2>' + lista_(como.l) + "</section>" : "") +
        '<section class="te-sirvio" id="te-sirvio"><p>Gracias por usar Foliomakk. ¿Te sirvió? <button type="button" data-ts="si">Sí</button> · <button type="button" data-ts="no">No</button></p><div id="ts-respuesta"></div></section>' +
        (faq.length ? '<section class="h-sec faq"><h2>Preguntas frecuentes</h2>' + faqHtml(faq) + "</section>" : "") +
      "</div>" +
      '<aside class="h-opciones" aria-label="Opciones">' +
        opHtml +
        '<p class="aviso-peso" id="aviso-peso" hidden></p>' +
        '<p class="aviso-herr" id="aviso-firma" role="status" hidden></p>' +
        '<p class="aviso-herr" id="aviso-herr" role="status" hidden></p>' +
        '<button type="button" class="boton-principal" id="procesar">' + esc(boton(h)) + "</button>" +
        (AISLADA ? (ESCRITORIO ? "" : AVISO_CAJA) : '<div class="anuncio anuncio-herr"><div><b data-medida="300 × 250"></b><small data-anuncio-carga></small></div></div>') +
      "</aside></div>";
    if (!enVentana) {
      $("#lugar-zona-herr").appendChild(zona);
      $("#lugar-zona-herr").appendChild(estado);
      $("#zona .zona-titulo").textContent = h.zona[0];
      $("#zona .boton-elegir").textContent = h.zona[1];
    }
    if (!document.documentElement.classList.contains("produccion")) $$("[data-anuncio-carga]").forEach(function (e) { e.textContent = "Carga " + cargasAnuncio; });
    oyentesArchivos = []; oyentesOpcion = []; paginasMarcadas = 0; herrActual = null; pidiendo = null; avisoRechazo = "";
    $$("li", lista).forEach(function (li) { li.removeAttribute("data-grupo"); li.classList.remove("g-ini", "g-fin", "g-medio"); var r = $(".g-rot", li); if (r) r.remove(); var o = $(".g-solo", li); if (o) o.remove(); var su = $(".g-suelto", li); if (su) su.remove(); });
    $("#procesar").addEventListener("click", procesarHerramienta);
    if (window.FMHerramientas && FMHerramientas[ruta.slug]) { herrActual = FMHerramientas[ruta.slug]; herrActual.montar($("#trabajo")); }
    mirarTrabajo();
    ubicarOpciones();
    // El valor con que arranca cada opción: al ocultarse vuelve a él (lo oculto no puede cambiar el resultado).
    $$(".h-opciones .opc .desp").forEach(function (d) { if (d.dataset.multi !== "1") d.dataset.inicial = FM_ES($(".desp-valor", d)); });
    // (30/11) Los campos que traen un texto escrito de entrada ("Hoja {n} de {total}", "Confidencial") lo traen en el idioma
    // de la página: el traductor cambia textos y rótulos, no lo que ya está escrito adentro de un campo.
    if (window.TR) $$(".h-opciones input[type=text], #trabajo input[type=text]").forEach(function (i) { var t = i.value && TR(i.value); if (t && t !== i.value) { i.value = t; i.defaultValue = t; } });
    condicionarOpciones(true); marcarElegido(); botonSegunOpcion();
    if (ruta.slug === "extraer-paginas" || ruta.slug === "borrar-paginas") {
      var g = $(".opc-visible");
      var textoPaginas = function () {
        var n = paginasMarcadas, op = +($("input:checked", g) || { value: 0 }).value, bt = $("#procesar");
        bt.disabled = n === 0 || !!(herrActual && herrActual.bloqueado && herrActual.bloqueado()); // Borrar: un archivo con todas sus páginas marcadas (24/11)
        bt.textContent = n === 0 ? "Marcá las páginas" :
          // Dice lo que hace (aprobado por Marcelo el 21/11): ya no descarga, el resultado va a la tarjeta.
          op === 0 ? "Extraer " + n + (n === 1 ? " página" : " páginas") :
          op === 1 ? "Extraer " + n + " PDF" :
          "Eliminar " + n + (n === 1 ? " página" : " páginas");
      };
      if (g) g.addEventListener("change", textoPaginas);
      textoBotonPaginas = textoPaginas;
      textoPaginas();
    }
    teSirvio();
    pintarResultados();
  }
  function avisoPeso() {
    var a = $("#aviso-peso"); if (!a) return;
    var grande = archivos.filter(function (x) { return x.file.size > 150 * 1048576; })[0];
    a.hidden = !grande;
    if (grande) a.textContent = "Este archivo pesa " + Math.round(grande.file.size / 1048576) + " MB. En equipos con 8 GB de memoria, con archivos de más de 150 MB el navegador puede cerrarse por falta de memoria.";
  }

  /* ---------- Resultados (vista previa: el proceso todavía no está conectado; se usa una copia como muestra) ---------- */
  var resultados = [], avisoResultados = "";
  var paginasMarcadas = 0, textoBotonPaginas = null, herrActual = null, oyentesArchivos = [], oyentesOpcion = [], enCurso = null, procNro = 0;
  var captura = null; // { ok(resultados), mal(error, texto) } mientras corre un paso de una secuencia
  /* (22/11, de Imagomakk) Botón según la opción: el botón dice lo que va a pasar con lo elegido, y el paso de "Cómo se
     hace" que lo nombra cambia con él. */
  var BOTON_SEGUN = {
    "pdf-a-jpg": function () { return "Convertir a " + (/PNG/.test(FM.opcion("Formato") || "") ? "PNG" : "JPG"); },
    "pdf-a-png": function () { return "Convertir a " + (/PNG/.test(FM.opcion("Formato") || "") ? "PNG" : "JPG"); },
    "pdf-a-imagen": function () { return "Convertir a " + (/PNG/.test(FM.opcion("Formato") || "") ? "PNG" : "JPG"); },
    "convertir-a-pdf": function () { return /PDF\/A/.test(FM.opcion("Formato") || "") ? "Convertir a PDF/A" : "Convertir a PDF"; },
    "txt-a-pdf": function () { return /PDF\/A/.test(FM.opcion("Formato") || "") ? "Convertir a PDF/A" : "Convertir a PDF"; }
  };
  function botonSegunOpcion() {
    var f = ruta.tipo === "herramienta" && BOTON_SEGUN[ruta.slug], b = $("#procesar"); if (!f || !b) return;
    var nuevo = f(), viejo = FM_ES(b); if (!nuevo || nuevo === viejo) return;
    b.textContent = nuevo;
    $$(".h-sec li").forEach(function (li) { var es = FM_ES(li); if (es.indexOf('"' + viejo + '"') >= 0) li.textContent = es.replace('"' + viejo + '"', '"' + nuevo + '"'); });
  }
  /* (28/11, Marcelo) Al quitar todos los archivos, la herramienta vuelve a como estaba al abrir la página (como
     "Restablecer"): no queda una firma, un recuadro o una opción de un documento que ya no está. */
  var habiaArchivos = 0;
  function avisarArchivos() {
    var antes = habiaArchivos; habiaArchivos = archivos.length;
    if (antes > 0 && !archivos.length && ruta && ruta.tipo === "herramienta" && C.herramientas[ruta.slug]) { restablecerHerramienta(); return; }
    condicionarOpciones(); oyentesArchivos.forEach(function (f) { f(); });
  }

  /* ---------- Opciones que aparecen solo cuando se pueden usar (punto 5 de Imagomakk, 21/11) ----------
     Reglas generales por rótulo, y las propias de cada herramienta en js/herramientas.js (`condiciones`). Al abrir la
     herramienta se acomodan sin animación; después, con fundido. Una opción que se oculta vuelve a su valor inicial. */
  function cajaOpcion(rotulo) { return $$(".h-opciones .opc").filter(function (x) { return x.dataset.opc === rotulo; })[0]; }
  function mostrarOpcion(rotulo, si, ya) {
    var c = cajaOpcion(rotulo); if (!c) return;
    if (c._quiere === si && (si ? !c.hidden && !c.dataset.saliendo : c.hidden || c.dataset.saliendo)) return;
    c._quiere = si;
    if (!si) $$(".desp", c).forEach(function (d) {
      var ini = d.dataset.inicial, li = ini != null && $$("li", d).filter(function (x) { return FM_ES(x) === ini; })[0];
      if (li && FM_ES($(".desp-valor", d)) !== ini) { $$("li", d).forEach(function (x) { x.setAttribute("aria-selected", x === li ? "true" : "false"); }); $(".desp-valor", d).textContent = ini; c._volvio = true; }
    });
    if (ya) { c.hidden = !si; return; }
    if (si) {
      if (c.dataset.saliendo) { c.getAnimations().forEach(function (a) { a.cancel(); }); delete c.dataset.saliendo; c.style.overflow = ""; }
      if (c.hidden) { c.hidden = false; expandir(c); }
    } else if (!c.hidden && !c.dataset.saliendo) {
      c.dataset.saliendo = "1"; cerrarDesplegables();
      contraer(c, function () { delete c.dataset.saliendo; c.style.overflow = ""; if (c._quiere === false) c.hidden = true; });
    }
  }
  // Páginas de cada archivo, para las reglas que dependen de cuántas hay (se cuentan una vez; una imagen es una página).
  function paginasDe(a) {
    if (a.tipo !== "pdf") return 1;
    if (a.np === undefined && window.FMMotor) {
      a.np = null;
      FMMotor.contarPaginas(a).then(function (n) { a.np = n; condicionarOpciones(); }, function () { a.np = 0; });
    }
    return a.np;
  }
  var condicionando = false;
  function condicionarOpciones(ya) {
    if (ruta.tipo !== "herramienta" || !$(".h-opciones") || condicionando) return;
    condicionando = true;
    try {
      var n = archivos.length, pags = 0, sabidas = true;
      archivos.forEach(function (a) { var x = paginasDe(a); if (x == null || x === 0) sabidas = false; else pags += x; });
      var ctx = { archivos: archivos.slice(), n: n, paginas: sabidas ? pags : null, imagenes: archivos.some(function (a) { return a.tipo === "img"; }), opcion: FM.opcion };
      var quiere = {};
      $$(".h-opciones .opc").forEach(function (c) {
        var r = c.dataset.opc, t = $$("li", c).map(FM_ES).join(" · ") || FM_ES(c); // (24/11) cada valor en español: en la web en inglés FM_ES de la caja entera daba el texto traducido
        if (r === "Salida" || (r === "Resultado" && /todos juntos|ZIP|un solo PDF/i.test(t))) quiere[r] = n > 1;
        else if (/^Varios (archivos|documentos)/.test(r)) quiere[r] = n > 1;
        else if (r === "Páginas") quiere[r] = ctx.paginas == null || ctx.paginas > 1;
      });
      var tabla = window.FMHerramientas && FMHerramientas._condiciones, propias = tabla && tabla[ruta.slug] && tabla[ruta.slug](ctx);
      if (propias) Object.keys(propias).forEach(function (r) { quiere[r] = propias[r]; });
      var volvio = false;
      Object.keys(quiere).forEach(function (r) { var c = cajaOpcion(r); mostrarOpcion(r, !!quiere[r], ya); if (c && c._volvio) { volvio = true; c._volvio = false; } });
      if (volvio) oyentesOpcion.forEach(function (f) { f(); });
    } finally { condicionando = false; }
    marcarElegido(); // la grilla de páginas puede aparecer o irse con una opción (Unir: "Páginas")
  }
  function procesarHerramienta() {
    if (window.FMSecuencia && FMSecuencia.alBoton()) return; // paso de una secuencia (configurar o seguir)
    if (!archivos.length) { selector.click(); return; }
    if (motivo(ruta.slug) || enCurso) return;
    // Mientras falta la contraseña de un PDF de la lista no se procesa: saldría sin ese archivo, sin decirlo (21/11).
    if (pidiendo !== null) { var campo = $("#aviso-herr input[type=password]"); if (campo) campo.focus(); return; }
    // Un corte en el acto dentro de la herramienta (throw { codigo }) se muestra como aviso, igual que un rechazo.
    if (herrActual) { try { var r = herrActual.procesar(); if (r && r.catch) r.catch(function (e) { if (e && e.codigo && !enCurso) aviso((TEXTO_ERROR[e.codigo] || TEXTO_ERROR.error)(e)); }); } catch (e) { aviso((TEXTO_ERROR[(e && e.codigo) || "error"] || TEXTO_ERROR.error)(e || {})); if (window.console) console.warn("Foliomakk:", e); } return; }
    procesarMuestra();
  }
  /* Aviso junto al botón (informa y termina ahí). */
  function aviso(texto) {
    var a = $("#aviso-herr"); if (!a) return;
    if (pidiendo !== null) { if (!texto) return; pidiendo = null; }
    var tok = ++avisoTok;
    if (!texto) { if (!a.hidden) contraer(a, function () { if (tok === avisoTok) { a.hidden = true; a.textContent = ""; } }); return; }
    var nuevo = a.hidden; a.textContent = texto; a.hidden = false; if (nuevo) expandir(a);
  }
  /* Proceso real: pantalla oscurecida, avance por página y Cancelar. */
  var TEXTO_ERROR = {
    contrasena: function (e) { return e.archivo + " pide contraseña para abrirlo."; },
    danado: function (e) { return e.archivo + " está dañado y no se pudo abrir."; },
    office: function (e) { return e.archivo + ": este tipo de archivo no se puede usar en esta herramienta."; },
    "office-vista": function (e) { return e.archivo + ": la conversión de Word, Excel y PowerPoint no entra en esta vista previa (pesa unos 240 MB)."; },
    imagen: function (e) { return e.archivo + ": este navegador no puede abrir ese formato de imagen."; },
    "imagen-vista": function (e) { return e.archivo + ": las fotos RAW de cámara no entran en esta vista previa."; },
    "sin-tablas": function (e) { return e.archivo + ": no se encontraron tablas."; },
    "idioma-desconocido": function () { return "No se pudo saber en qué idioma está el texto. Elegilo en «Idioma»."; },
    "sin-ocr": function () { return "Las páginas elegidas ya tienen texto."; },
    "idioma-ocr": function (e) { var n = Object.keys(FMMotor.IDIOMAS_OCR).filter(function (k) { return FMMotor.IDIOMAS_OCR[k] === e.idioma; })[0] || e.idioma; return "No se pudo cargar el reconocedor de texto en " + n.toLowerCase() + "."; },
    error: function () { return "No se pudo terminar. Tus archivos siguen cargados."; }
  };
  /* (29/11, Marcelo, como en Imagomakk) Sin las flechitas del navegador: los números chicos que se suben de a uno llevan
     "−" y "+" propios en la misma fila (data-paso). Los de medidas grandes (MB, ancho y alto) se escriben. */
  function ponerPasos(raiz) {
    $$("input[type=number][data-paso]", raiz || document).forEach(function (i) {
      if (i.parentNode.classList.contains("paso-num")) return;
      var envol = document.createElement("span"); envol.className = "paso-num";
      i.parentNode.insertBefore(envol, i); envol.appendChild(i);
      [["-1", "−", "Menos"], ["1", "+", "Más"]].forEach(function (d) {
        var b = document.createElement("button"); b.type = "button"; b.className = "paso"; b.dataset.d = d[0]; b.textContent = d[1]; b.setAttribute("aria-label", d[2]); envol.appendChild(b);
      });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".paso-num > .paso"); if (!b) return;
    var i = b.parentNode.querySelector("input"); if (!i || i.disabled) return;
    try { if (i.value === "" && i.placeholder) i.value = i.min || 0; if (+b.dataset.d > 0) i.stepUp(); else i.stepDown(); } catch (x) { return; }
    i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
  });
  if (window.MutationObserver) new MutationObserver(function () { ponerPasos(); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { ponerPasos(); });

  var avisoCancelado = -1;
  function procesar(salidas, op) {
    op = op || {};
    if (avisoCancelado === avisoTok) aviso(""); // (15/12) el «Cancelado» de antes no queda al lado del resultado nuevo
    var capa = document.createElement("div");
    capa.className = "procesando"; capa.setAttribute("role", "alertdialog"); capa.setAttribute("aria-live", "polite");
    capa.innerHTML = '<div class="proc-caja"><span class="spinner" aria-hidden="true"></span><p class="proc-texto">Procesando…</p><button type="button" class="boton-borde">Cancelar</button></div>';
    document.body.appendChild(capa);
    requestAnimationFrame(function () { capa.classList.add("visible"); });
    var texto = $(".proc-texto", capa);
    var cerrar = function () { capa.classList.remove("visible"); setTimeout(function () { capa.remove(); }, QUIETO ? 0 : DUR); enCurso = null; };
    var alAvanzar = function (h, t, otro) { texto.textContent = otro || "Procesando… Página " + h + " de " + t + "."; };
    // Algunas herramientas preparan algo en la página antes del motor (por ejemplo, dibujar cada hoja como imagen).
    var cancelado = false, previo = null, detalleNuevo = null, nro = ++procNro;
    // (15/12, Marcelo: Cancelar responde en el acto) La capa se cierra y el aviso sale ya; el trabajo se corta de verdad
    // (motor de PDF y procesos aparte del motor: reconocedor, dibujo, imágenes). Lo que termine después se descarta.
    enCurso = { cancelar: function () {
      if (cancelado) return; cancelado = true;
      if (previo && previo.cancelar) previo.cancelar();
      if (window.FMMotor && FMMotor.cortar) FMMotor.cortar();
      cerrar();
      if (captura) { var capC = captura; captura = null; capC.mal({ codigo: "cancelado" }, ""); return; }
      contar({ accion: "procesar", resultado: "cancelado" });
      aviso("Cancelado. Tus archivos siguen cargados."); avisoCancelado = avisoTok;
    } };
    // Un proceso cancelado (o reemplazado por otro) no entrega nada ni da avisos: su promesa queda sin terminar.
    var vencido = function () { return cancelado || nro !== procNro; }, nunca = function () { return new Promise(function () {}); };
    $("button", capa).addEventListener("click", function () { if (enCurso) enCurso.cancelar(); });
    // Si preparar corta en el acto (throw { codigo } antes de devolver la promesa), se trata igual que un rechazo: el
    // aviso aparece y la capa de "Procesando…" se va. Antes quedaba colgada (Reconocer texto sin páginas para leer, 20/11).
    var avisoAntes = avisoTok;
    // (05/12, Marcelo: no saltear ninguna regla) Un PDF con restricciones (no imprimir, no copiar, no editar…) se procesa
    // solo con la contraseña de permisos. op.sinPermisos: lo que no toca las restricciones (Quitar contraseña, «Solo la
    // contraseña para abrirlo», que las conserva). Un archivo que no se puede revisar sigue: el motor dirá lo que tenga.
    var exigir = op.sinPermisos ? Promise.resolve() : Promise.all(archivos.filter(function (a) { return a.tipo === "pdf" && !a.fallo; }).map(function (a) {
      return FMMotor.permisos(a).then(function (r) {
        if (r.restringido && !r.dueno) throw { codigo: a.pidioPermisos ? "permisos-mal" : "permisos", archivo: a.file.name, archivoLista: a };
      }, function () {});
    }));
    var antes = exigir.then(function () { return op.preparar ? op.preparar(alAvanzar, function () { return cancelado; }) : null; });
    return antes.then(function (prep) {
      if (vencido()) return nunca();
      if (prep && prep.detalle) detalleNuevo = prep.detalle; // (29/11) lo que la herramienta quiere mostrar debajo de su resultado
      if (prep && prep.listos) { // la herramienta ya armó los archivos (por ejemplo, imágenes): no hace falta el motor de PDF
        var l = prep.listos;
        if (op.zip && l.length > 1 && !captura) { var m = {}; l.forEach(function (x) { m[NOMBRE(x.nombre)] = [x.bytes, { level: 0 }]; }); l = [{ nombre: NOMBRE(op.nombreZip), bytes: fflate.zipSync(m) }]; }
        return l;
      }
      if (prep) { salidas = prep.salidas || salidas; op.fuentes = prep.fuentes || op.fuentes; }
      (salidas || []).forEach(function (s) { if (s && s.nombre) s.nombre = NOMBRE(s.nombre); });
      previo = FMMotor.ejecutar(op.fuentes || archivos, salidas, { zip: op.zip && !captura, nombreZip: op.nombreZip && NOMBRE(op.nombreZip), alAvanzar: alAvanzar });
      return previo;
    }).then(function (res) {
      if (vencido()) return nunca();
      cerrar();
      // (26/11, de Imagomakk) El aviso que había antes de procesar se borra después de que la herramienta termina, y solo si
      // nadie dio uno nuevo mientras tanto: si ella vuelve a dar el mismo aviso, ya no se cierra y se abre de nuevo.
      if (avisoTok === avisoAntes) { var t0 = avisoTok; setTimeout(function () { if (avisoTok === t0) aviso(""); }, 0); }
      if (captura) { var cap = captura; captura = null; cap.ok(res.filter(function (r) { return r.bytes && r.bytes.byteLength; })); return res; } // secuencia: el resultado pasa al paso siguiente
      var nuevos = [];
      res.forEach(function (r) {
        if (!r.bytes || !r.bytes.byteLength) return; // nada que entregar (por ejemplo, un PDF que no se pudo reparar)
        var ext = (r.nombre.match(/\.(\w+)$/) || [, "pdf"])[1].toLowerCase();
        var tipo = { zip: "application/zip", jpg: "image/jpeg", png: "image/png", txt: "text/plain", md: "text/markdown", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", odt: "application/vnd.oasis.opendocument.text", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }[ext] || "application/pdf";
        nuevos.push(new File([r.bytes], NOMBRE(r.nombre), { type: tipo }));
      });
      entregar(nuevos, op.nombreZip, detalleNuevo);
      contar({ accion: "procesar", resultado: "ok" });
      return res;
    }, function (e) {
      if (vencido()) return nunca();
      cerrar();
      e = e || {};
      if (captura && /^(contrasena|clave-mal|permisos|permisos-mal)$/.test(e.codigo) && e.archivoLista) { var cap3 = captura; captura = null; pedirClave(e.archivoLista, e.codigo, function () { captura = cap3; procesarHerramienta(); }); return; }
      if (captura) { var cap2 = captura; captura = null; cap2.mal(e, e.codigo === "cancelado" ? "" : (TEXTO_ERROR[e.codigo] || TEXTO_ERROR.error)(e)); return; }
      if (/^(contrasena|clave-mal|permisos|permisos-mal)$/.test(e.codigo) && e.archivoLista) { pedirClave(e.archivoLista, e.codigo, function () { procesarHerramienta(); }); return; }
      contar({ accion: "procesar", resultado: e.codigo === "cancelado" ? "cancelado" : "error-" + String(e.codigo || "general").toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40) });
      aviso(e.codigo === "cancelado" ? "Cancelado. Tus archivos siguen cargados." : (TEXTO_ERROR[e.codigo] || TEXTO_ERROR.error)(e));
      if (window.console) console.warn("Foliomakk:", e);
    });
  }
  /* PDF con contraseña: se pide junto al botón; queda solo en la memoria de esta pestaña. */
  var pidiendo = null, avisoTok = 0;
  function pedirClave(a, codigo, alAbrir) {
    var av = $("#aviso-herr"); if (!av || pidiendo === a.id) return;
    pidiendo = a.id; avisoTok++;
    var nuevo = av.hidden;
    var dePermisos = /^permisos/.test(codigo);
    av.innerHTML = "<span>" + (/-mal$/.test(codigo) ? "La contraseña de <b>" + esc(a.file.name) + "</b> no es correcta." : dePermisos ? "<b>" + esc(a.file.name) + "</b> tiene restricciones. Para procesarlo hace falta la contraseña de permisos." : "<b>" + esc(a.file.name) + "</b> tiene contraseña.") + "</span>" +
      '<span class="clave-fila"><input type="password"' + (dePermisos ? ' placeholder="Contraseña de permisos" aria-label="Contraseña de permisos"' : ' aria-label="Contraseña de ' + esc(a.file.name) + '"') + ' autocomplete="current-password"><button type="button" class="boton-borde">Abrir</button></span>';
    av.hidden = false; if (nuevo) expandir(av);
    var inp = $("input", av), ir = function () {
      if (!inp.value) return;
      if (dePermisos) { // (05/12) se comprueba antes de cambiarla: una equivocada no tiene que romper las miniaturas
        var valor = inp.value; a.pidioPermisos = true;
        FMMotor.permisos({ file: a.file, clave: valor }).then(function (r) {
          if (!r.dueno) { pidiendo = null; pedirClave(a, "permisos-mal", alAbrir); return; }
          if (a.clave != null && a.claveAbrir == null) a.claveAbrir = a.clave;
          a.clave = valor; a.lienzo = null; a.dibujando = false; pidiendo = null;
          aviso(""); pintar(); if (alAbrir) alAbrir();
        });
        return;
      }
      a.clave = inp.value; a.lienzo = null; a.dibujando = false; pidiendo = null;
      aviso(""); pintar(); if (alAbrir) alAbrir();
    };
    $("button", av).addEventListener("click", ir);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ir(); });
    inp.focus();
  }
  function descargar(f) {
    var nf = NOMBRE(f.name); if (nf !== f.name) f = new File([f], nf, { type: f.type });
    // App de escritorio: el archivo se escribe directo en la carpeta Descargas (main.rs, "guardar"), sin el diálogo
    // del navegador. Si ya existe uno con ese nombre, se le agrega " (2)", " (3)"…: nunca se pisa nada.
    // Con app-escritorio.js cargado, guarda él (carpeta y nombre elegidos en Ajustes, historial y aviso al terminar).
    if (ESCRITORIO && window.FOLIOMAKK_GUARDAR) { window.FOLIOMAKK_GUARDAR(f).catch(function (e) { aviso("No se pudo guardar " + f.name + "."); if (window.console) console.error(e); }); return; }
    if (ESCRITORIO && window.__TAURI__) {
      f.arrayBuffer().then(function (b) {
        return window.__TAURI__.core.invoke("guardar", new Uint8Array(b), { headers: { nombre: encodeURIComponent(f.name) } });
      }).catch(function (e) { aviso("No se pudo guardar " + f.name + "."); if (window.console) console.error(e); });
      return;
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  /* API para las herramientas (js/herramientas.js) */
  window.FM = { marcarSecArmada: function () { marcarSecArmada(); },
    // (30/11) Los archivos de un resultado (por su data-id): la app de escritorio los guarda en «Mis carpetas».
    resultado: function (id) { var x = resultados.filter(function (r) { return String(r.id) === String(id); })[0]; return x ? (x.files ? x.files.map(function (y) { return y.file; }) : [x.file]) : []; },
    archivos: function () { return archivos.slice(); },
    // (29/11) Dos archivos cambian de lugar en la lista (Documento de identidad: arrastrar en la vista previa).
    intercambiar: function (idA, idB) { var i = archivos.findIndex(function (a) { return a.id === idA; }), j = archivos.findIndex(function (a) { return a.id === idB; }); if (i < 0 || j < 0 || i === j) return; var t = archivos[i]; archivos[i] = archivos[j]; archivos[j] = t; pintar(); },
    alCambiarArchivos: function (f) { oyentesArchivos.push(f); },
    reconvertirOffice: reconvertirOffice,
    alCambiarOpcion: function (f) { oyentesOpcion.push(f); },
    opcion: function (rotulo) {
      var d = $$(".h-opciones .desp").filter(function (x) { return FM_ES($(".desp-rotulo", x)).replace(/:$/, "") === rotulo; })[0];
      return d ? FM_ES($(".desp-valor", d)) : null;
    },
    marcadas: function (n) { paginasMarcadas = n; if (textoBotonPaginas) textoBotonPaginas(); },
    /* El nombre que eligió el usuario para el archivo final, con la extensión de `porDefecto`; si no eligió ninguno,
       `porDefecto`. La herramienta también lo usa para mostrar ese nombre de ejemplo en el campo. */
    nombreFinal: function (porDefecto) {
      var i = $("#nombre-final"), ext = (porDefecto.match(/\.\w+$/) || [""])[0];
      if (i && porDefecto) i.placeholder = NOMBRE(porDefecto).replace(/\.\w+$/, "");
      var v = i ? i.value.trim().replace(new RegExp("\\" + ext + "$", "i"), "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-") : "";
      if (v && window.FM_NOMBRE_PROPIO) window.FM_NOMBRE_PROPIO(v);
      return v ? v + ext : porDefecto;
    },
    /* (29/11, Marcelo) Ventana para los avisos que no dejan seguir: título, texto, botones con lo que se puede hacer y
       "Entendido" para cerrar sin cambiar nada. botones: [{ texto, accion }]; Escape o tocar afuera = "Entendido"; alCerrar corre con "Entendido". */
    dialogo: function (o) {
      var capa = document.createElement("div");
      capa.className = "procesando"; capa.setAttribute("role", "alertdialog"); capa.setAttribute("aria-modal", "true");
      capa.innerHTML = '<div class="proc-caja dialogo"><h3 class="dialogo-titulo"></h3><p class="proc-texto"></p><div class="dialogo-botones"></div></div>';
      $(".dialogo-titulo", capa).textContent = o.titulo; $(".proc-texto", capa).textContent = o.texto;
      var cerrar = function () { document.removeEventListener("keydown", tecla); capa.classList.remove("visible"); setTimeout(function () { capa.remove(); }, QUIETO ? 0 : DUR); };
      var entendido = function () { cerrar(); if (o.alCerrar) o.alCerrar(); }; // "Entendido", Escape o tocar afuera
      var tecla = function (e) { if (e.key === "Escape") entendido(); };
      var cajaB = $(".dialogo-botones", capa);
      (o.botones || []).concat([{ texto: "Entendido", accion: o.alCerrar }]).forEach(function (bt, i, l) {
        var b = document.createElement("button"); b.type = "button"; b.className = i === l.length - 1 ? "dialogo-entendido" : "boton-borde"; b.textContent = bt.texto;
        b.addEventListener("click", function () { cerrar(); if (bt.accion) bt.accion(); }); cajaB.appendChild(b);
      });
      capa.addEventListener("click", function (e) { if (e.target === capa) entendido(); });
      document.addEventListener("keydown", tecla);
      document.body.appendChild(capa);
      var caja = $(".dialogo", capa); caja.tabIndex = -1;
      // El foco va a la ventana y no a un botón: venir de escribir una contraseña con Enter le pintaba el anillo de foco al
      // primer botón, que se veía con doble borde (29/11).
      requestAnimationFrame(function () { capa.classList.add("visible"); caja.focus(); });
    },
    pasar: function (slug, file) { pasar(slug, file); },
    capaEspera: function () { return capaEspera(); }, // pantalla oscurecida con spinner, texto y Cancelar // abre otra herramienta en una pestaña nueva con ese archivo cargado
    botonHabilitado: function (si) { var b = $("#procesar"); if (b) b.disabled = !si; },
    multi: function (rotulo) {
      var d = $$(".h-opciones .desp").filter(function (x) { return FM_ES($(".desp-rotulo", x)).replace(/:$/, "") === rotulo; })[0];
      return d ? $$('li[aria-selected="true"]', d).map(function (li) { return FM_ES(li); }) : [];
    },
    pedirClave: function (a, codigo) { pedirClave(a, codigo, null); },
    descargar: function (f) { descargar(f); },
    entregar: function (files, nombreZip, detalle) { entregar(files, nombreZip, detalle); },
    ultimoNombre: function () { var x = resultados[0]; return x ? (x.files ? x.nombreZip : x.file.name) : ""; }, // el nombre con que quedó (puede llevar " (2)") // a la tarjeta de resultados (no descarga sola)
    marcarLista: function () { marcarElegido(); },
    comparando: function (c) { comparando = c; marcarElegido(); }, // la grilla de páginas terminó de dibujarse
    esperarPrevia: esperarPrevia, junto: junto,
    // (26/11, de Imagomakk) Repintar la lista no vuelve a avisar a la herramienta: si ella la repinta al enterarse, era un bucle.
    repintarLista: function () { sinAvisar = true; try { pintar(); } finally { sinAvisar = false; } },
    aviso: aviso, procesar: procesar, condicionar: function () { condicionarOpciones(); },
    // Secuencias: navegar, cambiar los archivos, leer y poner opciones, y capturar el resultado de un proceso.
    ir: function (slug) { ir(slug); },
    vistaUnica: function () { return VISTA; },
    archivosNuevos: function (files) { archivos.forEach(function (a) { if (a.url) URL.revokeObjectURL(a.url); }); archivos = []; Array.prototype.forEach.call(files, agregarArchivo); pintar(); convertirOffice(); },
    capturar: function (c) { captura = c; },
    congelarLista: function (si) { congelada = !!si; },
    // (01/12) Por qué la herramienta abierta no puede trabajar con los archivos cargados (lo que diría debajo de la lista).
    motivoHerramienta: function () { return ruta.tipo === "herramienta" ? (motivo(ruta.slug) || avisoRechazo || "") : ""; }, // al soltarla, quien la congeló vuelve a poner los archivos
    repintarResultados: function () { pintarResultados(); },
    entregarResultados: function (files, nombreZip) { entregar(files, nombreZip); },
    cancelarProceso: function () { if (enCurso && enCurso.cancelar) enCurso.cancelar(); },
    // (01/12, Marcelo) Opciones de un paso de Secuencias y pasos que hace la persona: una tarjeta en el lugar del botón
    // de la herramienta, con dos botones en una línea («Hecho»/«Seguir» y «Cancelar»).
    // espejo: el primer botón queda apagado mientras la herramienta no puede procesar (por ejemplo, Firmar sin firma).
    tarjetaPaso: function (rotulo, botones, espejo) {
      $$(".sec-tarjeta").forEach(function (t) { t.remove(); });
      var b = $("#procesar"); if (!b) return function () {};
      var t = document.createElement("div"); t.className = "sec-tarjeta"; t.setAttribute("role", "group");
      var r = Array.isArray(rotulo) ? rotulo : [rotulo];
      t.innerHTML = "<p>" + esc(r[0]) + "</p>" + (r[1] ? '<p class="sec-tarjeta-sub">' + esc(r[1]) + "</p>" : "") + '<div class="sec-tarjeta-botones">' +
        botones.map(function (x, i) { return '<button type="button" class="' + (i ? "boton-borde" : "boton-principal") + '" data-i="' + i + '">' + esc(x[0]) + "</button>"; }).join("") + "</div>";
      b.hidden = true; b.insertAdjacentElement("afterend", t);
      var reloj = espejo ? setInterval(function () { var p = $("#procesar"), b1 = $(".sec-tarjeta-botones button", t); if (p && b1) b1.disabled = p.disabled; }, 250) : null;
      var cerrar = function () { clearInterval(reloj); t.remove(); var b2 = $("#procesar"); if (b2) b2.hidden = false; };
      t.addEventListener("click", function (e) { var x = e.target.closest("[data-i]"); if (x && !x.disabled) { cerrar(); botones[+x.dataset.i][1](); } });
      return cerrar;
    },
    capturando: function () { return !!captura; },
    procesarHerramienta: function () { if (herrActual) herrActual.procesar(); },
    resumenOpciones: function () { return resumenOpciones(); },
    leerOpciones: function () {
      var o = {};
      $$(".h-opciones .desp").forEach(function (d) {
        var r = FM_ES($(".desp-rotulo", d)).replace(/:$/, "");
        o[r] = d.dataset.multi === "1" ? { varias: $$('li[aria-selected="true"]', d).map(function (li) { return FM_ES(li); }) } : FM_ES($(".desp-valor", d));
      });
      camposOpciones().forEach(function (i, k) { o[(i.type === "password" ? "pw:" : "#") + k] = i.type === "checkbox" || i.type === "radio" ? i.checked : i.value; });
      return o;
    },
    ponerOpciones: function (o) {
      if (!o) return;
      $$(".h-opciones .desp").forEach(function (d) {
        var r = FM_ES($(".desp-rotulo", d)).replace(/:$/, ""), v = o[r]; if (v == null) return;
        if (d.dataset.multi === "1" && v.varias) { $$("li", d).forEach(function (li) { li.setAttribute("aria-selected", v.varias.indexOf(FM_ES(li)) >= 0 ? "true" : "false"); }); $(".desp-valor", d).textContent = valorMulti(d); }
        else { var li = $$("li", d).filter(function (x) { return FM_ES(x) === v; })[0]; if (li) { $$("li", d).forEach(function (x) { x.setAttribute("aria-selected", x === li ? "true" : "false"); }); $(".desp-valor", d).textContent = v; } }
      });
      camposOpciones().forEach(function (i, k) {
        var v = o[(i.type === "password" ? "pw:" : "#") + k]; if (v == null) return;
        if (i.type === "checkbox" || i.type === "radio") i.checked = !!v; else i.value = v;
        i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
      });
      condicionarOpciones(true); oyentesOpcion.forEach(function (f) { f(); });
    },
    botonTexto: function (t) { var b = $("#procesar"); if (b && t) { b.dataset.textoOriginal = b.dataset.textoOriginal || FM_ES(b); b.textContent = t; } },
    botonListo: function () { var b = $("#procesar"); return !!b && !b.disabled && pidiendo === null; },
    hayArchivos: function () { return archivos.length > 0; },
    agregar: function (files) { agregar(files, true); }, // app de escritorio: archivos abiertos desde el Explorador o una carpeta
    // App de escritorio: la contraseña de apertura que ya se escribió en el visor viaja con el archivo a la herramienta.
    ponerClave: function (f, clave) { archivos.forEach(function (x) { if (x.file === f) x.clave = clave; }); },
    ruta: function () { return { tipo: ruta.tipo, slug: ruta.slug || "" }; },
    enCurso: function () { return !!enCurso; },
    textoError: function (e) { return (TEXTO_ERROR[e.codigo] || TEXTO_ERROR.error)(e); },
    expandir: expandir, contraer: contraer
  };
  /* Campos de opciones de la herramienta (los de la columna y los fijos del área de trabajo, sin los de la página). */
  /* (30/11) Lo que se ve en las opciones, como pares [rótulo, valor] en castellano (la clave con que se traduce):
     desplegables, opciones a la vista y campos con su rótulo. Lo oculto no cuenta (no cambia el resultado); un campo
     de texto o número vacío tampoco; una contraseña se muestra como ••••. Lo usa Secuencias para mostrar qué hace cada
     paso, y generador/opciones_iniciales.py para sacar las opciones con que arranca cada herramienta. */
  function resumenOpciones() {
    var limpio = function (t) { return String(t || "").replace(/\s+/g, " ").trim().replace(/:$/, ""); };
    var ve = function (el) { return !el.closest("[hidden]"); }, out = [];
    // Los campos que algunas herramientas ponen arriba, en la zona de trabajo (las contraseñas de Poner contraseña), también.
    $$(".h-opciones .opc").concat($$("#trabajo > label")).filter(ve).forEach(function (c) {
      (c.tagName === "LABEL" ? [c] : $$(".desp, fieldset.opc-visible, label", c)).filter(ve).forEach(function (el) {
        if (el.classList.contains("desp")) { if (!el.closest("label")) out.push([limpio(FM_ES($(".desp-rotulo", el))), limpio(FM_ES($(".desp-valor", el)))]); return; }
        if (el.tagName === "FIELDSET") { var r = $("input:checked", el); out.push([limpio(FM_ES($("legend", el))), r ? limpio(FM_ES($("b", r.parentNode))) : ""]); return; }
        if (el.closest("fieldset.opc-visible") || el.closest(".desp")) return;
        var campos = $$("input, select, textarea", el).filter(function (i) { return i.type !== "file" && i.type !== "hidden"; });
        if (!campos.length) return;
        if (campos.some(function (i) { return /^(text|number|password)$/.test(i.type) || i.tagName === "TEXTAREA" ? !String(i.value).trim() : false; })) return;
        var copia = el.cloneNode(true); $$("input, select, textarea, button", copia).forEach(function (x) { x.remove(); });
        var rot = $(".opc-rotulo", el) ? limpio(FM_ES($(".opc-rotulo", el))) : limpio(copia.textContent);
        var v = campos.map(function (i) { return i.type === "checkbox" || i.type === "radio" ? (i.checked ? "Sí" : "No") : i.type === "password" ? "••••" : i.tagName === "SELECT" ? i.options[i.selectedIndex].text : i.value; }).join(" ");
        // La contraseña repetida para confirmarla no se muestra dos veces.
        if (v === "••••" && out.length && out[out.length - 1][1] === "••••") return;
        if (rot) out.push([rot, limpio(v)]);
      });
    });
    return out;
  }
  function camposOpciones() {
    return $$(".h-opciones input, .h-opciones select, .h-opciones textarea, #trabajo > label input, #trabajo > label select, #trabajo > label textarea, #trabajo > input")
      .filter(function (i) { return !i.closest(".desp") && i.type !== "file" && i.type !== "hidden"; });
  }
  function procesarMuestra() {
    if (!archivos.length) { selector.click(); return; }
    if (motivo(ruta.slug)) return;
    var h = C.herramientas[ruta.slug], base = archivos[0].file.name.replace(/\.[^.]+$/, "");
    entregar([new File([archivos[0].file], base + "-" + (((window.FM_RUTAS || {})[window.FM_LANG] || {})[ruta.slug] || ruta.slug) + ".pdf", { type: "application/pdf" })]);
  }
  /* ---------- Resultados (punto 7 de Imagomakk, 21/11) ----------
     Procesar ya no descarga solo: cada resultado espera en una sola tarjeta y se descarga a pedido. Se guardan hasta 5
     resultados o 500 MB, lo que llegue primero; lo que ya no entra se descarga solo, con aviso, y nunca se quita nada
     guardado sin que lo pida el usuario. Se ven todos, sin desplazamiento. Cada tanda entra arriba, en el orden de la
     lista. "Quitar todos" y "Descargar todos" desde 2. */
  var MAX_RES = 5, MAX_MB = 500, idRes = 0;
  /* Cada proceso es UN bloque y nunca se parte (Marcelo, 22/11): antes, si un proceso daba 10 archivos, 5 quedaban en
     la tarjeta y 5 se bajaban solos, y quien no conocía el mecanismo no sabía qué había pasado ni qué le faltaba bajar.
     Un bloque es un resultado suelto ({ file }) o una tanda ({ files: [{ file }…], nombreZip }), que se ve como un
     renglón con "Descargar todos (ZIP)" y "Ver uno por uno". El límite de 5 cuenta bloques, no archivos; si un bloque no
     entra (por cantidad o por peso), se descarga entero solo y el aviso lo dice. */
  function archivosDe(x) { return x.files ? x.files.map(function (y) { return y.file; }) : [x.file]; }
  function pesoDe(x) { return archivosDe(x).reduce(function (t, f) { return t + f.size; }, 0); }
  function pesoGuardado() { return resultados.reduce(function (t, x) { return t + pesoDe(x); }, 0); }
  function bloque(files, nombreZip) {
    if (files.length === 1) return { file: files[0], id: ++idRes, nuevo: true };
    var b0 = archivos[0] ? archivos[0].file.name.replace(/\.[^.]+$/, "") : "foliomakk";
    return { files: files.map(function (f) { return { file: f, id: ++idRes }; }), nombreZip: NOMBRE(nombreZip || b0 + "-resultados.zip"), id: ++idRes, nuevo: true };
  }
  // (29/11) Dos resultados con el mismo nombre (comprimir dos veces el mismo archivo) se confundían, y en "Descargar todos"
  // el ZIP se quedaba con uno solo. El que llega después lleva " (2)", " (3)"…
  function nombresLibres(files) {
    var usados = {};
    resultados.forEach(function (r) { (r.files ? r.files.map(function (y) { return y.file; }) : [r.file]).forEach(function (f) { usados[f.name.toLowerCase()] = 1; }); });
    return files.map(function (f) {
      var n = f.name, m = n.match(/^(.*?)(\.[^.]+)?$/), k = 2;
      while (usados[n.toLowerCase()]) n = m[1] + " (" + (k++) + ")" + (m[2] || "");
      usados[n.toLowerCase()] = 1;
      return n === f.name ? f : new File([f], n, { type: f.type });
    });
  }
  function entregar(files, nombreZip, detalle) {
    if (!files.length) return;
    files = nombresLibres(files.map(function (f) { var n = NOMBRE(f.name); return n === f.name ? f : new File([f], n, { type: f.type }); }));
    var x = bloque(files, nombreZip); if (detalle) x.detalle = detalle;
    var tanda = !!x.files, cuantos = files.length, total = pesoDe(x);
    var porCantidad = resultados.length >= MAX_RES, porPeso = pesoGuardado() + total > MAX_MB * 1048576;
    if (porCantidad || porPeso) {
      // Una tanda que no entra baja como UN ZIP (Marcelo, 22/11): una sola descarga, ordenada, sin que el navegador
      // pregunte si deja bajar varios archivos.
      if (tanda) bajarZip(x); else descargar(files[0]);
      var que = tanda ? "se descargaron los " + cuantos + " archivos juntos en " + x.nombreZip + " y no quedaron guardados acá." : "se descargó y no quedó guardado acá.";
      avisoResultados = porPeso && (total > MAX_MB * 1048576 || !resultados.length)
        ? (tanda ? "Este resultado pesa " + peso(total) + ": " : files[0].name + " pesa " + peso(total) + ": ") + que
        : "Se guardan hasta " + MAX_RES + " resultados o " + MAX_MB + " MB, y ya no hay lugar: " + (tanda ? "los " + cuantos + " archivos de este resultado " + que.replace(/^se descargaron los \d+ archivos /, "se descargaron ") : (files[0].name + " " + que));
      pintarResultados(); return;
    }
    resultados.unshift(x);
    // Solo para las pruebas automáticas (se activa desde ellas): bajar también lo guardado, como antes.
    if (window.FM_DESCARGA_AUTOMATICA) files.forEach(function (f, k) { setTimeout(function () { descargar(f); }, k * 250); });
    var lleno = resultados.length >= MAX_RES || pesoGuardado() >= MAX_MB * 1048576 * 0.98;
    avisoResultados = lleno ? "Se guardan hasta " + MAX_RES + " resultados o " + MAX_MB + " MB: el próximo se descarga solo (si son varios archivos, en un ZIP)." : "";
    pintarResultados();
  }
  // Un ZIP con todos los archivos de la tanda, armado al pedirlo (sin comprimir: PDF e imágenes ya vienen comprimidos).
  function bajarZip(x, boton) {
    if (x.zip) { descargar(x.zip); return; }
    if (boton) boton.disabled = true;
    Promise.all(x.files.map(function (y) { return y.file.arrayBuffer(); })).then(function (bufs) {
      var m = {}, usados = {};
      x.files.forEach(function (y, k) {
        var n = y.file.name, b = n.replace(/(\.\w+)?$/, ""), e = (n.match(/\.\w+$/) || [""])[0], c = 2;
        while (usados[n.toLowerCase()]) n = b + " (" + c++ + ")" + e;
        usados[n.toLowerCase()] = 1; m[n] = [new Uint8Array(bufs[k]), { level: 0 }];
      });
      x.zip = new File([fflate.zipSync(m)], x.nombreZip, { type: "application/zip" });
      descargar(x.zip);
    }).catch(function () { aviso("No se pudo armar el ZIP. Probá descargar los archivos uno por uno."); })
      .then(function () { if (boton) boton.disabled = false; });
  }
  function miniResultado(x) {
    var f = x.file;
    if (/^image\/(jpeg|png|webp|gif)/.test(f.type)) { x.url = x.url || URL.createObjectURL(f); return '<span class="mini"><img alt="" src="' + x.url + '"></span>'; }
    if (f.type === "application/pdf" && window.FMMotor) {
      if (!x.lienzo && !x.dibujando) {
        x.dibujando = true;
        FMMotor.dibujar({ file: f, tipo: "pdf" }, 0, 48, 0).then(function (c) {
          x.lienzo = c; var el = $('#resultados .res-fila[data-id="' + x.id + '"] > .mini');
          if (el) { el.textContent = ""; el.classList.remove("mini-pdf"); el.appendChild(c); }
        }).catch(function () {});
      }
      return '<span class="mini mini-pdf">PDF</span>';
    }
    return '<span class="mini">' + ((f.name.match(/\.(\w+)$/) || [, ""])[1].toUpperCase().slice(0, 4)) + "</span>";
  }
  /* (29/11) Detalle de un resultado (Listo para el trámite: qué cumple y qué no): va dentro del mismo renglón, así le
     pertenece a ese resultado y no queda una línea entre los dos. La herramienta lo arma con detalle.html(nombre). */
  function detalleHtml(x) { return x.detalle ? '<div class="res-detalle">' + x.detalle.html(x.files ? x.nombreZip : x.file.name) + "</div>" : ""; }
  /* (29/11, de Imagomakk, aprobado por Marcelo) «Compartir»: la ventana de compartir del sistema, solo donde el navegador
     deja compartir archivos (Chrome y Edge en Windows, Safari). Sin red: el archivo pasa directo al sistema. En Firefox no
     aparece. En la app de escritorio lo pone ella (ventana de compartir de Windows) con FOLIOMAKK_COMPARTIR. */
  if (!window.FOLIOMAKK_ESCRITORIO && navigator.canShare && navigator.share) {
    // (02/12, Marcelo: Compartir no hacía nada con el ZIP de Reconocer texto) Solo los tipos que los teléfonos aceptan
    // compartir (Chrome: imágenes, audio, video, PDF y texto); hay navegadores que dicen que sí y después lo rechazan.
    var COMPARTIBLE = /^(image|audio|video)\/|^application\/pdf$|^text\/(plain|csv|html|css)$/;
    // (02/12, Marcelo) Un ZIP no se puede compartir desde el teléfono: Chrome solo deja compartir imágenes, audio, video,
    // PDF y texto (lista de extensiones permitidas de Chromium). Para un ZIP no aparece «Compartir»; se descarga.
    window.FOLIOMAKK_PUEDE_COMPARTIR = function (files) { try { return files.every(function (f) { return COMPARTIBLE.test(f.type) && !/\.zip$/i.test(f.name); }) && navigator.canShare({ files: files }); } catch (e) { return false; } };
    // Si el teléfono igual lo rechaza (no si la persona cierra la ventana), se descarga: el botón nunca queda sin hacer nada.
    window.FOLIOMAKK_COMPARTIR = function (files) { navigator.share({ files: files }).catch(function (e) { if (!e || e.name !== "AbortError") files.forEach(descargar); }); };
  }
  function compartible(files) { return !!window.FOLIOMAKK_COMPARTIR && (!window.FOLIOMAKK_PUEDE_COMPARTIR || window.FOLIOMAKK_PUEDE_COMPARTIR(files)); }
  function filaResultado(x, sub) {
    return '<li class="res-fila' + (x.detalle ? " con-detalle" : "") + '" data-id="' + x.id + '">' + miniResultado(x) + '<span class="nombre" title="' + esc(x.file.name) + '">' + esc(x.file.name) + '</span><span class="peso">' + peso(x.file.size) + "</span>" +
      '<span class="res-acc"><button type="button" class="boton-borde" data-r="bajar">Descargar</button>' +
      (compartible([x.file]) ? '<button type="button" class="quitar" data-r="compartir">Compartir</button>' : "") +
      '<button type="button" class="quitar" data-r="quitar">Quitar</button>' +
      (AISLADA ? "" : '<button type="button" class="quitar" data-r="agregar">Agregar a la lista</button>') +
      '<button type="button" class="quitar" data-r="otra" aria-expanded="false">Usar en otra herramienta</button></span>' +
      '<div class="otras-herr" hidden></div>' + detalleHtml(x) + "</li>";
  }
  function filaTanda(x) {
    var n = x.files.length;
    return '<li class="res-fila res-tanda" data-id="' + x.id + '"><span class="mini mini-tanda">' + n + '</span><span class="nombre">' + n + " archivos</span>" +
      '<span class="peso">' + peso(pesoDe(x)) + "</span>" +
      '<span class="res-acc"><button type="button" class="boton-borde" data-r="zip">Descargar todos (ZIP)</button>' +
      (compartible(x.files.map(function (y) { return y.file; })) ? '<button type="button" class="quitar" data-r="compartir">Compartir</button>' : "") +
      '<button type="button" class="quitar ver-uno" data-r="ver" aria-expanded="' + (x.abierta ? "true" : "false") + '">Ver uno por uno<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<button type="button" class="quitar" data-r="quitar">Quitar</button></span>' +
      '<div class="res-sub"' + (x.abierta ? "" : " hidden") + '><ul class="res-lista">' + x.files.map(function (y) { return filaResultado(y, true); }).join("") + "</ul></div>" + detalleHtml(x) + "</li>";
  }
  // Busca un renglón por su id: un bloque, o un archivo de una tanda (con su tanda).
  function buscarRes(id) {
    for (var i = 0; i < resultados.length; i++) {
      var x = resultados[i]; if (x.id === id) return { x: x, i: i };
      if (x.files) for (var j = 0; j < x.files.length; j++) if (x.files[j].id === id) return { x: x.files[j], i: i, tanda: x, j: j };
    }
    return null;
  }
  // Saca un archivo de su tanda; si queda uno solo, la tanda pasa a ser un resultado suelto.
  function sacarDeTanda(h) {
    h.tanda.files.splice(h.j, 1); h.tanda.zip = null;
    if (!h.tanda.files.length) resultados.splice(h.i, 1);
    else if (h.tanda.files.length === 1) { var y = h.tanda.files[0]; resultados[h.i] = { file: y.file, id: y.id, lienzo: y.lienzo, url: y.url }; }
  }
  // Botones abajo solo si al lado cortarían el nombre (se vuelve a medir al cambiar el ancho de la ventana).
  function ajustarFilas() {
    $$("#resultados .res-fila").forEach(function (f) {
      var n = $(".nombre", f); if (!n || !n.offsetParent) return;
      f.classList.remove("dos-lineas");
      var acc = $(".res-acc", f); // la tanda puede bajar sus botones sin cortar el nombre: se mira dónde quedaron
      // (29/11, Marcelo) Un nombre largo termina en "…" y la fila no se rompe. Solo bajan los botones si al nombre le
      // quedaría muy poco lugar (pantallas angostas) o si la tanda ya los bajó sola.
      if (n.clientWidth < 140 || (acc && acc.offsetTop > n.offsetTop + n.offsetHeight / 2)) f.classList.add("dos-lineas");
    });
  }
  window.addEventListener("resize", function () { if (resultados.length) ajustarFilas(); });
  var pieAntes = 0;
  function avisoHtml() { return avisoResultados ? '<p class="aviso-res">' + esc(avisoResultados) + "</p>" : ""; }
  /* (01/12) En Secuencias el resultado va debajo de «Procesar» (en la app, dentro de Mi equipo, sobre otra pantalla). */
  function cajaResultados() { var s = !enVentana && $(".secuencias #resultados"); return s && s.offsetParent !== null ? s : $("#resultados"); }
  function pintarResultados() {
    var r = cajaResultados(); if (!r) return;
    var habia = !!$(".res-caja", r);
    if (!resultados.length) {
      var caja0 = $(".res-caja", r);
      if (caja0) { var nb = $(".res-nota-borrado", r); if (nb) contraer(nb); contraer(caja0, function () { r.innerHTML = avisoHtml(); }); }
      else r.innerHTML = avisoHtml();
      pieAntes = 0; return;
    }
    var uno = resultados.length < 2, unArchivo = uno && !resultados[0].files;
    r.innerHTML = avisoHtml() + '<div class="res-caja"><p class="res-rotulo">' + (unArchivo ? "Resultado" : "Resultados") + '</p><ul class="res-lista">' +
      resultados.map(function (x) { return x.files ? filaTanda(x) : filaResultado(x); }).join("") + "</ul>" +
      '<div class="res-pie' + (uno ? " uno" : "") + '"><button type="button" class="quitar-todos" data-r="todos"' + (uno ? ' tabindex="-1" aria-hidden="true"' : "") + ">Quitar todos</button>" +
      '<button type="button" class="boton-principal bajar-todos" data-r="bajartodos"' + (uno ? ' tabindex="-1" aria-hidden="true"' : "") + ">Descargar todos</button></div></div>" +
      '<p class="res-nota-borrado">Tus archivos y resultados se borran al cerrar o recargar la pestaña.</p>';
    var poner = function (y) { if (y.lienzo) { var el = $('.res-fila[data-id="' + y.id + '"] > .mini', r); if (el) { el.textContent = ""; el.classList.remove("mini-pdf"); el.appendChild(y.lienzo); } } };
    resultados.forEach(function (x) { if (x.files) x.files.forEach(poner); else poner(x); });
    var caja = $(".res-caja", r), fila = function (id) { return $('.res-fila[data-id="' + id + '"]', r); };
    ajustarFilas();
    if (!habia) { expandir(caja); expandir($(".res-nota-borrado", r)); }
    else resultados.forEach(function (x) { if (x.nuevo) expandir(fila(x.id)); });
    if (habia && pieAntes < 2 && resultados.length > 1) expandir($(".res-pie", r));
    pieAntes = resultados.length;
    resultados.forEach(function (x) { x.nuevo = false; });
    var av = $(".aviso-res", r); if (av && avisoResultados) expandir(av);
    $$(".res-detalle", r).forEach(function (d) {
      var h0 = buscarRes(+d.closest(".res-fila").dataset.id);
      d.addEventListener("click", function (e) { if (h0 && h0.x.detalle && h0.x.detalle.alClic) h0.x.detalle.alClic(e, pintarResultados); });
    });
    $$("button[data-r]", r).forEach(function (b) {
      b.addEventListener("click", function () {
        var li = b.closest(".res-fila"), h = li ? buscarRes(+li.dataset.id) : null, x = h && h.x;
        if (b.dataset.r === "todos") { avisoResultados = ""; var nb2 = $(".res-nota-borrado", r); if (nb2) contraer(nb2); contraer(caja, function () { resultados = []; pieAntes = 0; r.innerHTML = ""; }); }
        if (b.dataset.r === "quitar" || b.dataset.r === "agregar") {
          if (b.dataset.r === "agregar") agregarArchivo(x.file);
          avisoResultados = "";
          // (26/11, de Imagomakk) Si era el único, se cierra la caja entera de una vez: cerrar primero la fila y después la
          // caja hacía que la caja se achicara, volviera a crecer y se cerrara (medido el 24/11).
          if ($$(".res-fila", r).length === 1) {
            var nb3 = $(".res-nota-borrado", r); if (nb3) contraer(nb3);
            contraer(caja, function () { if (h.tanda) sacarDeTanda(h); else resultados.splice(h.i, 1); resultados = []; pieAntes = 0; r.innerHTML = ""; if (b.dataset.r === "agregar") pintar(); });
            return;
          }
          if (!h.tanda && resultados.length === 2) { var pie = $(".res-pie", r); contraer(pie, function () { pie.classList.add("uno"); pie.style.overflow = ""; }); }
          contraer(li, function () { if (h.tanda) sacarDeTanda(h); else resultados.splice(h.i, 1); if (b.dataset.r === "agregar") pintar(); pintarResultados(); });
        }
        if (b.dataset.r === "bajar") descargar(x.file);
        if (b.dataset.r === "compartir" && window.FOLIOMAKK_COMPARTIR) window.FOLIOMAKK_COMPARTIR(x.files ? x.files.map(function (y) { return y.file; }) : [x.file]);
        if (b.dataset.r === "zip") bajarZip(x, b);
        if (b.dataset.r === "ver") {
          var sub = $(".res-sub", li); x.abierta = sub.hidden;
          b.setAttribute("aria-expanded", x.abierta ? "true" : "false"); // la flecha gira sola (CSS); el texto no cambia, como en Imagomakk
          if (x.abierta) { sub.hidden = false; ajustarFilas(); expandir(sub); } else contraer(sub, function () { sub.hidden = true; sub.style.overflow = ""; });
        }
        if (b.dataset.r === "otra") mostrarOtras(b, x.file);
        // Uno tras otro, con una pausa corta: el navegador pregunta una sola vez si deja bajar varios archivos.
        if (b.dataset.r === "bajartodos") resultados.slice().reverse().reduce(function (l, y) { return l.concat(archivosDe(y)); }, []).forEach(function (f, k) { setTimeout(function () { descargar(f); }, k * 250); });
      });
    });
  }

  /* ---------- "Usar en otra herramienta" (en todas desde el 20/11) ----------
     La herramienta elegida se abre en una pestaña nueva, para no perder los resultados de esta, y el archivo pasa por
     la memoria del navegador (BroadcastChannel), sin guardarse en disco. Desde Word, Excel y PowerPoint a PDF se ofrecen
     las herramientas aprobadas el 19/11; desde las demás, todas las que reciben ese tipo de archivo, menos la misma. */
  var PASE = "foliomakk-pase", porPasar = {};
  // Las herramientas que siguen naturalmente a otra (aprobado por Marcelo el 28/11). Van antes de "Otras herramientas".
  var SUGERIDA = {
    "crear-formularios": ["rellenar-formulario"], "rellenar-formulario": ["firmar"], "editar-pdf": ["firmar"],
    "firmar": ["poner-contrasena", "comprimir-a-pdf"], "convertir-a-pdf": ["unir-a-pdf", "comprimir-a-pdf"], "txt-a-pdf": ["unir-a-pdf", "comprimir-a-pdf"],
    "unir-a-pdf": ["ordenar-paginas", "numerar-paginas", "comprimir-a-pdf"],
    "ordenar-paginas": ["comprimir-a-pdf"], "rotar": ["comprimir-a-pdf"], "borrar-paginas": ["comprimir-a-pdf"], "recortar": ["comprimir-a-pdf"],
    "enderezar-escaneos": ["reconocer-texto-ocr"], "reconocer-texto-ocr": ["comprimir-a-pdf", "preparar-para-la-ia"],
    "tachar-datos": ["poner-contrasena"], "quitar-contrasena": ["editar-pdf"],
    "numerar-paginas": ["firmar"], "marca-de-agua": ["firmar"], "reparar-pdf": ["comprimir-a-pdf"]
  };
  function mostrarOtras(boton, file) {
    var caja = boton.closest(".res-fila").querySelector(".otras-herr"), abierta = !caja.hidden;
    if (abierta) { boton.setAttribute("aria-expanded", "false"); contraer(caja, function () { caja.hidden = true; caja.innerHTML = ""; }); return; }
    var sirve = sirvePara(file);
    var todas = Object.keys(C.herramientas).filter(sirve);
    var boton1 = function (s) { var h = C.herramientas[s]; return '<button type="button" class="herr" data-destino="' + s + '"><svg aria-hidden="true" viewBox="0 0 24 24">' + h.icono + "</svg><span>" + esc(h.nombre) + "</span></button>"; };
    var sug = (SUGERIDA[ruta.slug] || []).filter(sirve); if (!sug.length) sug = null;
    // (28/11, Marcelo) Sin sugeridas, "Otras herramientas" sería la única opción: se abre directo el panel de la barra de arriba.
    if (!sug) { abrirPase(file); return; }
    var grupos = C.grupos.map(function (g) {
      var hs = g[1].filter(sirve);
      // Las que no están en la grilla (PDF a JPG está; Extraer imágenes no) van con su grupo.
      if (g[0] === "Convertir") todas.forEach(function (s) { if (hs.indexOf(s) < 0 && C.herramientas[s].categoria === "Convertir" && !C.grupos.some(function (x) { return x[1].indexOf(s) >= 0; })) hs.push(s); });
      if (!hs.length) return "";
      return '<div class="grupo"><h3>' + esc(g[0]) + "</h3>" + hs.map(boton1).join("") + "</div>";
    }).join("");
    // (28/11, Marcelo) Si hay un paso que sigue naturalmente (crear un formulario → rellenarlo), se ofrece ese solo, y el resto queda detrás de "Otras herramientas".
    caja.innerHTML = '<div class="grupo">' + (sug ? sug.map(boton1).join("") : "") + '<button type="button" class="herr" data-otras><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg><span>Otras herramientas</span></button></div>';
    var mas = $("[data-otras]", caja);
    if (mas) mas.addEventListener("click", function (e) { e.stopPropagation(); abrirPase(file); });
    $$("[data-destino]", caja).forEach(function (d) { d.addEventListener("click", function () { pasar(d.dataset.destino, file); }); });
    caja.hidden = false; boton.setAttribute("aria-expanded", "true"); expandir(caja);
  }
  function sirvePara(file) {
    var tipo = tipoDe(file);
    return function (s) {
      var h = C.herramientas[s]; if (!h || s === ruta.slug) return false;
      return AISLADA ? DESTINOS_OFFICE.indexOf(s) >= 0 : h.acepta.indexOf(tipo) >= 0 && h.acepta.indexOf("office") < 0 && (!h.cantidad || h.cantidad === 1); // lo que pide un solo archivo sí recibe el resultado
    };
  }
  /* (28/11, Marcelo) "Otras herramientas" abre el panel de Herramientas de la barra de arriba, el mismo de siempre, pero
     tocar una herramienta le pasa el resultado en vez de solo abrirla. Las que no reciben ese archivo no se muestran. */
  var pase = null;
  function abrirPase(file) {
    var sirve = sirvePara(file);
    pase = file; panel.classList.add("en-pase");
    $$("#grilla .herr").forEach(function (a) { a.classList.toggle("fuera-pase", !sirve(a.dataset.slug)); });
    var t = document.createElement("p"); t.className = "pase-titulo"; t.textContent = "Usar «" + (file.name || "") + "» en:";
    $(".envoltura", panel).insertAdjacentElement("afterbegin", t);
    raiz.classList.remove("cab-oculta");
    abrirPanel();
  }
  function cerrarPase() {
    if (!pase) return; pase = null; panel.classList.remove("en-pase");
    $$("#grilla .fuera-pase").forEach(function (a) { a.classList.remove("fuera-pase"); });
    $$(".pase-titulo", panel).forEach(function (t) { t.remove(); });
  }
  var canalPase = null;
  function pasar(slug, file) {
    var token = Date.now().toString(36) + Math.random().toString(36).slice(2);
    porPasar[token] = file;
    if (!canalPase && window.BroadcastChannel) {
      canalPase = new BroadcastChannel(PASE);
      canalPase.onmessage = function (e) {
        var t = e.data && e.data.pido; if (!t || !porPasar[t]) return;
        canalPase.postMessage({ token: t, file: porPasar[t] }); delete porPasar[t];
      };
    }
    // App de escritorio: en la misma ventana (no hay pestañas). Los resultados quedan; la lista pasa a tener solo ese archivo.
    if (ESCRITORIO) { delete porPasar[token]; ir(slug); setTimeout(function () { $("#quitar-todos").click(); agregar([file]); }, 0); return; }
    window.open(VISTA ? "./?recibe=" + token + "#/" + slug : direccion(slug) + "?recibe=" + token, "_blank");
  }
  // Del otro lado: la pestaña nueva pide el PDF apenas abre.
  (function recibir() {
    if (!window.BroadcastChannel) return;
    var q = new URLSearchParams(location.search), token = q.get("recibe"); if (!token) return;
    q.delete("recibe");
    try { history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } catch (e) {}
    var canal = new BroadcastChannel(PASE), listo = false;
    canal.onmessage = function (e) {
      if (!e.data || e.data.token !== token || listo) return;
      listo = true; canal.close(); agregar([e.data.file]);
    };
    canal.postMessage({ pido: token });
    setTimeout(function () { if (!listo) { listo = true; canal.close(); aviso("No llegó el PDF de la otra pestaña."); } }, 5000);
  })();

  /* ---------- ¿Te sirvió? y formulario ---------- */
  var FORM = '<form class="escribinos" onsubmit="return false"><h3>Escribinos</h3><p>Contanos qué pasó, qué mejorarías o lo que quieras preguntar.</p>' +
    '<label>Tu mensaje<textarea rows="4"></textarea></label><label>Tu correo (opcional: dejalo solo si querés que te respondamos)<input type="email"></label>' +
    '<button type="submit" class="boton-principal">Enviar</button><p class="enviado" hidden>Recibido. Gracias por escribirnos.</p><p class="form-error" role="alert" hidden></p></form>';
  /* Envío (22/11, de Imagomakk): el mensaje se guarda en Cloudflare (_worker.js → /api/mensaje). La verificación contra el correo basura
     (Turnstile, de Cloudflare) se descarga recién cuando la persona empieza a escribir, no al abrir la página. */
  var configSitio = null;
  function config() {
    return configSitio || (configSitio = (VISTA ? Promise.resolve({}) : fetch("/api/config").then(function (r) { return r.ok ? r.json() : {}; })).catch(function () { return {}; }));
  }
  var scriptTurnstile = null;
  function cargarTurnstile() {
    return scriptTurnstile || (scriptTurnstile = new Promise(function (ok, mal) {
      var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { scriptTurnstile = null; mal(); };
      document.head.appendChild(s);
    }));
  }
  function prepararVerificacion(f) {
    if (f._prep) return f._prep;
    return (f._prep = config().then(function (c) {
      if (!c.turnstile) return null;
      return cargarTurnstile().then(function () {
        var caja = document.createElement("div"); caja.className = "verificacion";
        $("button[type=submit]", f).insertAdjacentElement("beforebegin", caja);
        f._tsId = window.turnstile.render(caja, { sitekey: c.turnstile, appearance: "interaction-only", execution: "execute", language: window.FM_LANG || "es",
          callback: function (tk) { var cb = f._alToken; f._alToken = null; if (cb) cb(tk); },
          "error-callback": function () { var cb = f._alToken; f._alToken = null; if (cb) cb(""); } });
        return f._tsId;
      });
    }));
  }
  function tokenNuevo(f) {
    return prepararVerificacion(f).then(function (id) {
      if (id === null || id === undefined) return null;
      return new Promise(function (ok) {
        f._alToken = ok;
        if (f._usado) window.turnstile.reset(id);
        f._usado = true; window.turnstile.execute(id);
      });
    });
  }
  function activarForm(r) {
    var f = $("form.escribinos", r); if (!f) return;
    var boton = $("button[type=submit]", f), err = $(".form-error", f), ok = $(".enviado", f);
    f.addEventListener("focusin", function () { prepararVerificacion(f).catch(function () {}); });
    function mostrarError(t) { err.textContent = t; if (err.hidden) { err.hidden = false; expandir(err); } }
    f.addEventListener("submit", function () {
      if (boton.disabled) return;
      var texto = $("textarea", f).value.trim(), correo = $("input[type=email]", f).value.trim();
      if (!texto) { mostrarError("Escribí tu mensaje."); return; }
      if (!err.hidden) contraer(err, function () { err.hidden = true; err.style.overflow = ""; });
      boton.disabled = true; boton.textContent = "Enviando…";
      var ts = f.closest("#ts-respuesta"), causa = ts && $(".ts-causas button[aria-pressed=true]", ts);
      var datosMsj = { tipo: ts ? "te-sirvio" : "escribinos", herramienta: ruta.tipo === "herramienta" ? ruta.slug : "", causa: causa ? FM_ES(causa) : "", mensaje: texto, correo: correo };
      // En la app de escritorio no hay Turnstile: lo manda la app, al servidor de la web, con la huella del equipo (app-licencia.js).
      (window.FOLIOMAKK_MENSAJE ? window.FOLIOMAKK_MENSAJE(datosMsj) : tokenNuevo(f).then(function (tk) {
        if (tk === "") throw 0;
        datosMsj.token = tk;
        return fetch("/api/mensaje", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datosMsj) });
      })).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        if (!d || !d.ok) throw 0;
        $("textarea", f).value = ""; $("input[type=email]", f).value = "";
        if (ok.hidden) { ok.hidden = false; expandir(ok); }
      }).catch(function () {
        mostrarError("No se pudo enviar. Probá de nuevo en un rato.");
      }).then(function () { boton.disabled = false; boton.textContent = "Enviar"; });
    });
  }
  /* Contadores de uso (política de privacidad, punto 7): qué herramienta, cómo terminó, qué opciones y rangos de cantidad
     y tamaño. Solo cuando la persona procesa o responde "¿Te sirvió?". Nada de nombres, contenido ni datos de quien usa. */
  function rango(n, cortes, nombres) { for (var i = 0; i < cortes.length; i++) if (n <= cortes[i]) return nombres[i]; return nombres[nombres.length - 1]; }
  function contar(d) {
    // La app de escritorio también cuenta (Marcelo, 23/11), por su propia ruta (app-licencia.js, FOLIOMAKK_CONTAR).
    if ((VISTA && !window.FOLIOMAKK_CONTAR) || navigator.onLine === false) return; // sin conexión no se cuenta (no queda nada pendiente)
    d.herramienta = ruta.tipo === "herramienta" ? ruta.slug : "portada";
    var tot = archivos.reduce(function (s, a) { return s + a.file.size; }, 0);
    d.cantidad = archivos.length ? rango(archivos.length, [1, 5, 20], ["1", "2-5", "6-20", "21+"]) : "";
    d.tamano = archivos.length ? rango(tot / 1048576, [1, 10, 50], ["<1 MB", "1-10 MB", "10-50 MB", "50 MB+"]) : "";
    d.opciones = $$(".h-opciones .desp").filter(function (x) { return !x.closest("[hidden]"); }).map(function (x) {
      return FM_ES($(".desp-rotulo", x)).replace(/:$/, "") + ": " + FM_ES($(".desp-valor", x));
    }).join(" · ").slice(0, 600);
    try {
      var cuerpo = JSON.stringify(d);
      if (window.FOLIOMAKK_CONTAR) { window.FOLIOMAKK_CONTAR(d); return; }
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/contar", new Blob([cuerpo], { type: "application/json" }))))
        fetch("/api/contar", { method: "POST", headers: { "content-type": "application/json" }, body: cuerpo, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function teSirvio() {
    var r = $("#ts-respuesta");
    $$("[data-ts]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!r.dataset.contado) { r.dataset.contado = "1"; contar({ accion: "te-sirvio", resultado: b.dataset.ts === "si" ? "si" : "no" }); }
        if (b.dataset.ts === "si") { cambiarAlto(r, function () { r.innerHTML = '<p>Nos alegra. Si creés que podemos mejorar algo, <a href="' + direccion("escribinos") + '">podés escribirnos</a>.</p>'; }); return; }
        cambiarAlto(r, function () { r.innerHTML = "<p>Lamentamos que no te haya servido. ¿Qué pasó?</p><div class=\"ts-causas\">" +
          ["Dio un error", "El resultado no fue el que esperaba", "Le faltó algo que necesitaba", "Otra cosa"].map(function (c) { return '<button type="button">' + c + "</button>"; }).join("") + "</div>"; });
        $$(".ts-causas button", r).forEach(function (c) {
          c.addEventListener("click", function () { $$(".ts-causas button", r).forEach(function (o) { o.setAttribute("aria-pressed", o === c); }); if (!$("form", r)) { r.insertAdjacentHTML("beforeend", FORM); activarForm(r); expandir($("form", r)); } });
        });
      });
    });
  }

  /* Preguntas frecuentes (y todo <details>): se abren y cierran deslizando. */
  document.addEventListener("click", function (e) {
    var sum = e.target.closest && e.target.closest("details > summary");
    if (!sum || QUIETO || !sum.parentNode.animate) return;
    var det = sum.parentNode;
    e.preventDefault();
    if (det.dataset.animando) return;
    det.dataset.animando = "1";
    var inicio = det.offsetHeight, fin, anim;
    det.style.overflow = "hidden";
    if (!det.open) {
      det.open = true; fin = det.offsetHeight;
      anim = det.animate([{ height: inicio + "px" }, { height: fin + "px" }], { duration: DUR, easing: RESORTE });
      $$("p", det).forEach(function (p) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: RESORTE }); });
      anim.onfinish = function () { det.style.overflow = ""; delete det.dataset.animando; };
    } else {
      fin = sum.offsetHeight + parseFloat(getComputedStyle(det).paddingTop) + parseFloat(getComputedStyle(det).paddingBottom);
      anim = det.animate([{ height: inicio + "px" }, { height: fin + "px" }], { duration: DUR, easing: RESORTE });
      $$("p", det).forEach(function (p) { p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR, easing: RESORTE, fill: "forwards" }).onfinish = function () { this.cancel(); }; });
      anim.onfinish = function () { det.open = false; det.style.overflow = ""; delete det.dataset.animando; };
    }
  });

  /* Donaciones en cripto (23/11, igual que Imagomakk): se copia la dirección y se avisa en el mismo enlace. */
  $$("[data-cripto]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var ok = function () { var t = FM_ES(a); a.textContent = "Dirección copiada"; setTimeout(function () { a.textContent = t; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(a.dataset.cripto).then(ok, function () {});
    });
  });

  /* ---------- Páginas de texto ---------- */
  function pintarTexto(slug) {
    var v = vistas.texto, html = "";
    if (slug === "preguntas-frecuentes") {
      html = "<h1>Preguntas frecuentes</h1>" + faqHtml(C.comunes) + FORM;
      document.title = "Preguntas frecuentes — Foliomakk";
    } else if (slug === "escribinos") {
      html = FORM.replace("<h3>Escribinos</h3>", "<h1>Escribinos</h1>");
      document.title = "Escribinos — Foliomakk";
    } else {
      var enLista = false, enPasos = false;
      C.paginas[slug].forEach(function (b) {
        if (b[0] !== "li" && enLista) { html += "</ul>"; enLista = false; }
        if (b[0] !== "ol" && enPasos) { html += "</ol>"; enPasos = false; }
        if (b[0] === "li" && !enLista) { html += "<ul>"; enLista = true; }
        if (b[0] === "ol" && !enPasos) { html += "<ol>"; enPasos = true; }
        // (22/11, de Imagomakk) Pasos numerados, el lugar de la clave de "Sin anuncios" y preguntas desplegables.
        if (b[0] === "ol") { html += "<li>" + esc(b[1]) + "</li>"; return; }
        if (b[0] === "widget") { html += '<div class="sa-caja" id="sa-caja"></div>'; return; }
        if (b[0] === "q") { html += "<details><summary>" + esc(b[1]) + "</summary><p>" + esc(b[2]).replace(/support@thormakk\.dev/g, '<a href="mailto:support@thormakk.dev">support@thormakk.dev</a>') + "</p></details>"; return; }
        var t = esc(b[1]).replace(/(https?:\/\/[^\s]+?)([.,]?)(\s|$)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>$2$3').replace(/Licencias de los programas de otros/, '<a href="/vendor/LEEME-licencias.txt" target="_blank" rel="noopener">$&</a>').replace(/support@thormakk\.dev/g, '<a href="mailto:support@thormakk.dev">support@thormakk.dev</a>');
        html += "<" + b[0] + ">" + t + "</" + b[0] + ">";
        if (b[0] === "h1") document.title = b[1] + " — Foliomakk";
      });
      if (enLista) html += "</ul>";
      if (enPasos) html += "</ol>";
    }
    // (20/11, como Imagomakk) Mismos anuncios que en las herramientas: 300 × 250 en la columna derecha, que acompaña al
    // bajar, y 728 × 90 al final del texto. Debajo de 780 px la columna no va (quedaría pegada al de abajo).
    v.innerHTML = '<div class="envoltura texto-cuerpo"><div class="texto-legal">' + html + // (28/11) sin "← Inicio": está en la barra de arriba
      '<aside class="anuncio anuncio-franja-herr" aria-label="Publicidad"><div><b data-medida="728 × 90"></b><small data-anuncio-carga></small></div></aside></div>' +
      '<aside class="texto-lado" aria-label="Publicidad"><div class="anuncio anuncio-herr"><div><b data-medida="300 × 250"></b><small data-anuncio-carga></small></div></div></aside></div>';
    activarForm(v);
    if ($("#sa-caja", v)) pintarSinAnuncios();
  }
  /* ---------- Foliomakk sin anuncios (22/11, de Imagomakk; textos/51) ----------
     La clave la genera Polar (una por compra, 3 activaciones). El navegador guarda clave, activación y vencimiento.
     Al abrir Foliomakk, una vez por visita, se confirma con Polar (vía _worker.js) que la activación sigue vigente;
     mientras tanto no se cargan anuncios. Sin respuesta (sin conexión), queda como estaba. */
  var SA = "foliomakk-sin-anuncios", SA_VISTA = "foliomakk-sin-anuncios-confirmada";
  function claveGuardada() { try { return JSON.parse(localStorage.getItem(SA) || "null"); } catch (e) { return null; } }
  function guardarClave(c) {
    try { if (c) localStorage.setItem(SA, JSON.stringify(c)); else { localStorage.removeItem(SA); sessionStorage.removeItem(SA_VISTA); } } catch (e) {}
    document.documentElement.classList.toggle("sin-anuncios", !!c);
    document.documentElement.dataset.anuncio = c ? "ninguno" : "columna";
  }
  function fechaLarga(iso) { return new Date(iso).toLocaleDateString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", { day: "numeric", month: "long", year: "numeric" }); }
  function nombreNavegador() {
    var u = navigator.userAgent, n = /Edg\//.test(u) ? "Edge" : /OPR\/|Opera/.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "Navegador";
    var s = /Windows/.test(u) ? "Windows" : /iPhone|iPad/.test(u) ? "iPhone o iPad" : /Mac OS X|Macintosh/.test(u) ? "Mac" : /Android/.test(u) ? "Android" : /Linux/.test(u) ? "Linux" : "otro sistema";
    return n + " en " + s;
  }
  // (Nombre propio: "pedirClave" ya es el que pide la contraseña de un PDF.)
  function claveSinAnuncios(ruta, datos) {
    return fetch("/api/clave/" + ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._http = r.status; return d; }); });
  }
  function confirmarClave() {
    var c = claveGuardada(); if (!c || VISTA) return;
    try { if (sessionStorage.getItem(SA_VISTA)) return; } catch (e) {}
    if (c.vence && new Date(c.vence) <= new Date()) { guardarClave(null); return; }
    claveSinAnuncios("validar", { clave: c.clave, activacion: c.activacion }).then(function (d) {
      if (d.vigente) { try { sessionStorage.setItem(SA_VISTA, "1"); } catch (e) {} if (d.vence && d.vence !== c.vence) { c.vence = d.vence; guardarClave(c); } }
      else if (d.vigente === false) { guardarClave(null); if ($("#sa-caja")) pintarSinAnuncios(); }
    }, function () {});
  }
  function pintarSinAnuncios(mensaje, lista) {
    var caja = $("#sa-caja"); if (!caja) return;
    var c = claveGuardada(), h = "";
    if (c) {
      h = '<p class="sa-estado">' + esc(mensaje && mensaje.ok ? mensaje.ok : "Foliomakk no mostrará anuncios en este navegador hasta el " + fechaLarga(c.vence) + ".") + "</p>" +
        '<button type="button" class="boton-borde" id="sa-liberar-propio">Liberar este navegador</button>';
    } else {
      h = '<a class="boton-principal sa-comprar" id="sa-comprar" href="#" target="_blank" rel="noopener">Comprar</a>' +
        '<form class="sa-form" id="sa-form" onsubmit="return false"><label>Tu clave<input type="text" id="sa-clave" autocomplete="off" spellcheck="false"></label>' +
        '<button type="submit" class="boton-borde" id="sa-activar">Activar</button></form>' +
        (mensaje && mensaje.error ? '<p class="sa-error" role="alert">' + esc(mensaje.error) + "</p>" : "") +
        (lista ? '<ul class="sa-lista">' + lista.map(function (a) {
          return '<li><span>' + esc(a.etiqueta) + " · activada el " + esc(fechaLarga(a.fecha)) + '</span><button type="button" class="quitar" data-liberar="' + esc(a.id) + '">Liberar</button></li>';
        }).join("") + "</ul>" : "");
    }
    caja.innerHTML = h;
    var comprar = $("#sa-comprar", caja);
    if (comprar) config().then(function (cf) { if (cf.comprar) comprar.href = cf.comprar; else comprar.removeAttribute("href"); });
    var lp = $("#sa-liberar-propio", caja);
    if (lp) lp.addEventListener("click", function () {
      lp.disabled = true;
      claveSinAnuncios("liberar", { clave: c.clave, activacion: c.activacion }).then(function (d) {
        if (d.ok) { guardarClave(null); pintarSinAnuncios(); } else { lp.disabled = false; }
      }, function () { lp.disabled = false; pintarSinAnuncios({ error: "No se pudo conectar. Probá de nuevo en un rato." }); });
    });
    var f = $("#sa-form", caja);
    if (f) f.addEventListener("submit", function () { activarClave($("#sa-clave", caja).value.trim()); });
    $$("[data-liberar]", caja).forEach(function (b) {
      b.addEventListener("click", function () {
        var clave = caja.dataset.clave; b.disabled = true;
        claveSinAnuncios("liberar", { clave: clave, activacion: b.dataset.liberar }).then(function (d) {
          if (d.ok) activarClave(clave); else { b.disabled = false; pintarSinAnuncios({ error: "No se pudo conectar. Probá de nuevo en un rato." }); }
        }, function () { b.disabled = false; pintarSinAnuncios({ error: "No se pudo conectar. Probá de nuevo en un rato." }); });
      });
    });
  }
  function activarClave(clave) {
    var caja = $("#sa-caja"); if (!clave || !caja) return;
    var b = $("#sa-activar", caja); if (b) { b.disabled = true; b.textContent = "Activando…"; }
    claveSinAnuncios("activar", { clave: clave, etiqueta: nombreNavegador() }).then(function (d) {
      if (d.estado === "activa") {
        guardarClave({ clave: clave, activacion: d.activacion, vence: d.vence });
        try { sessionStorage.setItem(SA_VISTA, "1"); } catch (e) {}
        pintarSinAnuncios({ ok: "Listo. Foliomakk no mostrará anuncios en este navegador hasta el " + fechaLarga(d.vence) + "." });
        return;
      }
      var m = d.estado === "invalida" ? "Esa clave no es válida. Revisá que esté completa, tal como llegó en el correo de Polar."
        : d.estado === "vencida" ? (d.vence ? "Esa clave venció el " + fechaLarga(d.vence) + "." : "Esa clave ya no está activa.")
        : d.estado === "inactiva" ? "Esa clave ya no está activa."
        : d.estado === "sin-lugar" ? "Esta clave ya está activa en 3 navegadores. Para activarla acá, liberá uno:"
        : "No se pudo conectar. Probá de nuevo en un rato.";
      caja.dataset.clave = clave;
      pintarSinAnuncios({ error: m }, d.estado === "sin-lugar" ? d.activaciones : null);
      var i = $("#sa-clave", caja); if (i) i.value = clave;
    }, function () {
      pintarSinAnuncios({ error: "No se pudo conectar. Probá de nuevo en un rato." });
      var i = $("#sa-clave", caja); if (i) i.value = clave;
    });
  }


  function arrancar() { mostrar(); primeraCarga = false; recibirEntrega(); confirmarClave(); }
  var hayEntrega = false; try { hayEntrega = !!sessionStorage.getItem(CLAVE_PASE); } catch (e) {}
  var r0 = leerRuta();
  // Una herramienta o Secuencias no se pueden mostrar sin su código: se pide ya, con prioridad. La portada y las
  // páginas de texto se muestran enseguida y el resto baja en segundo plano.
  if (r0.tipo === "herramienta" || r0.tipo === "secuencias" || hayEntrega) cargarTodo(true).then(arrancar, arrancar);
  else { arrancar(); cargarEnFondo(); }
})();

/* (02/12, Marcelo: «nada de listas desplegables estilo 1985») Cada <select> de la web y de la app se muestra como las
   listas de opciones de las herramientas: un cuadro con el valor y la lista que sale del mismo cuadro, entera, con el
   mismo movimiento suave. El <select> original queda escondido adentro: el código lo sigue leyendo y recibe "change". */
(function () {
  "use strict";
  var NATIVO = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  var NATIVO_I = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
  var abierto = null;
  var quieto = function () { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function cerrar(w, enfocar) {
    if (!w || !w._abierto) return;
    w._abierto = false; if (abierto === w) abierto = null;
    var l = w._lista, b = w._boton; b.setAttribute("aria-expanded", "false"); w.classList.remove("sel-abierto"); if (window.FMSoltarEmpuje) FMSoltarEmpuje();
    if (quieto()) { l.hidden = true; } else {
      l.classList.add("saliendo");
      var fin = function () { if (!w._abierto) l.hidden = true; l.classList.remove("saliendo"); };
      setTimeout(fin, 470);
    }
    if (enfocar) b.focus();
  }
  function pintar(w) {
    var s = w._sel, o = s.options[NATIVO_I.get.call(s)];
    w._texto.textContent = o ? o.textContent : "";
    w._boton.disabled = s.disabled; w.classList.toggle("sel-apagado", s.disabled);
  }
  function abrir(w) {
    if (abierto && abierto !== w) cerrar(abierto);
    var s = w._sel, l = w._lista, idx = NATIVO_I.get.call(s);
    l.innerHTML = "";
    Array.prototype.forEach.call(s.options, function (o, k) {
      if (o.hidden) return;
      var li = document.createElement("li"); li.setAttribute("role", "option"); li.tabIndex = -1;
      li.textContent = o.textContent || " "; li.dataset.k = k;
      li.setAttribute("aria-selected", k === idx ? "true" : "false");
      if (o.disabled) li.setAttribute("aria-disabled", "true");
      l.appendChild(li);
    });
    if (!w.classList.contains("sel-ubicado") && window.FMOrientarLista) FMOrientarLista(w, w._boton, l);
    w._abierto = true; abierto = w; w.classList.add("sel-abierto"); w._boton.setAttribute("aria-expanded", "true");
    l.hidden = false;
    if (!quieto()) { l.classList.add("entrando"); void l.offsetHeight; requestAnimationFrame(function () { l.classList.remove("entrando"); }); }
    var act = l.querySelector('[aria-selected="true"]') || l.firstChild; if (act) act.focus({ preventScroll: true });
  }
  function elegir(w, k) {
    var s = w._sel; if (s.options[k] && s.options[k].disabled) return;
    var antes = NATIVO_I.get.call(s);
    NATIVO_I.set.call(s, k); pintar(w); cerrar(w, true);
    if (antes !== k) { s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function mejorar(s) {
    if (s._mejorado || s.multiple || s.size > 1 || !s.parentNode || s.closest("[data-sel-nativo]")) return;
    s._mejorado = true;
    var w = document.createElement("span"); w.className = "sel-mod";
    // Si el <select> estaba ubicado a mano (un campo sobre la hoja), el cuadro toma ese lugar.
    if (getComputedStyle(s).position === "absolute") { w.style.cssText = s.style.cssText; w.classList.add("sel-ubicado"); }
    var ancho = s.getBoundingClientRect().width; if (ancho && !w.classList.contains("sel-ubicado")) w.style.minWidth = Math.round(ancho) + "px";
    w.innerHTML = '<button type="button" class="sel-boton" aria-haspopup="listbox" aria-expanded="false"><span class="sel-texto"></span>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><ul class="sel-lista desp-lista" role="listbox" hidden></ul>';
    s.parentNode.insertBefore(w, s); w.appendChild(s); s.classList.add("sel-escondido"); s.tabIndex = -1; s.setAttribute("aria-hidden", "true");
    // Si el código saca el <select> (la página vuelve a armar sus campos), el cuadro se va con él.
    new MutationObserver(function () { if (!w.contains(s)) { if (abierto === w) abierto = null; w.remove(); } }).observe(w, { childList: true });
    w._sel = s; w._boton = w.firstChild; w._texto = w.firstChild.firstChild; w._lista = w.querySelector(".sel-lista");
    var et = s.getAttribute("aria-label") || (s.closest("label") && s.closest("label").textContent.trim()); if (et) w._boton.setAttribute("aria-label", et);
    // Si el código cambia el valor o la lista, el cuadro lo muestra.
    Object.defineProperty(s, "value", { configurable: true, get: function () { return NATIVO.get.call(s); }, set: function (v) { NATIVO.set.call(s, v); pintar(w); } });
    Object.defineProperty(s, "selectedIndex", { configurable: true, get: function () { return NATIVO_I.get.call(s); }, set: function (v) { NATIVO_I.set.call(s, v); pintar(w); } });
    new MutationObserver(function () { pintar(w); }).observe(s, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "selected"] });
    s.addEventListener("change", function () { pintar(w); });
    // Lo que se toca en la lista no llega a la página (en Rellenar formulario, tocar la hoja agrega o mueve cosas).
    w.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    w._boton.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (w._abierto) cerrar(w); else abrir(w); });
    w._boton.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!w._abierto) abrir(w); }
    });
    w._lista.addEventListener("click", function (e) { var li = e.target.closest("li"); e.preventDefault(); /* dentro de un <label> el clic volvería a abrirla */ if (li) { e.stopPropagation(); elegir(w, +li.dataset.k); } });
    w._lista.addEventListener("keydown", function (e) {
      var lis = Array.prototype.slice.call(w._lista.children), i = lis.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); var n = lis[Math.max(0, Math.min(lis.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]; if (n) n.focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (lis[i]) elegir(w, +lis[i].dataset.k); }
      else if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); cerrar(w, e.key === "Escape"); }
    });
    pintar(w);
  }
  function revisar(raiz) {
    if (raiz.tagName === "SELECT") mejorar(raiz);
    else if (raiz.querySelectorAll) Array.prototype.forEach.call(raiz.querySelectorAll("select"), mejorar);
  }
  document.addEventListener("click", function (e) { if (abierto && !abierto.contains(e.target)) cerrar(abierto); });
  var arrancar = function () {
    revisar(document.body);
    new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) revisar(n); }); }); })
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) arrancar(); else document.addEventListener("DOMContentLoaded", arrancar);
})();

/* (08/12/2026, revisión de AdSense; Marcelo aprobó) El cuadro de espera nunca tapa un anuncio: mientras está abierto,
   el oscurecido deja a la vista cada anuncio (un hueco con su forma) y el cuadro va al espacio libre más cercano al
   centro, a 56 px de cualquier anuncio (si no entra, a 16). Se recalcula en cada cuadro de animación porque el anuncio
   de la columna se mueve al desplazar la página. Igual en Foliomakk, Imagomakk y Auremakk. */
(function () {
  var SEP = 56, BORDE = 12, andando = false;
  function visibles() {
    var out = [], vh = innerHeight;
    document.querySelectorAll(".anuncio").forEach(function (a) {
      if (a.closest(".procesando")) return;
      var r = a.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < vh && getComputedStyle(a).visibility !== "hidden") out.push(r);
    });
    return out;
  }
  function centroLibre(ads, x0, x1, alto, sep) {
    var vh = innerHeight, tramos = [[BORDE, vh - BORDE]];
    ads.forEach(function (r) {
      if (r.right + sep <= x0 || r.left - sep >= x1) return;
      var a = r.top - sep, b = r.bottom + sep, n = [];
      tramos.forEach(function (t) {
        if (b <= t[0] || a >= t[1]) n.push(t);
        else { if (a > t[0]) n.push([t[0], a]); if (b < t[1]) n.push([b, t[1]]); }
      });
      tramos = n;
    });
    var medio = vh / 2, mejor = null, dist = 1e9;
    tramos.forEach(function (t) {
      if (t[1] - t[0] < alto) return;
      var c = Math.min(Math.max(medio, t[0] + alto / 2), t[1] - alto / 2), d = Math.abs(c - medio);
      if (d < dist) { dist = d; mejor = c; }
    });
    return mejor;
  }
  function ajustar(capa) {
    var ads = visibles(), vw = innerWidth, vh = innerHeight;
    if (ads.length) {
      var d = "M0 0H" + vw + "V" + vh + "H0Z";
      ads.forEach(function (r) { d += "M" + r.left + " " + r.top + "H" + r.right + "V" + r.bottom + "H" + r.left + "Z"; });
      capa.style.clipPath = "path(evenodd,'" + d + "')";
    } else capa.style.clipPath = "";
    var caja = capa.firstElementChild;
    if (!caja) return;
    var c = null;
    if (ads.length) {
      var alto = caja.offsetHeight, x0 = (vw - caja.offsetWidth) / 2, x1 = vw - x0;
      c = centroLibre(ads, x0, x1, alto, SEP);
      if (c === null) c = centroLibre(ads, x0, x1, alto, 16);
    }
    caja.style.translate = c === null ? "" : "0 " + Math.round(c - vh / 2) + "px";
  }
  function vuelta() {
    var capas = document.querySelectorAll(".procesando");
    if (!capas.length) { andando = false; return; }
    capas.forEach(ajustar);
    requestAnimationFrame(vuelta);
  }
  function mirar() {
    new MutationObserver(function () {
      if (!andando && document.querySelector(".procesando")) { andando = true; requestAnimationFrame(vuelta); }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) mirar(); else document.addEventListener("DOMContentLoaded", mirar);
})();
