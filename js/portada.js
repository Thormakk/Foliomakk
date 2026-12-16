/* Foliomakk — portada: tema, archivos soltados (lista, orden, quitar), grilla marcada/gris, solapas. */
(function () {
  "use strict";
  var raiz = document.documentElement;

  /* ---------- Tema ---------- */
  document.getElementById("boton-tema").addEventListener("click", function () {
    var t = raiz.dataset.tema === "tinta" ? "papel" : "tinta";
    raiz.dataset.tema = t;
    try { localStorage.setItem("foliomakk-tema", t); } catch (e) {}
  });

  /* ---------- Solapas ---------- */
  var solapas = [["solapa-herr", "panel-herr"], ["solapa-sec", "panel-sec"]];
  solapas.forEach(function (par) {
    document.getElementById(par[0]).addEventListener("click", function () {
      solapas.forEach(function (o) {
        var activa = o[0] === par[0];
        document.getElementById(o[0]).setAttribute("aria-selected", activa ? "true" : "false");
        document.getElementById(o[1]).hidden = !activa;
      });
    });
  });

  /* ---------- Archivos ---------- */
  var archivos = []; // {id, file, tipo, url}
  var siguienteId = 1;
  var zona = document.getElementById("zona");
  var lista = document.getElementById("lista");
  var selector = document.getElementById("selector");
  var estado = document.getElementById("estado");
  var nota = document.getElementById("nota");

  var OFFICE = /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf|txt|csv)$/i;
  function tipoDe(f) {
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) return "pdf";
    if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|tiff?|heic)$/i.test(f.name)) return "img";
    if (OFFICE.test(f.name)) return "office";
    return "otro";
  }
  var NOMBRE_TIPO = { pdf: "PDF", img: "imágenes", office: "documentos de Word, Excel o PowerPoint", otro: "otros archivos" };

  function peso(b) {
    var mb = b / 1048576;
    if (mb < 0.1) return Math.max(1, Math.round(b / 1024)) + " KB";
    return mb.toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " MB";
  }

  function agregar(files) {
    Array.prototype.forEach.call(files, function (f) {
      var t = tipoDe(f);
      archivos.push({ id: siguienteId++, file: f, tipo: t, url: t === "img" ? URL.createObjectURL(f) : null });
    });
    pintar();
    lista.scrollTop = lista.scrollHeight; // mostrar los recién agregados
  }
  function quitar(id) {
    archivos = archivos.filter(function (a) { if (a.id === id && a.url) URL.revokeObjectURL(a.url); return a.id !== id; });
    pintar();
  }

  var MANIJA = '<svg viewBox="0 0 14 18" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.5"/><circle cx="10" cy="4" r="1.5"/><circle cx="4" cy="9" r="1.5"/><circle cx="10" cy="9" r="1.5"/><circle cx="4" cy="14" r="1.5"/><circle cx="10" cy="14" r="1.5"/></svg>';

  function pintar() {
    var scrollPrevio = lista.scrollTop;
    lista.innerHTML = "";
    archivos.forEach(function (a, i) {
      var li = document.createElement("li");
      li.draggable = true;
      li.dataset.id = a.id;
      var mini;
      if (a.url) { mini = document.createElement("img"); mini.src = a.url; mini.alt = ""; }
      else { mini = document.createElement("span"); mini.textContent = (a.file.name.split(".").pop() || "").slice(0, 4).toUpperCase(); }
      mini.className = "mini";
      li.innerHTML = '<span class="manija" title="Arrastrar para cambiar el orden">' + MANIJA + '<span class="num">' + (i + 1) + "</span></span>";
      li.appendChild(mini);
      var nom = document.createElement("span"); nom.className = "nombre"; nom.textContent = a.file.name; li.appendChild(nom);
      var pe = document.createElement("span"); pe.className = "peso"; pe.textContent = peso(a.file.size); li.appendChild(pe);
      var q = document.createElement("button"); q.type = "button"; q.className = "quitar"; q.textContent = "Quitar";
      q.setAttribute("aria-label", "Quitar " + a.file.name);
      q.addEventListener("click", function () { quitar(a.id); });
      li.appendChild(q);
      lista.appendChild(li);
    });
    var n = archivos.length;
    zona.classList.toggle("con-archivos", n > 0);
    lista.classList.toggle("desborda", lista.scrollHeight > lista.clientHeight);
    estado.innerHTML = n === 0 ? "" : n === 1
      ? "<b>1 archivo listo.</b> Elegí abajo la herramienta con la que querés procesarlo."
      : "<b>" + n + " archivos listos.</b> Elegí abajo la herramienta con la que querés procesarlos.";
    lista.scrollTop = scrollPrevio;
    marcarGrilla();
  }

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
    Array.prototype.forEach.call(lista.children, function (x) { x.classList.toggle("destino", x === li); });
  });
  lista.addEventListener("drop", function (e) {
    if (arrastrandoId === null) return;
    e.preventDefault(); e.stopPropagation();
    var li = e.target.closest("li");
    if (li) {
      var desde = archivos.findIndex(function (a) { return a.id === arrastrandoId; });
      var hacia = archivos.findIndex(function (a) { return a.id === +li.dataset.id; });
      var mov = archivos.splice(desde, 1)[0];
      archivos.splice(hacia, 0, mov);
    }
    arrastrandoId = null; pintar();
  });
  lista.addEventListener("dragend", function () { arrastrandoId = null; pintar(); });

  /* Soltar archivos en la zona (y en toda la página) */
  function esArchivos(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  ["dragenter", "dragover"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (!esArchivos(e)) return; e.preventDefault(); zona.classList.add("arrastrando"); });
  });
  document.addEventListener("dragleave", function (e) { if (!e.relatedTarget) zona.classList.remove("arrastrando"); });
  document.addEventListener("drop", function (e) {
    if (!esArchivos(e)) return;
    e.preventDefault(); zona.classList.remove("arrastrando");
    agregar(e.dataTransfer.files);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-elegir]"), function (b) {
    b.addEventListener("click", function () { selector.click(); });
  });
  selector.addEventListener("change", function () { agregar(selector.files); selector.value = ""; });
  document.getElementById("quitar-todos").addEventListener("click", function () {
    archivos.forEach(function (a) { if (a.url) URL.revokeObjectURL(a.url); });
    archivos = []; pintar();
  });

  /* ---------- Grilla: marcada / gris según los archivos ---------- */
  var herramientas = document.querySelectorAll(".herr");
  function motivo(h) {
    var acepta = h.dataset.acepta.split(",");
    var nombre = h.querySelector("span").textContent;
    var cant = +h.dataset.cantidad || 0;
    if (cant && archivos.length !== cant) return nombre + " trabaja con " + cant + " archivos. Soltaste " + archivos.length + ".";
    var fuera = archivos.filter(function (a) { return acepta.indexOf(a.tipo) < 0; });
    if (!fuera.length) return "";
    var lista = acepta.map(function (t) { return NOMBRE_TIPO[t]; }).join(", ");
    return nombre + " recibe solo " + lista + ": " + fuera.map(function (a) { return a.file.name; }).join(", ") + (fuera.length > 1 ? " no entran." : " no entra.");
  }
  function marcarGrilla() {
    var hay = archivos.length > 0;
    nota.hidden = !hay;
    Array.prototype.forEach.call(document.querySelectorAll(".motivo"), function (m) { m.remove(); });
    Array.prototype.forEach.call(herramientas, function (h) {
      var m = hay ? motivo(h) : "";
      h.classList.toggle("marcada", hay && !m);
      h.classList.toggle("gris", hay && !!m);
      h.dataset.motivo = m;
      if (m) h.setAttribute("aria-disabled", "true"); else h.removeAttribute("aria-disabled");
    });
  }
  Array.prototype.forEach.call(herramientas, function (h) {
    h.addEventListener("click", function (e) {
      if (!h.dataset.motivo) return; // la herramienta se abre (página de herramienta: pendiente)
      e.preventDefault();
      var previo = h.nextElementSibling;
      if (previo && previo.classList.contains("motivo")) { previo.remove(); return; }
      var p = document.createElement("p"); p.className = "motivo"; p.setAttribute("role", "status");
      p.textContent = h.dataset.motivo;
      h.insertAdjacentElement("afterend", p);
    });
  });
})();
