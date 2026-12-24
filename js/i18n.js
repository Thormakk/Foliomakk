/* Foliomakk — idiomas (24/11, igual que Imagomakk). Las páginas se escriben en español y se traducen al mostrarlas: cada texto que aparece
   en pantalla (y los atributos que lee la gente: placeholder, title, aria-label, alt) se busca en el diccionario del
   idioma (js/i18n/<idioma>.js, generado por generador/i18n.py). La lógica de las herramientas sigue trabajando con el
   texto en español: el original queda en data-es y se lee con FM_ES(elemento).
   Los textos con números o nombres de archivo usan moldes: "Se guardan hasta {0} resultados." */
(function () {
  // (29/11) Los idiomas publicados los decide generador/i18n.py (idiomas-listos.json) y los deja en rutas.js, que carga antes.
  var IDIOMAS = window.FM_LISTOS || ["en", "es"];
  var RAIZ = window.FM_RAIZ || "en";   // (24/11, Marcelo) inglés en la dirección principal   // idioma de las direcciones sin prefijo
  // (30/11, como Imagomakk) En la app de escritorio el idioma lo elige la app (index.html pone FM_RAIZ: el guardado o el de
  // Windows) y no hay prefijos en la dirección; se puede cambiar sin recargar con FM_CAMBIAR.
  var APP = !!window.FOLIOMAKK_ESCRITORIO;
  if (APP) { IDIOMAS = ["cs", "de", "en", "es", "fr", "hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "ru", "sk", "sv", "tr", "uk", "zh"]; RAIZ = window.FM_RAIZ || "es"; }
  if (!APP && (window.FOLIOMAKK_FUENTES || !/^https?:$/.test(location.protocol))) { window.FM_LANG = "es"; window.FM_PRE = ""; window.TR = function (s) { return s; }; window.FM_NOMBRE = function (n) { return n; }; window.FM_ES = function (el) { return el ? el.textContent : ""; }; return; }
  var m = location.pathname.match(/^\/([a-z]{2})(\/|$)/);
  var L = !APP && m && IDIOMAS.indexOf(m[1]) >= 0 && m[1] !== RAIZ ? m[1] : RAIZ;
  var PRE = L === RAIZ ? "" : "/" + L;
  window.FM_IDIOMAS = IDIOMAS; window.FM_RAIZ = RAIZ; window.FM_LANG = L; window.FM_PRE = PRE;
  // Cada idioma tiene sus direcciones ("/es/quitar-fondo/" = "/remove-background/"). La lógica usa la española:
  // FM_RUTA() devuelve la ruta en español sin prefijo; FM_URL("/quitar-fondo/") da la del idioma actual.
  var RUTAS = window.FM_RUTAS || {};
  function aEs(l, slug) { var m = RUTAS[l] || {}; for (var k in m) if (m[k] === slug) return k; return slug; }
  function urlDe(l, ruta) {
    var mm = ruta.match(/^\/([a-z0-9-]*)\/?(.*)$/), slug = mm ? mm[1] : "", resto = mm ? mm[2] : "";
    var loc = slug && RUTAS[l] && RUTAS[l][slug] != null ? RUTAS[l][slug] : slug;
    return (l === RAIZ ? "" : "/" + l) + "/" + (loc ? loc + "/" : "") + resto;
  }
  window.FM_RUTA = function () {
    var p = PRE && location.pathname.indexOf(PRE + "/") === 0 ? location.pathname.slice(PRE.length) : location.pathname;
    var mm = p.match(/^\/([^/]*)\/?(.*)$/); if (!mm || !mm[1]) return p;
    return "/" + aEs(L, decodeURIComponent(mm[1])) + "/" + mm[2];
  };
  window.FM_URL = function (ruta) { return urlDe(L, ruta); };
  window.FM_URL_DE = urlDe;

  var D = window.FM_DIC || {}, MOLDES = [];
  function armarMoldes() { MOLDES = []; Object.keys(D).forEach(function (k) {
    if (k.indexOf("{0}") < 0) return;
    var partes = k.split(/\{(\d)\}/), re = "^";
    for (var i = 0; i < partes.length; i++) re += i % 2 ? "(.*?)" : partes[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");   // (24/11) cualquier cosa: los nombres de herramientas y pasos también se traducen (TR de cada parte)
    MOLDES.push({ re: new RegExp(re + "$"), orden: k.match(/\{\d\}/g).map(function (x) { return +x[1]; }), t: D[k], largo: k.replace(/\{\d\}/g, "").length });
  });
  MOLDES.sort(function (a, b) { return b.largo - a.largo; }); }   // primero los más específicos
  armarMoldes();
  function TR(s) {
    if (L === "es" || !s) return s;
    if (Object.prototype.hasOwnProperty.call(D, s)) return D[s];
    for (var i = 0; i < MOLDES.length; i++) {
      var r = s.match(MOLDES[i].re); if (!r) continue;
      var t = MOLDES[i].t, sirve = true;
      // (24/11) Cada parte: un número o un nombre de archivo queda igual; un texto tiene que tener su traducción, o el
      // molde no sirve para esta frase (evita frases mezcladas mitad en cada idioma).
      MOLDES[i].orden.forEach(function (n, j) {
        var v = r[j + 1], tv = v;
        if (/[A-Za-zÁÉÍÓÚáéíóúñ]{2}/.test(v) && !/\.[A-Za-z0-9]{2,5}$/.test(v) && !/^[\d\s.,:%()×\/-]*[A-Za-z]{0,2}[\d\s.,:%()×\/-]*$/.test(v)) { tv = v === s ? v : TR(v); if (tv === v && !Object.prototype.hasOwnProperty.call(D, v)) sirve = false; }
        t = t.split("{" + n + "}").join(tv);
      });
      if (sirve) return t;
    }
    // (30/11) El valor de un desplegable de varias opciones es la lista de las elegidas, unidas con ", "
    // ("Correos, Teléfonos, Tarjetas"): se traduce cada una, y solo si todas tienen traducción.
    if (s.indexOf(", ") > 0) {
      var ps = s.split(", "), ts = ps.map(function (x) { return Object.prototype.hasOwnProperty.call(D, x) ? D[x] : null; });
      if (ts.every(function (x) { return x; })) return ts.join(L === "ja" || L === "zh" ? "、" : ", ");
    }
    return s;
  }
  window.TR = TR;
  // (30/11, Marcelo: "traducir todo") Los nombres de los archivos que se descargan llevan palabras en español al final
  // ("informe-unido.pdf", "plano-pagina-3-imagen-1.jpg"). Se traducen de derecha a izquierda las palabras conocidas
  // ("archivo:<palabra>" en el diccionario), los números y "pdf"; en la primera que no se conoce se para: lo de antes es
  // el nombre que puso el usuario y no se toca.
  window.FM_NOMBRE = function (n) {
    if (L === "es" || !n) return n;
    var m = String(n).match(/^(.*?)((?: \(\d+\))?(?:\.[A-Za-z0-9]{1,5})?)$/), t = m[1].split("-"), fin = t.length, out = [], piso = 0;
    // Un nombre que escribió el usuario (FM_NOMBRE_PROPIO) no se traduce: solo lo que la herramienta le agrega después.
    (window.FM_PROPIOS || []).forEach(function (p) { if (m[1] === p || m[1].indexOf(p + "-") === 0) piso = Math.max(piso, p.split("-").length); });
    while (fin > piso) {
      var tomado = 0;
      for (var largo = Math.min(3, fin); largo >= 1 && !tomado; largo--) {
        var fr = t.slice(fin - largo, fin).join("-");
        if (Object.prototype.hasOwnProperty.call(D, "archivo:" + fr)) { out.unshift(D["archivo:" + fr]); tomado = largo; }
      }
      if (!tomado && fin > 1 && (/^\d+$/.test(t[fin - 1]) || t[fin - 1] === "pdf" || (t[fin - 1] === "" && fin === t.length))) { out.unshift(t[fin - 1]); tomado = 1; }
      if (!tomado) break;
      fin -= tomado;
    }
    return t.slice(0, fin).concat(out).join("-") + m[2];
  };
  window.FM_NOMBRE_PROPIO = function (p) { p = String(p || "").replace(/\.[A-Za-z0-9]{1,5}$/, ""); if (p) (window.FM_PROPIOS = window.FM_PROPIOS || []).push(p); return p; };
  // El original en español de un elemento traducido. Si el código acaba de escribirle otro texto (y todavía no pasó
  // el traductor), vale ese texto nuevo: data-es solo sirve mientras se ve lo que tradujimos.
  window.FM_ES = function (el) {
    if (!el) return "";
    return el.dataset && el.dataset.es != null && (el.__trVisto === el.textContent || el.dataset.esFijo != null) ? el.dataset.es : el.textContent;
  };

  // Grabación de textos (solo para generar el diccionario: ?grabar=1). Junta todo lo que se muestra.
  var GRABAR = /[?&]grabar=1/.test(location.search) || window.FM_GRABAR;
  // En español se anota todo; en otro idioma, solo lo que quedó sin traducir (para encontrar lo que falta).
  function anotar(s) { if (GRABAR && s && /[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(s) && (L === "es" || TR(s) === s)) (window.__textos = window.__textos || {})[s] = 1; }

  var NO = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, SVG: 1, CANVAS: 1 };
  var ATR = ["placeholder", "title", "aria-label", "alt"];
  function enlace(a) {
    var h = a.getAttribute("href");
    if (a.__enl === h || !h || h.charAt(0) !== "/" || h.charAt(1) === "/" || /^\/(js|css|img|fuentes|vendor|admin|api)\//.test(h) || a.hasAttribute("hreflang")) return;
    if (/^\/[a-z]{2}(\/|$)/.test(h) && IDIOMAS.indexOf(h.slice(1, 3)) >= 0) return;
    var mm = h.match(/^\/([a-z0-9-]*)\/?(#.*)?$/);
    if (!mm || (mm[1] && !(RUTAS.es && mm[1] in RUTAS.es))) return;   // ya es del idioma o no es una página
    var nuevo = urlDe(L, "/" + (mm[1] ? mm[1] + "/" : "")) + (mm[2] || "");
    a.__enl = nuevo; if (nuevo !== h) a.setAttribute("href", nuevo);
  }
  function traducirTexto(n) {
    var p = n.parentNode; if (!p || NO[p.nodeName] || (p.closest && p.closest("[data-no-traducir], svg, textarea, .texto-caja"))) return;
    var raw = n.nodeValue, s = raw.trim(); if (!s) return;
    anotar(s);
    if (L === "es") return;
    if (n.__tr === raw) return;   // ya traducido por nosotros
    if (p.childNodes.length === 1 && p.dataset) p.dataset.es = s;
    var t = TR(s);
    if (t === s) { p.__trVisto = p.textContent; return; }
    var nuevo = raw.replace(s, t); n.__orig = raw; n.__tr = nuevo; n.nodeValue = nuevo; p.__trVisto = p.textContent;
  }
  function traducirEl(el) {
    if (el.nodeType !== 1 || NO[el.nodeName]) return;
    if (el.closest && el.closest("[data-no-traducir]")) return;
    for (var i = 0; i < ATR.length; i++) {
      var v = el.getAttribute(ATR[i]); if (!v) continue;
      anotar(v);
      if (L !== "es" && el["__a" + i] !== v) { var t = TR(v); if (t !== v) { el["__o" + i] = v; el["__a" + i] = t; el.setAttribute(ATR[i], t); } }
    }
    if (el.nodeName === "INPUT" && /^(button|submit)$/.test(el.type) && el.value) { anotar(el.value); if (L !== "es") el.value = TR(el.value); }
    if (el.nodeName === "A") enlace(el);
  }
  function recorrer(raiz) {
    if (raiz.nodeType === 3) { traducirTexto(raiz); return; }
    if (raiz.nodeType !== 1 || NO[raiz.nodeName]) return;
    traducirEl(raiz);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (x) { return x.nodeType === 1 && NO[x.nodeName] ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    var x; while ((x = w.nextNode())) { if (x.nodeType === 3) traducirTexto(x); else traducirEl(x); }
  }

  /* ---------- Selector de idioma (cabecera) ---------- */
  var NOMBRES = { cs: "Čeština", de: "Deutsch", en: "English", es: "Español", fr: "Français", hi: "हिन्दी", id: "Bahasa Indonesia",
    it: "Italiano", ja: "日本語", ko: "한국어", nl: "Nederlands", pl: "Polski", pt: "Português", ru: "Русский", sk: "Slovenčina",
    sv: "Svenska", tr: "Türkçe", uk: "Українська", zh: "中文" };
  function selector() {
    var b = document.getElementById("boton-idioma"), lista = document.getElementById("lista-idiomas"), caja = document.getElementById("idioma-sel");
    if (!b || !lista) return;
    var ruta = window.FM_RUTA();
    b.innerHTML = '<img class="bandera" src="/img/banderas/' + L + '.svg" alt="" width="18" height="18"><span class="idioma-cod">' + L.toUpperCase() + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    b.setAttribute("aria-label", NOMBRES[L]);
    // (29/11, como Imagomakk) Por el nombre que se ve: alfabeto latino de la A a la Z, después cirílico y las demás escrituras.
    var ORDEN = ["id", "cs", "de", "en", "es", "fr", "it", "nl", "pl", "pt", "sk", "sv", "tr", "ru", "uk", "hi", "zh", "ja", "ko"];
    lista.innerHTML = ORDEN.filter(function (l) { return IDIOMAS.indexOf(l) >= 0; }).map(function (l) {
      var href = urlDe(l, ruta);
      return '<a href="' + href + '" hreflang="' + l + '" lang="' + l + '"' + (l === L ? ' aria-current="true" class="actual"' : "") +
        '><img class="bandera" src="/img/banderas/' + l + '.svg" alt="" width="18" height="18"><span>' + NOMBRES[l] + "</span></a>";
    }).join("");
    lista.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { try { localStorage.setItem("foliomakk-idioma", a.getAttribute("hreflang")); } catch (e) {} }); });
    var abrir = function (si) {
      b.setAttribute("aria-expanded", String(si));
      if (si) { lista.hidden = false; requestAnimationFrame(function () { caja.classList.add("abierto"); }); }
      else { caja.classList.remove("abierto"); setTimeout(function () { if (!caja.classList.contains("abierto")) lista.hidden = true; }, 460); }
    };
    b.addEventListener("click", function (e) { e.stopPropagation(); abrir(!caja.classList.contains("abierto")); });
    document.addEventListener("click", function (e) { if (!caja.contains(e.target) && caja.classList.contains("abierto")) abrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && caja.classList.contains("abierto")) { abrir(false); b.focus(); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", selector); else selector();
  window.FM_TRADUCIR = recorrer;
  /* (30/11, como Imagomakk) Cambiar de idioma sin recargar (app de escritorio): se devuelve cada texto que tradujimos a su
     original en español, se cambia el diccionario y se vuelve a traducir todo. Lo que el código escribió ya traducido
     (FMT) lo actualiza quien lo escribió, escuchando el evento "fm-idioma". */
  window.FM_CAMBIAR = function (l, dic) {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), x;
    while ((x = w.nextNode())) {
      if (x.nodeType === 3) { if (x.__tr != null && x.__tr === x.nodeValue && x.__orig != null) { x.nodeValue = x.__orig; x.__restaurado = true; } x.__tr = null; x.__orig = null; continue; }
      for (var i = 0; i < ATR.length; i++) {
        if (x["__o" + i] != null && x.getAttribute(ATR[i]) === x["__a" + i]) x.setAttribute(ATR[i], x["__o" + i]);
        x["__o" + i] = x["__a" + i] = null;
      }
    }
    var old = L; L = l; D = dic || {}; armarMoldes();
    window.FM_LANG = l; window.FM_DIC = D; document.documentElement.lang = l;
    try { window.dispatchEvent(new CustomEvent("fm-idioma", { detail: { antes: old, ahora: l } })); } catch (e) {}
    recorrer(document.body);
  };
  if (L === "es" && !GRABAR && !Object.keys(RUTAS).length && !APP) return;
  var obs = new MutationObserver(function (lista) {
    lista.forEach(function (mu) {
      if (mu.type === "characterData") traducirTexto(mu.target);
      else if (mu.type === "attributes") traducirEl(mu.target);
      else mu.addedNodes.forEach(recorrer);
    });
  });
  function empezar() {
    recorrer(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR.concat(["href"]) });
  }
  if (document.body) empezar(); else document.addEventListener("DOMContentLoaded", empezar);
  // El título de la pestaña y la descripción también.
  // (24/11) app.js cambia el título al mostrar cada página: se traduce cada vez que cambia.
  if (L !== "es") {
    var titulo = function () { var t = document.title.split(" — ").map(TR).join(" — "); if (t !== document.title) document.title = t; };
    var vigilarTitulo = function () { titulo(); var el = document.querySelector("title"); if (el) new MutationObserver(titulo).observe(el, { childList: true, characterData: true, subtree: true }); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vigilarTitulo); else vigilarTitulo();
  }
})();
