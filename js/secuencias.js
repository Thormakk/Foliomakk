/* Secuencias: varias herramientas, una detrás de otra, sobre los mismos archivos (texto y reglas aprobados, textos/46).
   Cada paso usa la herramienta de verdad: se abre su página con los archivos que dejó el paso anterior, se ponen las
   opciones guardadas y se procesa; el resultado pasa al paso siguiente sin descargarse. Solo el final queda como resultado. */
(function () {
  "use strict";
  var C = window.FOLIOMAKK, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function nombre(s) { return C.herramientas[s] ? C.herramientas[s].nombre : s; }
  // (30/11) Las frases con partes se traducen por molde (ver FM_F en app.js): pegadas, el traductor no las reconoce.
  function F(m, p) { return window.FM_F ? FM_F(m, p) : m.replace(/\{(\d)\}/g, function (x, n) { return p[+n]; }); }
  function txt(s) { return { toString: function () { return s; } }; } // una parte que va tal cual (un nombre escrito por la persona)

  // Reglas 1 a 4: dónde puede ir cada herramienta.
  var INICIO = ["unir-a-pdf", "intercalar-paginas", "documento-de-identidad-en-una-hoja", "reparar-pdf", "convertir-a-pdf", "jpg-a-pdf", "imagen-a-pdf", "word-a-pdf", "excel-a-pdf", "powerpoint-a-pdf"];
  var MEDIO = ["ordenar-paginas", "borrar-paginas", "extraer-paginas", "rotar", "ajustar-a-la-hoja", "recortar", "enderezar-escaneos", "reconocer-texto-ocr", "tachar-datos", "radiografia",
    "aplanar-y-limpiar", "numerar-paginas", "marca-de-agua", "colores", "marcadores-e-indice", "adjuntos", "quitar-contrasena", "comprimir-a-pdf", "editar-pdf", "firmar", "rellenar-formulario", "crear-formularios"];
  var FINAL = ["poner-contrasena", "pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "pdf-a-texto", "preparar-para-la-ia", "dividir-en-pdf"];
  var A_MANO = ["editar-pdf", "firmar", "rellenar-formulario", "crear-formularios"];
  // (01/12, regla común con Imagomakk) Las del principio, salvo Reparar, trabajan con todos los archivos juntos (Unir,
  // Intercalar, Documento de identidad, Convertir…). Las demás van de a un archivo: el que no sale de un paso queda afuera.
  var JUNTAN = INICIO.filter(function (s) { return s !== "reparar-pdf"; });
  // Regla 5: órdenes que se avisan (no se impiden).
  var ORDEN = [["enderezar-escaneos", "reconocer-texto-ocr"], ["reconocer-texto-ocr", "tachar-datos"], ["ordenar-paginas", "numerar-paginas"], ["borrar-paginas", "numerar-paginas"], ["aplanar-y-limpiar", "comprimir-a-pdf"]];
  var LISTAS = [
    ["Escaneo prolijo", ["enderezar-escaneos", "reconocer-texto-ocr", "comprimir-a-pdf"]],
    ["Fotos a un PDF liviano", ["convertir-a-pdf", "comprimir-a-pdf"]],
    ["Unir y achicar", ["unir-a-pdf", "comprimir-a-pdf"]],
    ["Enviar sin datos de más", ["tachar-datos", "radiografia", "comprimir-a-pdf"]]
  ];
  /* OPCIONES INICIALES — generado por generador/opciones_iniciales.py. No editar a mano.
     Con qué opciones arranca cada herramienta (lo que se ve en su página sin tocar nada), para mostrarlas en cada paso
     que todavía no se configuró. Volver a generarlo cuando cambien las opciones de una herramienta. */
  var OPC_INI = {
    "unir-a-pdf": [["Marcadores", "Conservar los que traen"]],
    "intercalar-paginas": [],
    "documento-de-identidad-en-una-hoja": [["Tipo de documento", "Tarjeta (como un documento de identidad o una licencia de conducir)"], ["Tamaño en la hoja", "Real"], ["Recorte", "Automático por los bordes del documento"], ["Hoja", "A4"], ["Ubicación", "Frente arriba y dorso abajo"], ["Documentos en la hoja", "Uno"], ["Color", "Original"]],
    "reparar-pdf": [],
    "convertir-a-pdf": [["Tamaño de hoja", "La del original"], ["Orientación", "Una por una, con las páginas apaisadas marcadas"], ["Margen", "Sin margen"], ["Formato", "PDF común"]],
    "jpg-a-pdf": [["Tamaño de hoja", "Igual a la imagen"], ["Orientación", "Una por una, con las fotos apaisadas marcadas"], ["Margen", "Sin margen"], ["Imágenes por hoja", "Una"], ["Calidad", "Original"]],
    "imagen-a-pdf": [["Tamaño de hoja", "Igual a la imagen"], ["Orientación", "Una por una, con las fotos apaisadas marcadas"], ["Margen", "Sin margen"], ["Imágenes por hoja", "Una"], ["Calidad", "Original"]],
    "word-a-pdf": [["Tamaño de hoja", "La del original"], ["Orientación", "Una por una, con las páginas apaisadas marcadas"], ["Margen", "Sin margen"], ["Comentarios y control de cambios", "Quitarlos"], ["Marcadores a partir de los títulos", "Crearlos"]],
    "excel-a-pdf": [["Hojas del libro", "Todas"], ["Tablas anchas", "Ajustadas al ancho de la hoja"], ["Líneas de cuadrícula", "Mostrarlas"], ["Tamaño de hoja", "La del original"], ["Orientación", "Una por una, con las páginas apaisadas marcadas"], ["Margen", "Sin margen"]],
    "powerpoint-a-pdf": [["Notas del orador", "Sin notas"], ["Diapositivas ocultas", "Dejarlas afuera"], ["Diapositivas por hoja", "Una"], ["Tamaño de hoja", "La del original"], ["Orientación", "Una por una, con las páginas apaisadas marcadas"], ["Margen", "Sin margen"]],
    "ordenar-paginas": [],
    "borrar-paginas": [["Cómo elegir", "Tocando las miniaturas"], ["Qué hacer con las páginas elegidas", "Eliminar"], ["Páginas en blanco", "Que se marquen solas"]],
    "extraer-paginas": [["Cómo elegir", "Tocando las miniaturas"], ["Qué hacer con las páginas elegidas", "Extraer a un PDF nuevo"]],
    "rotar": [["Páginas acostadas o al revés", "Que se marquen solas"], ["Qué girar", "Una página"], ["Cuánto", "90° a la derecha"]],
    "ajustar-a-la-hoja": [["Cómo ajustar", "Varias páginas por hoja"], ["Páginas por hoja", "2"], ["Hoja", "A4"], ["Orientación", "Vertical"], ["Márgenes", "Normales"], ["Orden de las páginas en la hoja", "De izquierda a derecha"], ["Separación entre páginas", "Con línea divisoria"]],
    "recortar": [["Cómo recortar", "Arrastrando el recuadro sobre la página"]],
    "enderezar-escaneos": [["Ángulo", "Automático (se mide la inclinación de cada página)"], ["Páginas al revés o de costado", "Que se corrijan solas"], ["Bordes que aparecen al girar", "Rellenar con blanco"]],
    "reconocer-texto-ocr": [["Idioma", "Se detecta solo"], ["Páginas que ya tienen texto", "Dejarlas como están"], ["Páginas torcidas", "Enderezarlas antes"], ["Resultado", "PDF con el texto que se puede buscar"]],
    "tachar-datos": [["Qué detectar", "Correos, Teléfonos, Tarjetas, Cuentas bancarias, Números de documento"], ["Al buscar", "Encontrar el número aunque esté escrito con espacios, guiones o puntos"], ["Mayúsculas y acentos", "No distinguir"], ["Color del tachado", "Negro"], ["Texto sobre el tachado", "Ninguno"], ["Lo que marques a mano", "Solo en esa página"]],
    "radiografia": [],
    "aplanar-y-limpiar": [],
    "numerar-paginas": [["Formato", "3"], ["Estilo de los números", "1, 2, 3"], ["Posición", "Abajo, al centro"], ["Empezar en", "1"], ["Tamaño", "10"], ["Color", "Negro"], ["Tipo", "Helvetica"], ["Distancia al borde (mm)", "10"]],
    "marca-de-agua": [["Qué poner", "Un texto"], ["Texto", "Confidencial"], ["Dónde", "En diagonal"], ["Transparencia", "30"], ["Tamaño", "Grande"], ["Color", "Gris"], ["Tipo", "Helvetica"], ["Fijarla", "Sí, como parte de la página"]],
    "colores": [["Qué cambiar", "Escala de grises"]],
    "marcadores-e-indice": [],
    "adjuntos": [],
    "quitar-contrasena": [["Qué quitar", "Todo"]],
    "comprimir-a-pdf": [["Nivel", "Compresión media"], ["Imágenes", "Según el nivel"], ["Color", "Original"], ["Datos ocultos", "Conservarlos"]],
    "editar-pdf": [],
    "firmar": [["Cómo hacer la firma", "Escribirla y elegir una letra manuscrita"], ["Color", "Azul"], ["Agregar", "Ninguna"], ["Firmas guardadas", "No guardarla"]],
    "rellenar-formulario": [["Al terminar", "Dejar los campos completables"], ["Guardar lo escrito en este navegador", "No"]],
    "crear-formularios": [["Ubicarlos", "Arrastrándolos sobre la página"]],
    "poner-contrasena": [["Restricciones, además", "Ninguna"]],
    "pdf-a-word": [["Páginas escaneadas", "Reconocer el texto para poder editarlo"], ["Idioma del texto escaneado", "Se detecta solo"], ["Formato", ".docx"], ["Diseño", "Conservar el aspecto del PDF"]],
    "pdf-a-excel": [["Páginas escaneadas", "Reconocer el texto para poder editarlo"], ["Idioma del texto escaneado", "Se detecta solo"], ["Tablas", "Cada una en su propia hoja"], ["Texto fuera de las tablas", "Dejarlo afuera"]],
    "pdf-a-powerpoint": [["Páginas escaneadas", "Reconocer el texto para poder editarlo"], ["Idioma del texto escaneado", "Se detecta solo"], ["Contenido", "Editable"]],
    "pdf-a-jpg": [["Formato", "JPG"], ["Resolución", "Normal (para pantalla)"], ["Calidad", "88"]],
    "pdf-a-texto": [["Páginas escaneadas", "Reconocer el texto para poder editarlo"], ["Idioma del texto escaneado", "Se detecta solo"], ["Saltos de página", "Marcarlos"]],
    "preparar-para-la-ia": [["Resultado", "Texto con formato (títulos, listas y tablas)"], ["Encabezados, pies y números de página repetidos", "Quitarlos"], ["Páginas escaneadas", "Reconocer el texto"], ["Tablas", "Como tablas"], ["Documentos largos", "En un solo archivo"]],
    "dividir-en-pdf": [["Cómo dividir", "Por rangos (por ejemplo 1-3, 5, 8-10)"], ["Salida", "Todos juntos en un ZIP"]]
  };
  /* FIN OPCIONES INICIALES */
  var CLAVE = "foliomakk-secuencias";

  var pasos = [], avisoTxt = "", pideClave = null; // pideClave: { a: archivo, mal: contraseña equivocada }
  function lugar(s) { return INICIO.indexOf(s) >= 0 ? "inicio" : MEDIO.indexOf(s) >= 0 ? "medio" : FINAL.indexOf(s) >= 0 ? "final" : "no"; }
  /* ¿Puede ir la herramienta s en la posición i de la lista l? Devuelve el motivo si no puede. */
  function motivo(l, s, i) {
    var lu = lugar(s);
    if (lu === "no") return F("{0} no entra en una secuencia.", [nombre(s)]);
    if (lu === "inicio" && i > 0) return F("No puede ir acá: {0} va solo al principio.", [nombre(s)]);
    var antes = l.slice(0, i), despues = l.slice(i);
    var fin = antes.filter(function (x) { return lugar(x) === "final"; })[0];
    if (fin) return F("No puede ir acá: después de {0} ya no hay un PDF.", [nombre(fin)]);
    if (lu === "final" && despues.length) return F("No puede ir acá: {0} va solo al final.", [nombre(s)]);
    if (despues.some(function (x) { return lugar(x) === "inicio"; })) return F("No puede ir acá: {0} va solo al principio.", [nombre(despues.filter(function (x) { return lugar(x) === "inicio"; })[0])]);
    return "";
  }
  function avisosOrden(l) {
    var out = [];
    ORDEN.forEach(function (p) { var a = l.indexOf(p[0]), b = l.indexOf(p[1]); if (a >= 0 && b >= 0 && a > b) out.push(F("Conviene {0} antes de {1}.", [nombre(p[0]), nombre(p[1])])); });
    var c = l.indexOf("comprimir-a-pdf");
    if (c >= 0 && l.slice(c + 1).some(function (x) { return x !== "poner-contrasena" && lugar(x) !== "final"; })) out.push(F("Conviene {0} al final (antes de {1}).", [nombre("comprimir-a-pdf"), nombre("poner-contrasena")]));
    return out;
  }
  function guardadas() { try { return JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch (e) { return []; } }
  function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} }

  /* ---------- Armador (página /secuencias/, desde el 20/11; antes, solapa de la portada) ---------- */
  function panel() { return $("#panel-sec .secuencias"); }
  /* (01/12 20:01, Marcelo; igual que Imagomakk) «Procesar», «Guardar la secuencia» y las guardadas van en la columna de la
     derecha, desde la altura del cuadro de archivos, con el anuncio debajo (como en cada herramienta). El resultado va
     debajo del cuadro de archivos. Si la columna no se ve (sin anuncios en la app), todo sigue debajo de las herramientas. */
  // (02/12, Marcelo: en el celular «Procesar» quedaba al final, debajo de las preguntas) En pantallas angostas la columna
  // pasa abajo de todo: ahí «Procesar» y «Guardar» van en la página, antes de la lista de herramientas.
  var ANGOSTA = window.matchMedia ? matchMedia("(max-width:779px)") : null;
  function ladoSec() {
    var a = $("#vista-secuencias .h-opciones");
    if (!a || getComputedStyle(a).display === "none" || (ANGOSTA && ANGOSTA.matches && !window.FOLIOMAKK_ESCRITORIO)) {
      ["#lado-sec", "#lado-sec2"].forEach(function (s) { var e = $(s); if (e) e.innerHTML = ""; });
      return null;
    }
    var l = $("#lado-sec", a);
    if (!l) {
      l = document.createElement("div"); l.id = "lado-sec"; l.className = "secuencias sec-lado"; a.insertBefore(l, a.firstChild);
      if (eventos.alTocar) l.addEventListener("click", eventos.alTocar);
      // (01/12 20:38, Marcelo) Secuencias listas y guardadas: tarjeta DEBAJO del anuncio (el anuncio siempre a la vista).
      var l2 = document.createElement("div"); l2.id = "lado-sec2"; l2.className = "secuencias sec-lado2"; a.appendChild(l2);
      if (eventos.alTocar) l2.addEventListener("click", eventos.alTocar);
    }
    return l;
  }
  if (ANGOSTA && ANGOSTA.addEventListener) ANGOSTA.addEventListener("change", function () { if (panel()) pintar(); });
  function pintar() {
    var p = panel(); if (!p) return;
    var escrita = $("[data-clave]", p), valorClave = escrita ? escrita.value : ""; // se conserva lo escrito si se vuelve a pintar
    var lista = pasos.map(function (x) { return x.slug; });
    var herrs = INICIO.concat(MEDIO, FINAL).filter(function (s) { return C.herramientas[s]; });
    var gs = guardadas(), n = window.FM && FM.archivos ? FM.archivos().length : 0;
    var lado = ladoSec();
    var listasHtml = '<p class="sec-listas"><span>Secuencias listas:</span> ' + LISTAS.map(function (l, i) { return '<button type="button" class="boton-borde" data-lista="' + i + '">' + esc(l[0]) + "</button>"; }).join(" ") + "</p>";
    var principal =
      (lado ? "" : listasHtml) +
      '<div class="sec-fila" aria-label="Pasos de la secuencia">' + (pasos.length ? pasos.map(function (x, i) {
        return '<span class="sec-paso" draggable="true" data-i="' + i + '"><button type="button" class="sec-nombre" data-config="' + i + '">' + (i + 1) + ". <span>" + esc(nombre(x.slug)) + "</span></button>" +
          '<button type="button" data-mover="-1" data-i="' + i + '" aria-label="Antes"' + (i ? "" : " disabled") + '>‹</button><button type="button" data-mover="1" data-i="' + i + '" aria-label="Después"' + (i < pasos.length - 1 ? "" : " disabled") + '>›</button><button type="button" data-quitar="' + i + '" aria-label="Quitar">✕</button></span>';
      }).join("") : '<span class="sec-vacia">Arrastrá las herramientas a la fila de pasos, en el orden en que querés que se apliquen. Podés reordenarlas arrastrándolas y quitar cualquiera.</span>') + "</div>" +
      resumenPasos() +
      '<p class="sec-aviso" role="status"' + (avisoTxt && avisoTxt.length ? "" : " hidden") + ">" + partes(avisoTxt) + "</p>" +
      (pideClave ? '<div class="aviso-herr sec-clave" role="status"><span>' + (pideClave.mal ? "La contraseña de <b>" + esc(pideClave.a.file.name) + "</b> no es correcta." : "<b>" + esc(pideClave.a.file.name) + "</b> tiene contraseña.") + "</span>" +
        '<span class="clave-fila"><input type="password" data-clave aria-label="Contraseña de ' + esc(pideClave.a.file.name) + '" autocomplete="current-password"><button type="button" class="boton-borde" data-abrir-clave>Abrir</button></span></div>' : "") +
      (avisosOrden(lista).length ? '<p class="sec-orden">' + avisosOrden(lista).map(esc).join(" ") + "</p>" : "") +
      '<div class="sec-herrs">' + grupos(herrs).map(function (g) {
        return '<div class="sec-grupo"><h3>' + esc(g[0]) + "</h3>" + g[1].map(function (s) {
          var m = motivo(lista, s, lista.length);
          return '<span class="sec-herr' + (m ? " gris" : "") + '" draggable="true" data-slug="' + s + '"' + (m ? ' data-motivo="' + esc(m) + '"' : "") + '>' + esc(nombre(s)) + '<button type="button" data-agregar="' + s + '" aria-label="Agregar a la secuencia" title="Agregar a la secuencia">+</button></span>';
        }).join("") + "</div>";
      }).join("") + "</div>";
    // (01/12 20:17, Marcelo) Sin el rótulo «Procesar» arriba: el botón dice «Procesar secuencia».
    var guardadasHtml =
      (gs.length ? '<div class="sec-guardadas"><p>Secuencias guardadas:</p>' + gs.map(function (g, i) {
        return '<p><b>' + esc(g.nombre) + '</b> <small>(' + g.pasos.map(function (x) { return "<span>" + esc(nombre(x.slug)) + "</span>"; }).join(" → ") + ')</small> <button type="button" data-usar="' + i + '">usar</button> · <button type="button" data-cambiar="' + i + '">cambiar</button> · <button type="button" data-borrar="' + i + '">borrar</button></p>';
      }).join("") + "</div>" : "");
    var acciones =
      '<div class="sec-acciones"><span class="sec-procesar"' + (n || window.FOLIOMAKK_ESCRITORIO ? "" : " hidden") + '><button type="button" class="boton-principal" data-correr="lista"' + (pasos.length && n ? "" : " disabled") + (n ? "" : " hidden") + '>' +
        F("Procesar secuencia", []) + "</button>" + appBotones() + "</span>" +
      '<label class="sec-guardar"><span>Guardar la secuencia</span> <input type="text" placeholder="Nombre" data-nombre><button type="button" class="boton-borde" data-guardar' + (pasos.length ? "" : " disabled") + '>Guardar</button></label></div>' +
      (lado ? "" : guardadasHtml);
    var nombreEscrito = (document.querySelector("[data-nombre]") || {}).value || "";
    if (lado) { p.innerHTML = '<div id="resultados"></div>' + principal; lado.innerHTML = acciones; $("#lado-sec2").innerHTML = '<div class="sec-tarjeta-listas">' + listasHtml + guardadasHtml + "</div>"; }
    else { var k = principal.indexOf('<div class="sec-herrs">'); p.innerHTML = window.FOLIOMAKK_ESCRITORIO ? principal + acciones : principal.slice(0, k) + acciones + principal.slice(k); var acc = $(".sec-acciones", p); if (acc) acc.insertAdjacentHTML("afterend", '<div id="resultados"></div>'); }
    var nom = document.querySelector("[data-nombre]"); if (nom && nombreEscrito) nom.value = nombreEscrito;
    if (FM.repintarResultados) FM.repintarResultados();
    var campo = $("[data-clave]", p); if (campo) { campo.value = valorClave; }
    if (window.FM && FM.marcarSecArmada) FM.marcarSecArmada(); // (27/11) el cuerpo se muestra cuando ya está todo en su lugar
  }
  /* (30/11, Marcelo) Debajo de la fila, qué hace cada paso: sus opciones a la vista (las que eligió o, si no tocó nada,
     con las que arranca la herramienta) y el botón para cambiarlas. Rótulo y valor van en elementos aparte para que se
     traduzcan solos, como en la página de la herramienta. */
  function resumenPasos() {
    if (!pasos.length) return "";
    return '<ol class="sec-resumen">' + pasos.map(function (x, i) {
      var r = x.resumen || OPC_INI[x.slug] || [];
      return '<li><span class="sec-r-nombre">' + (i + 1) + ". <span>" + esc(nombre(x.slug)) + "</span></span>" +
        '<span class="sec-r-opc">' + (r.length ? r.map(function (o) { return '<span class="sec-r-par"><span>' + esc(o[0]) + "</span>: <span>" + esc(o[1]) + "</span></span>"; }).join(" ") : "<span>Sin opciones</span>") + "</span>" +
        (r.length ? '<button type="button" class="boton-borde sec-r-boton" data-config="' + i + '">Opciones</button>' : "") + "</li>";
    }).join("") + "</ol>";
  }
  /* (01/12, como Imagomakk) Las herramientas de la secuencia, agrupadas como en la portada. Las que no tienen botón propio
     en la portada (variantes de Convertir, por ejemplo) van en el grupo de su categoría. */
  function grupos(herrs) {
    var usadas = {}, out = (C.grupos || []).map(function (g) {
      var hs = g[1].filter(function (s) { return herrs.indexOf(s) >= 0; });
      herrs.forEach(function (s) { if (hs.indexOf(s) < 0 && C.herramientas[s].categoria === g[0] && !(C.grupos || []).some(function (x) { return x[1].indexOf(s) >= 0; })) hs.push(s); });
      hs.forEach(function (s) { usadas[s] = 1; });
      return [g[0], hs];
    });
    var resto = herrs.filter(function (s) { return !usadas[s]; });
    if (resto.length) out.push(["Otras", resto]);
    return out.filter(function (g) { return g[1].length; });
  }
  /* (30/11, app de escritorio, como Imagomakk) Además de los archivos cargados, la secuencia se puede correr sobre archivos
     elegidos o sobre una carpeta entera, y cada resultado se guarda apenas está. Con la fila vacía, «Elegir archivos» solo
     los carga (como en la web). Una secuencia con pasos hechos a mano no puede correr sola sobre muchos archivos. */
  function appBotones() {
    if (!window.FOLIOMAKK_ESCRITORIO) return "";
    var mano = pasos.some(function (x) { return A_MANO.indexOf(x.slug) >= 0 || JUNTAN.indexOf(x.slug) >= 0; });
    return '<button type="button" class="boton-borde" data-sec-archivos' + (mano ? " disabled" : "") + '>Elegir archivos</button>' +
      '<button type="button" class="boton-borde" data-sec-carpeta' + (pasos.length && !mano ? "" : " disabled") + '>Una carpeta entera</button>';
  }
  // Cada parte en su propio elemento: así cada una se traduce entera (la del paso es un molde; el motivo, el texto de la herramienta).
  function partes(t) { return (Array.isArray(t) ? t : t ? [t] : []).map(function (x) { return "<span>" + esc(String(x)) + "</span>"; }).join(" "); }
  // fijo: el aviso de cómo terminó una secuencia queda hasta que se toque otra cosa (la persona pudo no estar mirando).
  function avisar(t, fijo) { avisoTxt = t; pintar(); clearTimeout(avisar.t); if (t && !fijo) avisar.t = setTimeout(function () { avisoTxt = ""; pintar(); }, 6000); }
  function insertar(slug, i) {
    var l = pasos.map(function (x) { return x.slug; }), m = motivo(l, slug, i);
    if (m) { avisar(m); return; }
    pasos.splice(i, 0, { slug: slug, opciones: null }); avisoTxt = ""; pintar();
  }
  function mover(i, j) {
    if (j < 0 || j >= pasos.length) return;
    var copia = pasos.slice(), x = copia.splice(i, 1)[0]; copia.splice(j, 0, x);
    var l = copia.map(function (p) { return p.slug; }), m = "";
    l.some(function (s, k) { m = motivo(l.slice(0, k).concat(l.slice(k + 1)), s, k); return m; });
    if (m) { avisar(m); return; }
    pasos = copia; avisoTxt = ""; pintar();
  }
  var editando = null; // secuencia guardada que se está cambiando
  // (30/11, como Imagomakk) Nombre de la secuencia en uso (una lista armada o una guardada): en la app nombra la carpeta de los resultados.
  var cargada = null;
  function eventos() {
    var p = panel(); if (!p || p.dataset.listo) return; p.dataset.listo = "1";
    p.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.hasAttribute && e.target.hasAttribute("data-clave")) abrirConClave(); });
    p.addEventListener("click", alTocar);
    function alTocar(e) {
      var b = e.target.closest("button"), h = e.target.closest(".sec-herr");
      if (h && h.dataset.motivo && (!b || b.dataset.agregar)) { avisar(h.dataset.motivo); return; }
      if (!b) return;
      if (b.hasAttribute("data-sec-archivos") || b.hasAttribute("data-sec-carpeta")) {
        var api = window.FOLIOMAKK_ESCRITORIO_API; if (!api) return;
        if (!pasos.length) { api.elegirArchivos(); return; }
        var nom = ((document.querySelector("[data-nombre]") || {}).value || "").trim() || cargada;
        api.correrSecuencia(JSON.parse(JSON.stringify(pasos)), b.hasAttribute("data-sec-carpeta") ? "carpeta" : "archivos", nom || (window.TR ? TR("Secuencia") : "Secuencia"));
        return;
      }
      if (b.dataset.lista) { pasos = LISTAS[+b.dataset.lista][1].map(function (s) { return { slug: s, opciones: null }; }); cargada = LISTAS[+b.dataset.lista][0]; avisoTxt = ""; pintar(); }
      else if (b.dataset.agregar) insertar(b.dataset.agregar, pasos.length);
      else if (b.dataset.quitar) { pasos.splice(+b.dataset.quitar, 1); pintar(); }
      else if (b.dataset.mover) mover(+b.dataset.i, +b.dataset.i + +b.dataset.mover);
      else if (b.dataset.config) configurar(+b.dataset.config);
      else if (b.dataset.correr === "lista") correr();
      else if (b.hasAttribute("data-abrir-clave")) abrirConClave();
      else if (b.hasAttribute("data-guardar")) {
        var n = (document.querySelector("[data-nombre]").value || "").trim(); if (!n) { avisar("Escribí un nombre para la secuencia."); return; }
        var gs = guardadas(), k = gs.findIndex(function (g) { return g.nombre === n; }), nueva = { nombre: n, pasos: JSON.parse(JSON.stringify(pasos)) };
        // Las contraseñas no se guardan en el navegador: hay que volver a escribirlas.
        nueva.pasos.forEach(function (x) { if (x.opciones) Object.keys(x.opciones).forEach(function (k2) { if (/^pw:/.test(k2)) delete x.opciones[k2]; }); });
        nueva.pasos.forEach(function (x) { if (x.resumen) x.resumen = x.resumen.filter(function (o) { return o[1] !== "••••"; }); });
        if (k >= 0) gs[k] = nueva; else if (editando !== null && gs[editando]) gs[editando] = nueva; else gs.push(nueva);
        guardar(gs); editando = null; cargada = n; avisar(F("Secuencia guardada: {0}.", [txt(n)]));
      }
      else if (b.dataset.usar) { var u = guardadas()[+b.dataset.usar]; pasos = JSON.parse(JSON.stringify(u.pasos)); cargada = u.nombre; pintar(); }
      else if (b.dataset.cambiar) { var g = guardadas()[+b.dataset.cambiar]; pasos = JSON.parse(JSON.stringify(g.pasos)); editando = +b.dataset.cambiar; cargada = g.nombre; pintar(); document.querySelector("[data-nombre]").value = g.nombre; }
      else if (b.dataset.borrar) { var gs2 = guardadas(); gs2.splice(+b.dataset.borrar, 1); guardar(gs2); pintar(); }
    }
    eventos.alTocar = alTocar;
    // Arrastre: de las herramientas a la fila, y entre pasos.
    var arrastre = null;
    p.addEventListener("dragstart", function (e) {
      var h = e.target.closest(".sec-herr"), ps = e.target.closest(".sec-paso");
      arrastre = h ? { slug: h.dataset.slug } : ps ? { desde: +ps.dataset.i } : null;
      if (arrastre) { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", "foliomakk-paso"); } catch (x) {} }
    });
    var lugarDe = function (e) {
      var ps = $$(".sec-paso", p); for (var i = 0; i < ps.length; i++) { var r = ps[i].getBoundingClientRect(); if (e.clientY < r.bottom && e.clientX < r.left + r.width / 2 && e.clientY > r.top - 4) return i; }
      return ps.length;
    };
    p.addEventListener("dragover", function (e) {
      if (!arrastre || !e.target.closest(".sec-fila")) return;
      e.preventDefault();
      var i = lugarDe(e), l = pasos.map(function (x) { return x.slug; }), m;
      if (arrastre.slug) m = motivo(l, arrastre.slug, i);
      else { var c = l.slice(); var s = c.splice(arrastre.desde, 1)[0]; m = motivo(c, s, i > arrastre.desde ? i - 1 : i); }
      $$(".sec-paso", p).forEach(function (x, k) { x.classList.toggle("guia", k === i); x.classList.toggle("guia-gris", k === i && !!m); });
      var fila = $(".sec-fila", p); fila.classList.toggle("guia-fin", i === pasos.length); fila.classList.toggle("guia-gris", i === pasos.length && !!m);
      var a = $(".sec-aviso", p); if (m) { a.textContent = m; a.hidden = false; } else if (!avisoTxt) a.hidden = true;
    });
    p.addEventListener("drop", function (e) {
      if (!arrastre) return; e.preventDefault();
      var i = lugarDe(e), ar = arrastre; arrastre = null;
      if (!e.target.closest(".sec-fila")) { pintar(); return; }
      if (ar.slug) insertar(ar.slug, i); else mover(ar.desde, i > ar.desde ? i - 1 : i);
    });
    p.addEventListener("dragend", function () { arrastre = null; $$(".guia,.guia-gris,.guia-fin", p).forEach(function (x) { x.classList.remove("guia", "guia-gris", "guia-fin"); }); });
  }

  /* ---------- (01/12 17:08, Marcelo; regla común con Imagomakk) Todo pasa en Secuencias ----------
     Cada herramienta se abre en una ventana sobre esta página (FOLIOMAKK_VENTANA): para elegir las opciones de un paso,
     para un paso que hace la persona, o escondida mientras procesa. Nunca se cambia de página ni se renueva el anuncio. */
  function ventana(slug, modo) { window.FOLIOMAKK_VENTANA(slug, modo); }
  function esperarHerramienta(slug, ms) {
    var t0 = Date.now();
    return new Promise(function (ok) {
      (function mirar() {
        var r = FM.ruta();
        if ((r.tipo === "herramienta" && r.slug === slug && $("#procesar")) || Date.now() - t0 > ms) { ok(); return; }
        setTimeout(mirar, 150);
      })();
    });
  }
  function esperarListo(ms) { // la herramienta carga páginas y miniaturas por su cuenta: se espera a que el botón quede listo y se asiente
    // (01/12) Si en 10 s la herramienta no trabaja ni deja procesar (un PDF dañado, por ejemplo), no se espera más.
    var t0 = Date.now(), listo = 0, quieto = 0;
    return new Promise(function (ok) {
      (function mirar() {
        if (FM.botonListo() && !FM.enCurso()) listo++; else listo = 0;
        if (!FM.botonListo() && !FM.enCurso()) quieto++; else quieto = 0;
        if (listo >= 4 || quieto >= 34 || (window.FM_NADA && quieto >= 4) || Date.now() - t0 > ms) { ok(FM.botonListo()); return; }
        setTimeout(mirar, 300);
      })();
    });
  }
  // En castellano (la clave con que se traduce): así el aviso de Secuencias lo traduce entero en cualquier idioma.
  function errorEnPantalla() { var a = $("#vista-herramienta #aviso-herr"); return a && !a.hidden && a.textContent.trim() ? (window.FM_ES ? FM_ES(a) : a.textContent).trim() : ""; }
  /* Opciones de un paso. Sin archivos cargados no se abre: las opciones se eligen viéndolas sobre un archivo. */
  function configurar(i) {
    if (!FM.hayArchivos()) { avisar("Cargar un archivo para continuar"); return; }
    var x = pasos[i], slug = x.slug;
    ventana(slug, "opciones");
    esperarHerramienta(slug, 15000).then(function () {
      FM.ponerOpciones(x.opciones);
      var cerrar = function () { document.removeEventListener("keydown", tecla); ventana(null); };
      var tecla = function (e) { if (e.key === "Escape" && !document.querySelector(".desp-lista:not([hidden])")) { e.preventDefault(); quitar(); cerrar(); } };
      var quitar = FM.tarjetaPaso(F("Opciones del paso {0} de la secuencia", [i + 1]), [
        ["Hecho", function () { if (pasos[i] === x) { x.opciones = FM.leerOpciones(); x.resumen = FM.resumenOpciones ? FM.resumenOpciones() : null; } cerrar(); pintar(); }],
        ["Cancelar", cerrar]]);
      document.addEventListener("keydown", tecla);
    });
  }

  /* ---------- Correr la secuencia ---------- */
  var corriendo = false;
  function correr() {
    if (!FM.hayArchivos()) { avisar("Soltá tus archivos en la zona de arriba."); return; }
    var l = pasos.map(function (x) { return x.slug; }), m = "";
    l.some(function (s, k) { m = motivo(l.slice(0, k), s, k); return m; });
    if (m) { avisar(m); return; }
    // Opción C del 21/11: un PDF con contraseña se abre acá, antes de arrancar, y no a mitad de camino.
    claveFaltante().then(function (a) {
      if (a) { pideClave = { a: a, mal: false }; pintar(); var c = $("[data-clave]", panel()); if (c) c.focus(); return; }
      pideClave = null; avisoTxt = ""; pintar();
      correrPasos(JSON.parse(JSON.stringify(pasos)));
    });
  }
  /* El primer PDF de la lista que pide contraseña y todavía no la tiene (o null). */
  function claveFaltante() {
    var pdfs = FM.archivos().filter(function (a) { return a.tipo === "pdf" && a.clave == null; });
    return pdfs.reduce(function (cad, a) {
      return cad.then(function (hallado) { return hallado || FMMotor.proteccion(a).then(function (r) { return r.abrir ? a : null; }, function () { return null; }); });
    }, Promise.resolve(null));
  }
  function abrirConClave() {
    var p = panel(), c = $("[data-clave]", p), x = pideClave; if (!x || !c || !c.value) return;
    x.a.clave = c.value;
    FMMotor.contarPaginas(x.a).then(function () { pideClave = null; correr(); }, function () {
      x.a.clave = null; pideClave = { a: x.a, mal: true }; pintar(); var c2 = $("[data-clave]", panel()); if (c2) c2.focus();
    });
  }
  function correrPasos(lista) {
    var items = FM.archivos(), originales = items.map(function (x) { return x.original || x.file; });
    // Lo que entra al paso 1: el archivo tal como lo tiene la lista (un Word ya pasado a PDF), con su contraseña.
    var actuales = items.map(function (x) { var f = x.file; if (x.clave != null) f._clave = x.clave; return f; });
    var cancel = false, fuera = [], cortarPaso = null, cerrada = false;
    var terminar = function (f) { if (cerrada) return; cerrada = true; fin(); f(); };
    var capa = (function () {
      var c = document.createElement("div"); c.className = "procesando sec-trabajo"; c.setAttribute("role", "alertdialog"); c.setAttribute("aria-live", "polite");
      c.innerHTML = '<div class="proc-caja"><span class="spinner" aria-hidden="true"></span><p class="proc-texto"></p><p class="proc-sub"></p><button type="button" class="boton-borde">Cancelar</button></div>';
      document.body.appendChild(c); requestAnimationFrame(function () { c.classList.add("visible"); });
      // (01/12 20:26, Marcelo) Una sola pantalla de espera: la de cada herramienta no se ve (sec-corriendo) y su avance
      // real («Página 3 de 8») se muestra acá, debajo del paso.
      document.body.classList.add("sec-corriendo");
      var reloj = setInterval(function () {
        var o = document.querySelector(".procesando:not(.sec-trabajo) .proc-texto"), sub = c.querySelector(".proc-sub"), t = o ? o.textContent.trim() : "";
        if (sub.textContent !== t) sub.textContent = t;
      }, 250);
      // (15/12, Marcelo: Cancelar responde en el acto) Se corta el paso en curso y la pantalla se cierra ya, con el aviso;
      // lo que la cadena de pasos haga después se descarta (cerrada).
      $("button", c).addEventListener("click", function () {
        if (cancel) return; cancel = true;
        if (cortarPaso) cortarPaso(); if (FM.cancelarProceso) FM.cancelarProceso();
        terminar(function () { avisar(F("Cancelado. Tus archivos siguen cargados.", []), true); });
      });
      return {
        texto: function (t) { $(".proc-texto", c).textContent = t; },
        ver: function (si) { c.classList.toggle("visible", si); c.style.pointerEvents = si ? "" : "none"; document.body.classList.toggle("sec-mano", !si); }, // en un paso a mano, la herramienta muestra su propia espera
        cerrar: function () { clearInterval(reloj); document.body.classList.remove("sec-corriendo", "sec-mano"); c.classList.remove("visible"); setTimeout(function () { c.remove(); }, 460); }
      };
    })();
    corriendo = true; FM.congelarLista(true);
    var aArchivos = function (res) { return res.map(function (r) { var ext = (r.nombre.match(/\.(\w+)$/) || [, "pdf"])[1].toLowerCase(); return new File([r.bytes], r.nombre, { type: ext === "pdf" ? "application/pdf" : "application/octet-stream" }); }); };
    var motivoDe = function (t) {
      var m = String(t || "").replace(/^[^:]*\.[a-z0-9]{2,5}: /i, "").trim();
      // El aviso general de la herramienta («No se pudo terminar. Tus archivos siguen cargados.») no explica nada acá.
      if (!m || /^No se pudo terminar\b/.test(m)) m = "No se pudo procesar.";
      if (!/[.。।]$/.test(m)) m += ".";
      return m;
    };
    /* Los archivos por la herramienta abierta: se cargan, se ponen las opciones, se espera que el botón quede listo y se
       procesa capturando el resultado. Devuelve los File que salen o lanza { texto }. */
    var porLaHerramienta = function (files, opciones, yaCargados, slug, ultimo) {
      window.FM_NADA = null;
      if (!yaCargados) FM.archivosNuevos(files);
      return new Promise(function (ok) { setTimeout(ok, yaCargados ? 0 : 500); }).then(function () {
        if (cancel) throw { cancelado: true };
        if (opciones) FM.ponerOpciones(opciones);
        return esperarListo(120000);
      }).then(function (listo) {
        if (cancel) throw { cancelado: true };
        // (02/12, Marcelo: «Convertir a PDF» con un PDF detenía la secuencia) Nada que cambiar: sigue el mismo archivo.
        if (!listo && window.FM_NADA && !FM.enCurso()) { window.FM_NADA = null; FM.aviso(""); return files; }
        if (!listo) throw { texto: errorEnPantalla() || FM.motivoHerramienta() || "No se pudo abrir." };
        return new Promise(function (ok, mal) {
          var hecho = false, quieto = 0;
          cortarPaso = function () { if (hecho) return; hecho = true; FM.capturar(null); mal({ cancelado: true }); };
          FM.capturar({
            ok: function (res) { hecho = true; cortarPaso = null; ok(aArchivos(res)); },
            mal: function (e, texto) { hecho = true; cortarPaso = null; if (e && e.codigo === "cancelado") mal({ cancelado: true }); else mal({ texto: texto }); }
          });
          // (22/11) En el último paso, la herramienta sabe que es parte de una secuencia (Comprimir entrega igual lo que no
          // pudo achicar: es el resultado de los pasos anteriores).
          ultimoPaso = !!ultimo; try { FM.procesarHerramienta(); } finally { ultimoPaso = false; }
          (function mirar() { // si la herramienta se detiene sin avisar, este archivo no sale
            if (hecho) return;
            if (!FM.enCurso()) quieto++; else quieto = 0;
            if (quieto > 16) { hecho = true; cortarPaso = null; FM.capturar(null); mal({ texto: errorEnPantalla() }); return; }
            setTimeout(mirar, 250);
          })();
        });
      });
    };
    lista.reduce(function (cad, x, k) {
      return cad.then(function () {
        if (cancel) throw { cancelado: true, k: k };
        var juntos = JUNTAN.indexOf(x.slug) >= 0, mano = A_MANO.indexOf(x.slug) >= 0, ultimo = k === lista.length - 1;
        var paso = F("Paso {0} de {1}: {2}.", [k + 1, lista.length, nombre(x.slug)]);
        ventana(x.slug, mano ? "mano" : "proceso");
        return esperarHerramienta(x.slug, 15000).then(function () {
          if (juntos || mano) {
            var listo = Promise.resolve();
            if (mano) {
              FM.archivosNuevos(actuales);
              listo = new Promise(function (ok, mal) {
                setTimeout(function () {
                  FM.ponerOpciones(x.opciones);
                  capa.ver(false);
                  FM.tarjetaPaso(paso, [["Seguir", function () { capa.ver(true); ventana(x.slug, "proceso"); ok(); }],
                    ["Cancelar", function () { cancel = true; capa.ver(true); mal({ cancelado: true, k: k }); }]], true);
                }, 500);
              });
            }
            return listo.then(function () {
              capa.texto(F("{0}. Paso {1} de {2}: {3}.", [actuales.length === 1 ? txt(actuales[0].name) : F("Los {0} archivos cargados", [actuales.length]), k + 1, lista.length, nombre(x.slug)]));
              return porLaHerramienta(actuales, mano ? null : x.opciones, mano, x.slug, ultimo).then(function (salen) {
                if (!salen.length) throw { texto: errorEnPantalla() };
                actuales = salen;
              });
            });
          }
          var salen = [], total = actuales.length, primero = null;
          return actuales.reduce(function (q, f, j) {
            return q.then(function () {
              if (cancel) throw { cancelado: true, k: k };
              capa.texto(total > 1 ? F("Archivo {0} de {1}: {2}. Paso {3} de {4}: {5}.", [j + 1, total, txt(f.name), k + 1, lista.length, nombre(x.slug)])
                : F("{0}. Paso {1} de {2}: {3}.", [txt(f.name), k + 1, lista.length, nombre(x.slug)]));
              return porLaHerramienta([f], x.opciones, false, x.slug, ultimo).then(function (res) {
                if (!res.length) throw { texto: errorEnPantalla() };
                salen.push.apply(salen, res);
              }).catch(function (e) {
                // Un archivo que no sale de un paso queda afuera; los demás siguen.
                if (cancel || (e && e.cancelado)) throw { cancelado: true, k: k };
                var m = motivoDe(e && e.texto);
                fuera.push([F("{0} quedó afuera en el paso {1}, {2}.", [txt(f.name), k + 1, nombre(x.slug)]), m]);
                if (!primero) primero = m;
              });
            });
          }, Promise.resolve()).then(function () { if (!salen.length) throw { texto: primero || "No se pudo procesar." }; actuales = salen; });
        }).catch(function (e) {
          if (cancel || (e && e.cancelado)) throw { cancelado: true, k: k };
          throw { k: k, motivo: motivoDe(e && e.texto) };
        });
      });
    }, Promise.resolve()).then(function () {
      if (cancel || cerrada) return;
      terminar(function () {});
      // (01/12 17:08, Marcelo) El resultado queda en Secuencias, debajo de «Procesar», con los archivos de antes cargados.
      if (fuera.length) avisar([].concat.apply([], fuera), true); else { avisoTxt = ""; pintar(); }
      FM.entregarResultados(actuales, (cargada ? String(cargada).replace(/[\\/:*?"<>|]+/g, "") : "secuencia") + ".zip");
      setTimeout(function () { var r = $("#resultados", panel()); if (r && r.scrollIntoView) r.scrollIntoView({ block: "center", behavior: "smooth" }); }, 500);
    }, function (e) {
      terminar(function () {
      avisar(e && e.cancelado ? F("Cancelado. Tus archivos siguen cargados.", [])
        : e && e.k != null ? [F("La secuencia se detuvo en el paso {0}, {1}.", [e.k + 1, nombre(lista[e.k].slug)]), e.motivo]
        : F("No se pudo terminar. Tus archivos siguen cargados.", []), true);
      });
    });
    function fin() {
      corriendo = false; cortarPaso = null; capa.cerrar(); ventana(null); FM.congelarLista(false);
      FM.archivosNuevos(originales);
    }
  }
  var ultimoPaso = false;

  window.FMSecuencia = {
    /* (30/11) Para la app de escritorio: las secuencias guardadas (carpeta vigilada) y los pasos que se hacen a mano. */
    guardadas: function () { return guardadas(); },
    aMano: A_MANO, juntan: JUNTAN,
    // (01/12) Desde que todo pasa dentro de Secuencias, la secuencia ya no viaja de una página a otra: estos quedan vacíos.
    alMostrar: function () {}, alBoton: function () { return false; }, estado: function () { return null; }, restaurar: function () {},
    activa: function () { return corriendo || ultimoPaso; }
  };
  // La lista de archivos cambia en la misma pantalla: «Procesar» se rehace.
  document.addEventListener("foliomakk-archivos", function () { if (!corriendo && panel()) pintar(); });

  function iniciar() { eventos(); pintar(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
