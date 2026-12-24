(function() {
  "use strict";
  function T(m, p) {
    return window.FM_F ? FM_F(m, p) : String(m).replace(/\{(\d)\}/g, function(x, n) {
      return p[+n];
    });
  }
  function tal(s) {
    return {
      toString: function() {
        return String(s);
      }
    };
  }
  var FM_ES = window.FM_ES || function(el) {
    return el ? el.textContent : "";
  };
  var $ = function(s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function(c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
      }[c];
    });
  }
  function base(nombre) {
    return nombre.replace(/\.[^.]+$/, "");
  }
  function rangos(texto, total) {
    var out = [], vistos = {};
    String(texto || "").split(/[,;\s]+/).forEach(function(t) {
      var m = t.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a > b) {
        var x = a;
        a = b;
        b = x;
      }
      for (var i = a; i <= b; i++) if (i >= 1 && i <= total && !vistos[i]) {
        vistos[i] = 1;
        out.push(i - 1);
      }
    });
    return out;
  }
  function partesPorRangos(texto, total) {
    var partes = [];
    String(texto || "").split(/[,;]+/).forEach(function(t) {
      var r = rangos(t.trim(), total);
      if (r.length) partes.push(r);
    });
    return partes;
  }
  var medidor = null;
  function anchoTexto1(t, familia) {
    if (!medidor) medidor = document.createElement("canvas").getContext("2d");
    medidor.font = "100px " + (FAMILIA[familia] || FAMILIA.Helvetica);
    return medidor.measureText(t).width / 100;
  }
  function decoMarca(d, vw, vh) {
    var cont = document.createElement("span");
    cont.className = "deco deco-marca";
    cont.style.opacity = d.opacidad;
    if (d.fondo) {
      cont.classList.add("deco-fondo");
      var f0 = document.createElement("img");
      f0.src = d.fondo.url;
      f0.alt = "";
      cont.appendChild(f0);
      return cont;
    }
    var ang = d.modo === "diagonal" || d.modo === "repetida" ? Math.atan2(vh, vw) * 180 / Math.PI : 0;
    var tam = d.tam, ancho, alto, fx = d.factor || 1;
    if (d.img) {
      ancho = vw * d.escala * fx;
      alto = ancho * d.img.alto / d.img.ancho;
    } else {
      var a1 = anchoTexto1(d.texto, d.familia);
      if (d.rel) {
        var tr = ang * Math.PI / 180, co = Math.abs(Math.cos(tr)), si = Math.sin(Math.abs(tr));
        tam = Math.min(d.rel * (d.modo === "diagonal" ? Math.hypot(vw, vh) : vw) / a1, vw * .9 / (a1 * co + .95 * si), vh * .9 / (a1 * si + .95 * co));
      }
      tam *= fx;
      ancho = a1 * tam;
      alto = tam * .72;
    }
    function uno(cx, cy) {
      var e;
      if (d.img) {
        e = document.createElement("img");
        e.src = d.img.url;
        e.alt = "";
        e.style.width = ancho / vw * 100 + "%";
      } else {
        e = document.createElement("span");
        e.textContent = d.texto;
        e.style.fontSize = tam / vw * 100 + "cqw";
        if (d.familia) e.style.fontFamily = FAMILIA[d.familia];
        e.style.color = "rgb(" + d.color.map(function(x) {
          return Math.round(x * 255);
        }).join(",") + ")";
      }
      e.style.left = cx / vw * 100 + "%";
      e.style.top = 100 - cy / vh * 100 + "%";
      e.style.transform = "translate(-50%,-50%) rotate(" + -ang + "deg)";
      cont.appendChild(e);
    }
    if (d.modo === "esquina") uno(vw - 28 - ancho / 2, 28 + alto / 2); else if (d.modo === "repetida") {
      var paso = Math.max(ancho, alto) * 1.6 + 40;
      for (var yy = -vh; yy < vh * 2; yy += paso * .6) for (var xx = -vw; xx < vw * 2; xx += paso) uno(xx + (Math.round(yy / (paso * .6)) % 2 ? paso / 2 : 0), yy);
    } else uno(vw / 2, vh / 2);
    return cont;
  }
  window.FMDeco = function(d, lienzo) {
    if (Array.isArray(d)) {
      var gr = document.createElement("span");
      gr.className = "deco deco-grupo";
      d.forEach(function(x) {
        gr.appendChild(FMDeco(x, lienzo));
      });
      return gr;
    }
    if (d.etiqueta) {
      var et = document.createElement("span");
      et.className = "deco deco-etiqueta";
      et.textContent = d.etiqueta;
      return et;
    }
    if (d.camposNuevos) {
      var cf0 = document.createElement("span");
      cf0.className = "deco deco-objetos";
      cf0.innerHTML = svgCampos(d.camposNuevos, +lienzo.dataset.anchoPt || 595, +lienzo.dataset.altoPt || 842, null);
      return cf0;
    }
    if (d.objetos) {
      var o0 = document.createElement("span");
      o0.className = "deco deco-objetos";
      o0.innerHTML = svgCapas(d.objetos, +lienzo.dataset.anchoPt || 595, +lienzo.dataset.altoPt || 842, d.imgs);
      return o0;
    }
    if (d.filtro) {
      var fl = document.createElement("span");
      fl.className = "deco deco-filtro";
      fl.style.backdropFilter = d.filtro;
      return fl;
    }
    if (d.fusion) {
      var f0 = document.createElement("span");
      f0.className = "deco deco-fusion";
      f0.style.background = "rgb(" + d.color.map(function(x) {
        return Math.round(x * 255);
      }).join(",") + ")";
      f0.style.mixBlendMode = d.fusion;
      if (d.escaneado) f0.classList.add("escaneado");
      return f0;
    }
    if (d.anots) {
      var g0 = document.createElement("span");
      g0.className = "deco deco-anots";
      d.anots.forEach(function(a) {
        var e = document.createElement("span");
        e.className = a.estado;
        e.style.left = a.x * 100 + "%";
        e.style.top = a.y * 100 + "%";
        e.style.width = Math.max(a.w * 100, 2) + "%";
        e.style.height = Math.max(a.h * 100, 1.5) + "%";
        g0.appendChild(e);
      });
      return g0;
    }
    if (d.recorte) {
      var r = d.recorte, s0 = document.createElement("span");
      s0.className = "deco deco-recorte";
      s0.style.left = r[0] * 100 + "%";
      s0.style.top = r[1] * 100 + "%";
      s0.style.width = r[2] * 100 + "%";
      s0.style.height = r[3] * 100 + "%";
      return s0;
    }
    if (d.campos) {
      var vw0 = +lienzo.dataset.anchoPt || 595, g = document.createElement("span");
      g.className = "deco deco-campos";
      d.campos.forEach(function(c) {
        var e = document.createElement("span");
        e.textContent = c.texto;
        e.style.left = c.x * 100 + "%";
        e.style.top = c.y * 100 + "%";
        e.style.width = c.w * 100 + "%";
        e.style.height = c.h * 100 + "%";
        e.style.fontSize = Math.min(c.tam || 12, c.altoPt * (c.tam ? .7 : .62)) / vw0 * 100 + "cqw";
        if (c.centro) e.style.justifyContent = "center";
        if (c.color) e.style.color = cssColor(c.color);
        if (c.fuente) e.style.fontFamily = FAMILIA[c.fuente];
        if (c.negrita) e.style.fontWeight = 700;
        g.appendChild(e);
      });
      return g;
    }
    if (d.firma) {
      var e = document.createElement("img");
      e.className = "deco deco-firma";
      e.src = d.url;
      e.alt = "";
      e.style.left = d.x * 100 + "%";
      e.style.top = d.y * 100 + "%";
      e.style.width = d.w * 100 + "%";
      return e;
    }
    if (d.marca) return decoMarca(d, +lienzo.dataset.anchoPt || 595, +lienzo.dataset.altoPt || 842);
    var vw = +lienzo.dataset.anchoPt || 595, vh = +lienzo.dataset.altoPt || 842;
    var e = document.createElement("span");
    e.className = "deco";
    e.textContent = d.texto;
    if (d.familia === "Times") e.style.fontFamily = "'Times New Roman',Times,serif"; else if (d.familia === "Courier") e.style.fontFamily = "'Courier New',Courier,monospace";
    var escala = 100 / vw;
    e.style.fontSize = d.tam * escala + "cqw";
    e.style.color = "rgb(" + d.color.map(function(x) {
      return Math.round(x * 255);
    }).join(",") + ")";
    var mx = d.margen / vw * 100 + "%", my = d.margen / vh * 100 + "%";
    if (d.h === "izq") e.style.left = mx; else if (d.h === "der") e.style.right = mx; else {
      e.style.left = "50%";
      e.style.transform = "translateX(-50%)";
    }
    if (d.v === "arriba") e.style.top = my; else e.style.bottom = my;
    return e;
  };
  function VistaPaginas(contenedor, conf) {
    this.c = contenedor;
    this.conf = conf || {};
    this.items = [];
    this.sel = {};
    this.ultimo = null;
    this.id = 1;
    this.cargando = 0;
    var self = this;
    contenedor.classList.add("paginas");
    contenedor.innerHTML = '<div class="pag-barra" hidden></div><div class="pag-numeros" hidden><label>Páginas <input type="text" inputmode="numeric" placeholder="por ejemplo 2, 5-8, 12"></label></div><div class="pag-grilla" role="listbox" aria-multiselectable="true"></div><p class="pag-vacio">Soltá un archivo para ver sus páginas.</p>';
    this.grilla = $(".pag-grilla", contenedor);
    $(".pag-numeros input", contenedor).addEventListener("input", function() {
      var total = self.items.length, idx = rangos(this.value, total);
      self.sel = {};
      idx.forEach(function(i) {
        self.sel[self.items[i].id] = 1;
      });
      self.pintarMarcas();
      self.avisar();
    });
    this.grilla.addEventListener("click", function(e) {
      var b = e.target.closest("button[data-acc]"), card = e.target.closest(".pag");
      if (!card) return;
      var id = +card.dataset.id;
      if (b) {
        e.stopPropagation();
        self.accion(b.dataset.acc, id);
        return;
      }
      if (self.conf.seleccion === false) return;
      var veta = function(it) {
        if (self.conf.vetar && self.conf.vetar(it)) {
          if (self.conf.alVetar) self.conf.alVetar(it);
          return true;
        }
        return false;
      };
      if (e.shiftKey && self.ultimo !== null) {
        var a = self.pos(self.ultimo), z = self.pos(id), lo = Math.min(a, z), hi = Math.max(a, z);
        for (var i = lo; i <= hi; i++) if (!self.sel[self.items[i].id] && !veta(self.items[i])) self.sel[self.items[i].id] = 1;
      } else if (self.sel[id]) delete self.sel[id]; else if (!veta(self.items[self.pos(id)])) self.sel[id] = 1;
      self.ultimo = id;
      self.pintarMarcas();
      self.avisar();
    });
    if (this.conf.ordenar) this.activarArrastre();
    if ("ResizeObserver" in window) {
      var esperaTilde = 0;
      new ResizeObserver(function() {
        cancelAnimationFrame(esperaTilde);
        esperaTilde = requestAnimationFrame(function() {
          self.ubicarTildes();
        });
      }).observe(this.grilla);
    }
    this.observador = "IntersectionObserver" in window ? new IntersectionObserver(function(ents) {
      ents.forEach(function(en) {
        if (en.isIntersecting) {
          self.observador.unobserve(en.target);
          self.dibujar(en.target);
        }
      });
    }, {
      rootMargin: "300px"
    }) : null;
  }
  VistaPaginas.prototype.pos = function(id) {
    for (var i = 0; i < this.items.length; i++) if (this.items[i].id === id) return i;
    return -1;
  };
  VistaPaginas.prototype.marcadas = function() {
    var s = this.sel;
    return this.items.filter(function(it) {
      return s[it.id];
    });
  };
  VistaPaginas.prototype.avisar = function() {
    if (this.conf.alCambiar) this.conf.alCambiar(this);
  };
  VistaPaginas.prototype.mostrarNumeros = function(si) {
    $(".pag-numeros", this.c).hidden = !si;
  };
  VistaPaginas.prototype.barra = function(html) {
    var b = $(".pag-barra", this.c);
    b.innerHTML = html || "";
    b.hidden = !html;
    return b;
  };
  VistaPaginas.prototype.cargar = function(archivos) {
    var self = this, ticket = ++this.cargando;
    var claveAnt = {};
    this.items.forEach(function(it) {
      if (!it.blanco) claveAnt[it.aid + ":" + it.p] = it;
    });
    return Promise.all(archivos.map(function(a) {
      if (a.tipo === "pdf") return FMMotor.contarPaginas(a).then(function(n) {
        return n;
      }, function(e) {
        if (e && (e.codigo === "contrasena" || e.codigo === "clave-mal")) FM.pedirClave(a, e.codigo);
        return 0;
      });
      return Promise.resolve(a.tipo === "img" ? 1 : 0);
    })).then(function(cuentas) {
      if (ticket !== self.cargando) return;
      var nuevos = [];
      archivos.forEach(function(a, f) {
        for (var p = 0; p < cuentas[f]; p++) {
          var ant = claveAnt[a.id + ":" + p];
          if (ant) nuevos.push(ant); else {
            var it = {
              id: self.id++,
              aid: a.id,
              p: p,
              giro: 0,
              a: a
            };
            nuevos.push(it);
            if (self.conf.nuevasMarcadas && self.conf.nuevasMarcadas()) self.sel[it.id] = 1;
          }
        }
      });
      if (self.conf.conservarOrden && self.items.length) {
        var porClave = {};
        nuevos.forEach(function(it) {
          porClave[it.aid + ":" + it.p] = it;
        });
        var quedan = self.items.filter(function(it) {
          return it.blanco || porClave[it.aid + ":" + it.p] || it.dup && porClave[it.aid + ":" + it.p] !== undefined;
        });
        quedan = self.items.filter(function(it) {
          return it.blanco || archivos.some(function(a) {
            return a.id === it.aid;
          });
        });
        var ya = {};
        quedan.forEach(function(it) {
          if (!it.blanco && !it.dup) ya[it.aid + ":" + it.p] = 1;
        });
        nuevos.forEach(function(it) {
          if (!ya[it.aid + ":" + it.p]) quedan.push(it);
        });
        nuevos = quedan;
      }
      var vivos = {};
      nuevos.forEach(function(it) {
        vivos[it.id] = 1;
      });
      Object.keys(self.sel).forEach(function(id) {
        if (!vivos[id]) delete self.sel[id];
      });
      self.items = nuevos;
      self.pintar();
      self.avisar();
      return self;
    });
  };
  VistaPaginas.prototype.indiceArchivo = function(aid) {
    var l = FM.archivos();
    for (var i = 0; i < l.length; i++) if (l[i].id === aid) return i;
    return -1;
  };
  VistaPaginas.prototype.pintar = function() {
    var self = this, g = this.grilla, conf = this.conf;
    $(".pag-vacio", this.c).hidden = this.items.length > 0;
    g.innerHTML = "";
    var varios = FM.archivos().length > 1, ultimoAid = null;
    this.items.forEach(function(it, i) {
      var d = document.createElement("div");
      d.className = "pag";
      d.dataset.id = it.id;
      d.setAttribute("role", "option");
      if (!it.blanco) d.dataset.aid = it.aid;
      if (conf.ordenar) d.draggable = true;
      var etiqueta = it.blanco ? "En blanco" : varios && it.aid !== ultimoAid ? (it.a.original || it.a.file).name : "";
      if (!it.blanco) ultimoAid = it.aid;
      d.innerHTML = '<div class="pag-hoja"><div class="pag-giro"></div><span class="pag-tilde" aria-hidden="true"></span><span class="pag-tachado" aria-hidden="true"></span></div>' + '<div class="pag-pie"><span class="pag-num">' + (i + 1) + "</span>" + (etiqueta ? '<span class="pag-arch" title="' + esc(etiqueta) + '">' + esc(etiqueta) + "</span>" : "") + "</div>" + (conf.acciones ? '<div class="pag-acciones">' + conf.acciones.map(function(a) {
        return '<button type="button" data-acc="' + a[0] + '" aria-label="' + a[1] + '" title="' + a[1] + '">' + a[2] + "</button>";
      }).join("") + "</div>" : "");
      g.appendChild(d);
      if (self.observador) self.observador.observe(d); else self.dibujar(d);
    });
    this.pintarMarcas();
    if (FM.marcarLista) FM.marcarLista();
  };
  VistaPaginas.prototype.dibujar = function(d) {
    var it = this.items[this.pos(+d.dataset.id)], hoja = $(".pag-giro", d);
    if (!it) return;
    if (it.blanco) {
      hoja.innerHTML = '<div class="pag-blanca"></div>';
      this.pintarGiro(d, it);
      return;
    }
    if (it.a.tipo === "img") {
      var self0 = this, l0 = document.createElement("span");
      l0.className = "lienzo";
      hoja.innerHTML = "";
      hoja.appendChild(l0);
      lienzoImagen(it.a, 480).then(function(c0) {
        l0.style.width = (c0.width > c0.height * 1.05 ? Math.round(120 * c0.width / c0.height) : 120) + "px";
        l0.appendChild(c0);
        self0.decorar(d);
        self0.pintarGiro(d, it);
      }, function() {});
    } else {
      var self = this;
      var sinF = this.conf.sinFormularios;
      var capas = this.conf.capas ? this.conf.capas(it) : null;
      FMMotor.dibujar(it.a, it.p, 120, 0, sinF, capas).then(function(c) {
        return c.width > c.height * 1.05 ? FMMotor.dibujar(it.a, it.p, Math.round(120 * c.width / c.height), 0, sinF, capas) : c;
      }).then(function(c) {
        hoja.innerHTML = "";
        var l = document.createElement("span");
        l.className = "lienzo";
        l.style.width = c.style.width;
        l.appendChild(c);
        hoja.appendChild(l);
        self.decorar(d);
        self.pintarGiro(d, it);
      }).catch(function() {
        hoja.textContent = "?";
      });
    }
    this.pintarGiro(d, it);
  };
  VistaPaginas.prototype.decorar = function(d) {
    var l = $(".lienzo", d);
    if (!l) return;
    $$(".deco", l).forEach(function(x) {
      x.remove();
    });
    if (!this.conf.decorar) return;
    var i = this.pos(+d.dataset.id), it = this.items[i];
    var fondo = $("canvas", l) || $("img", l);
    if (fondo && fondo.tagName === "IMG" && !fondo.dataset.anchoPt) return;
    var dec = it && this.conf.decorar(it, i);
    if (dec) l.appendChild(FMDeco(dec, fondo));
  };
  VistaPaginas.prototype.redibujar = function() {
    var self = this;
    $$(".pag", this.grilla).forEach(function(d) {
      self.dibujar(d);
    });
  };
  VistaPaginas.prototype.decorarTodo = function() {
    var self = this;
    $$(".pag", this.grilla).forEach(function(d) {
      self.decorar(d);
    });
    if (window.FMDecorarLista) FMDecorarLista();
  };
  VistaPaginas.prototype.pintarGiro = function(d, it) {
    var hoja = $(".pag-giro", d);
    var esc = this.escalaGiro(d, it);
    hoja.style.transform = it.giro ? "rotate(" + it.giro + "deg)" + (esc !== 1 ? " scale(" + esc.toFixed(3) + ")" : "") : "";
    this.ubicarTilde(d, it);
  };
  VistaPaginas.prototype.escalaGiro = function(d, it) {
    var caja = $(".pag-hoja", d), h = $(".pag-giro > .lienzo, .pag-giro > img, .pag-blanca", d);
    if (!it || !it.giro || !(it.giro % 180) || !caja || !h || !h.offsetWidth) return 1;
    var W = caja.clientWidth, H = caja.clientHeight, w = h.offsetWidth, al = h.offsetHeight;
    return Math.min(W / al, H / w);
  };
  VistaPaginas.prototype.ubicarTilde = function(d, it) {
    var caja = $(".pag-hoja", d), h = $(".pag-giro > .lienzo, .pag-giro > img, .pag-blanca", d);
    if (!caja || !h || !h.offsetWidth) return;
    var w = h.offsetWidth, al = h.offsetHeight;
    if (it && it.giro && it.giro % 180) {
      var t = w, e = this.escalaGiro(d, it);
      w = al * e;
      al = t * e;
    }
    caja.style.setProperty("--tilde-x", Math.round((caja.clientWidth - w) / 2 - 9) + "px");
    caja.style.setProperty("--tilde-y", Math.round((caja.clientHeight - al) / 2 - 9) + "px");
  };
  VistaPaginas.prototype.ubicarTildes = function() {
    var self = this;
    $$(".pag", this.grilla).forEach(function(d) {
      var it = self.items[self.pos(+d.dataset.id)];
      if (it) self.pintarGiro(d, it);
    });
  };
  VistaPaginas.prototype.pintarMarcas = function() {
    var self = this;
    $$(".pag", this.grilla).forEach(function(d) {
      var id = +d.dataset.id, it = self.items[self.pos(id)];
      d.classList.toggle("marcada", !!self.sel[id]);
      d.setAttribute("aria-selected", self.sel[id] ? "true" : "false");
      d.classList.toggle("tachada", !!(self.sel[id] && self.conf.tachar && self.conf.tachar()));
      if (it) self.pintarGiro(d, it);
      var parte = self.conf.parte ? self.conf.parte(self.pos(id)) : null;
      d.dataset.parte = parte === null ? "" : parte;
      d.classList.toggle("fuera", !!(self.conf.parte && parte === null && self.conf.hayPartes && self.conf.hayPartes()));
      d.classList.toggle("corte", !!(self.conf.parte && self.pos(id) > 0 && parte !== self.conf.parte(self.pos(id) - 1)));
    });
    $$(".pag-num", this.grilla).forEach(function(n, i) {
      n.textContent = i + 1;
    });
  };
  VistaPaginas.prototype.accion = function(acc, id) {
    var i = this.pos(id), it = this.items[i];
    if (acc === "girar") {
      it.giro = (it.giro + 90) % 360;
      this.pintarMarcas();
    }
    if (acc === "duplicar") {
      var c = {
        id: this.id++,
        aid: it.aid,
        p: it.p,
        giro: it.giro,
        a: it.a,
        blanco: it.blanco,
        dup: true
      };
      this.items.splice(i + 1, 0, c);
      this.pintar();
    }
    if (acc === "borrar") {
      this.items.splice(i, 1);
      delete this.sel[id];
      this.pintar();
    }
    this.avisar();
  };
  VistaPaginas.prototype.activarArrastre = function() {
    var self = this, mov = null;
    this.grilla.addEventListener("dragstart", function(e) {
      var d = e.target.closest(".pag");
      if (!d) return;
      var id = +d.dataset.id;
      mov = self.sel[id] ? self.marcadas().map(function(x) {
        return x.id;
      }) : [ id ];
      e.dataTransfer.effectAllowed = "move";
      try {
        e.dataTransfer.setData("text/plain", "foliomakk-paginas");
      } catch (x) {}
      mov.forEach(function(m) {
        var el = $('.pag[data-id="' + m + '"]', self.grilla);
        if (el) el.classList.add("arrastrada");
      });
    });
    this.grilla.addEventListener("dragover", function(e) {
      if (!mov) return;
      e.preventDefault();
      var d = e.target.closest(".pag");
      $$(".pag", self.grilla).forEach(function(x) {
        x.classList.toggle("destino", x === d);
      });
    });
    this.grilla.addEventListener("drop", function(e) {
      if (!mov) return;
      e.preventDefault();
      e.stopPropagation();
      var d = e.target.closest(".pag");
      var moviendo = self.items.filter(function(it) {
        return mov.indexOf(it.id) >= 0;
      });
      var resto = self.items.filter(function(it) {
        return mov.indexOf(it.id) < 0;
      });
      var k = d ? resto.findIndex(function(it) {
        return it.id === +d.dataset.id;
      }) : resto.length;
      if (k < 0) k = resto.length;
      self.items = resto.slice(0, k).concat(moviendo, resto.slice(k));
      mov = null;
      self.pintar();
      self.avisar();
    });
    this.grilla.addEventListener("dragend", function() {
      mov = null;
      $$(".pag", self.grilla).forEach(function(x) {
        x.classList.remove("arrastrada", "destino");
      });
    });
  };
  VistaPaginas.prototype.ref = function(it, giroExtra) {
    if (it.blanco) return {
      blanco: true,
      ancho: 595.28,
      alto: 841.89
    };
    return {
      f: this.indiceArchivo(it.aid),
      p: it.p,
      giro: ((it.giro || 0) + (giroExtra || 0)) % 360
    };
  };
  function nada(h, texto) {
    var a = $("#aviso-herr");
    if (texto) {
      window.FM_NADA = texto;
      if (h._nada !== texto || a && FM_ES(a) !== texto) FM.aviso(texto);
      h._nada = texto;
      FM.botonHabilitado(false);
      return true;
    }
    window.FM_NADA = null;
    if (h._nada) {
      if (a && FM_ES(a) === h._nada) FM.aviso("");
      h._nada = null;
    }
    return false;
  }
  function nombreBase() {
    var a = FM.archivos()[0];
    return a ? base(a.file.name) : "foliomakk";
  }
  function aImagenLectura(a, p) {
    var dibujar = function(ppp) {
      return FMMotor.aImagen(a, p, ppp, "image/png").then(function(r) {
        r.ppp = ppp;
        return r;
      });
    };
    return FMMotor.medidas(a, p).then(function(md) {
      return dibujar(Math.min(300, 5e3 * 72 / Math.max(md.w, md.h, 1)));
    }, function() {
      return dibujar(300);
    });
  }
  function pararParaOcr(a, p, blob, ab, avance) {
    var med = null;
    return createImageBitmap(blob).then(function(bm) {
      med = {
        W: bm.width,
        H: bm.height
      };
      return FMMotor.orientacion(a, p, function(h, t) {
        if (avance) avance(0, 0, "Descargando el detector de orientación: " + Math.round(h / t * 100) + " %.");
      }).then(function(g) {
        return FMMotor.enderezarParaOcr(bm, g || 0);
      }, function() {
        return FMMotor.enderezarParaOcr(bm, 0);
      });
    }).then(function(d) {
      return d ? {
        ab: d.bytes,
        W: d.w,
        H: d.h,
        giro: d.giro,
        ang: d.ang
      } : {
        ab: ab,
        W: med.W,
        H: med.H,
        giro: 0,
        ang: 0
      };
    });
  }
  function lienzoImagen(a, lado, factor) {
    return FMMotor.bitmap(a.file, lado || 2e3).then(function(b) {
      var c = document.createElement("canvas");
      c.width = b.width;
      c.height = b.height;
      c.getContext("2d").drawImage(b, 0, 0);
      var e = factor != null ? factor : a.ppp ? 72 / a.ppp : .75;
      c.dataset.anchoPt = b.ancho * e;
      c.dataset.altoPt = b.alto * e;
      return c;
    });
  }
  function montarVista(contenedor, conf) {
    var v = new VistaPaginas(contenedor, conf);
    var recargar = function() {
      v.cargar(FM.archivos());
    };
    FM.alCambiarArchivos(recargar);
    recargar();
    return v;
  }
  function extraerBorrar(slug) {
    return {
      montar: function(cont) {
        var modo = function() {
          var r = $(".opc-visible input:checked");
          return r ? +r.value : 0;
        };
        var self = this, avisoLleno = "", recienVetada = false;
        var lleno = function() {
          if (modo() !== 2) return null;
          var arch = FM.archivos();
          for (var k = 0; k < arch.length; k++) {
            var suyas = v.items.filter(function(it) {
              return it.aid === arch[k].id;
            });
            if (suyas.length && suyas.every(function(it) {
              return v.sel[it.id];
            })) return arch[k];
          }
          return null;
        };
        var textoLleno = function(a) {
          return (a.original || a.file).name + ": tiene que quedar al menos una página.";
        };
        var revisarLleno = function() {
          var a = lleno();
          if (a) {
            avisoLleno = textoLleno(a);
            FM.aviso(avisoLleno);
            FM.botonHabilitado(false);
          } else if (avisoLleno && recienVetada) recienVetada = false; else if (avisoLleno) {
            avisoLleno = "";
            FM.aviso("");
          }
        };
        this.bloqueado = function() {
          return !!lleno();
        };
        var v = montarVista(cont, {
          tachar: function() {
            return modo() === 2;
          },
          vetar: function(it) {
            return modo() === 2 && v.items.every(function(x) {
              return x.aid !== it.aid || x === it || v.sel[x.id];
            });
          },
          alVetar: function(it) {
            var a = FM.archivos().filter(function(x) {
              return x.id === it.aid;
            })[0];
            if (a) {
              avisoLleno = textoLleno(a);
              recienVetada = true;
              FM.aviso(avisoLleno);
            }
          },
          alCambiar: function(vv) {
            FM.marcadas(vv.marcadas().length);
            revisarLleno();
            if (ejemplo) ejemplo();
          }
        });
        var aplicarEleccion = function() {
          v.mostrarNumeros(/^Escribiendo/.test(FM.opcion("Cómo elegir") || ""));
        };
        FM.alCambiarOpcion(function() {
          aplicarEleccion();
          v.pintarMarcas();
        });
        var fs = $(".opc-visible");
        if (fs) fs.addEventListener("change", function() {
          v.pintarMarcas();
          FM.condicionar();
          revisarLleno();
        });
        aplicarEleccion();
        if (slug === "borrar-paginas") {
          var marcarBlancas = function() {
            if (!/^Que se marquen solas/.test(FM.opcion("Páginas en blanco") || "")) return;
            v.items.forEach(function(it) {
              if (it.a && it.a.tipo === "pdf") FMMotor.enBlanco(it.a, it.p).then(function(b) {
                if (b && !v.sel[it.id] && !(modo() === 2 && v.conf.vetar(it))) {
                  v.sel[it.id] = 1;
                  v.pintarMarcas();
                  v.avisar();
                }
              });
            });
          };
          var cargarOriginal = v.cargar.bind(v);
          v.cargar = function(a) {
            return cargarOriginal(a).then(function(r) {
              marcarBlancas();
              return r;
            });
          };
          v.cargar(FM.archivos());
        }
        var ejemplo = function() {
          var m = modo(), b = nombreBase(), n = FM.archivos().length, sueltos = n > 1 && !/^Todos juntos/.test(FM.opcion("Resultado") || "");
          FM.nombreFinal(m === 1 ? n > 1 ? (self.v && self.v.marcadas().length || n) + "-paginas.zip" : b + "-paginas.zip" : sueltos ? n + (m === 0 ? "-pdf-paginas.zip" : "-pdf-sin-paginas.zip") : m === 0 ? b + "-paginas.pdf" : b + "-sin-paginas.pdf");
        };
        FM.alCambiarArchivos(ejemplo);
        FM.alCambiarOpcion(ejemplo);
        if (fs) fs.addEventListener("change", ejemplo);
        ejemplo();
        this.v = v;
        this.modo = modo;
      },
      procesar: function() {
        var v = this.v, m = this.modo(), sel = v.marcadas(), b = nombreBase(), arch = FM.archivos();
        if (!sel.length || this.bloqueado && this.bloqueado()) return;
        var juntos = arch.length < 2 || /^Todos juntos/.test(FM.opcion("Resultado") || "");
        var deArchivo = function(lista) {
          var g = arch.map(function(a) {
            return {
              a: a,
              items: []
            };
          });
          lista.forEach(function(it) {
            var k = v.indiceArchivo(it.aid);
            if (g[k]) g[k].items.push(it);
          });
          return g.filter(function(x) {
            return x.items.length;
          });
        };
        var nPag = function(it) {
          return (it.p || 0) + 1;
        };
        if (m === 1) {
          var sueltas = sel.map(function(it) {
            var a = arch[v.indiceArchivo(it.aid)];
            return {
              nombre: (arch.length > 1 && a ? base(a.file.name) : b) + "-pagina-" + (arch.length > 1 ? nPag(it) : v.pos(it.id) + 1) + ".pdf",
              items: [ v.ref(it) ]
            };
          });
          return FM.procesar(sueltas, {
            zip: true,
            nombreZip: FM.nombreFinal(arch.length > 1 ? sueltas.length + "-paginas.zip" : b + "-paginas.zip")
          });
        }
        var lista = m === 0 ? sel : v.items.filter(function(it) {
          return !v.sel[it.id];
        });
        if (m !== 0 && !lista.length) return FM.aviso("Elegiste todas las páginas: no quedaría ninguna.");
        var suf = m === 0 ? "-paginas.pdf" : "-sin-paginas.pdf";
        if (juntos) return FM.procesar([ {
          nombre: FM.nombreFinal(b + suf),
          items: lista.map(function(it) {
            return v.ref(it);
          })
        } ]);
        var salidas = deArchivo(lista).map(function(x) {
          return {
            nombre: base(x.a.file.name) + suf,
            items: x.items.map(function(it) {
              return v.ref(it);
            })
          };
        });
        return FM.procesar(salidas, {
          zip: true,
          nombreZip: FM.nombreFinal(arch.length + (m === 0 ? "-pdf-paginas.zip" : "-pdf-sin-paginas.zip"))
        });
      }
    };
  }
  var unir = {
    montar: function(cont) {
      var eligiendo = function() {
        return /^Elegir/.test(FM.opcion("Páginas") || "");
      };
      var v = montarVista(cont, {
        alCambiar: function() {}
      });
      var self = this;
      var aplicar = function() {
        cont.hidden = !eligiendo();
        if (eligiendo() && !Object.keys(v.sel).length) {
          v.items.forEach(function(it) {
            v.sel[it.id] = 1;
          });
          v.pintarMarcas();
        }
        var uno = FM.archivos().length === 1 && !eligiendo() && !/^Agregar/.test(FM.opcion("Marcadores") || "") && !/^Fijarlos/.test(FM.opcion("Formularios") || "");
        if (!nada(self, uno ? "Para unir hacen falta al menos dos archivos." : null)) FM.botonHabilitado(FM.archivos().length > 0);
      };
      FM.alCambiarArchivos(aplicar);
      var cargarOriginal = v.cargar.bind(v);
      v.cargar = function(a) {
        return cargarOriginal(a).then(function(r) {
          aplicar();
          return r;
        });
      };
      FM.alCambiarOpcion(aplicar);
      aplicar();
      var ejemplo = function() {
        FM.nombreFinal(nombreBase() + "-unido.pdf");
      };
      FM.alCambiarArchivos(ejemplo);
      ejemplo();
      this.v = v;
      this.eligiendo = eligiendo;
    },
    procesar: function() {
      var v = this.v, arch = FM.archivos(), items = [], blanco = /blanco/.test(FM.opcion("Separación") || "");
      if (arch.length < 1) return;
      var ultimoAid = null;
      v.items.forEach(function(it) {
        if (this.eligiendo() && !v.sel[it.id]) return;
        if (blanco && ultimoAid !== null && it.aid !== ultimoAid) items.push({
          blanco: true,
          ancho: 595.28,
          alto: 841.89
        });
        ultimoAid = it.aid;
        items.push(v.ref(it));
      }, this);
      if (!items.length) return;
      var mod = FM.opcion("Marcadores") || "", form = /^Fijarlos/.test(FM.opcion("Formularios") || "") ? "fijar" : "conservar";
      var dondeQuedo = {}, primera = {}, orden = [];
      items.forEach(function(r, k) {
        if (r.blanco) return;
        var a = arch[r.f];
        if (!(a.id in primera)) {
          primera[a.id] = k;
          orden.push(a);
        }
        dondeQuedo[a.id + ":" + r.p] = k;
      });
      var listas = /^Conservar/.test(mod) ? Promise.all(orden.map(function(a) {
        return a.tipo === "pdf" ? FMMotor.marcadores(a).catch(function() {
          return [];
        }) : Promise.resolve([]);
      })) : Promise.resolve(null);
      var nombre = FM.nombreFinal(nombreBase() + "-unido.pdf");
      return listas.then(function(ls) {
        var lista = [];
        if (ls) orden.forEach(function(a, q) {
          (ls[q] || []).forEach(function(mk) {
            var k = dondeQuedo[a.id + ":" + mk.pagina];
            if (k == null) {
              var pk = Object.keys(dondeQuedo).filter(function(c) {
                return c.indexOf(a.id + ":") === 0 && +c.split(":")[1] >= mk.pagina;
              }).map(function(c) {
                return dondeQuedo[c];
              });
              k = pk.length ? Math.min.apply(null, pk) : null;
            }
            if (k != null) lista.push({
              titulo: mk.titulo,
              pagina: k,
              nivel: mk.nivel
            });
          });
        }); else if (/^Agregar/.test(mod)) orden.forEach(function(a) {
          lista.push({
            titulo: base(a.file.name),
            pagina: primera[a.id],
            nivel: 0
          });
        });
        return FM.procesar([ {
          nombre: nombre,
          items: items,
          marcadoresLista: lista.length ? lista : null,
          formularios: form
        } ]);
      });
    }
  };
  var intercalar = {
    opcion: function(rotulo, valor, h) {
      return rotulo === "Segundo archivo" ? h.grupo("Segundo archivo", [ "En orden", "Al revés" ]) : null;
    },
    montar: function(cont) {
      var self = this, v = montarVista(cont, {
        seleccion: false,
        alCambiar: function() {}
      });
      var acomodar = function() {
        var arch = FM.archivos(), grupos = arch.map(function(a) {
          return v.items.filter(function(it) {
            return it.aid === a.id && !it.blanco;
          }).sort(function(x, y) {
            return x.p - y.p;
          });
        });
        if (arch.length === 2 && /^Al revés/.test(FM.opcion("Segundo archivo") || "")) grupos[1].reverse();
        var r = [], max = Math.max.apply(null, grupos.map(function(g) {
          return g.length;
        }).concat([ 0 ]));
        for (var i = 0; i < max; i++) grupos.forEach(function(g) {
          if (g[i]) r.push(g[i]);
        });
        v.items = r;
        v.pintar();
        if (nada(self, arch.length === 1 ? "Para intercalar hacen falta al menos dos archivos." : null)) return;
        FM.botonHabilitado(arch.length > 1 && r.length > 0);
        var cuentas = grupos.map(function(g) {
          return g.length;
        }), min = Math.min.apply(null, cuentas);
        if (arch.length < 2 || cuentas.every(function(c) {
          return c === min;
        })) {
          if (self._aviso && FM_ES($("#aviso-herr")) === self._aviso) FM.aviso("");
          self._aviso = null;
          return;
        }
        var t;
        if (arch.length === 2) {
          var chico = cuentas[0] < cuentas[1] ? 0 : 1, grande = 1 - chico, d = cuentas[grande] - cuentas[chico];
          t = arch[chico].file.name + " tiene " + cuentas[chico] + (cuentas[chico] === 1 ? " página y " : " páginas y ") + arch[grande].file.name + " tiene " + cuentas[grande] + ": " + (d === 1 ? "la última de " + arch[grande].file.name + " sale sola." : "las últimas " + d + " de " + arch[grande].file.name + " salen seguidas.");
        } else t = "No todos tienen la misma cantidad de páginas: cuando a uno se le terminan, siguen los demás.";
        self._aviso = t;
        FM.aviso(t);
      };
      var cargarOriginal = v.cargar.bind(v);
      v.cargar = function(a) {
        return cargarOriginal(a).then(function(r) {
          acomodar();
          return r;
        });
      };
      FM.alCambiarArchivos(acomodar);
      FM.alCambiarOpcion(acomodar);
      var ejemplo = function() {
        FM.nombreFinal(nombreBase() + "-intercalado.pdf");
      };
      FM.alCambiarArchivos(ejemplo);
      ejemplo();
      this.v = v;
      acomodar();
    },
    procesar: function() {
      var v = this.v;
      if (FM.archivos().length < 2 || !v.items.length) return;
      return FM.procesar([ {
        nombre: FM.nombreFinal(nombreBase() + "-intercalado.pdf"),
        items: v.items.map(function(it) {
          return v.ref(it);
        })
      } ]);
    }
  };
  var dividir = {
    opcion: function(rotulo) {
      return rotulo === "Nombres de las partes" ? "" : null;
    },
    montar: function(cont) {
      var self = this;
      this.marc = {};
      var v = montarVista(cont, {
        parte: function(i) {
          var p = self.partes();
          for (var k = 0; k < p.length; k++) if (p[k].indexOf(i) >= 0) return k + 1;
          return null;
        },
        hayPartes: function() {
          return self.partes().length > 0;
        },
        alCambiar: function() {
          self.estado();
        }
      });
      this.v = v;
      var b = v.barra('<label class="pag-campo" data-campo="rangos">Rangos <input type="text" placeholder="por ejemplo 1-3, 5, 8-10"></label><label class="pag-campo" data-campo="n">Cada <input type="number" data-paso min="1" value="2"> páginas</label>' + '<label class="pag-campo" data-campo="peso">Hasta <input type="number" min="0" step="any" value="5"> MB por parte</label>' + '<label class="pag-campo" data-campo="nombre">Nombre de las partes <input type="text" spellcheck="false"></label>');
      $$("input", b).forEach(function(i) {
        i.addEventListener("input", function() {
          i.dataset.tocado = "1";
          v.pintarMarcas();
          self.estado();
        });
      });
      FM.alCambiarOpcion(function() {
        self.campos();
        v.pintarMarcas();
        self.estado();
      });
      FM.alCambiarArchivos(function() {
        var n = $('[data-campo="nombre"] input', v.c);
        n.placeholder = (window.FM_NOMBRE || String)(nombreBase() + "-parte");
      });
      $('[data-campo="nombre"] input', v.c).placeholder = (window.FM_NOMBRE || String)(nombreBase() + "-parte");
      this.campos();
    },
    modo: function() {
      return FM.opcion("Cómo dividir") || "";
    },
    campos: function() {
      var m = this.modo();
      $$(".pag-campo", this.v.c).forEach(function(l) {
        var c = l.dataset.campo;
        l.hidden = !(c === "rangos" && /^Por rangos/.test(m) || c === "n" && /^Cada N/.test(m) || c === "peso" && /^Por peso/.test(m) || c === "nombre");
      });
      this.v.conf.seleccion = /^Eligiendo/.test(m);
      $(".pag-barra", this.v.c).hidden = false;
    },
    marcadores: function() {
      var self = this, faltan = false;
      FM.archivos().forEach(function(a) {
        if (a.tipo !== "pdf") return;
        if (!(a.id in self.marc)) {
          self.marc[a.id] = null;
          FMMotor.marcadores(a).then(function(l) {
            self.marc[a.id] = l || [];
          }, function() {
            self.marc[a.id] = [];
          }).then(function() {
            self.v.pintarMarcas();
            self.estado();
          });
        }
        if (self.marc[a.id] === null) faltan = true;
      });
      return !faltan;
    },
    partes: function() {
      var v = this.v, n = v.items.length, m = this.modo(), out = [], i;
      this.titulos = null;
      if (!n) return out;
      if (/^Por rangos/.test(m)) return partesPorRangos($('[data-campo="rangos"] input', v.c).value, n);
      if (/^Cada N/.test(m)) {
        var k = Math.floor(+$('[data-campo="n"] input', v.c).value || 0);
        if (k < 1) return out;
        for (i = 0; i < n; i += k) out.push(range(i, Math.min(n, i + k)));
        return out;
      }
      if (/^Cada página/.test(m)) {
        for (i = 0; i < n; i++) out.push([ i ]);
        return out;
      }
      if (/^Páginas pares/.test(m)) {
        var imp = [], par = [];
        for (i = 0; i < n; i++) (i % 2 ? par : imp).push(i);
        return [ imp, par ].filter(function(x) {
          return x.length;
        });
      }
      if (/^Eligiendo/.test(m)) {
        var cortes = v.marcadas().map(function(it) {
          return v.pos(it.id);
        }).filter(function(p) {
          return p > 0;
        }).sort(function(a, b) {
          return a - b;
        });
        var desde = 0;
        cortes.forEach(function(c) {
          out.push(range(desde, c));
          desde = c;
        });
        out.push(range(desde, n));
        return out;
      }
      if (/^Por marcadores/.test(m)) {
        if (!this.marcadores()) return out;
        var self = this, hay = false, clave = null, titulos = [];
        v.items.forEach(function(it, k) {
          var c = clave, t = null;
          if (!it.blanco) {
            var ms = (self.marc[it.aid] || []).filter(function(x) {
              return !x.nivel;
            }), j = -1;
            if (ms.length) hay = true;
            ms.forEach(function(x, q) {
              if (x.pagina <= it.p) j = q;
            });
            c = it.aid + ":" + j;
            t = j >= 0 ? ms[j].titulo : null;
          }
          if (c !== clave || !out.length) {
            out.push([]);
            titulos.push(t);
            clave = c;
          }
          out[out.length - 1].push(k);
        });
        if (!hay) return [];
        this.titulos = titulos;
        return out;
      }
      return out;
    },
    pesoMax: function() {
      return Math.round((+$('[data-campo="peso"] input', this.v.c).value || 0) * 1048576);
    },
    rangoInicial: function() {
      var c = $('[data-campo="rangos"] input', this.v.c), n = this.v.items.length;
      if (c.dataset.tocado) return;
      var a = Math.ceil(n / 2);
      c.value = !n ? "" : n === 1 ? "1" : (a === 1 ? "1" : "1-" + a) + ", " + (a + 1 === n ? n : a + 1 + "-" + n);
      this.v.pintarMarcas();
    },
    problemasRangos: function() {
      var n = this.v.items.length, quien = FM.archivos().length > 1 ? "entre todos los archivos hay " : "el PDF tiene ", out = [];
      var pag = function(x) {
        return x === 1 ? "1 página" : x + " páginas";
      };
      String($('[data-campo="rangos"] input', this.v.c).value || "").split(/[,;\s]+/).forEach(function(t) {
        if (!t) return;
        var m = t.match(/^(\d+)(?:-(\d+))?$/);
        if (!m) {
          out.push("«" + t + "» no es un rango de páginas.");
          return;
        }
        var a = +m[1], b = m[2] ? +m[2] : a;
        if (a > b) {
          var x = a;
          a = b;
          b = x;
        }
        if (b < 1 || a > n) out.push((a === b ? "La página " : "El rango ") + t + " queda afuera: " + quien + pag(n) + "."); else if (a < 1 || b > n) {
          var d = Math.max(1, a), h = Math.min(n, b);
          out.push("Del rango " + t + " entra" + (d === h ? " la página " + d : "n las páginas " + d + "-" + h) + ": " + quien + pag(n) + ".");
        }
      });
      return out;
    },
    estado: function() {
      var m = this.modo(), v = this.v, n = v.items.length;
      if (/^Por rangos/.test(m)) this.rangoInicial();
      var p = this.partes(), avisos = [], listo = true;
      if (/^Por peso/.test(m)) {
        if (n && !this.pesoMax()) avisos.push("Falta el peso máximo.");
        FM.aviso(avisos.join(" "));
        FM.botonTexto($("#procesar") && $("#procesar").dataset.textoOriginal);
        FM.botonHabilitado(n > 0 && this.pesoMax() > 0);
        return;
      }
      if (/^Por rangos/.test(m) && n) avisos = this.problemasRangos();
      if (/^Cada N/.test(m) && n && !p.length) avisos.push("Falta cuántas páginas va en cada parte.");
      if (/^Por marcadores/.test(m) && n) {
        listo = this.marcadores();
        if (listo && !p.length) avisos.push("El PDF no tiene marcadores.");
      }
      FM.aviso(avisos.join(" "));
      if (!n || !listo) {
        FM.botonTexto($("#procesar") && $("#procesar").dataset.textoOriginal);
        FM.botonHabilitado(false);
        return;
      }
      FM.botonTexto(!p.length ? "Sin partes" : p.length === 1 ? "Dividir en 1 parte" : "Dividir en " + p.length + " partes");
      FM.botonHabilitado(p.length > 0);
    },
    nombre: function() {
      var n = ($('[data-campo="nombre"] input', this.v.c).value || "").trim().replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|]+/g, "-");
      if (n && window.FM_NOMBRE_PROPIO) window.FM_NOMBRE_PROPIO(n);
      return n || nombreBase() + "-parte";
    },
    nombreZip: function() {
      var n = ($('[data-campo="nombre"] input', this.v.c).value || "").trim();
      return (n ? this.nombre() : nombreBase() + "-partes") + ".zip";
    },
    procesar: function() {
      var v = this.v, b = this.nombre(), zip = /ZIP/.test(FM.opcion("Salida") || "");
      if (/^Por peso/.test(this.modo())) {
        var max = this.pesoMax();
        if (!v.items.length || !max) return;
        return FM.procesar([ {
          nombre: b + "-",
          porPeso: max,
          items: v.items.map(function(it) {
            return v.ref(it);
          })
        } ], {
          zip: zip,
          nombreZip: this.nombreZip()
        }).then(function(res) {
          var ps = res && res[0] && res[0].pesadas, mb = function(x) {
            return (x / 1048576).toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", {
              maximumFractionDigits: 1,
              minimumFractionDigits: 1
            }) + " MB";
          };
          if (ps && ps.length === 1) FM.aviso("La parte " + ps[0].parte + " es una sola página y pesa " + mb(ps[0].peso) + ", más que el máximo."); else if (ps && ps.length) FM.aviso("Las partes " + ps.map(function(x, i) {
            return (i && i === ps.length - 1 ? "y " : "") + x.parte + " (" + mb(x.peso) + ")";
          }).join(", ").replace(/, y /, " y ") + " son de una sola página y pesan más que el máximo.");
          return res;
        });
      }
      var p = this.partes(), tit = this.titulos;
      if (!p.length) return;
      var limpio = function(t) {
        return (t || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
      };
      return FM.procesar(p.map(function(idx, k) {
        var t = tit && limpio(tit[k]);
        return {
          nombre: b + "-" + (k + 1) + (t ? " " + t : "") + ".pdf",
          items: idx.map(function(i) {
            return v.ref(v.items[i]);
          })
        };
      }), {
        zip: zip,
        nombreZip: this.nombreZip()
      });
    }
  };
  function range(a, b) {
    var r = [];
    for (var i = a; i < b; i++) r.push(i);
    return r;
  }
  var GIRO = {
    "90° a la derecha": 90,
    "90° a la izquierda": 270,
    "180°": 180
  };
  var rotar = {
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        acciones: [ [ "girar", "Girar", "↻" ] ],
        alCambiar: function() {
          self.boton();
        }
      });
      var v = this.v, cargarOriginal = v.cargar.bind(v);
      v.cargar = function(a) {
        return cargarOriginal(a).then(function(r) {
          self.revisar();
          return r;
        });
      };
      v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest('[data-acc="girar"]') && e.target.closest(".pag");
        if (d) {
          var it = v.items[v.pos(+d.dataset.id)];
          if (it) {
            it.auto = null;
            it.tocada = true;
          }
        }
      }, true);
      FM.alCambiarOpcion(function() {
        self.revisar();
        self.boton();
      });
      var ejemplo = function() {
        var a = FM.archivos();
        FM.nombreFinal(a.length > 1 ? a.length + "-pdf-girados.zip" : nombreBase() + "-girado.pdf");
      };
      FM.alCambiarArchivos(ejemplo);
      ejemplo();
    },
    revisar: function() {
      var self = this, v = this.v, solas = /^Que se marquen solas/.test(FM.opcion("Páginas acostadas o al revés") || "");
      if (!solas) {
        v.items.forEach(function(it) {
          if (it.auto != null && it.giro === it.auto) it.giro = 0;
          it.auto = null;
          it.mirada = false;
        });
        this.ticket = (this.ticket || 0) + 1;
        v.pintarMarcas();
        this.boton();
        FM.aviso("");
        return;
      }
      var faltan = v.items.filter(function(it) {
        return !it.blanco && !it.mirada;
      });
      if (!faltan.length) return;
      var ticket = this.ticket = (this.ticket || 0) + 1, hechas = 0, total = faltan.length, cadena = Promise.resolve();
      faltan.forEach(function(it) {
        it.mirada = true;
        cadena = cadena.then(function() {
          if (ticket !== self.ticket) return;
          FM.aviso("Revisando la orientación de las páginas: " + (hechas + 1) + " de " + total + ".");
          return FMMotor.orientacion(it.a, it.p, function(h, t) {
            if (ticket === self.ticket) FM.aviso("Descargando el detector de orientación: " + Math.round(h / t * 100) + " %.");
          }).then(function(g) {
            hechas++;
            if (ticket !== self.ticket || !g || it.tocada || v.items.indexOf(it) < 0) return;
            it.giro = g;
            it.auto = g;
            v.pintarMarcas();
            self.boton();
          });
        });
      });
      cadena.then(function() {
        if (ticket !== self.ticket) return;
        var n = v.items.filter(function(it) {
          return it.auto;
        }).length;
        FM.aviso(n ? n === 1 ? "Se giró sola 1 página que estaba acostada o al revés." : "Se giraron solas " + n + " páginas que estaban acostadas o al revés." : "No hay páginas acostadas ni al revés.");
        if (!n && !/^Todas/.test(FM.opcion("Qué girar") || "") && !v.marcadas().length) window.FM_NADA = "No hay páginas acostadas ni al revés.";
      });
    },
    boton: function() {
      var todas = /^Todas/.test(FM.opcion("Qué girar") || ""), hay = this.v.marcadas().length || this.v.items.some(function(it) {
        return it.giro;
      });
      FM.botonHabilitado(todas ? this.v.items.length > 0 : hay);
      if (todas || hay) window.FM_NADA = null;
    },
    procesar: function() {
      var v = this.v, todas = /^Todas/.test(FM.opcion("Qué girar") || ""), g = GIRO[FM.opcion("Cuánto")] || 90, arch = FM.archivos();
      var porArchivo = arch.map(function(a) {
        return {
          nombre: base(a.file.name) + "-girado.pdf",
          items: []
        };
      });
      v.items.forEach(function(it) {
        var extra = todas || v.sel[it.id] ? g : 0;
        porArchivo[v.indiceArchivo(it.aid)].items.push(v.ref(it, extra));
      });
      porArchivo = porArchivo.filter(function(s) {
        return s.items.length;
      });
      if (porArchivo.length === 1) porArchivo[0].nombre = FM.nombreFinal(porArchivo[0].nombre);
      return FM.procesar(porArchivo, {
        zip: true,
        nombreZip: porArchivo.length > 1 ? FM.nombreFinal(porArchivo.length + "-pdf-girados.zip") : nombreBase() + "-girados.zip"
      });
    }
  };
  var ordenar = {
    montar: function(cont) {
      var hist = [], adelante = [], restaurando = false, nuevaBase = true;
      var foto = function() {
        return v.items.map(function(it) {
          return Object.assign({}, it);
        });
      };
      var firma = function(l) {
        return JSON.stringify(l.map(function(it) {
          return [ it.id, it.aid, it.p, it.giro, !!it.blanco ];
        }));
      };
      var botones = function() {
        var d = $('[data-o="deshacer"]', b), r = $('[data-o="rehacer"]', b);
        if (d) d.disabled = hist.length < 2;
        if (r) r.disabled = !adelante.length;
      };
      var v = montarVista(cont, {
        ordenar: true,
        conservarOrden: true,
        acciones: [ [ "duplicar", "Duplicar", "⧉" ], [ "girar", "Girar", "↻" ], [ "borrar", "Borrar", "✕" ] ],
        alCambiar: function() {
          FM.botonHabilitado(v.items.length > 0 && !(FM.archivos().length === 1 && hist.length && firma(hist[0]) === firma(foto()) && !nuevaBase));
          if (restaurando) {
            FM.botonHabilitado(v.items.length > 0 && !(FM.archivos().length === 1 && hist.length && firma(hist[0]) === firma(foto())));
            return;
          }
          var f = foto();
          if (nuevaBase) {
            nuevaBase = false;
            hist = [ f ];
            adelante = [];
            botones();
            if (FM.archivos().length === 1) FM.botonHabilitado(false);
            return;
          }
          if (hist.length && firma(hist[hist.length - 1]) === firma(f)) return;
          hist.push(f);
          if (hist.length > 200) hist.shift();
          adelante = [];
          botones();
          FM.botonHabilitado(v.items.length > 0 && !(FM.archivos().length === 1 && firma(hist[0]) === firma(f)));
        }
      });
      FM.alCambiarArchivos(function() {
        nuevaBase = true;
      });
      var volverA = function(l) {
        restaurando = true;
        v.items = l.map(function(it) {
          return Object.assign({}, it);
        });
        v.pintar();
        v.avisar();
        restaurando = false;
        botones();
      };
      var b = v.barra('<button type="button" data-o="blanco">+ Una página en blanco</button><button type="button" data-o="invertir">Invertir el orden</button>' + '<span class="pag-hist"><button type="button" data-o="deshacer" disabled aria-label="Deshacer" title="Deshacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3"/></svg></button>' + '<button type="button" data-o="rehacer" disabled aria-label="Rehacer" title="Rehacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5"/><path d="M20 12H9a5 5 0 0 0 0 10h3"/></svg></button></span>');
      b.addEventListener("click", function(e) {
        var o = e.target.closest("button[data-o]");
        if (!o) return;
        if (o.dataset.o === "deshacer") {
          if (hist.length < 2) return;
          adelante.push(hist.pop());
          volverA(hist[hist.length - 1]);
          return;
        }
        if (o.dataset.o === "rehacer") {
          if (!adelante.length) return;
          var l = adelante.pop();
          hist.push(l);
          volverA(l);
          return;
        }
        if (o.dataset.o === "blanco") v.items.push({
          id: v.id++,
          blanco: true,
          giro: 0
        });
        if (o.dataset.o === "invertir") v.items.reverse();
        v.pintar();
        v.avisar();
      });
      this.v = v;
    },
    procesar: function() {
      var v = this.v;
      if (!v.items.length) return;
      return FM.procesar([ {
        nombre: nombreBase() + "-ordenado.pdf",
        items: v.items.map(function(it) {
          return v.ref(it);
        })
      } ]);
    }
  };
  var RESTRICCION = {
    "No imprimir": "printing",
    "No copiar el texto": "copying",
    "No editar": "modifying",
    "No completar formularios": "fillingForms",
    "No unir ni extraer páginas": "documentAssembly"
  };
  var ponerClave = {
    montar: function(cont) {
      var self = this;
      cont.classList.add("claves");
      cont.innerHTML = '<label>Contraseña <input type="password" data-c="1" autocomplete="new-password"></label>' + '<p class="nota-keyarmor"><a href="https://play.google.com/store/apps/details?id=com.thormakk.keyarmor" target="_blank" rel="noopener" tabindex="-1">KeyArmor</a>, de los creadores de Foliomakk, guarda tus contraseñas cifradas en tu teléfono.</p>' + '<label>Repetila <input type="password" data-c="2" autocomplete="new-password"></label>' + '<label data-dueno hidden>Contraseña para cambiar las restricciones <input type="password" data-c="3" autocomplete="new-password"></label>';
      $$("input", cont).forEach(function(i) {
        i.addEventListener("input", function() {
          self.estado();
        });
      });
      FM.alCambiarOpcion(function() {
        self.estado();
      });
      FM.alCambiarArchivos(function() {
        self.estado();
      });
      this.c = cont;
      this.estado();
    },
    claves: function() {
      var c = this.c;
      return [ 1, 2, 3 ].map(function(n) {
        return $('input[data-c="' + n + '"]', c).value;
      });
    },
    otra: function() {
      return /^Otra/.test(FM.opcion("Contraseña para cambiar las restricciones") || "");
    },
    estado: function() {
      var k = this.claves(), otra = this.otra();
      $("[data-dueno]", this.c).hidden = !otra;
      var distintas = k[1] && k[0] !== k[1];
      FM.aviso(distintas ? "Las contraseñas no coinciden." : "");
      FM.botonHabilitado(FM.archivos().length > 0 && k[0] && k[0] === k[1] && (!otra || k[2]));
    },
    procesar: function() {
      var k = this.claves();
      if (!k[0] || k[0] !== k[1]) return;
      var perm = {
        printing: "highResolution",
        modifying: true,
        copying: true,
        annotating: true,
        fillingForms: true,
        contentAccessibility: true,
        documentAssembly: true
      };
      FM.multi("Restricciones, además").forEach(function(r) {
        var c = RESTRICCION[r];
        if (c) perm[c] = false;
        if (c === "modifying") perm.annotating = false;
      });
      var cifrar = {
        usuario: k[0],
        dueno: this.otra() ? k[2] : k[0],
        permissions: perm
      };
      var arch = FM.archivos(), zip = /ZIP/.test(FM.opcion("Salida") || "");
      return FM.procesar(arch.map(function(a, i) {
        return {
          nombre: base(a.file.name) + "-protegido.pdf",
          doc: i,
          cifrar: cifrar
        };
      }), {
        zip: zip,
        nombreZip: arch.length + "-pdf-protegidos.zip"
      });
    }
  };
  function azar() {
    var b = new Uint8Array(18);
    crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function(x) {
      return (x % 36).toString(36);
    }).join("");
  }
  var NOMBRE_PERMISO = [ [ "PRINT", "imprimir" ], [ "COPY", "copiar el texto" ], [ "MODIFY_CONTENTS", "editar" ], [ "FILL_INTERACTIVE_FORMS", "completar formularios" ], [ "ASSEMBLE", "unir o extraer páginas" ] ];
  var quitarClave = {
    montar: function(cont) {
      var self = this;
      cont.classList.add("claves");
      cont.innerHTML = '<div class="adj-tarjeta qc-tarjeta" hidden><ul class="protecciones"></ul></div>';
      this.c = cont;
      this.info = {};
      this.ok = {};
      this.esperas = {};
      cont.addEventListener("input", function(e) {
        var inp = e.target.closest("input[data-id]");
        if (!inp) return;
        var a = self.archivo(+inp.dataset.id);
        if (!a) return;
        a.clave = inp.value || null;
        self.ok[a.id] = false;
        inp.dataset.propia = inp.value ? "1" : "";
        self.estadoFila(a.id, "");
        self.boton();
        clearTimeout(self.esperas[a.id]);
        if (!inp.value) return;
        self.esperas[a.id] = setTimeout(function() {
          self.probar(a, inp.value, true);
        }, 400);
      });
      var revisar = function() {
        var arch = FM.archivos();
        Promise.all(arch.map(function(a) {
          return self.info[a.id] ? Promise.resolve(self.info[a.id]) : FMMotor.proteccion(a).then(function(r) {
            self.info[a.id] = r;
            return r;
          }, function() {
            return null;
          });
        })).then(function(rs) {
          self.pintar(arch, rs);
        });
      };
      FM.alCambiarArchivos(revisar);
      revisar();
      FM.alCambiarOpcion(function() {
        self.boton();
      });
    },
    archivo: function(id) {
      return FM.archivos().filter(function(a) {
        return a.id === id;
      })[0];
    },
    campo: function(id) {
      return $('input[data-id="' + id + '"]', this.c);
    },
    estadoFila: function(id, cual) {
      var e = $('.qc-estado[data-id="' + id + '"]', this.c);
      if (!e) return;
      e.className = "qc-estado" + (cual ? " qc-" + cual : "");
      e.dataset.id = id;
      e.textContent = cual === "ok" ? "✓ Correcta" : cual === "mal" ? "No es correcta" : "";
    },
    probar: function(a, v, contagiar) {
      var self = this;
      return FMMotor.contarPaginas({
        file: a.file,
        tipo: "pdf",
        clave: v
      }).then(function() {
        return true;
      }, function() {
        return false;
      }).then(function(bien) {
        var inp = self.campo(a.id);
        if (!inp || inp.value !== v || !self.archivo(a.id)) return;
        self.ok[a.id] = bien;
        self.estadoFila(a.id, bien ? "ok" : "mal");
        if (bien) {
          a.clave = v;
          a.lienzo = null;
          a.dibujando = false;
          FM.repintarLista();
        }
        if (contagiar) FM.archivos().forEach(function(o) {
          var r = self.info[o.id], c = self.campo(o.id);
          if (o.id === a.id || !r || !r.abrir || !c || self.ok[o.id] || c.dataset.propia) return;
          c.value = v;
          o.clave = v;
          self.probar(o, v, false);
        });
        self.boton();
      });
    },
    pintar: function(arch, rs) {
      var self = this, ul = $(".protecciones", this.c);
      ul.innerHTML = arch.map(function(a, i) {
        var r = rs[i], t;
        if (!r) t = "No se pudo leer."; else if (r.abrir) t = "Pide contraseña para abrirlo."; else if (r.permisos) {
          var F = FMMotor.PERMISO(), tiene = function(v) {
            return r.permisos.has ? r.permisos.has(v) : r.permisos.indexOf(v) >= 0;
          };
          var no = NOMBRE_PERMISO.filter(function(n) {
            return !tiene(F[n[0]]);
          }).map(function(n) {
            return n[1];
          });
          t = no.length ? "No deja " + no.join(", ").replace(/, ([^,]*)$/, " ni $1") + "." : "Tiene protección, sin restricciones.";
        } else t = "No tiene contraseña ni restricciones.";
        var campo = r && r.abrir ? '<span class="qc-clave"><input type="password" data-id="' + a.id + '" aria-label="Contraseña de ' + esc(a.file.name) + '" placeholder="Contraseña" autocomplete="current-password"' + (a.clave ? ' value="' + esc(a.clave) + '"' : "") + '><span class="qc-estado" data-id="' + a.id + '"></span></span>' : "";
        return '<li><span class="qc-info"><b>' + esc(a.file.name) + "</b><span>" + esc(t) + "</span></span>" + campo + "</li>";
      }).join("");
      $(".qc-tarjeta", this.c).hidden = !arch.length;
      arch.forEach(function(a, i) {
        if (rs[i] && rs[i].abrir && self.ok[a.id]) self.estadoFila(a.id, "ok");
      });
      this.boton();
    },
    afecta: function(r) {
      var modo = FM.opcion("Qué quitar") || "Todo";
      return !!r && (/^Solo la contraseña/.test(modo) ? r.abrir : r.abrir || !!r.permisos);
    },
    boton: function() {
      var self = this, arch = FM.archivos(), conocidos = arch.filter(function(a) {
        return self.info[a.id];
      });
      if (arch.length && conocidos.length === arch.length && !arch.some(function(a) {
        return self.afecta(self.info[a.id]);
      })) {
        var soloAbrir = /^Solo la contraseña/.test(FM.opcion("Qué quitar") || "");
        nada(this, arch.length === 1 ? soloAbrir ? "Este PDF no pide contraseña para abrirlo: no hay nada que quitar." : "Este PDF no tiene contraseña ni restricciones: no hay nada que quitar." : soloAbrir ? "Ninguno pide contraseña para abrirlo: no hay nada que quitar." : "Ninguno tiene contraseña ni restricciones: no hay nada que quitar.");
        return;
      }
      nada(this, null);
      FM.botonHabilitado(arch.length > 0 && arch.every(function(a) {
        var r = self.info[a.id];
        return r && (!r.abrir || self.ok[a.id]);
      }));
    },
    procesar: function() {
      var modo = FM.opcion("Qué quitar") || "Todo", arch = FM.archivos(), zip = /ZIP/.test(FM.opcion("Salida") || ""), self = this;
      var usar = arch.map(function(a, i) {
        return {
          a: a,
          i: i
        };
      }).filter(function(x) {
        return self.afecta(self.info[x.a.id]);
      });
      if (!usar.length) return;
      var fuera = arch.length - usar.length, txtFuera = fuera === 1 ? "1 archivo no tenía nada que quitar: no se incluye." : fuera + " archivos no tenían nada que quitar: no se incluyen.";
      var pq = FM.procesar(usar.map(function(x) {
        var a = x.a, i = x.i;
        var r = self.info[a.id] || {}, cifrar = null, clave = a.clave || "";
        if (/^Solo las restricciones/.test(modo) && r.abrir) cifrar = {
          usuario: a.claveAbrir != null ? a.claveAbrir : clave,
          dueno: clave,
          permissions: {
            printing: "highResolution",
            modifying: true,
            copying: true,
            annotating: true,
            fillingForms: true,
            contentAccessibility: true,
            documentAssembly: true
          }
        };
        if (/^Solo la contraseña/.test(modo) && (r.permisos || r.abrir)) cifrar = {
          usuario: "",
          dueno: clave || azar(),
          conservarPermisos: true
        };
        return {
          nombre: base(a.file.name) + "-desprotegido.pdf",
          doc: i,
          cifrar: cifrar
        };
      }), {
        zip: zip,
        nombreZip: usar.length + "-pdf-desprotegidos.zip",
        sinPermisos: /^Solo la contraseña/.test(modo)
      });
      return pq && pq.then(function(r) {
        if (r && fuera) FM.aviso(txtFuera);
        return r;
      });
    }
  };
  function romano(n) {
    var v = [ [ 1e3, "m" ], [ 900, "cm" ], [ 500, "d" ], [ 400, "cd" ], [ 100, "c" ], [ 90, "xc" ], [ 50, "l" ], [ 40, "xl" ], [ 10, "x" ], [ 9, "ix" ], [ 5, "v" ], [ 4, "iv" ], [ 1, "i" ] ], r = "";
    v.forEach(function(p) {
      while (n >= p[0]) {
        r += p[1];
        n -= p[0];
      }
    });
    return r;
  }
  function letra(n) {
    var r = "";
    while (n > 0) {
      n--;
      r = String.fromCharCode(97 + n % 26) + r;
      n = Math.floor(n / 26);
    }
    return r;
  }
  var COLORES = {
    Negro: [ 0, 0, 0 ],
    Gris: [ .4, .4, .4 ],
    Azul: [ .1, .2, .6 ],
    Rojo: [ .7, .1, .1 ]
  };
  var POSICIONES = [ "Abajo, al centro", "Abajo, a la derecha", "Abajo, a la izquierda", "Arriba, al centro", "Arriba, a la derecha", "Arriba, a la izquierda" ];
  var numerar = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Posición") return h.grupo("Posición", POSICIONES);
      if (rotulo === "Estilo de los números") return h.grupo("Estilo de los números", [ "1, 2, 3", "i, ii, iii", "a, b, c" ], true);
      if (rotulo === "Empezar en") return '<label class="opc-campo">Empezar en <input type="number" data-paso min="0" value="1" data-n="empezar"></label>';
      if (rotulo === "Formato") return h.grupo("Formato", [ "3", "3 / 12", "Página 3", "Página 3 de 12", "El que escribas" ]) + '<label class="opc-campo" data-escrito hidden>Formato <input type="text" value="Hoja {n} de {total}" data-n="formato"></label>';
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Desde una página en adelante", "Elegir cuáles (por ejemplo, sin numerar la portada)" ]) + '<label class="opc-campo" data-desde hidden>Desde la página <input type="number" data-paso min="1" value="2" data-n="desde"></label>';
      if (rotulo === "Varios documentos") return h.grupo("Varios documentos", [ "Numeración propia en cada uno", "Numeración seguida a lo largo de todos" ]) + '<label class="opc-campo" data-prefijo hidden>Prefijo <input type="text" value="EXP-" data-n="prefijo"></label>';
      if (rotulo === "Letra") return h.grupo("Tamaño", [ "8", "9", "*10", "11", "12", "14", "16" ]) + h.grupo("Color", [ "Negro", "Gris", "Azul", "Rojo" ]) + h.grupo("Tipo", [ "Helvetica", "Times", "Courier" ]);
      if (rotulo === "Márgenes") return '<label class="opc-campo">Distancia al borde (mm) <input type="number" data-paso min="0" max="80" value="10" data-n="margen"></label>';
      if (rotulo === "Encabezado y pie") return '<label class="opc-campo">Encabezado o pie <input type="text" placeholder="un título, la fecha…" data-n="pie"></label>' + ("<div data-ubic hidden>" + h.grupo("Ubicación del encabezado o pie", [ "Abajo", "Arriba" ]) + "</div>");
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        decorar: function(it, i) {
          return self.textoDe(it);
        },
        alCambiar: function() {
          self.v.decorarTodo();
          FM.botonHabilitado(FM.archivos().length > 0);
        }
      });
      var cambio = function() {
        self.campos();
        self.v.conf.seleccion = /^Elegir/.test(FM.opcion("Páginas") || "");
        self.v.decorarTodo();
        self.revisar();
      };
      this.cambio = cambio;
      this.pal = {};
      this.med = {};
      this.avisoChoque = document.createElement("p");
      this.avisoChoque.className = "aviso-herr num-choque";
      this.avisoChoque.setAttribute("role", "status");
      this.avisoChoque.hidden = true;
      cont.insertAdjacentElement("beforebegin", this.avisoChoque);
      FM.alCambiarArchivos(function() {
        setTimeout(function() {
          self.revisar();
        }, 300);
      });
      FM.alCambiarOpcion(cambio);
      $$(".h-opciones [data-n]").forEach(function(i) {
        i.addEventListener("input", cambio);
      });
      this.v.conf.alCambiar = function() {
        self.v.decorarTodo();
        FM.botonHabilitado(FM.archivos().length > 0);
      };
      cambio();
    },
    n: function(k) {
      var i = $('.h-opciones [data-n="' + k + '"]');
      return i ? i.value : "";
    },
    campos: function() {
      $(".h-opciones [data-escrito]").hidden = !/^El que/.test(FM.opcion("Formato") || "");
      $(".h-opciones [data-desde]").hidden = !/^Desde/.test(FM.opcion("Páginas") || "");
      $(".h-opciones [data-prefijo]").hidden = !/seguida/.test(FM.opcion("Varios documentos") || "");
      $(".h-opciones [data-ubic]").hidden = !this.n("pie").trim();
      var elegir = /^Elegir/.test(FM.opcion("Páginas") || "");
      if (elegir && !this.eligio) {
        var v = this.v;
        v.items.forEach(function(it) {
          v.sel[it.id] = 1;
        });
        v.pintarMarcas();
        this.eligio = true;
      }
      if (!elegir && this.eligio) {
        this.v.sel = {};
        this.v.pintarMarcas();
        this.eligio = false;
      }
    },
    cuenta: function(it) {
      var v = this.v, seguida = /seguida/.test(FM.opcion("Varios documentos") || ""), antes = 0, total = 0, vistoAntes = true;
      v.items.forEach(function(x) {
        if (seguida || x.aid === it.aid) {
          total++;
          if (vistoAntes && x !== it) antes++;
        }
        if (x === it) vistoAntes = false;
      });
      return {
        i: antes,
        total: total
      };
    },
    choques: function(pos, posPie, pieza) {
      var self = this, n = 0;
      this.v.items.forEach(function(it) {
        var ws = self.pal[it.aid], m = self.med[it.aid + ":" + it.p];
        if (!ws || !m || ws === "cargando") return;
        var t = [].concat(self.textoDe(it, pos, posPie) || [])[pieza || 0];
        if (!t) return;
        var cx = document.createElement("canvas").getContext("2d");
        cx.font = t.tam + "px " + (t.familia === "Times" ? "'Times New Roman', serif" : t.familia === "Courier" ? "'Courier New', monospace" : "Helvetica, Arial, sans-serif");
        var tw = cx.measureText(t.texto).width, x0 = t.h === "izq" ? t.margen : t.h === "der" ? m.w - t.margen - tw : (m.w - tw) / 2;
        var y0 = t.v === "abajo" ? m.h - t.margen - t.tam * .8 : t.margen, y1 = y0 + t.tam, pad = 2;
        if (ws.some(function(w) {
          if (w.p !== it.p) return false;
          var wx = w.x * m.w, wy = w.y * m.h;
          return wx < x0 + tw + pad && wx + w.w * m.w > x0 - pad && wy < y1 + pad && wy + w.h * m.h > y0 - pad;
        })) n++;
      });
      return n;
    },
    revisar: function() {
      var self = this, falta = [];
      this.v.items.forEach(function(it) {
        if (it.a.tipo !== "pdf") return;
        if (!self.pal[it.aid]) {
          self.pal[it.aid] = "cargando";
          falta.push(FMMotor.palabras(it.a).then(function(r) {
            self.pal[it.aid] = r.palabras;
          }, function() {
            self.pal[it.aid] = [];
          }));
        }
        var k = it.aid + ":" + it.p;
        if (!self.med[k]) {
          self.med[k] = 1;
          falta.push(FMMotor.medidas(it.a, it.p).then(function(m) {
            self.med[k] = m;
          }, function() {}));
        }
      });
      if (falta.length) {
        Promise.all(falta).then(function() {
          self.revisar();
        });
        return;
      }
      var a = this.avisoChoque, n = this.choques(), cambiar, it0 = this.v.items[0];
      var juntos = it0 && this.n("pie").trim() && [].concat(this.textoDe(it0) || []).length === 1;
      var queEs = juntos ? "el número y el encabezado o pie" : "el número";
      if (n) {
        var actual = FM.opcion("Posición") || POSICIONES[0], libre = POSICIONES.filter(function(p) {
          return p !== actual && !self.choques(p);
        })[0];
        if (libre) cambiar = {
          "Posición": libre
        };
      } else if (this.n("pie").trim() && (n = this.choques(null, null, 1))) {
        queEs = "el encabezado o pie";
        var otro = /^Arriba/.test(FM.opcion("Ubicación del encabezado o pie") || "") ? "Abajo" : "Arriba";
        var conOtro = this.choques(null, otro, 0) || this.choques(null, otro, 1);
        if (!conOtro) cambiar = {
          "Ubicación del encabezado o pie": otro
        };
      }
      if (!n) {
        a.hidden = true;
        a.innerHTML = "";
        return;
      }
      a.innerHTML = esc("En " + n + (n === 1 ? " página, " : " páginas, ") + queEs + " que vas a agregar queda encima de algo que el documento ya tiene escrito en ese lugar (por ejemplo, un número de página o un pie impreso).") + (cambiar ? ' <button type="button" class="boton-borde">Usar otra posición</button>' : "");
      a.hidden = false;
      var b = $("button", a);
      if (b) b.onclick = function() {
        FM.ponerOpciones(cambiar);
        self.cambio();
      };
    },
    textoDe: function(it, posForzada, posPie) {
      var v = this.v, pags = FM.opcion("Páginas") || "Todas", c = this.cuenta(it);
      if (/^Desde/.test(pags) && c.i + 1 < (+this.n("desde") || 1)) return null;
      if (/^Elegir/.test(pags) && !v.sel[it.id]) return null;
      var ini = +this.n("empezar");
      if (isNaN(ini)) ini = 1;
      var num = c.i + ini, tot = c.total + ini - 1, estilo = FM.opcion("Estilo de los números") || "1, 2, 3";
      var f = function(x) {
        return /^i/.test(estilo) ? romano(x) : /^a/.test(estilo) ? letra(x) : String(x);
      };
      var texto, formato = FM.opcion("Formato") || "3";
      if (/seguida/.test(FM.opcion("Varios documentos") || "") && FM.archivos().length > 1) texto = this.n("prefijo") + ("000000" + num).slice(-6); else if (formato === "3") texto = f(num); else if (formato === "3 / 12") texto = f(num) + " / " + f(tot); else if (formato === "Página 3") texto = "Página " + f(num); else if (formato === "Página 3 de 12") texto = "Página " + f(num) + " de " + f(tot); else texto = this.n("formato").replace(/\{n\}/g, f(num)).replace(/\{total\}/g, f(tot));
      var pie = this.n("pie"), pos = posForzada || FM.opcion("Posición") || POSICIONES[0], v = /^Arriba/.test(pos) ? "arriba" : "abajo";
      var vp = /^Arriba/.test(posPie || FM.opcion("Ubicación del encabezado o pie") || "") ? "arriba" : "abajo";
      var comun = {
        margen: (+this.n("margen") || 0) * 72 / 25.4,
        tam: +(FM.opcion("Tamaño") || 10),
        color: COLORES[FM.opcion("Color")] || [ 0, 0, 0 ],
        familia: FM.opcion("Tipo") || "Helvetica"
      };
      var num0 = Object.assign({
        texto: pie && vp === v ? pie + "   " + texto : texto,
        v: v,
        h: /izquierda/.test(pos) ? "izq" : /derecha/.test(pos) ? "der" : "centro"
      }, comun);
      if (!pie || vp === v) return num0;
      return [ num0, Object.assign({
        texto: pie,
        v: vp,
        h: "centro"
      }, comun) ];
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch], it = a && this.v.items.filter(function(x) {
        return x.aid === a.id && x.p === pagina;
      })[0];
      return it ? this.textoDe(it) : null;
    },
    procesar: function() {
      var self = this, arch = FM.archivos();
      var salidas = arch.map(function(a, i) {
        var textos = [];
        self.v.items.forEach(function(it) {
          if (it.aid !== a.id) return;
          var t = self.textoDe(it);
          if (t) [].concat(t).forEach(function(x) {
            x.pagina = it.p;
            textos.push(x);
          });
        });
        if (a.tipo !== "pdf") return {
          nombre: base(a.file.name) + "-numerado.pdf",
          items: [ {
            f: i,
            p: 0,
            giro: 0
          } ],
          textos: textos.map(function(t) {
            t.pagina = 0;
            return t;
          })
        };
        return {
          nombre: base(a.file.name) + "-numerado.pdf",
          doc: i,
          textos: textos
        };
      });
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: (arch.length ? base(arch[0].file.name) : "foliomakk") + "-numerados.zip"
      });
    }
  };
  var OPACIDAD_DEF = 30;
  var marca = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Qué poner") return h.grupo("Qué poner", [ "Un texto", "Una imagen (tu logo o un sello)", "Otro PDF como fondo (tu hoja membretada)" ]) + h.grupo("Texto", [ "Confidencial", "Borrador", "Copia", "El que escribas" ]) + '<label class="opc-campo" data-propio hidden>Texto <input type="text" value="" data-m="texto"></label>' + '<p class="opc-campo" data-imagen hidden><span data-m-nombre>Ninguna imagen elegida</span><button type="button" class="boton-borde" data-m="elegir">Elegir imagen</button><input type="file" accept="image/png,image/jpeg" hidden data-m="archivo"></p>' + '<p class="opc-campo" data-fondo hidden><span data-m-fondo>Ningún PDF elegido</span><button type="button" class="boton-borde" data-m="elegir-fondo">Elegir PDF</button><input type="file" accept="application/pdf,.pdf" hidden data-m="archivo-fondo"></p>';
      if (rotulo === "Dónde") return h.grupo("Dónde", [ "En diagonal", "Al centro", "Repetida por toda la hoja", "En una esquina" ]);
      if (rotulo === "Transparencia") return '<label class="opc-campo">Transparencia <input type="range" min="5" max="100" value="' + OPACIDAD_DEF + '" data-m="opacidad"></label>';
      if (rotulo === "Letra") return h.grupo("Tamaño", [ "Chico", "Mediano", "*Grande" ]) + h.grupo("Color", [ "Gris", "Rojo", "Azul", "Negro" ]) + h.grupo("Tipo", [ "Helvetica", "Times", "Courier" ]);
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      if (rotulo === "Fijarla") return h.grupo("Fijarla", [ "Sí, como parte de la página", "No, para que se pueda quitar después" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        decorar: function(it) {
          return self.marcaDe(it);
        },
        alCambiar: function() {
          self.v.decorarTodo();
          self.boton();
        }
      });
      var cambio = function() {
        self.campos();
        self.v.decorarTodo();
        self.boton();
      };
      FM.alCambiarOpcion(cambio);
      $$(".h-opciones [data-m]").forEach(function(i) {
        i.addEventListener("input", cambio);
      });
      $('.h-opciones [data-m="elegir"]').addEventListener("click", function() {
        $('.h-opciones [data-m="archivo"]').click();
      });
      $('.h-opciones [data-m="elegir-fondo"]').addEventListener("click", function() {
        $('.h-opciones [data-m="archivo-fondo"]').click();
      });
      $('.h-opciones [data-m="archivo-fondo"]').addEventListener("change", function() {
        var f = this.files[0];
        this.value = "";
        if (!f) return;
        FMMotor.dibujar({
          file: f,
          tipo: "pdf"
        }, 0, 900, 0).then(function(c) {
          return f.arrayBuffer().then(function(b) {
            self.fondo = {
              bytes: new Uint8Array(b),
              url: c.toDataURL("image/png")
            };
            $(".h-opciones [data-m-fondo]").textContent = f.name;
            cambio();
          });
        }, function() {
          FM.aviso("No se pudo abrir " + f.name + ".");
        });
      });
      var previa = FM.opcion("Qué poner");
      FM.alCambiarOpcion(function() {
        var q = FM.opcion("Qué poner");
        if (q === previa) return;
        previa = q;
        var o = $('.h-opciones [data-m="opacidad"]');
        if (o) o.value = self.esFondo() ? 100 : OPACIDAD_DEF;
        cambio();
      });
      $('.h-opciones [data-m="archivo"]').addEventListener("change", function() {
        var f = this.files[0];
        if (!f) return;
        FMMotor.preparar({
          file: f,
          tipo: "img"
        }).then(function(p) {
          if (self.img && self.img.url) URL.revokeObjectURL(self.img.url);
          self.img = {
            bytes: p.bytes,
            mime: p.mime,
            ancho: p.ancho,
            alto: p.alto,
            url: URL.createObjectURL(f)
          };
          $(".h-opciones [data-m-nombre]").textContent = f.name;
          cambio();
        });
      });
      cambio();
    },
    m: function(k) {
      var i = $('.h-opciones [data-m="' + k + '"]');
      return i ? i.value : "";
    },
    esImagen: function() {
      return /^Una imagen/.test(FM.opcion("Qué poner") || "");
    },
    esFondo: function() {
      return /^Otro PDF/.test(FM.opcion("Qué poner") || "");
    },
    texto: function() {
      var t = FM.opcion("Texto") || "Confidencial";
      return /^El que/.test(t) ? this.m("texto").trim() : T(t).toUpperCase();
    },
    campos: function() {
      var img = this.esImagen(), fondo = this.esFondo(), noTexto = img || fondo;
      $(".h-opciones [data-propio]").hidden = noTexto || !/^El que/.test(FM.opcion("Texto") || "");
      $(".h-opciones [data-imagen]").hidden = !img;
      $(".h-opciones [data-fondo]").hidden = !fondo;
      var rot = function(x) {
        return FM_ES($(".desp-rotulo", x)).replace(/:$/, "");
      };
      $$(".h-opciones .desp").forEach(function(x) {
        var r = rot(x);
        if (r === "Texto" || r === "Color" || r === "Tipo") x.hidden = noTexto;
        if (r === "Tamaño") x.hidden = fondo;
        if (r === "Dónde" || r === "Fijarla") x.hidden = fondo;
      });
      var elegir = /^Elegir/.test(FM.opcion("Páginas") || "");
      this.v.conf.seleccion = elegir;
      if (elegir && !this.eligio) {
        var v = this.v;
        v.items.forEach(function(it) {
          v.sel[it.id] = 1;
        });
        v.pintarMarcas();
      }
      if (!elegir && this.eligio) {
        this.v.sel = {};
        this.v.pintarMarcas();
      }
      this.eligio = elegir;
    },
    boton: function() {
      FM.botonHabilitado(FM.archivos().length > 0 && (this.esFondo() ? !!this.fondo : this.esImagen() ? !!this.img : !!this.texto()));
    },
    marcaDe: function(it) {
      if (/^Elegir/.test(FM.opcion("Páginas") || "") && !this.v.sel[it.id]) return null;
      var donde = FM.opcion("Dónde") || "En diagonal";
      var modo = /^En diagonal/.test(donde) ? "diagonal" : /^Al centro/.test(donde) ? "centro" : /^Repetida/.test(donde) ? "repetida" : "esquina";
      var d = {
        marca: true,
        modo: modo,
        opacidad: (+this.m("opacidad") || OPACIDAD_DEF) / 100,
        factor: {
          Grande: 1,
          Mediano: .7,
          Chico: .45
        }[FM.opcion("Tamaño") || "Grande"] || 1,
        fijar: !/^No/.test(FM.opcion("Fijarla") || "")
      };
      if (this.esFondo()) {
        if (!this.fondo) return null;
        d.fondo = this.fondo;
        d.fijar = true;
        return d;
      }
      if (this.esImagen()) {
        if (!this.img) return null;
        d.img = this.img;
        d.escala = modo === "esquina" ? .18 : modo === "repetida" ? .16 : .45;
      } else {
        var t = this.texto();
        if (!t) return null;
        d.texto = t;
        d.familia = FM.opcion("Tipo") || "Helvetica";
        d.color = {
          Gris: [ .5, .5, .5 ],
          Rojo: [ .75, .1, .1 ],
          Azul: [ .1, .25, .65 ],
          Negro: [ 0, 0, 0 ]
        }[FM.opcion("Color") || "Gris"];
        if (modo === "diagonal") d.rel = .7; else if (modo === "centro") d.rel = .6; else d.tam = modo === "esquina" ? 18 : 28;
      }
      return d;
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch], it = a && this.v.items.filter(function(x) {
        return x.aid === a.id && x.p === pagina;
      })[0];
      return it ? this.marcaDe(it) : null;
    },
    procesar: function() {
      var self = this, arch = FM.archivos();
      var salidas = arch.map(function(a, i) {
        var marcas = [];
        self.v.items.forEach(function(it) {
          if (it.aid !== a.id) return;
          var d = self.marcaDe(it);
          if (!d) return;
          var m = {
            pagina: a.tipo === "pdf" ? it.p : 0,
            modo: d.modo,
            opacidad: d.opacidad,
            texto: d.texto,
            color: d.color,
            rel: d.rel,
            tam: d.tam,
            escala: d.escala,
            familia: d.familia,
            factor: d.factor,
            fijar: d.fijar
          };
          if (d.fondo) m.fondo = {
            bytes: marcas.length ? null : d.fondo.bytes
          };
          if (d.img) m.imagen = {
            bytes: marcas.length ? null : d.img.bytes,
            mime: d.img.mime,
            ancho: d.img.ancho,
            alto: d.img.alto
          };
          marcas.push(m);
        });
        if (a.tipo !== "pdf") return {
          nombre: base(a.file.name) + "-marca.pdf",
          items: [ {
            f: i,
            p: 0,
            giro: 0
          } ],
          marcas: marcas
        };
        return {
          nombre: base(a.file.name) + "-marca.pdf",
          doc: i,
          marcas: marcas
        };
      });
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: (arch.length ? base(arch[0].file.name) : "foliomakk") + "-marca.zip"
      });
    }
  };
  var LETRAS_FIRMA = [ "Dancing Script", "Great Vibes", "Caveat" ];
  function lumi(hex) {
    var c = [ 1, 3, 5 ].map(function(i) {
      var v = parseInt(hex.substr(i, 2), 16) / 255;
      return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  function contraste(a, b) {
    var x = lumi(a), y = lumi(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }
  function fondoParaTinta(tinta) {
    if (!/^#[0-9a-f]{6}$/i.test(tinta || "")) return "";
    var hoja = (getComputedStyle(document.documentElement).getPropertyValue("--hoja") || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(hoja) && contraste(tinta, hoja) >= 3) return "";
    return contraste(tinta, "#FFFDF8") >= contraste(tinta, "#2A2723") ? "#FFFDF8" : "#2A2723";
  }
  function pintarFondoFirma(cont, tinta) {
    var f = fondoParaTinta(tinta);
    $$(".firma-pad, .firma-letras button", cont).forEach(function(e) {
      e.dataset.tinta = tinta;
      e.style.background = f;
      if (e.tagName === "BUTTON") e.style.color = tinta;
    });
    marcarFondoLetras(cont, f);
  }
  function marcarFondoLetras(cont, f) {
    var fondo = f || (getComputedStyle(document.documentElement).getPropertyValue("--hoja") || "").trim();
    $$(".firma-letras", cont).forEach(function(l) {
      l.dataset.fondo = /^#[0-9a-f]{6}$/i.test(fondo) && lumi(fondo) < .2 ? "oscuro" : "claro";
    });
  }
  new MutationObserver(function() {
    $$(".firma-pad[data-tinta], .firma-letras button[data-tinta]").forEach(function(e) {
      e.style.background = fondoParaTinta(e.dataset.tinta);
    });
    $$(".firma-letras").forEach(function(l) {
      var b = $("button[data-tinta]", l);
      if (b) marcarFondoLetras(l.parentNode, fondoParaTinta(b.dataset.tinta));
    });
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: [ "data-tema" ]
  });
  function recortar(c) {
    var x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (var y = 0; y < c.height; y++) for (var k = 0; k < c.width; k++) if (d[(y * c.width + k) * 4 + 3] > 8) {
      if (k < x0) x0 = k;
      if (k > x1) x1 = k;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    var m = 6;
    x0 = Math.max(0, x0 - m);
    y0 = Math.max(0, y0 - m);
    x1 = Math.min(c.width - 1, x1 + m);
    y1 = Math.min(c.height - 1, y1 + m);
    var o = document.createElement("canvas");
    o.width = x1 - x0 + 1;
    o.height = y1 - y0 + 1;
    o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  var firmar = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Cómo hacer la firma") return h.grupo("Cómo hacer la firma", [ "Dibujarla con el mouse o el panel táctil", "*Escribirla y elegir una letra manuscrita", "Subir una foto de tu firma (el fondo se quita solo)" ]);
      if (rotulo === "Color") return h.grupo("Color", [ "Azul", "Negro", "Otro a elección" ]) + '<label class="opc-campo" data-otro hidden>Color <input type="color" value="#7a1f1f" data-f="color"></label>';
      if (rotulo === "Ubicación") return "";
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "*La última", "La primera", "Solo esta", "Todas", "Elegir cuáles" ]);
      if (rotulo === "Agregar") return h.varias("Agregar", [ "Fecha", "Iniciales", "Texto libre" ]) + '<label class="opc-campo" data-libre hidden>Texto <input type="text" data-f="libre" placeholder="Aclaración, cargo…"></label>' + '<label class="opc-campo" data-inic hidden>Iniciales <input type="text" data-f="iniciales" maxlength="8" autocomplete="off"></label><div data-inic-donde hidden>' + h.grupo("Iniciales en", [ "Las páginas que no llevan la firma", "Todas las páginas" ]) + "</div>";
      if (rotulo === "Iniciales en") return "";
      if (rotulo === "Alineación") return "<div data-alin hidden>" + h.grupo("Alineación", [ "Al centro", "Izquierda", "Derecha" ]) + "</div>";
      if (rotulo === "Firmas guardadas") return h.grupo("Firmas guardadas", [ "Guardarla en este navegador para la próxima vez", "*No guardarla" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.caja = {
        x: .58,
        y: .78,
        w: .3
      };
      this.actual = 0;
      this.firma = null;
      this.cajaI = {
        x: .84,
        y: .9,
        w: .1
      };
      this.inic = null;
      cont.innerHTML = '<div class="firma-hacer"></div><div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="firma-lienzo"></div></div><div class="firma-paginas"></div>';
      this.c = cont;
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        decorar: function(it, i) {
          return self.decoDe(it, i);
        },
        alCambiar: function() {
          self.v.decorarTodo();
          self.boton();
        }
      });
      var recargar = function() {
        self.v.cargar(FM.archivos()).then(function() {
          self.ir(0);
          self.irAFirma();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (!d || self.v.conf.seleccion) return;
        self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      var cambio = function() {
        self.campos();
        self.pintarHacer();
        var p = FM.opcion("Páginas") || "";
        if (p !== self.pagsAntes) self.irAFirma();
        self.pagsAntes = p;
      };
      FM.alCambiarOpcion(cambio);
      $$(".h-opciones [data-f]").forEach(function(i) {
        i.addEventListener("input", function() {
          self.rehacer();
        });
      });
      this.arrastre();
      cambio();
    },
    irAFirma: function() {
      if (!/^La (última|primera)/.test(FM.opcion("Páginas") || "") || !this.v.items.length) return;
      var self = this, its = this.v.items, cur = its[this.actual] || its[0], dest = this.actual;
      its.forEach(function(o, k) {
        if (o.aid === cur.aid && self.lleva(o, k)) dest = k;
      });
      if (dest !== this.actual) this.ir(dest - this.actual);
    },
    modo: function() {
      var m = FM.opcion("Cómo hacer la firma") || "";
      return /^Dibujar/.test(m) ? "dibujar" : /^Escribir/.test(m) ? "escribir" : "foto";
    },
    color: function() {
      var c = FM.opcion("Color") || "Azul";
      return c === "Negro" ? "#1a1a1a" : c === "Azul" ? "#1d3a8a" : $('.h-opciones [data-f="color"]').value;
    },
    campos: function() {
      $(".h-opciones [data-otro]").hidden = !/^Otro/.test(FM.opcion("Color") || "");
      $(".h-opciones [data-libre]").hidden = FM.multi("Agregar").indexOf("Texto libre") < 0;
      var ini = FM.multi("Agregar").indexOf("Iniciales") >= 0;
      $(".h-opciones [data-inic]").hidden = !ini;
      $(".h-opciones [data-inic-donde]").hidden = !ini || /^Todas/.test(FM.opcion("Páginas") || "");
      $(".h-opciones [data-alin]").hidden = !(FM.multi("Agregar").indexOf("Fecha") >= 0 || FM.multi("Agregar").indexOf("Texto libre") >= 0);
      var elegir = /^Elegir/.test(FM.opcion("Páginas") || "");
      this.v.conf.seleccion = elegir;
      if (elegir && !this.eligio) {
        var v = this.v;
        v.items.forEach(function(it) {
          v.sel[it.id] = 1;
        });
        v.pintarMarcas();
      }
      if (!elegir && this.eligio) {
        this.v.sel = {};
        this.v.pintarMarcas();
      }
      this.eligio = elegir;
    },
    pintarHacer: function() {
      var self = this, h = $(".firma-hacer", this.c), modo = this.modo();
      if (h.dataset.modo === modo) {
        this.rehacer();
        return;
      }
      h.dataset.modo = modo;
      this.base = null;
      var guardada = null;
      try {
        guardada = localStorage.getItem("foliomakk-firma");
      } catch (e) {}
      var usar = guardada ? '<button type="button" class="boton-borde" data-usar>Usar la firma guardada</button><button type="button" class="boton-borde" data-olvidar>Borrar la firma guardada</button>' : "";
      if (modo === "dibujar") {
        h.innerHTML = '<canvas class="firma-pad" width="1200" height="360" aria-label="Lugar para firmar"></canvas><div class="firma-botones"><button type="button" class="boton-borde" data-borrar>Borrar</button>' + usar + "</div>";
        this.pad($(".firma-pad", h));
      } else if (modo === "escribir") {
        h.innerHTML = '<label class="firma-nombre">Tu nombre <input type="text" autocomplete="name"></label><div class="firma-letras" role="radiogroup" aria-label="Letra">' + LETRAS_FIRMA.map(function(l, i) {
          return '<button type="button" role="radio" aria-checked="' + (i === 0) + '" data-letra="' + l + '" style="font-family:\'' + l + "'\">Tu firma</button>";
        }).join("") + "</div>" + (usar ? '<div class="firma-botones">' + usar + "</div>" : "");
        var inp = $("input", h);
        inp.addEventListener("input", function() {
          $$("[data-letra]", h).forEach(function(b) {
            b.textContent = inp.value || "Tu firma";
          });
          self.rehacer();
        });
        $$("[data-letra]", h).forEach(function(b) {
          b.addEventListener("click", function() {
            $$("[data-letra]", h).forEach(function(x) {
              x.setAttribute("aria-checked", x === b);
            });
            self.rehacer();
          });
        });
      } else {
        h.innerHTML = '<div class="firma-pad firma-foto-vista" hidden><img alt="Tu firma sin fondo"></div><div class="firma-botones"><button type="button" class="boton-borde" data-foto>Elegir foto de tu firma</button>' + usar + '</div><input type="file" accept="image/*" hidden>';
        $("[data-foto]", h).addEventListener("click", function() {
          $("input[type=file]", h).click();
        });
        $("input[type=file]", h).addEventListener("change", function() {
          var f = this.files[0];
          if (!f) return;
          var img = new Image;
          img.onload = function() {
            self.base = {
              foto: img
            };
            self.rehacer();
          };
          img.src = URL.createObjectURL(f);
        });
      }
      var u = $("[data-usar]", h);
      if (u) u.addEventListener("click", function() {
        var img = new Image;
        img.onload = function() {
          self.base = {
            guardada: img
          };
          self.rehacer();
        };
        img.src = guardada;
      });
      var o = $("[data-olvidar]", h);
      if (o) o.addEventListener("click", function() {
        try {
          localStorage.removeItem("foliomakk-firma");
        } catch (e) {}
        $$("[data-usar],[data-olvidar]", h).forEach(function(x) {
          x.remove();
        });
        if (self.base && self.base.guardada) {
          self.base = null;
          self.rehacer();
        }
      });
      var b = $("[data-borrar]", h);
      if (b) b.addEventListener("click", function() {
        var c = $(".firma-pad", h);
        c.getContext("2d").clearRect(0, 0, c.width, c.height);
        self.trazos = [];
        self.base = null;
        self.rehacer();
      });
      this.rehacer();
    },
    pad: function(c) {
      var self = this, x = c.getContext("2d"), dibujando = false, ult = null;
      this.trazos = [];
      var punto = function(e) {
        var r = c.getBoundingClientRect();
        return [ (e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height ];
      };
      c.addEventListener("pointerdown", function(e) {
        dibujando = true;
        ult = punto(e);
        self.trazos.push([ ult ]);
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener("pointermove", function(e) {
        if (!dibujando) return;
        var p = punto(e), t = self.trazos[self.trazos.length - 1];
        t.push(p);
        x.strokeStyle = self.color();
        x.lineWidth = 7;
        x.lineCap = "round";
        x.lineJoin = "round";
        x.beginPath();
        x.moveTo(ult[0], ult[1]);
        var mx = (ult[0] + p[0]) / 2, my = (ult[1] + p[1]) / 2;
        x.quadraticCurveTo(ult[0], ult[1], mx, my);
        x.lineTo(p[0], p[1]);
        x.stroke();
        ult = p;
      });
      var fin = function() {
        if (!dibujando) return;
        dibujando = false;
        self.base = {
          pad: c
        };
        self.rehacer();
      };
      c.addEventListener("pointerup", fin);
      c.addEventListener("pointercancel", fin);
    },
    rehacer: function() {
      var self = this, h = $(".firma-hacer", this.c), modo = this.modo(), color = this.color(), lienzo = null;
      pintarFondoFirma(h, color);
      if (modo === "dibujar" && this.trazos && this.trazos.length) {
        var pad = $(".firma-pad", h), x = pad.getContext("2d");
        x.clearRect(0, 0, pad.width, pad.height);
        x.strokeStyle = color;
        x.lineWidth = 7;
        x.lineCap = "round";
        x.lineJoin = "round";
        this.trazos.forEach(function(t) {
          x.beginPath();
          x.moveTo(t[0][0], t[0][1]);
          for (var i = 1; i < t.length; i++) {
            var a = t[i - 1], b = t[i];
            x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          }
          var u = t[t.length - 1];
          x.lineTo(u[0] + .1, u[1]);
          x.stroke();
        });
        lienzo = recortar(pad);
      } else if (modo === "escribir") {
        var nom = ($("input", h) || {}).value || "", b = $('[aria-checked="true"]', h);
        if (nom.trim()) {
          var c = document.createElement("canvas"), cx = c.getContext("2d"), letra = b ? b.dataset.letra : LETRAS_FIRMA[0];
          cx.font = "140px '" + letra + "'";
          c.width = Math.ceil(cx.measureText(nom).width) + 80;
          c.height = 260;
          cx = c.getContext("2d");
          cx.font = "140px '" + letra + "'";
          cx.fillStyle = color;
          cx.textBaseline = "middle";
          cx.fillText(nom, 40, 130);
          lienzo = recortar(c);
        }
      } else if (this.base && this.base.foto) {
        var im = this.base.foto, esc = Math.min(1, 1400 / im.naturalWidth), c2 = document.createElement("canvas");
        c2.width = Math.round(im.naturalWidth * esc);
        c2.height = Math.round(im.naturalHeight * esc);
        var x2 = c2.getContext("2d");
        x2.drawImage(im, 0, 0, c2.width, c2.height);
        var dat = x2.getImageData(0, 0, c2.width, c2.height), d = dat.data, suma = 0, n = 0, i;
        for (i = 0; i < d.length; i += 4) {
          suma += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
          n++;
        }
        var fondo = suma / n, corte = fondo * .72, rgb = [ parseInt(color.substr(1, 2), 16), parseInt(color.substr(3, 2), 16), parseInt(color.substr(5, 2), 16) ];
        for (i = 0; i < d.length; i += 4) {
          var l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
          var a = l >= corte ? 0 : Math.min(255, Math.round((corte - l) / Math.max(1, corte * .35) * 255));
          d[i] = rgb[0];
          d[i + 1] = rgb[1];
          d[i + 2] = rgb[2];
          d[i + 3] = a;
        }
        x2.putImageData(dat, 0, 0);
        lienzo = recortar(c2);
      }
      if (this.base && this.base.guardada) {
        var c3 = document.createElement("canvas");
        c3.width = this.base.guardada.naturalWidth;
        c3.height = this.base.guardada.naturalHeight;
        c3.getContext("2d").drawImage(this.base.guardada, 0, 0);
        lienzo = c3;
      }
      var altoFirma = lienzo ? lienzo.height : 0;
      if (lienzo) lienzo = this.agregados(lienzo, color);
      this.firma = lienzo ? {
        url: lienzo.toDataURL("image/png"),
        ancho: lienzo.width,
        alto: lienzo.height,
        lienzo: lienzo
      } : null;
      if (this.firma && !this.caja.tocada) this.tamInicial(this.caja, this.firma.ancho, altoFirma, 24, .88);
      var vis = $(".firma-foto-vista", h);
      if (vis) {
        vis.hidden = !this.firma;
        if (this.firma) $("img", vis).src = this.firma.url;
        $("[data-foto]", h).textContent = this.firma ? "Elegir otra foto" : "Elegir foto de tu firma";
      }
      this.rehacerIniciales();
      this.pintarCaja();
      this.v.decorarTodo();
      this.boton();
    },
    rehacerIniciales: function() {
      var inp = $('.h-opciones [data-f="iniciales"]'), h = $(".firma-hacer", this.c), nom = this.modo() === "escribir" ? (($("input", h) || {}).value || "").trim() : "";
      if (inp) inp.placeholder = nom ? nom.split(/\s+/).map(function(p) {
        return p.charAt(0).toUpperCase() + ".";
      }).join(" ") : "";
      var t = inp ? inp.value.trim() || inp.placeholder : "";
      if (FM.multi("Agregar").indexOf("Iniciales") < 0 || !t) {
        this.inic = null;
        return;
      }
      var b = h && $('[aria-checked="true"]', h), letra = this.modo() === "escribir" && b ? b.dataset.letra : LETRAS_FIRMA[0];
      var c = document.createElement("canvas"), cx = c.getContext("2d");
      cx.font = "140px '" + letra + "'";
      c.width = Math.ceil(cx.measureText(t).width) + 80;
      c.height = 260;
      cx = c.getContext("2d");
      cx.font = "140px '" + letra + "'";
      cx.fillStyle = this.color();
      cx.textBaseline = "middle";
      cx.fillText(t, 40, 130);
      var l = recortar(c);
      this.inic = {
        url: l.toDataURL("image/png"),
        ancho: l.width,
        alto: l.height
      };
      if (!this.cajaI.tocada) this.tamInicial(this.cajaI, l.width, l.height, 16, .94);
    },
    tamInicial: function(k, ancho, alto, pt, derecha) {
      var cv = $(".firma-fondo canvas", this.c), aPt = cv && +cv.dataset.anchoPt || 595;
      if (!alto) return;
      k.w = Math.max(.06, Math.min(.5, pt * ancho / alto / aPt));
      k.x = k.movida ? Math.max(0, Math.min(k.x, 1 - k.w)) : Math.max(0, derecha - k.w);
    },
    agregados: function(lienzo, color) {
      var extra = [], ag = FM.multi("Agregar");
      if (ag.indexOf("Fecha") >= 0) extra.push((new Date).toLocaleDateString(document.documentElement.lang || undefined));
      var libre = $('.h-opciones [data-f="libre"]').value.trim();
      if (ag.indexOf("Texto libre") >= 0 && libre) extra.push(libre);
      if (!extra.length) return lienzo;
      var tam = Math.max(22, Math.round(lienzo.height * .4)), c = document.createElement("canvas"), x = c.getContext("2d");
      x.font = tam + "px Helvetica, Arial, sans-serif";
      var anchoTx = Math.max.apply(null, extra.map(function(t) {
        return x.measureText(t).width;
      }));
      c.width = Math.max(lienzo.width, Math.ceil(anchoTx) + 8);
      c.height = lienzo.height + extra.length * tam * 1.3 + 6;
      var al = FM.opcion("Alineación") || "Al centro", izq = /^Izq/.test(al), der = /^Der/.test(al);
      x = c.getContext("2d");
      x.drawImage(lienzo, izq ? 0 : der ? c.width - lienzo.width : Math.round((c.width - lienzo.width) / 2), 0);
      x.font = tam + "px Helvetica, Arial, sans-serif";
      x.fillStyle = color;
      x.textAlign = izq ? "left" : der ? "right" : "center";
      x.textBaseline = "top";
      extra.forEach(function(t, i) {
        x.fillText(t, izq ? 0 : der ? c.width : c.width / 2, lienzo.height + 4 + i * tam * 1.3);
      });
      return c;
    },
    ir: function(delta) {
      var n = this.v.items.length;
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        $(".firma-lienzo", this.c).innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      var self = this, it = this.v.items[this.actual], l = $(".firma-lienzo", this.c);
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      var pintarFondo = function(c) {
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo";
        w.appendChild(c);
        var caja = document.createElement("div");
        caja.className = "firma-caja";
        caja.innerHTML = '<img alt=""><span class="firma-tirador" aria-hidden="true"></span>';
        var cajaI = document.createElement("div");
        cajaI.className = "firma-caja firma-inic";
        cajaI.innerHTML = '<img alt=""><span class="firma-tirador" aria-hidden="true"></span>';
        w.appendChild(caja);
        w.appendChild(cajaI);
        l.appendChild(w);
        self.pintarCaja();
        self.v.decorarTodo();
      };
      if (it.a.tipo === "img") {
        lienzoImagen(it.a, 2e3, 1).then(function(c) {
          c.style.width = "100%";
          pintarFondo(c);
        });
      } else FMMotor.dibujar(it.a, it.p, 560, 0).then(function(c) {
        c.style.width = "100%";
        pintarFondo(c);
      });
    },
    pintarCaja: function() {
      var caja = $(".firma-caja:not(.firma-inic)", this.c), cajaI = $(".firma-inic", this.c), it = this.v.items[this.actual];
      if (!caja) return;
      caja.hidden = !this.firma || !it || !this.lleva(it, this.actual);
      if (this.firma) {
        $("img", caja).src = this.firma.url;
        caja.style.left = this.caja.x * 100 + "%";
        caja.style.top = this.caja.y * 100 + "%";
        caja.style.width = this.caja.w * 100 + "%";
      }
      if (!cajaI) return;
      cajaI.hidden = !this.inic || !it || !this.llevaI(it, this.actual);
      if (this.inic) {
        $("img", cajaI).src = this.inic.url;
        cajaI.style.left = this.cajaI.x * 100 + "%";
        cajaI.style.top = this.cajaI.y * 100 + "%";
        cajaI.style.width = this.cajaI.w * 100 + "%";
      }
    },
    arrastre: function() {
      var self = this, op = null;
      this.c.addEventListener("pointerdown", function(e) {
        var caja = e.target.closest(".firma-caja");
        if (!caja) return;
        e.preventDefault();
        var fondo = caja.parentNode.getBoundingClientRect();
        var esI = caja.classList.contains("firma-inic");
        op = {
          tipo: e.target.classList.contains("firma-tirador") ? "tam" : "mover",
          x: e.clientX,
          y: e.clientY,
          k: esI ? self.cajaI : self.caja,
          im: esI ? self.inic : self.firma,
          fw: fondo.width,
          fh: fondo.height
        };
        op.ini = Object.assign({}, op.k);
        caja.setPointerCapture(e.pointerId);
        caja.classList.add("moviendo");
      });
      this.c.addEventListener("pointermove", function(e) {
        if (!op) return;
        var dx = (e.clientX - op.x) / op.fw, dy = (e.clientY - op.y) / op.fh, k = op.k;
        var altoFr = function(w) {
          return op.im ? w * op.fw * op.im.alto / op.im.ancho / op.fh : .1;
        };
        if (op.tipo === "mover") {
          k.x = Math.min(1 - k.w, Math.max(0, op.ini.x + dx));
          k.y = Math.min(1 - altoFr(k.w), Math.max(0, op.ini.y + dy));
          k.movida = true;
        } else {
          k.w = Math.max(.06, Math.min(1 - k.x, op.ini.w + dx));
          if (k.y + altoFr(k.w) > 1) k.w = op.ini.w;
          k.tocada = true;
        }
        self.pintarCaja();
      });
      var fin = function() {
        if (!op) return;
        op = null;
        var c = $(".firma-caja.moviendo", self.c);
        if (c) c.classList.remove("moviendo");
        self.v.decorarTodo();
      };
      this.c.addEventListener("pointerup", fin);
      this.c.addEventListener("pointercancel", fin);
    },
    lleva: function(it, i) {
      var p = FM.opcion("Páginas") || "La última", its = this.v.items;
      if (/^Todas/.test(p)) return true;
      if (/^La última/.test(p)) return !its.some(function(o, k) {
        return k > i && o.aid === it.aid;
      });
      if (/^La primera/.test(p)) return !its.some(function(o, k) {
        return k < i && o.aid === it.aid;
      });
      if (/^Elegir/.test(p)) return !!this.v.sel[it.id];
      return i === this.actual;
    },
    llevaI: function(it, i) {
      return !!this.inic && (/^Todas/.test(FM.opcion("Páginas") || "") || /^Todas/.test(FM.opcion("Iniciales en") || "") || !this.lleva(it, i));
    },
    decoDe: function(it, i) {
      var d = [];
      if (this.firma && this.lleva(it, i)) d.push({
        firma: true,
        url: this.firma.url,
        x: this.caja.x,
        y: this.caja.y,
        w: this.caja.w
      });
      if (this.inic && this.llevaI(it, i)) d.push({
        firma: true,
        url: this.inic.url,
        x: this.cajaI.x,
        y: this.cajaI.y,
        w: this.cajaI.w
      });
      return d.length > 1 ? d : d[0] || null;
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch], v = this.v, i = -1;
      v.items.forEach(function(x, k) {
        if (i < 0 && a && x.aid === a.id && x.p === pagina) i = k;
      });
      return i >= 0 ? this.decoDe(v.items[i], i) : null;
    },
    boton: function() {
      FM.botonHabilitado(FM.archivos().length > 0 && !!this.firma);
    },
    procesar: function() {
      var self = this, arch = FM.archivos();
      if (!this.firma) return;
      if (/^Guardarla/.test(FM.opcion("Firmas guardadas") || "")) {
        try {
          localStorage.setItem("foliomakk-firma", this.firma.url);
        } catch (e) {}
      }
      var aBytes = function(url) {
        var b64 = atob(url.split(",")[1]), b = new Uint8Array(b64.length);
        for (var i = 0; i < b64.length; i++) b[i] = b64.charCodeAt(i);
        return b;
      };
      var bytes = aBytes(this.firma.url), bytesI = this.inic ? aBytes(this.inic.url) : null;
      var salidas = [];
      arch.forEach(function(a, f) {
        var imgs = [], hayF = false, hayI = false;
        self.v.items.forEach(function(it, k) {
          if (it.aid !== a.id) return;
          if (self.lleva(it, k)) {
            imgs.push({
              pagina: a.tipo === "pdf" ? it.p : 0,
              x: self.caja.x,
              y: self.caja.y,
              w: self.caja.w,
              imagen: {
                clave: "firma",
                bytes: hayF ? null : bytes,
                ancho: self.firma.ancho,
                alto: self.firma.alto
              }
            });
            hayF = true;
          }
          if (self.llevaI(it, k)) {
            imgs.push({
              pagina: a.tipo === "pdf" ? it.p : 0,
              x: self.cajaI.x,
              y: self.cajaI.y,
              w: self.cajaI.w,
              imagen: {
                clave: "iniciales",
                bytes: hayI ? null : bytesI,
                ancho: self.inic.ancho,
                alto: self.inic.alto
              }
            });
            hayI = true;
          }
        });
        if (!imgs.length) return;
        if (a.tipo !== "pdf") salidas.push({
          nombre: base(a.file.name) + "-firmado.pdf",
          items: [ {
            f: f,
            p: 0,
            giro: 0
          } ],
          imagenes: imgs
        }); else salidas.push({
          nombre: base(a.file.name) + "-firmado.pdf",
          doc: f,
          imagenes: imgs
        });
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length > 1 ? salidas.length + "-pdf-firmados.zip" : base(arch[0].file.name) + "-firmados.zip"
      });
    }
  };
  var HOJAS = {
    A4: [ 595.28, 841.89 ],
    Carta: [ 612, 792 ],
    Oficio: [ 612, 1008 ]
  };
  var MODOS_AJ = [ "Varias páginas por hoja", "Cada página a la hoja elegida", "Que entre en la cantidad de hojas que indiques", "Cuadernillo para doblar y abrochar", "Cada página en varias hojas, como póster", "Cada página cortada en dos", "Todas en una sola página larga" ];
  var REJILLA = {
    2: [ 1, 2 ],
    4: [ 2, 2 ],
    6: [ 2, 3 ],
    9: [ 3, 3 ],
    16: [ 4, 4 ]
  };
  function encajar(w, h, cw, ch) {
    var e = Math.min(cw / w, ch / h);
    return {
      w: w * e,
      h: h * e,
      e: e
    };
  }
  function letraPorRenglones(c) {
    var w = c.width, h = c.height, d = c.getContext("2d", {
      willReadFrequently: true
    }).getImageData(0, 0, w, h).data, filas = new Float32Array(h), y, x;
    for (y = 0; y < h; y++) {
      var n = 0;
      for (x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        if (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 140) n++;
      }
      filas[y] = n / w;
    }
    var altos = [], ini = -1;
    for (y = 0; y <= h; y++) {
      var tinta = y < h && filas[y] > .004 && filas[y] < .6;
      if (tinta && ini < 0) ini = y;
      if (!tinta && ini >= 0) {
        altos.push(y - ini);
        ini = -1;
      }
    }
    altos = altos.filter(function(a) {
      return a >= 3;
    }).sort(function(a, b) {
      return a - b;
    });
    if (altos.length < 3) return null;
    var med = altos[Math.floor(altos.length / 2)], ptPorPx = (+c.dataset.anchoPt || 595) / w;
    return med * ptPorPx / .95;
  }
  function previaJunta(self, cargar, despues) {
    var listo;
    FM.esperarPrevia(new Promise(function(r) {
      listo = r;
    }));
    cargar.then(function() {
      var ps = [];
      self.plan().slice(0, 12).forEach(function(h) {
        h.piezas.forEach(function(pz) {
          ps.push(Promise.resolve(self.lienzoDe(pz.it)).catch(function() {}));
        });
      });
      return Promise.all(ps);
    }).catch(function() {}).then(function() {
      FM.junto(function() {
        self.pintar();
        if (despues) despues();
      });
      listo();
    });
  }
  var ajustar = {
    conPrevia: true,
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Cómo ajustar") return h.grupo("Cómo ajustar", MODOS_AJ) + h.grupo("Páginas por hoja", [ "2", "4", "6", "9", "16" ]) + '<label class="opc-campo" data-aj="hojas" hidden>Cantidad de hojas <input type="number" data-paso min="1" value="2" data-a="hojas"></label>' + h.grupo("Hojas por página", [ "2", "4", "9" ]);
      if (rotulo === "Hoja") return h.grupo("Hoja", [ "A4", "Carta", "Oficio", "Otro" ]) + '<label class="opc-campo" data-aj="medida" hidden>Ancho y alto <span class="peso-obj"><input type="number" min="20" max="2000" step="any" placeholder="ancho" data-a="ancho"><input type="number" min="20" max="2000" step="any" placeholder="alto" data-a="alto"> mm</span></label>';
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.medidas = {};
      this.letras = {};
      this.orient = {};
      cont.innerHTML = '<p class="aj-resumen" aria-live="polite"></p><div class="aj-hojas"></div>';
      this.c = cont;
      this.v = {
        items: []
      };
      var recargar = function() {
        var arch = FM.archivos(), items = [];
        var cargar = Promise.all(arch.map(function(a) {
          return a.tipo === "pdf" ? FMMotor.contarPaginas(a).catch(function() {
            return 0;
          }) : Promise.resolve(a.tipo === "img" ? 1 : 0);
        })).then(function(ns) {
          arch.forEach(function(a, f) {
            for (var p = 0; p < ns[f]; p++) items.push({
              a: a,
              f: f,
              p: p
            });
          });
          return Promise.all(items.map(function(it) {
            var k = it.a.id + ":" + it.p;
            return self.medidas[k] ? null : FMMotor.medidas(it.a, it.p).then(function(m) {
              self.medidas[k] = m;
            }, function() {
              self.medidas[k] = {
                w: 595,
                h: 842
              };
            });
          }));
        }).then(function() {
          self.items = items;
        });
        previaJunta(self, cargar, function() {
          self.medirLetras(arch);
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      FM.alCambiarOpcion(function() {
        self.pintar();
      });
      cont.addEventListener("click", function(e) {
        var b = e.target.closest("[data-aj-girar]");
        if (!b) return;
        self.orient[b.dataset.ajGirar] = b.dataset.apa !== "1";
        self.pintar();
      });
      $$(".h-opciones [data-a]").forEach(function(i) {
        i.addEventListener("input", function() {
          self.pintar();
        });
      });
    },
    modo: function() {
      return FM.opcion("Cómo ajustar") || MODOS_AJ[0];
    },
    medirLetras: function(arch) {
      var self = this;
      arch.forEach(function(a) {
        if (self.letras[a.id] !== undefined || a.tipo !== "pdf" && a.tipo !== "img") return;
        self.letras[a.id] = null;
        var porImagen = function() {
          return (a.tipo === "img" ? lienzoImagen(a, 1200) : FMMotor.dibujar(a, 0, 900, 0)).then(function(c) {
            return letraPorRenglones(c);
          });
        };
        var p = a.tipo === "pdf" ? FMMotor.renglones(a).then(function(r) {
          var peso = {};
          r.renglones.forEach(function(x) {
            if (x.tam > 0) {
              var k = Math.round(x.tam * 2) / 2;
              peso[k] = (peso[k] || 0) + x.texto.trim().length;
            }
          });
          var ks = Object.keys(peso);
          if (!ks.length) return porImagen();
          return +ks.sort(function(u, v) {
            return peso[v] - peso[u];
          })[0];
        }) : porImagen();
        p.then(function(pt) {
          self.letras[a.id] = pt || null;
          self.pintar();
        }, function() {});
      });
    },
    letraTxt: function(pt) {
      var t = (Math.round(pt * 2) / 2).toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR") + " pt";
      return t + " " + T(pt >= 8 ? "(se lee bien)" : pt >= 7 ? "(letra chica)" : "(cuesta leerla)");
    },
    letraDe: function(plan) {
      var self = this, min = Infinity;
      plan.forEach(function(h) {
        h.piezas.forEach(function(pz) {
          var l = pz.it && self.letras[pz.it.a.id];
          if (l) min = Math.min(min, l * pz.escala);
        });
      });
      return min < Infinity ? min : null;
    },
    sinCambios: function(plan) {
      var cerca = function(a, b) {
        return Math.abs(a - b) < .5;
      }, vistas = {};
      var igual = plan.every(function(h) {
        if (h.piezas.length !== 1 || h.lineas && h.lineas.length) return false;
        var p = h.piezas[0], k = p.f + ":" + p.p;
        if (vistas[k]) return false;
        vistas[k] = 1;
        return p.src.join() === "0,0,1,1" && !p.ang && Math.abs((p.escala || 0) - 1) < .001 && cerca(p.dst[0], 0) && cerca(p.dst[1], 0) && cerca(p.dst[2], h.ancho) && cerca(p.dst[3], h.alto);
      });
      if (!igual) return null;
      return plan.length === 1 ? "La página ya tiene ese tamaño: queda igual." : "Las páginas ya tienen ese tamaño: quedan iguales.";
    },
    plan: function(hojasPedidas) {
      var todos = this.items || [], arch = FM.archivos();
      if (arch.length < 2 || /^Todos juntos/.test(FM.opcion("Resultado") || "")) return this.planDe(todos, hojasPedidas);
      var self = this, out = [];
      arch.forEach(function(a, f) {
        var suyos = todos.filter(function(x) {
          return x.f === f;
        });
        if (!suyos.length) return;
        self.planDe(suyos, hojasPedidas).forEach(function(h) {
          h.archivo = f;
          out.push(h);
        });
      });
      return out;
    },
    planDe: function(it, hojasPedidas) {
      var self = this, modo = this.modo(), out = [];
      if (!it.length) return out;
      var hoja = HOJAS[FM.opcion("Hoja") || "A4"], or = FM.opcion("Orientación") || "Vertical";
      if ((FM.opcion("Hoja") || "") === "Otro") {
        var an = +this.campo("ancho"), al = +this.campo("alto");
        hoja = an > 0 && al > 0 ? [ Math.min(an, al) * MM, Math.max(an, al) * MM ] : HOJAS.A4;
      }
      var elegida = /^Elegida/.test(or), clave = function(x) {
        return x ? x.a.id + ":" + x.p : "";
      };
      var orientar = function(grupo, def) {
        var k = clave(grupo.filter(Boolean)[0]);
        return elegida && self.orient[k] !== undefined ? self.orient[k] : def;
      };
      var marg = {
        Normales: 42.5,
        Angostos: 17,
        "Sin márgenes": 0
      }[FM.opcion("Márgenes") || "Normales"];
      if (marg == null) marg = 42.5;
      var porFilas = !/^De arriba/.test(FM.opcion("Orden de las páginas en la hoja") || ""), linea = /^Con línea/.test(FM.opcion("Separación entre páginas") || "");
      var med = function(x) {
        return self.medidas[x.a.id + ":" + x.p] || {
          w: 595,
          h: 842
        };
      };
      var dims = function(apaisada) {
        return apaisada ? [ hoja[1], hoja[0] ] : [ hoja[0], hoja[1] ];
      };
      var apaisadaPara = function(m) {
        return /^Apaisada/.test(or) ? true : /^Vertical/.test(or) ? false : m.w > m.h;
      };
      var rejilla = function(grupo, cols, filas, apaisada) {
        var d = dims(apaisada), W = d[0], H = d[1], cw = (W - 2 * marg) / cols, ch = (H - 2 * marg) / filas, hj = {
          ancho: W,
          alto: H,
          piezas: [],
          lineas: []
        };
        grupo.forEach(function(x, k) {
          if (!x) return;
          var c = porFilas ? k % cols : Math.floor(k / filas), r = porFilas ? Math.floor(k / cols) : k % filas;
          var m = med(x), e = encajar(m.w, m.h, cw - (cols > 1 || filas > 1 ? 6 : 0), ch - (cols > 1 || filas > 1 ? 6 : 0));
          var x0 = marg + c * cw + (cw - e.w) / 2, y0 = H - marg - (r + 1) * ch + (ch - e.h) / 2;
          hj.piezas.push({
            f: x.f,
            p: x.p,
            src: [ 0, 0, 1, 1 ],
            dst: [ x0, y0, e.w, e.h ],
            escala: e.e,
            it: x
          });
        });
        hj.clave = clave(grupo.filter(Boolean)[0]);
        hj.apaisada = !!apaisada;
        if (linea) {
          for (var c2 = 1; c2 < cols; c2++) hj.lineas.push([ marg + c2 * cw, marg, marg + c2 * cw, H - marg ]);
          for (var r2 = 1; r2 < filas; r2++) hj.lineas.push([ marg, H - marg - r2 * ch, W - marg, H - marg - r2 * ch ]);
        }
        return hj;
      };
      var porHoja = function(n) {
        var apa = apaisadaPara(med(it[0])), g = REJILLA[n] || [ Math.ceil(Math.sqrt(n)), Math.ceil(n / Math.ceil(Math.sqrt(n))) ];
        for (var i = 0; i < it.length; i += n) {
          var gr = it.slice(i, i + n), a2 = orientar(gr, apa), cols = a2 ? g[1] : g[0], filas = a2 ? g[0] : g[1];
          out.push(rejilla(gr, cols, filas, a2));
        }
      };
      if (/^Varias páginas/.test(modo)) porHoja(+(FM.opcion("Páginas por hoja") || 2)); else if (/^Cada página a la hoja/.test(modo)) it.forEach(function(x) {
        out.push(rejilla([ x ], 1, 1, orientar([ x ], apaisadaPara(med(x)))));
      }); else if (/^Que entre/.test(modo)) {
        var k = Math.max(1, hojasPedidas || +this.campo("hojas") || 1), n = Math.ceil(it.length / k), mejor = null;
        [ false, true ].forEach(function(apa) {
          if (/^Vertical/.test(or) && apa || /^Apaisada/.test(or) && !apa) return;
          var d = dims(apa), m0 = med(it[0]);
          for (var cols = 1; cols <= n; cols++) {
            var filas = Math.ceil(n / cols), e = encajar(m0.w, m0.h, (d[0] - 2 * marg) / cols - 6, (d[1] - 2 * marg) / filas - 6).e;
            if (!mejor || e > mejor.e) mejor = {
              e: e,
              cols: cols,
              filas: filas,
              apa: apa
            };
          }
        });
        for (var i2 = 0; i2 < it.length; i2 += n) {
          var gr2 = it.slice(i2, i2 + n), a3 = orientar(gr2, mejor.apa), cambia = a3 !== mejor.apa;
          out.push(rejilla(gr2, cambia ? mejor.filas : mejor.cols, cambia ? mejor.cols : mejor.filas, a3));
        }
      } else if (/^Cuadernillo/.test(modo)) {
        var lista = it.slice();
        while (lista.length % 4) lista.push(null);
        var N = lista.length, lado = [];
        for (var h2 = 0; h2 < N / 4; h2++) {
          lado.push([ lista[N - 1 - 2 * h2], lista[2 * h2] ]);
          lado.push([ lista[2 * h2 + 1], lista[N - 2 - 2 * h2] ]);
        }
        var guarda = porFilas;
        porFilas = true;
        lado.forEach(function(par) {
          out.push(rejilla(par, 2, 1, true));
        });
        porFilas = guarda;
      } else if (/^Cada página cortada/.test(modo)) {
        it.forEach(function(x) {
          var m = med(x), ancha = m.w >= m.h;
          [ 0, 1 ].forEach(function(k) {
            var src = ancha ? [ k * .5, 0, .5, 1 ] : [ 0, k * .5, 1, .5 ], w = ancha ? m.w / 2 : m.w, h = ancha ? m.h : m.h / 2;
            out.push({
              ancho: w,
              alto: h,
              piezas: [ {
                f: x.f,
                p: x.p,
                src: src,
                dst: [ 0, 0, w, h ],
                escala: 1,
                it: x
              } ],
              lineas: []
            });
          });
        });
      } else if (/^Cada página en varias/.test(modo)) {
        var t = +(FM.opcion("Hojas por página") || 4), lado2 = Math.round(Math.sqrt(t)), cc = t === 2 ? 1 : lado2, ff = t === 2 ? 2 : lado2;
        it.forEach(function(x) {
          var m = med(x), apa = m.w > m.h;
          if (t === 2 && apa) {
            cc = 2;
            ff = 1;
          } else if (t === 2) {
            cc = 1;
            ff = 2;
          }
          var d = dims(apaisadaPara(m)), aw = d[0] - 2 * marg, ah = d[1] - 2 * marg;
          var e = encajar(m.w, m.h, aw * cc, ah * ff), fw = aw / e.w, fh = ah / e.h;
          for (var r3 = 0; r3 < ff; r3++) for (var c3 = 0; c3 < cc; c3++) {
            var sx = c3 * fw, sy = r3 * fh;
            if (sx >= 1 || sy >= 1) continue;
            var sw = Math.min(fw, 1 - sx), sh = Math.min(fh, 1 - sy);
            out.push({
              ancho: d[0],
              alto: d[1],
              lineas: [],
              piezas: [ {
                f: x.f,
                p: x.p,
                src: [ sx, sy, sw, sh ],
                dst: [ marg, d[1] - marg - sh * e.h, sw * e.w, sh * e.h ],
                escala: e.e,
                it: x
              } ]
            });
          }
        });
      } else if (/^Todas en una/.test(modo)) {
        var W2 = Math.max.apply(null, it.map(function(x) {
          return med(x).w;
        })), H2 = 0;
        it.forEach(function(x) {
          var m = med(x);
          H2 += m.h * W2 / m.w;
        });
        var esc = H2 > 14400 ? 14400 / H2 : 1, y = H2 * esc, hj2 = {
          ancho: W2 * esc,
          alto: H2 * esc,
          piezas: [],
          lineas: []
        };
        it.forEach(function(x) {
          var m = med(x), h3 = m.h * W2 / m.w * esc;
          y -= h3;
          hj2.piezas.push({
            f: x.f,
            p: x.p,
            src: [ 0, 0, 1, 1 ],
            dst: [ 0, y, W2 * esc, h3 ],
            escala: W2 / m.w * esc,
            it: x
          });
          if (linea && y > 0) hj2.lineas.push([ 0, y, W2 * esc, y ]);
        });
        out.push(hj2);
      }
      return out;
    },
    campo: function(k) {
      var i = $('.h-opciones [data-a="' + k + '"]');
      return i ? i.value : "";
    },
    pintar: function() {
      var self = this, modo = this.modo();
      var mostrar = function(rot, si) {
        var d = $$(".h-opciones .desp").filter(function(x) {
          return FM_ES($(".desp-rotulo", x)) === rot;
        })[0];
        if (d) d.hidden = !si;
      };
      mostrar("Páginas por hoja", /^Varias/.test(modo));
      mostrar("Hojas por página", /^Cada página en varias/.test(modo));
      var cH = $('.h-opciones [data-aj="hojas"]');
      if (cH) cH.hidden = !/^Que entre/.test(modo);
      var cM = $('.h-opciones [data-aj="medida"]');
      if (cM) cM.hidden = FM.opcion("Hoja") !== "Otro" && FM.opcion("Tamaño de hoja") !== "Otro";
      var conBoton = /^Elegida/.test(FM.opcion("Orientación") || "") && /^(Varias|Cada página a la hoja|Que entre)/.test(modo);
      var plan = this.plan(), cont = $(".aj-hojas", this.c), tok = this.tok = (this.tok || 0) + 1;
      FM.botonHabilitado(plan.length > 0);
      if (!nada(this, plan.length && this.sinCambios ? this.sinCambios(plan) : null)) FM.botonHabilitado(plan.length > 0);
      if (!plan.length) {
        cont.innerHTML = "";
        $(".aj-resumen", this.c).textContent = "";
        return;
      }
      var minE = Math.min.apply(null, plan.map(function(h) {
        return Math.min.apply(null, h.piezas.map(function(p) {
          return p.escala;
        }));
      }));
      var resumen = plan.length === 1 ? T("1 hoja.") : T("{0} hojas.", [ plan.length ]), otras = null;
      if (!this.sinLetra) {
        var pt = this.letraDe(plan);
        resumen += " " + (pt ? T("Letra de {0}.", [ tal(this.letraTxt(pt)) ]) : T("Letra al {0} % del original.", [ Math.round(minE * 100) ]));
        if (/^Que entre/.test(modo) && pt) {
          var tope = Math.min(8, (this.items || []).length), otras = [];
          for (var q = 1; q <= tope; q++) {
            var pq = this.letraDe(this.plan(q));
            if (pq) otras.push(q === 1 ? T("Con 1 hoja, {0}.", [ tal(this.letraTxt(pq)) ]) : T("Con {0} hojas, {1}.", [ q, tal(this.letraTxt(pq)) ]));
          }
        }
      }
      $(".aj-resumen", this.c).textContent = resumen;
      var ul = $(".aj-letras", this.c);
      if (!ul) {
        ul = document.createElement("ul");
        ul.className = "aj-letras";
        $(".aj-resumen", this.c).insertAdjacentElement("afterend", ul);
      }
      ul.innerHTML = otras && otras.length > 1 ? otras.map(function(t) {
        return "<li>" + esc(t) + "</li>";
      }).join("") : "";
      cont.innerHTML = "";
      plan.slice(0, 60).forEach(function(hj, i) {
        var fig = document.createElement("figure"), c = document.createElement("canvas"), anchoPx = 150, esc = anchoPx / hj.ancho;
        if (hj.alto * esc > 600) esc = 600 / hj.alto;
        c.width = Math.round(hj.ancho * esc * 2);
        c.height = Math.round(hj.alto * esc * 2);
        c.style.width = hj.ancho * esc + "px";
        fig.appendChild(c);
        var cap = document.createElement("figcaption");
        var desde = 0;
        if (hj.archivo != null) {
          while (desde < i && plan[desde].archivo !== hj.archivo) desde++;
        }
        cap.textContent = i - desde + 1;
        fig.appendChild(cap);
        cont.appendChild(fig);
        if (hj.archivo != null && i === desde) {
          var fa = FM.archivos()[hj.archivo];
          if (fa) {
            var nm = document.createElement("span");
            nm.className = "aj-rotulo";
            nm.textContent = (fa.original || fa.file).name;
            cap.appendChild(document.createTextNode(" · "));
            cap.appendChild(nm);
          }
        }
        if (hj.rotulo) {
          var rt = document.createElement("span");
          rt.className = "aj-rotulo";
          rt.textContent = hj.rotulo;
          cap.appendChild(document.createTextNode(" · "));
          cap.appendChild(rt);
        }
        if (conBoton && hj.clave) {
          var gb = document.createElement("button");
          gb.type = "button";
          gb.className = "aj-girar";
          gb.dataset.ajGirar = hj.clave;
          gb.dataset.apa = hj.apaisada ? "1" : "0";
          gb.textContent = hj.apaisada ? "Pasar a vertical" : "Pasar a apaisada";
          fig.appendChild(gb);
        }
        var x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, c.height);
        var k = esc * 2;
        hj.lineas.forEach(function(l) {
          x.strokeStyle = "#999";
          x.lineWidth = 1;
          x.beginPath();
          x.moveTo(l[0] * k, c.height - l[1] * k);
          x.lineTo(l[2] * k, c.height - l[3] * k);
          x.stroke();
        });
        hj.piezas.forEach(function(pz) {
          self.lienzoDe(pz.it).then(function(src) {
            if (tok !== self.tok) return;
            var sx = pz.src[0] * src.width, sy = pz.src[1] * src.height, sw = pz.src[2] * src.width, sh = pz.src[3] * src.height;
            x.drawImage(src, sx, sy, sw, sh, pz.dst[0] * k, c.height - (pz.dst[1] + pz.dst[3]) * k, pz.dst[2] * k, pz.dst[3] * k);
          });
        });
      });
    },
    lienzoDe: function(x) {
      var k = x.a.id + ":" + x.p;
      this.lienzos = this.lienzos || {};
      if (!this.lienzos[k]) this.lienzos[k] = x.a.tipo === "img" ? FMMotor.bitmap(x.a.file, 600) : FMMotor.dibujar(x.a, x.p, 260, 0);
      return this.lienzos[k];
    },
    procesar: function() {
      var plan = this.plan(), arch = FM.archivos();
      if (!plan.length) return;
      var limpia = function(h) {
        return {
          ancho: h.ancho,
          alto: h.alto,
          lineas: h.lineas,
          piezas: h.piezas.map(function(p) {
            return {
              f: p.f,
              p: p.p,
              src: p.src,
              dst: p.dst
            };
          })
        };
      };
      if (plan[0].archivo == null) return FM.procesar([ {
        nombre: (arch.length > 1 ? arch.length + "-archivos" : base(arch[0].file.name)) + "-ajustado.pdf",
        hojas: plan.map(limpia)
      } ]);
      var salidas = arch.map(function(a, f) {
        return {
          nombre: base(a.file.name) + "-ajustado.pdf",
          hojas: plan.filter(function(h) {
            return h.archivo === f;
          }).map(limpia)
        };
      }).filter(function(s) {
        return s.hojas.length;
      });
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-ajustados.zip"
      });
    }
  };
  var recorteHerr = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Cómo recortar") return h.grupo("Cómo recortar", [ "Arrastrando el recuadro sobre la página", "Indicando los márgenes en milímetros", "Solo, quitando los bordes en blanco" ]) + '<div class="mm" data-mm hidden>' + [ "Arriba", "Abajo", "Izquierda", "Derecha" ].map(function(l) {
        return '<label class="opc-campo">' + l + ' (mm) <input type="number" data-paso min="0" value="10" data-mm="' + l + '"></label>';
      }).join("") + "</div>";
      if (rotulo === "Lo recortado") return "";
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.rects = {};
      this.actual = 0;
      this.auto = {};
      this.medidas = {};
      cont.innerHTML = '<div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="firma-lienzo"></div></div><div class="firma-paginas"></div>';
      this.c = cont;
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        decorar: function(it, i) {
          return self.decoDe(it, i);
        },
        alCambiar: function() {}
      });
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (d) self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      var recargar = function() {
        self.v.cargar(FM.archivos()).then(function() {
          return Promise.all(self.v.items.map(function(it) {
            var k = it.aid + ":" + it.p;
            return self.medidas[k] ? null : FMMotor.medidas(it.a, it.p).then(function(m) {
              self.medidas[k] = m;
            }, function() {
              self.medidas[k] = {
                w: 595,
                h: 842
              };
            });
          }));
        }).then(function() {
          self.cambio();
          self.ir(0);
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      FM.alCambiarOpcion(function() {
        self.cambio();
      });
      $$(".h-opciones [data-mm]").forEach(function(i) {
        i.addEventListener("input", function() {
          self.cambio();
        });
      });
      this.arrastre();
    },
    modo: function() {
      var m = FM.opcion("Cómo recortar") || "";
      return /^Indicando/.test(m) ? "mm" : /^Solo/.test(m) ? "auto" : "mano";
    },
    clave: function(it, i) {
      var p = FM.opcion("Páginas") || "Todas iguales";
      return /^Todas/.test(p) ? "todas" : /^Pares/.test(p) ? i % 2 ? "par" : "impar" : "p" + it.id;
    },
    rectDe: function(it, i) {
      var modo = this.modo(), m = this.medidas[it.aid + ":" + it.p] || {
        w: 595,
        h: 842
      };
      if (modo === "auto") return this.auto[it.id] || [ 0, 0, 1, 1 ];
      if (modo === "mm") {
        var v = {};
        $$(".h-opciones [data-mm]").forEach(function(x) {
          if (x.tagName === "INPUT") v[x.dataset.mm] = Math.max(0, +x.value || 0) * 72 / 25.4;
        });
        var l = v.Izquierda / m.w, r = v.Derecha / m.w, t = v.Arriba / m.h, b = v.Abajo / m.h;
        if (l + r > .95 || t + b > .95) return [ 0, 0, 1, 1 ];
        return [ l, t, 1 - l - r, 1 - t - b ];
      }
      var k = this.clave(it, i);
      return this.rects[k] || this.inicial && this.inicial[k] || [ .08, .08, .84, .84 ];
    },
    calcularInicial: function() {
      var self = this, ficha = this.fichaInicial = (this.fichaInicial || 0) + 1, nuevo = {};
      var firma = this.v.items.map(function(it) {
        return it.id;
      }).join(",") + "|" + (FM.opcion("Páginas") || "");
      if (firma === this.firmaInicial) return;
      this.firmaInicial = firma;
      var its = this.v.items.filter(function(it) {
        return it.a.tipo === "pdf" && !it.blanco;
      }).slice(0, 40);
      var cadena = Promise.resolve();
      its.forEach(function(it) {
        var i = self.v.items.indexOf(it), k = self.clave(it, i);
        cadena = cadena.then(function() {
          return FMMotor.contenido(it.a, it.p);
        }).then(function(r) {
          if (ficha !== self.fichaInicial) return;
          var a = nuevo[k];
          if (!a) nuevo[k] = r; else {
            var x0 = Math.min(a[0], r[0]), y0 = Math.min(a[1], r[1]), x1 = Math.max(a[0] + a[2], r[0] + r[2]), y1 = Math.max(a[1] + a[3], r[1] + r[3]);
            nuevo[k] = [ x0, y0, x1 - x0, y1 - y0 ];
          }
        }, function() {});
      });
      cadena.then(function() {
        if (ficha !== self.fichaInicial) return;
        self.inicial = nuevo;
        self.pintarCaja();
        self.v.decorarTodo();
      });
    },
    cambio: function() {
      var self = this, modo = this.modo();
      $(".h-opciones [data-mm]").hidden = modo !== "mm";
      var p = $$(".h-opciones .desp").filter(function(x) {
        return FM_ES($(".desp-rotulo", x)) === "Páginas";
      })[0];
      if (p) p.hidden = modo !== "mano";
      if (modo === "auto") this.v.items.forEach(function(it) {
        if (!self.auto[it.id] && it.a.tipo === "pdf") FMMotor.contenido(it.a, it.p).then(function(r) {
          self.auto[it.id] = r;
          self.pintarCaja();
          self.v.decorarTodo();
        });
      });
      if (modo === "mano") this.calcularInicial();
      this.pintarCaja();
      this.v.decorarTodo();
      FM.botonHabilitado(this.v.items.length > 0);
    },
    ir: function(delta) {
      var n = this.v.items.length, l = $(".firma-lienzo", this.c);
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        l.innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      var self = this, it = this.v.items[this.actual];
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      var poner = function(c) {
        c.style.width = "100%";
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo";
        w.appendChild(c);
        var caja = document.createElement("div");
        caja.className = "recorte-caja";
        caja.innerHTML = [ "nw", "ne", "sw", "se" ].map(function(k) {
          return '<span class="tirador-r" data-t="' + k + '"></span>';
        }).join("");
        w.appendChild(caja);
        l.appendChild(w);
        self.pintarCaja();
      };
      if (it.a.tipo === "img") {
        lienzoImagen(it.a, 2e3).then(poner);
      } else FMMotor.dibujar(it.a, it.p, 560, 0).then(poner);
    },
    pintarCaja: function() {
      var caja = $(".recorte-caja", this.c), it = this.v.items[this.actual];
      if (!caja || !it) return;
      var r = this.rectDe(it, this.actual);
      caja.style.left = r[0] * 100 + "%";
      caja.style.top = r[1] * 100 + "%";
      caja.style.width = r[2] * 100 + "%";
      caja.style.height = r[3] * 100 + "%";
      caja.classList.toggle("fija", this.modo() !== "mano");
    },
    arrastre: function() {
      var self = this, op = null;
      this.c.addEventListener("pointerdown", function(e) {
        var caja = e.target.closest(".recorte-caja");
        if (!caja || self.modo() !== "mano") return;
        e.preventDefault();
        var f = caja.parentNode.getBoundingClientRect(), it = self.v.items[self.actual];
        op = {
          t: e.target.dataset.t || "mover",
          x: e.clientX,
          y: e.clientY,
          ini: self.rectDe(it, self.actual).slice(),
          fw: f.width,
          fh: f.height,
          k: self.clave(it, self.actual)
        };
        caja.setPointerCapture(e.pointerId);
      });
      this.c.addEventListener("pointermove", function(e) {
        if (!op) return;
        var dx = (e.clientX - op.x) / op.fw, dy = (e.clientY - op.y) / op.fh, r = op.ini.slice(), min = .05;
        if (op.t === "mover") {
          r[0] = Math.min(1 - r[2], Math.max(0, r[0] + dx));
          r[1] = Math.min(1 - r[3], Math.max(0, r[1] + dy));
        } else {
          var x0 = r[0], y0 = r[1], x1 = r[0] + r[2], y1 = r[1] + r[3];
          if (/w/.test(op.t)) x0 = Math.min(x1 - min, Math.max(0, x0 + dx)); else x1 = Math.max(x0 + min, Math.min(1, x1 + dx));
          if (/n/.test(op.t)) y0 = Math.min(y1 - min, Math.max(0, y0 + dy)); else y1 = Math.max(y0 + min, Math.min(1, y1 + dy));
          r = [ x0, y0, x1 - x0, y1 - y0 ];
        }
        self.rects[op.k] = r;
        self.pintarCaja();
      });
      var fin = function() {
        if (op) {
          op = null;
          self.v.decorarTodo();
        }
      };
      this.c.addEventListener("pointerup", fin);
      this.c.addEventListener("pointercancel", fin);
    },
    decoDe: function(it, i) {
      return {
        recorte: this.rectDe(it, i)
      };
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch], v = this.v, i = -1;
      v.items.forEach(function(x, k) {
        if (i < 0 && a && x.aid === a.id && x.p === pagina) i = k;
      });
      return i >= 0 ? this.decoDe(v.items[i], i) : null;
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), salidas = [];
      arch.forEach(function(a, f) {
        var rs = [];
        self.v.items.forEach(function(it, i) {
          if (it.aid === a.id) rs.push({
            pagina: it.p,
            src: self.rectDe(it, i)
          });
        });
        if (a.tipo === "pdf") salidas.push({
          nombre: base(a.file.name) + "-recortado.pdf",
          doc: f,
          recortes: rs
        }); else salidas.push({
          nombre: base(a.file.name) + "-recortado.pdf",
          hojas: [ function() {
            var m = self.medidas[a.id + ":0"] || {
              w: 595,
              h: 842
            }, r = rs[0].src;
            return {
              ancho: m.w * r[2],
              alto: m.h * r[3],
              lineas: [],
              piezas: [ {
                f: f,
                p: 0,
                src: r,
                dst: [ 0, 0, m.w * r[2], m.h * r[3] ]
              } ]
            };
          }() ]
        });
      });
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length > 1 ? salidas.length + "-pdf-recortados.zip" : base(arch[0].file.name) + "-recortados.zip"
      });
    }
  };
  function pesoTxt(b) {
    var mb = b / 1048576;
    if (b < 1024) return b + " bytes";
    if (b < 10240) return (b / 1024).toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", {
      maximumFractionDigits: 1
    }) + " KB";
    if (mb < .1) return Math.round(b / 1024) + " KB";
    return mb.toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1
    }) + " MB";
  }
  var adjuntosHerr = {
    montar: function(cont) {
      var self = this;
      this.info = {};
      this.nuevos = {};
      this.quitar = {};
      cont.innerHTML = '<div class="adj-tarjeta" hidden><div class="adj-listas"></div>' + '<div class="adj-acciones" hidden><button type="button" class="boton-borde" data-zip>Descargar todos en un ZIP</button></div></div>' + '<div class="adj-agregar" tabindex="0">Soltá acá los archivos que querés guardar dentro del PDF <button type="button" class="boton-borde">Elegir archivos</button><input type="file" multiple hidden></div>';
      this.c = cont;
      var zona = $(".adj-agregar", cont), inp = $("input[type=file]", zona);
      $("button", zona).addEventListener("click", function() {
        inp.click();
      });
      inp.addEventListener("change", function() {
        self.agregar(this.files);
        this.value = "";
      });
      zona.addEventListener("dragover", function(e) {
        e.preventDefault();
        e.stopPropagation();
        zona.classList.add("sobre");
      });
      zona.addEventListener("dragleave", function() {
        zona.classList.remove("sobre");
      });
      zona.addEventListener("drop", function(e) {
        e.preventDefault();
        e.stopPropagation();
        zona.classList.remove("sobre");
        var z = document.getElementById("zona");
        if (z) z.classList.remove("arrastrando");
        self.agregar(e.dataTransfer.files);
      });
      $("[data-zip]", cont).addEventListener("click", function() {
        self.zip();
      });
      cont.addEventListener("click", function(e) {
        var d = e.target.closest("[data-bajar]");
        if (d) {
          self.bajar(d.dataset.bajar);
          return;
        }
        var b = e.target.closest("[data-q]");
        if (!b) return;
        var k = b.dataset.q;
        if (self.quitar[k]) delete self.quitar[k]; else self.quitar[k] = 1;
        self.pintar();
      });
      var revisar = function() {
        var arch = FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        });
        Promise.all(arch.map(function(a) {
          return self.info[a.id] ? null : FMMotor.adjuntos(a).then(function(l) {
            self.info[a.id] = l;
          }, function() {
            self.info[a.id] = [];
          });
        })).then(function() {
          self.pintar();
        });
      };
      FM.alCambiarArchivos(revisar);
      revisar();
    },
    destino: function() {
      return FM.archivos().filter(function(a) {
        return a.tipo === "pdf";
      })[0];
    },
    agregar: function(files) {
      var self = this, d = this.destino();
      if (!d) return;
      var l = this.nuevos[d.id] = this.nuevos[d.id] || [];
      Promise.all(Array.prototype.map.call(files, function(f) {
        return f.arrayBuffer().then(function(b) {
          l.push({
            nombre: f.name,
            bytes: b,
            mime: f.type,
            nuevo: true
          });
        });
      })).then(function() {
        self.pintar();
      });
    },
    pintar: function() {
      var self = this, arch = FM.archivos().filter(function(a) {
        return a.tipo === "pdf";
      }), html = "";
      arch.forEach(function(a) {
        var l = (self.info[a.id] || []).concat(self.nuevos[a.id] || []);
        html += '<section class="adj-pdf"><h3>' + esc(a.file.name) + "</h3>" + (l.length ? "<ul>" + l.map(function(x, i) {
          var k = a.id + ":" + i, fuera = !!self.quitar[k];
          return '<li class="' + (fuera ? "fuera" : "") + '"><span class="nombre">' + esc(x.nombre) + '</span><span class="peso">' + pesoTxt(x.bytes.byteLength) + "</span>" + (x.nuevo ? '<span class="adj-nuevo">Se agrega</span>' : '<button type="button" class="quitar" data-bajar="' + k + '">Descargar</button>') + '<button type="button" class="quitar" data-q="' + k + '">' + (fuera ? "No quitar" : "Quitar") + "</button></li>";
        }).join("") + "</ul>" : '<p class="adj-vacio">No lleva archivos adentro.</p>') + "</section>";
      });
      $(".adj-listas", this.c).innerHTML = html;
      $(".adj-agregar", this.c).hidden = !arch.length;
      $(".adj-tarjeta", this.c).hidden = !arch.length;
      $(".adj-acciones", this.c).hidden = this.originales().length < 2;
      this.estado();
    },
    lista: function(a) {
      return (this.info[a.id] || []).concat(this.nuevos[a.id] || []);
    },
    estado: function() {
      var self = this;
      var cambios = Object.keys(this.quitar).length + Object.keys(this.nuevos).reduce(function(n, k) {
        return n + self.nuevos[k].length;
      }, 0);
      FM.botonHabilitado(cambios > 0);
    },
    adjunto: function(k) {
      var p = k.split(":"), a = FM.archivos().filter(function(x) {
        return x.id === +p[0];
      })[0];
      return a ? this.lista(a)[+p[1]] : null;
    },
    originales: function() {
      var self = this;
      return [].concat.apply([], FM.archivos().filter(function(a) {
        return a.tipo === "pdf";
      }).map(function(a) {
        return self.info[a.id] || [];
      }));
    },
    bajar: function(k) {
      var x = this.adjunto(k);
      if (x) {
        if (window.FM_NOMBRE_PROPIO) window.FM_NOMBRE_PROPIO(x.nombre);
        FM.descargar(new File([ x.bytes ], x.nombre));
      }
    },
    zip: function() {
      var l = this.originales();
      if (!l.length || !window.fflate) return;
      var m = {};
      l.forEach(function(x) {
        var n = x.nombre, i = 2;
        while (m[n]) n = x.nombre.replace(/(\.[^.]*)?$/, " (" + i++ + ")$1");
        m[n] = new Uint8Array(x.bytes);
      });
      FM.descargar(new File([ fflate.zipSync(m, {
        level: 0
      }) ], l.length + "-archivos-adjuntos.zip", {
        type: "application/zip"
      }));
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), salidas = [];
      arch.forEach(function(a, f) {
        if (a.tipo !== "pdf") return;
        var l = self.info[a.id] || [], quitar = [], agregar = (self.nuevos[a.id] || []).filter(function(x, i) {
          return !self.quitar[a.id + ":" + (l.length + i)];
        });
        l.forEach(function(x, i) {
          if (self.quitar[a.id + ":" + i]) quitar.push(x.nombre);
        });
        if (!quitar.length && !agregar.length) return;
        salidas.push({
          nombre: base(a.file.name) + "-adjuntos.pdf",
          doc: f,
          adjuntos: {
            quitar: quitar,
            agregar: agregar.map(function(x) {
              return {
                nombre: x.nombre,
                bytes: x.bytes.slice(0),
                mime: x.mime
              };
            })
          }
        });
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-adjuntos.zip"
      });
    }
  };
  var marcadoresHerr = {
    montar: function(cont) {
      var self = this;
      this.lista = [];
      this.cargadoDe = null;
      cont.innerHTML = '<div class="mk-taller"><div class="mk-arbol"><div class="mk-botones"><button type="button" class="boton-borde" data-mk="nuevo">+ Agregar marcador</button><button type="button" class="boton-borde" data-mk="solos">Crearlos solos, con los títulos</button></div>' + '<ol class="mk-lista"></ol><p class="mk-vacio">Todavía no hay marcadores.</p>' + '<label class="mk-indice"><input type="checkbox"> Agregar una página con el índice al principio</label></div>' + '<div class="mk-hoja"><div class="mk-fondo"></div></div></div><div class="firma-paginas"></div>';
      this.c = cont;
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        alCambiar: function() {}
      });
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (!d) return;
        self.verPagina(self.v.pos(+d.dataset.id));
      });
      cont.addEventListener("click", function(e) {
        var b = e.target.closest("[data-mk]");
        if (!b) return;
        var i = +b.dataset.i, L = self.lista;
        if (b.dataset.mk === "nuevo") {
          var pg0 = self.actual || 0, en = 0;
          L.forEach(function(m, k) {
            if (m.pagina <= pg0) en = k + 1;
          });
          L.splice(en, 0, {
            titulo: "Marcador " + (L.length + 1),
            pagina: pg0,
            nivel: en ? L[en - 1].nivel : 0
          });
          self.pintar(true, en);
          return;
        }
        if (b.dataset.mk === "solos") {
          var a = self.pdf();
          if (!a) return;
          b.disabled = true;
          FMMotor.titulos(a).then(function(t) {
            b.disabled = false;
            if (t.length) {
              self.lista = t;
              self.pintar();
              return;
            }
            var aMano = {
              texto: "Agregar un marcador a mano",
              accion: function() {
                $('[data-mk="nuevo"]', cont).click();
              }
            };
            FM.dialogo(t.sinTexto ? {
              titulo: "No se encontraron títulos",
              texto: "Este PDF no tiene texto: sus páginas son imágenes. Para buscarle títulos, primero hay que reconocerle el texto.",
              botones: [ {
                texto: "Ir a Reconocer texto",
                accion: function() {
                  FM.pasar("reconocer-texto-ocr", a.file);
                }
              }, aMano ]
            } : {
              titulo: "No se encontraron títulos",
              texto: "Todo el texto de este PDF tiene el mismo tamaño de letra, así que no hay títulos que se distingan.",
              botones: [ aMano ]
            });
          }, function() {
            b.disabled = false;
          });
          return;
        }
        if (b.dataset.mk === "borrar") L.splice(i, 1);
        if (b.dataset.mk === "adentro" && i > 0) L[i].nivel = Math.min(L[i - 1].nivel + 1, L[i].nivel + 1);
        if (b.dataset.mk === "afuera") L[i].nivel = Math.max(0, L[i].nivel - 1);
        if (b.dataset.mk === "ir") {
          self.verPagina(L[i].pagina);
          return;
        }
        self.pintar();
      });
      cont.addEventListener("input", function(e) {
        var t = e.target, i = +t.dataset.i;
        if (isNaN(i)) return;
        if (t.dataset.c === "titulo") self.lista[i].titulo = t.value;
        if (t.dataset.c === "pagina") {
          var n = Math.max(1, Math.min(self.v.items.length || 1, +t.value || 1));
          self.lista[i].pagina = n - 1;
        }
        self.boton();
      });
      $(".mk-indice input", cont).addEventListener("change", function() {
        self.boton();
      });
      this.arrastre();
      var recargar = function() {
        var a = self.pdf();
        self.v.cargar(a ? [ a ] : []).then(function() {
          self.v.grilla.hidden = self.v.items.length === 1;
          $(".mk-hoja", self.c).hidden = !self.v.items.length;
          if (a && self.v.items.length && self.cargadoDe !== a.id) {
            self.cargadoDe = a.id;
            FMMotor.marcadores(a).then(function(l) {
              self.lista = l;
              self.original = JSON.stringify(l);
              self.pintar();
              self.verPagina(0);
            }, function() {
              self.lista = [];
              self.pintar();
            });
          }
          if (!a) {
            self.lista = [];
            self.cargadoDe = null;
            self.pintar();
            $(".mk-fondo", self.c).innerHTML = "";
          }
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
    },
    pdf: function() {
      return FM.archivos().filter(function(a) {
        return a.tipo === "pdf";
      })[0];
    },
    pintar: function(enfocarUltimo, enfocarEn) {
      var L = this.lista, n = this.v.items.length;
      $(".mk-lista", this.c).innerHTML = L.map(function(m, i) {
        return '<li draggable="true" data-i="' + i + '" style="--nivel:' + m.nivel + '"><span class="manija" title="Arrastrar para cambiar el orden">⠿</span>' + '<button type="button" data-mk="afuera" data-i="' + i + '" aria-label="Sacar un nivel" title="Sacar un nivel">‹</button><button type="button" data-mk="adentro" data-i="' + i + '" aria-label="Meter un nivel" title="Meter un nivel">›</button>' + '<input type="text" data-c="titulo" data-i="' + i + '" value="' + esc(m.titulo) + '" aria-label="Nombre del marcador">' + '<label class="mk-pag">Página <input type="number" data-paso min="1" max="' + n + '" data-c="pagina" data-i="' + i + '" value="' + (m.pagina + 1) + '"></label>' + '<button type="button" data-mk="ir" data-i="' + i + '" aria-label="Ver la página" title="Ver la página">→</button><button type="button" class="quitar" data-mk="borrar" data-i="' + i + '">Quitar</button></li>';
      }).join("");
      $(".mk-vacio", this.c).hidden = L.length > 0;
      if (enfocarUltimo) {
        var ins = $$('.mk-lista input[data-c="titulo"]', this.c), ie = ins[enfocarEn != null ? enfocarEn : ins.length - 1];
        if (ie) {
          ie.focus();
          ie.select();
        }
      }
      this.boton();
    },
    boton: function() {
      FM.botonHabilitado(!!this.pdf() && (JSON.stringify(this.lista) !== this.original || $(".mk-indice input", this.c).checked));
    },
    verPagina: function(i) {
      var it = this.v.items[i], f = $(".mk-fondo", this.c);
      if (!it) return;
      this.actual = i;
      $$(".pag", this.v.grilla).forEach(function(d, k) {
        d.classList.toggle("actual", k === i);
      });
      FMMotor.dibujar(it.a, it.p, 300, 0).then(function(c) {
        c.style.width = "100%";
        f.innerHTML = "";
        f.appendChild(c);
        var s = document.createElement("span");
        s.className = "mk-num";
        s.textContent = "Página " + (i + 1);
        f.appendChild(s);
      });
    },
    arrastre: function() {
      var self = this, desde = null, ol = $(".mk-lista", this.c);
      ol.addEventListener("dragstart", function(e) {
        var li = e.target.closest("li");
        if (!li) return;
        desde = +li.dataset.i;
        li.classList.add("arrastrada");
        try {
          e.dataTransfer.setData("text/plain", "mk");
        } catch (x) {}
      });
      ol.addEventListener("dragover", function(e) {
        if (desde === null) return;
        e.preventDefault();
        var li = e.target.closest("li");
        $$("li", ol).forEach(function(x) {
          x.classList.toggle("destino", x === li);
        });
      });
      ol.addEventListener("drop", function(e) {
        if (desde === null) return;
        e.preventDefault();
        e.stopPropagation();
        var li = e.target.closest("li");
        if (li) {
          var a = +li.dataset.i, m = self.lista.splice(desde, 1)[0];
          self.lista.splice(a, 0, m);
        }
        desde = null;
        self.pintar();
      });
      ol.addEventListener("dragend", function() {
        desde = null;
        self.pintar();
      });
    },
    procesar: function() {
      var a = this.pdf();
      if (!a) return;
      var i = FM.archivos().indexOf(a);
      i = FM.archivos().map(function(x) {
        return x.id;
      }).indexOf(a.id);
      return FM.procesar([ {
        nombre: base(a.file.name) + "-marcadores.pdf",
        doc: i,
        marcadores: {
          lista: this.lista.map(function(m) {
            return {
              titulo: m.titulo,
              pagina: m.pagina,
              nivel: m.nivel
            };
          }),
          indice: $(".mk-indice input", this.c).checked,
          tituloIndice: window.TR ? TR("Índice") : "Índice"
        }
      } ]);
    }
  };
  var GRUPO_ANOT = {
    Text: "comentarios",
    FreeText: "comentarios",
    Highlight: "resaltados",
    Underline: "resaltados",
    StrikeOut: "resaltados",
    Squiggly: "resaltados",
    Ink: "dibujos",
    Square: "dibujos",
    Circle: "dibujos",
    Line: "dibujos",
    Polygon: "dibujos",
    PolyLine: "dibujos",
    Stamp: "dibujos",
    Link: "enlaces"
  };
  var aplanarHerr = {
    montar: function(cont) {
      var self = this;
      this.anots = {};
      this.capas = {};
      this.est = {};
      cont.innerHTML = '<div class="ap-panel"><fieldset class="ap-grupo"><legend>Quitar</legend>' + [ [ "comentarios", "Comentarios" ], [ "resaltados", "Resaltados" ], [ "dibujos", "Dibujos y formas" ], [ "enlaces", "Enlaces" ] ].map(function(x) {
        return '<label><input type="checkbox" data-quitar="' + x[0] + '"> ' + x[1] + ' <small data-cuenta="' + x[0] + '"></small></label>';
      }).join("") + "</fieldset>" + '<div class="ap-grupo ap-mas"><label class="ap-op"><input type="checkbox" data-ap="aplanar"> Aplanar: los formularios completados y las anotaciones pasan a ser parte de la página</label></div>' + '<fieldset class="ap-grupo ap-capas" hidden><legend>Capas</legend><div class="ap-capas-lista"></div>' + '<label class="ap-op"><input type="checkbox" data-ap="fijar"> Fijar las capas como se ven: lo oculto se borra y ya no se pueden mostrar ni ocultar</label></fieldset>' + '<div class="ap-grupo ap-mas"><label class="ap-op"><input type="checkbox" data-ap="dibujo"> Texto a dibujo: las letras se convierten en formas y el texto ya no se puede seleccionar</label>' + '<label class="ap-op"><input type="checkbox" data-ap="imagen"> Todo a imagen, con resolución <select data-ap="ppp"><option value="150">150 ppp</option><option value="200" selected>200 ppp</option><option value="300">300 ppp</option></select></label></div></div><div class="firma-paginas"></div>';
      this.c = cont;
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        decorar: function(it) {
          return self.decoDe(it);
        },
        capas: function(it) {
          return self.visibilidad(it.a);
        },
        alCambiar: function() {}
      });
      cont.addEventListener("change", function(e) {
        var sel = e.target.closest("[data-capa]");
        if (sel) {
          (self.est[sel.dataset.pdf] = self.est[sel.dataset.pdf] || {})[sel.dataset.capa] = sel.value;
          self.v.redibujar();
        }
        if (e.target.matches('[data-ap="fijar"]')) self.v.redibujar();
        var dib = $('[data-ap="dibujo"]', cont);
        dib.disabled = $('[data-ap="imagen"]', cont).checked;
        dib.closest("label").classList.toggle("apagada", dib.disabled);
        self.v.decorarTodo();
        self.boton();
      });
      var recargar = function() {
        var pdfs = FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        });
        self.v.cargar(pdfs).then(function() {
          return Promise.all(self.v.items.map(function(it) {
            var k = it.aid + ":" + it.p;
            return self.anots[k] ? null : FMMotor.anotaciones(it.a, it.p).then(function(l) {
              self.anots[k] = l;
            }, function() {
              self.anots[k] = [];
            });
          }).concat(pdfs.map(function(a) {
            return self.capas[a.id] ? null : FMMotor.capas(a).then(function(l) {
              self.capas[a.id] = l;
            });
          })));
        }).then(function() {
          self.pintarCapas(pdfs);
          self.contar();
          self.v.decorarTodo();
          self.boton();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
    },
    pintarCapas: function(pdfs) {
      var self = this, con = pdfs.filter(function(a) {
        return (self.capas[a.id] || []).length;
      }), varios = pdfs.length > 1;
      $(".ap-capas", this.c).hidden = !con.length;
      $(".ap-capas-lista", this.c).innerHTML = con.map(function(a) {
        return (varios ? '<p class="ap-capas-pdf" data-no-traducir>' + esc(a.file.name) + "</p>" : "") + self.capas[a.id].map(function(c) {
          var v = (self.est[a.id] || {})[c.id] || (c.visible ? "visible" : "oculta");
          return '<label class="ap-capa"><span data-no-traducir>' + esc(c.nombre) + '</span><select data-capa="' + esc(c.id) + '" data-pdf="' + a.id + '">' + [ [ "visible", "Visible" ], [ "oculta", "Oculta" ], [ "quitar", "Quitar" ] ].map(function(o) {
            return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>";
          }).join("") + "</select></label>";
        }).join("");
      }).join("");
    },
    visibilidad: function(a) {
      var est = this.est[a.id] || {}, out = {}, hay = false;
      (this.capas[a.id] || []).forEach(function(c) {
        var e = est[c.id];
        if (e) {
          out[c.id] = e === "visible";
          hay = true;
        }
      });
      return hay ? out : null;
    },
    capasDe: function(a) {
      var est = this.est[a.id] || {}, fijar = $('[data-ap="fijar"]', this.c).checked, e = {}, hay = false;
      (this.capas[a.id] || []).forEach(function(c) {
        var v = est[c.id];
        if (!v || v === (c.visible ? "visible" : "oculta")) return;
        var m = /^(\d+)R(\d*)$/.exec(c.id);
        if (!m) return;
        e[m[1] + " " + (m[2] || "0") + " R"] = v;
        hay = true;
      });
      if (!(this.capas[a.id] || []).length || !hay && !fijar) return null;
      return {
        estados: e,
        fijar: fijar
      };
    },
    elegidos: function() {
      return $$("[data-quitar]:checked", this.c).map(function(i) {
        return i.dataset.quitar;
      });
    },
    contar: function() {
      var n = {}, self = this;
      Object.keys(this.anots).forEach(function(k) {
        self.anots[k].forEach(function(a) {
          var g = GRUPO_ANOT[a.tipo];
          if (g) n[g] = (n[g] || 0) + 1;
        });
      });
      $$("[data-cuenta]", this.c).forEach(function(s) {
        var k = n[s.dataset.cuenta] || 0;
        s.textContent = "(" + k + ")";
      });
    },
    decoDe: function(it) {
      var l = this.anots[it.aid + ":" + it.p] || [], q = this.elegidos(), ap = $('[data-ap="aplanar"]', this.c).checked;
      if (!l.length) return null;
      return {
        anots: l.map(function(a) {
          var g = GRUPO_ANOT[a.tipo];
          return {
            x: a.x,
            y: a.y,
            w: a.w,
            h: a.h,
            estado: q.indexOf(g) >= 0 ? "sale" : ap && a.tipo !== "Link" ? "fija" : "queda"
          };
        })
      };
    },
    marcado: function(k) {
      return $('[data-ap="' + k + '"]', this.c).checked;
    },
    boton: function() {
      var self = this, capas = FM.archivos().some(function(a) {
        return a.tipo === "pdf" && self.capasDe(a);
      });
      FM.botonHabilitado(this.v.items.length > 0 && (this.elegidos().length > 0 || this.marcado("aplanar") || this.marcado("imagen") || this.marcado("dibujo") || capas));
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), imagen = this.marcado("imagen"), dibujo = this.marcado("dibujo") && !imagen, ppp = +$('[data-ap="ppp"]', this.c).value;
      var pdfs = arch.map(function(a, i) {
        return {
          a: a,
          i: i
        };
      }).filter(function(x) {
        return x.a.tipo === "pdf";
      });
      var limpiarDe = function(x, dib) {
        return {
          quitar: self.elegidos(),
          aplanar: self.marcado("aplanar"),
          capas: self.capasDe(x.a),
          dibujo: dib || null
        };
      };
      var hayLimpieza = pdfs.some(function(x) {
        var l = limpiarDe(x);
        return l.quitar.length || l.aplanar || l.capas;
      });
      return FM.procesar([], {
        zip: true,
        nombreZip: pdfs.length + (imagen ? "-pdf-en-imagen.zip" : "-pdf-limpios.zip"),
        preparar: function(avance, cancelado) {
          var dibs = {}, cadena = Promise.resolve();
          if (dibujo) pdfs.forEach(function(x) {
            cadena = cadena.then(function() {
              return FMMotor.textoComoDibujo(x.a, function(h, t) {
                avance(h, t, "Pasando el texto a dibujo… Página " + h + " de " + t + ".");
              }, cancelado).then(function(d) {
                dibs[x.i] = d;
              });
            });
          });
          cadena = cadena.then(function() {
            if (cancelado()) throw {
              codigo: "cancelado"
            };
            if (imagen && !hayLimpieza) return null;
            var salidas = pdfs.map(function(x) {
              return {
                nombre: base(x.a.file.name) + (imagen ? "-imagen.pdf" : "-limpio.pdf"),
                doc: x.i,
                limpiar: limpiarDe(x, dibs[x.i])
              };
            });
            return FMMotor.ejecutar(arch, salidas, {
              alAvanzar: avance
            }).then(function(res) {
              var sin = res.reduce(function(t, r) {
                return t + (r.sinDibujo || 0);
              }, 0);
              if (sin) FM.aviso(sin === 1 ? "En 1 página el texto no se pudo pasar a dibujo y quedó como texto." : "En " + sin + " páginas el texto no se pudo pasar a dibujo y quedó como texto.");
              return res;
            });
          });
          if (!imagen) return cadena.then(function(res) {
            return {
              listos: res.map(function(r) {
                return {
                  nombre: r.nombre,
                  bytes: r.bytes
                };
              })
            };
          });
          return cadena.then(function(res) {
            var fuentes = [], salidas = [], total = 0, hecho = 0, c2 = Promise.resolve();
            pdfs.forEach(function(x, n) {
              var origen = res ? {
                file: new File([ res[n].bytes ], x.a.file.name, {
                  type: "application/pdf"
                }),
                tipo: "pdf"
              } : x.a;
              var s = {
                nombre: base(x.a.file.name) + "-imagen.pdf",
                items: []
              };
              salidas.push(s);
              var pags = self.v.items.filter(function(it) {
                return it.aid === x.a.id;
              });
              total += pags.length;
              pags.forEach(function(it) {
                c2 = c2.then(function() {
                  if (cancelado()) throw {
                    codigo: "cancelado"
                  };
                  return FMMotor.aImagen(origen, it.p, ppp).then(function(r) {
                    fuentes.push({
                      file: new File([ r.blob ], "p.jpg", {
                        type: "image/jpeg"
                      }),
                      tipo: "img",
                      ppp: 72 * r.px / r.w
                    });
                    s.items.push({
                      f: fuentes.length - 1,
                      p: 0,
                      giro: 0
                    });
                    hecho++;
                    avance(hecho, total);
                  });
                });
              });
            });
            return c2.then(function() {
              return {
                salidas: salidas,
                fuentes: fuentes
              };
            });
          });
        }
      });
    }
  };
  var pdfAJpg = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      if (rotulo === "Resolución") return h.grupo("Resolución", [ "Normal (para pantalla)", "Alta (para imprimir)" ]);
      if (rotulo === "Calidad") return '<label class="opc-campo" data-calidad>Calidad <input type="range" min="40" max="100" value="88" data-j="calidad"></label>';
      if (rotulo === "Salida") return h.grupo("Salida", [ "Todas juntas en un ZIP", "Imágenes sueltas" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        alCambiar: function() {
          self.boton();
        }
      });
      FM.alCambiarOpcion(function() {
        self.campos();
      });
      this.campos();
    },
    campos: function() {
      var elegir = /^Elegir/.test(FM.opcion("Páginas") || ""), v = this.v;
      v.conf.seleccion = elegir;
      if (elegir && !this.eligio) {
        v.items.forEach(function(it) {
          v.sel[it.id] = 1;
        });
        v.pintarMarcas();
      }
      if (!elegir && this.eligio) {
        v.sel = {};
        v.pintarMarcas();
      }
      this.eligio = elegir;
      var q = $(".h-opciones [data-calidad]");
      if (q) q.hidden = (FM.opcion("Formato") || "JPG") === "PNG";
      this.boton();
    },
    paginas: function() {
      var v = this.v, el = /^Elegir/.test(FM.opcion("Páginas") || "");
      return v.items.filter(function(it) {
        return !el || v.sel[it.id];
      });
    },
    boton: function() {
      FM.botonHabilitado(this.paginas().length > 0);
    },
    procesar: function() {
      var self = this, png = (FM.opcion("Formato") || "JPG") === "PNG", ppp = /^Alta/.test(FM.opcion("Resolución") || "") ? 300 : 150;
      var calidad = (+$('.h-opciones [data-j="calidad"]').value || 88) / 100, ext = png ? "png" : "jpg", pags = this.paginas();
      var zip = /ZIP/.test(FM.opcion("Salida") || "ZIP"), varios = FM.archivos().length > 1;
      var unPdf = function(s) {
        var m = {};
        s.forEach(function(it) {
          m[it.aid] = 1;
        });
        return Object.keys(m).length;
      }(pags) < 2;
      return FM.procesar([], {
        zip: zip,
        nombreZip: unPdf ? nombreBase() + "-imagenes.zip" : pags.length + "-imagenes.zip",
        preparar: function(avance, cancelado) {
          var listos = [], cadena = Promise.resolve();
          pags.forEach(function(it, k) {
            cadena = cadena.then(function() {
              if (cancelado()) throw {
                codigo: "cancelado"
              };
              return FMMotor.aImagen(it.a, it.p, ppp, png ? "image/png" : "image/jpeg", calidad).then(function(r) {
                return r.blob.arrayBuffer();
              }).then(function(b) {
                listos.push({
                  nombre: base(it.a.file.name) + "-pagina-" + (it.p + 1) + "." + ext,
                  bytes: new Uint8Array(b)
                });
                avance(k + 1, pags.length);
              });
            });
          });
          return cadena.then(function() {
            return {
              listos: listos
            };
          });
        }
      });
    }
  };
  var pdfATexto = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      if (rotulo === "Páginas escaneadas") return h.grupo("Páginas escaneadas", [ "Reconocer el texto para poder editarlo", "Dejarlas como imagen" ]);
      if (rotulo === "Idioma del texto escaneado") return h.grupo("Idioma del texto escaneado", [ "Se detecta solo" ].concat(Object.keys(FMMotor.IDIOMAS_OCR)));
      if (rotulo === "Saltos de página") return h.grupo("Saltos de página", [ "Marcarlos", "Texto continuo" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        alCambiar: function() {
          self.boton();
        }
      });
      FM.alCambiarOpcion(function() {
        pdfAJpg.campos.call(self);
      });
      pdfAJpg.campos.call(this);
    },
    paginas: pdfAJpg.paginas,
    boton: pdfAJpg.boton,
    procesar: function() {
      var pags = this.paginas(), marcar = !/^Texto continuo/.test(FM.opcion("Saltos de página") || ""), zip = /ZIP/.test(FM.opcion("Salida") || "");
      var ocr = /^Reconocer/.test(FM.opcion("Páginas escaneadas") || "Reconocer"), idioma = FMMotor.IDIOMAS_OCR[FM.opcion("Idioma del texto escaneado")] || null;
      var nPdf = function(s) {
        var m = {};
        s.forEach(function(it) {
          m[it.aid] = 1;
        });
        return Object.keys(m).length;
      }(pags);
      return FM.procesar([], {
        zip: zip,
        nombreZip: nPdf < 2 ? nombreBase() + "-texto.zip" : nPdf + "-textos.zip",
        preparar: function(avance, cancelado) {
          var porArchivo = {}, orden = [], cadena = Promise.resolve();
          pags.forEach(function(it, k) {
            cadena = cadena.then(function() {
              if (cancelado()) throw {
                codigo: "cancelado"
              };
              return FMMotor.textoPagina(it.a, it.p).then(function(t) {
                if (!ocr || t.replace(/\s/g, "").length >= 20) return t;
                return FMMotor.estructura(it.a, it.p).then(function(pg) {
                  if (!pg.imagenes.some(function(im) {
                    return im.w * im.h > pg.ancho * pg.alto * .5;
                  })) return t;
                  return aImagenLectura(it.a, it.p).then(function(r) {
                    return r.blob.arrayBuffer().then(function(ab) {
                      return pararParaOcr(it.a, it.p, r.blob, ab, avance).then(function(q) {
                        ab = q.ab;
                        return {
                          width: q.W,
                          height: q.H
                        };
                      }).then(function(bm) {
                        var W = bm.width, H = bm.height, pasos = Promise.resolve();
                        if (!idioma) pasos = FMMotor.ocrIdiomaAuto(new Uint8Array(ab), W, H, function(tx) {
                          if (tx) avance(0, 0, tx);
                        }).then(function(l) {
                          idioma = l;
                        });
                        return pasos.then(function() {
                          return FMMotor.ocrIniciar(idioma, function(tx) {
                            if (tx) avance(0, 0, tx);
                          });
                        }).then(function() {
                          avance(k, pags.length, "Reconociendo el texto… Página " + (k + 1) + " de " + pags.length + ".");
                          return FMMotor.ocrReconocer(new Uint8Array(ab), W, H);
                        }).then(function(o) {
                          return o.texto || t;
                        });
                      });
                    });
                  });
                });
              }).then(function(t) {
                if (!porArchivo[it.aid]) {
                  porArchivo[it.aid] = {
                    a: it.a,
                    partes: []
                  };
                  orden.push(it.aid);
                }
                porArchivo[it.aid].partes.push(marcar ? "— Página " + (it.p + 1) + " —\n\n" + t : t);
                avance(k + 1, pags.length);
              });
            });
          });
          return cadena.then(function() {
            return {
              listos: orden.map(function(id) {
                var x = porArchivo[id];
                return {
                  nombre: base(x.a.file.name) + ".txt",
                  bytes: (new TextEncoder).encode(x.partes.join(marcar ? "\n\n\n" : "\n\n") + "\n")
                };
              })
            };
          });
        }
      });
    }
  };
  var OPC_OFFICE = {
    "Comentarios y control de cambios": [ [ "Quitarlos", "Incluirlos" ], "ExportNotes", "Incluirlos" ],
    "Marcadores a partir de los títulos": [ [ "Crearlos", "Sin marcadores" ], "ExportBookmarks", "Crearlos" ],
    "Notas del orador": [ [ "Sin notas", "Debajo de cada diapositiva" ], "ExportNotesPages", "Debajo de cada diapositiva" ],
    "Diapositivas ocultas": [ [ "Dejarlas afuera", "Incluirlas" ], "ExportHiddenSlides", "Incluirlas" ]
  };
  function filtroOffice() {
    var o = {};
    Object.keys(OPC_OFFICE).forEach(function(r) {
      var v = FM.opcion(r);
      if (v) o[OPC_OFFICE[r][1]] = {
        type: "boolean",
        value: String(v === OPC_OFFICE[r][2])
      };
    });
    if (o.ExportNotesPages && o.ExportNotesPages.value === "true") o.ExportOnlyNotesPages = {
      type: "boolean",
      value: "true"
    };
    return Object.keys(o).length ? JSON.stringify(o) : "";
  }
  var DEC = new TextDecoder, ENC = new TextEncoder;
  function xmlAtr(tag, n) {
    var m = new RegExp("\\s" + n.replace(":", "\\:") + '="([^"]*)"').exec(tag);
    return m ? m[1] : null;
  }
  function xmlPonerAtr(tag, n, v) {
    var re = new RegExp("(\\s" + n.replace(":", "\\:") + '=")[^"]*(")');
    if (v == null) return tag.replace(new RegExp("\\s" + n.replace(":", "\\:") + '="[^"]*"'), "");
    return re.test(tag) ? tag.replace(re, "$1" + v + "$2") : tag.replace(/(\s*\/?>)$/, " " + n + '="' + v + '"$1');
  }
  function xmlTexto(t) {
    return t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  }
  function libroLeer(bytes) {
    var z = fflate.unzipSync(bytes), wb = DEC.decode(z["xl/workbook.xml"]), rels = DEC.decode(z["xl/_rels/workbook.xml.rels"]), hojas = [];
    (wb.match(/<sheet\b[^>]*>/g) || []).forEach(function(t) {
      var rid = xmlAtr(t, "r:id"), rel = (rels.match(/<Relationship\b[^>]*>/g) || []).filter(function(x) {
        return xmlAtr(x, "Id") === rid;
      })[0], dest = rel ? xmlAtr(rel, "Target") : "";
      var ruta = dest.charAt(0) === "/" ? dest.slice(1) : "xl/" + dest.replace(/^\.\//, ""), xml = z[ruta] ? DEC.decode(z[ruta]) : "";
      var ps = (xml.match(/<pageSetup\b[^>]*>/) || [ "" ])[0];
      hojas.push({
        nombre: xmlTexto(xmlAtr(t, "name") || ""),
        ruta: ruta,
        oculta: (xmlAtr(t, "state") || "visible") !== "visible",
        apaisada: xmlAtr(ps, "orientation") === "landscape"
      });
    });
    return hojas;
  }
  function libroAjustar(bytes, hojas, conf) {
    var z = fflate.unzipSync(bytes), wb = DEC.decode(z["xl/workbook.xml"]), k = 0, primera = conf.ver.indexOf(true);
    wb = wb.replace(/<sheet\b[^>]*>/g, function(t) {
      var v = conf.ver[k++];
      return xmlPonerAtr(t, "state", v ? null : "hidden");
    });
    wb = wb.replace(/<workbookView\b[^>]*>/g, function(t) {
      return xmlPonerAtr(xmlPonerAtr(t, "activeTab", String(Math.max(0, primera))), "firstSheet", null);
    });
    z["xl/workbook.xml"] = ENC.encode(wb);
    var DESPUES = /<(headerFooter|rowBreaks|colBreaks|customProperties|cellWatches|ignoredErrors|smartTags|drawing|legacyDrawing|legacyDrawingHF|picture|oleObjects|controls|webPublishItems|tableParts|extLst)\b/;
    var antesDe = function(xml, re, trozo) {
      var m = re.exec(xml);
      return m ? xml.slice(0, m.index) + trozo + xml.slice(m.index) : xml.replace(/<\/worksheet>/, trozo + "</worksheet>");
    };
    hojas.forEach(function(h, i) {
      if (!z[h.ruta] || !conf.ver[i]) return;
      var x = DEC.decode(z[h.ruta]);
      var ps = {
        orientation: conf.apa[i] ? "landscape" : "portrait"
      };
      if (conf.ajustar) {
        ps.fitToWidth = "1";
        ps.fitToHeight = "0";
      }
      if (/<pageSetup\b/.test(x)) x = x.replace(/<pageSetup\b[^>]*>/, function(t) {
        Object.keys(ps).forEach(function(n) {
          t = xmlPonerAtr(t, n, ps[n]);
        });
        return t;
      }); else {
        var nuevo = "<pageSetup" + Object.keys(ps).map(function(n) {
          return " " + n + '="' + ps[n] + '"';
        }).join("") + "/>";
        x = /<pageMargins\b[^>]*\/>/.test(x) ? x.replace(/(<pageMargins\b[^>]*\/>)/, "$1" + nuevo) : antesDe(x, DESPUES, '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>' + nuevo);
      }
      if (conf.ajustar) {
        if (/<sheetPr\b[^>]*\/>/.test(x)) x = x.replace(/<sheetPr\b([^>]*)\/>/, '<sheetPr$1><pageSetUpPr fitToPage="1"/></sheetPr>'); else if (/<pageSetUpPr\b/.test(x)) x = x.replace(/<pageSetUpPr\b[^>]*>/, function(t) {
          return xmlPonerAtr(t, "fitToPage", "1");
        }); else if (/<sheetPr\b/.test(x)) x = x.replace(/<\/sheetPr>/, '<pageSetUpPr fitToPage="1"/></sheetPr>'); else x = x.replace(/(<worksheet\b[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
      }
      var g = conf.grilla ? "1" : "0";
      if (/<printOptions\b/.test(x)) x = x.replace(/<printOptions\b[^>]*>/, function(t) {
        return xmlPonerAtr(t, "gridLines", g);
      }); else x = antesDe(x, /<pageMargins\b/, '<printOptions gridLines="' + g + '"/>');
      z[h.ruta] = ENC.encode(x);
    });
    return fflate.zipSync(z);
  }
  function libroDe(a, avance, señal) {
    if (a.libro) return Promise.resolve(a.libro);
    var orig = a.original || a.file;
    var xlsx = /\.xlsx$/i.test(orig.name) ? Promise.resolve(orig) : FMMotor.officeA("xlsx", orig, avance, señal, "");
    return xlsx.then(function(f) {
      return f.arrayBuffer();
    }).then(function(buf) {
      var bytes = new Uint8Array(buf), hojas;
      try {
        hojas = libroLeer(bytes);
      } catch (e) {
        hojas = [];
      }
      a.libro = {
        bytes: bytes,
        hojas: hojas,
        ver: hojas.map(function(h) {
          return !h.oculta;
        }),
        elegidas: hojas.map(function(h) {
          return !h.oculta;
        }),
        apa: hojas.map(function(h) {
          return h.apaisada;
        })
      };
      return a.libro;
    });
  }
  function confLibro(a) {
    var L = a.libro, elegir = /^Las que/.test(FM.opcion("Hojas del libro") || "");
    return {
      ver: elegir ? L.elegidas : L.ver,
      apa: L.apa,
      ajustar: !/^Tal cual/.test(FM.opcion("Tablas anchas") || ""),
      grilla: !/^Ocultar/.test(FM.opcion("Líneas de cuadrícula") || "")
    };
  }
  var excelOffice = {
    entradaOffice: function(a, avance, señal) {
      return libroDe(a, avance, señal).then(function(L) {
        if (!L.hojas.length) return a.original || a.file;
        var nombre = (a.original || a.file).name.replace(/\.[^.]+$/, "") + ".xlsx";
        return new File([ libroAjustar(L.bytes, L.hojas, confLibro(a)) ], nombre);
      });
    },
    claveOffice: function(a, filtro) {
      return filtro + (a.libro ? "|" + JSON.stringify(confLibro(a)) : "");
    }
  };
  var excelVista;
  function convertirHerr(soloImagenes, deOffice, deExcel) {
    return {
      conPrevia: true,
      sinLetra: true,
      filtroOffice: deOffice ? filtroOffice : null,
      entradaOffice: deExcel ? excelOffice.entradaOffice : null,
      claveOffice: deExcel ? excelOffice.claveOffice : null,
      opcion: function(rotulo, valor, h) {
        if (OPC_OFFICE[rotulo]) return h.grupo(rotulo, OPC_OFFICE[rotulo][0]);
        if (rotulo === "Diapositivas por hoja") return h.grupo("Diapositivas por hoja", [ "Una", "Varias (4 por hoja)" ]);
        if (rotulo === "Hojas del libro") return h.grupo("Hojas del libro", [ "Todas", "Las que elijas" ]);
        if (rotulo === "Tablas anchas") return h.grupo("Tablas anchas", [ "Ajustadas al ancho de la hoja", "Tal cual el original" ]);
        if (rotulo === "Líneas de cuadrícula") return h.grupo("Líneas de cuadrícula", [ "Mostrarlas", "Ocultarlas" ]);
        if (rotulo === "Tamaño de hoja") return h.grupo("Tamaño de hoja", soloImagenes ? [ "Igual a la imagen", "A4", "Carta", "Oficio" ] : [ "La del original", "A4", "Carta", "Oficio" ].concat(/la que indiques/.test(valor || "") ? [ "Otro" ] : [])) + (/la que indiques/.test(valor || "") ? '<label class="opc-campo" data-aj="medida" hidden>Ancho y alto <span class="peso-obj"><input type="number" min="20" max="2000" step="any" placeholder="ancho" data-a="ancho"><input type="number" min="20" max="2000" step="any" placeholder="alto" data-a="alto"> mm</span></label>' : "");
        if (rotulo === "Calidad" || rotulo === "Calidad de las imágenes") return h.grupo("Calidad", [ "Original", "Reducir el peso" ]) + '<label class="opc-campo" data-reducir hidden>Calidad <input type="range" min="35" max="95" value="70" data-c2="calidad"></label>';
        if (rotulo === "Imágenes por hoja") return h.grupo("Imágenes por hoja", [ "Una", "Varias (4 por hoja)" ]);
        if (rotulo === "Formato") return h.grupo("Formato", [ "PDF común", "PDF/A" ]);
        if (rotulo === "Resultado") return h.grupo("Resultado", soloImagenes ? [ "Un solo PDF con todas las imágenes", "Un PDF por imagen" ] : [ "Un PDF por archivo", "Todos juntos en uno" ]);
        return null;
      },
      montar: function(cont) {
        var self = this;
        this.medidas = {};
        this.lienzos = {};
        cont.innerHTML = (deExcel ? '<div class="libro" hidden></div>' : "") + '<p class="aj-resumen" aria-live="polite"></p><div class="aj-hojas"></div>';
        this.c = cont;
        var recargar = function() {
          var arch = FM.archivos(), items = [];
          var cargar = Promise.all(arch.map(function(a) {
            return a.tipo === "pdf" ? FMMotor.contarPaginas(a).catch(function() {
              return 0;
            }) : Promise.resolve(a.tipo === "img" ? 1 : 0);
          })).then(function(ns) {
            arch.forEach(function(a, f) {
              for (var p = 0; p < ns[f]; p++) items.push({
                a: a,
                f: f,
                p: p
              });
            });
            return Promise.all(items.map(function(it) {
              var k = it.a.id + ":" + it.p;
              return self.medidas[k] ? null : FMMotor.medidas(it.a, it.p).then(function(m) {
                self.medidas[k] = m;
              }, function() {
                self.medidas[k] = null;
              });
            }));
          }).then(function() {
            self.items = items;
          });
          previaJunta(self, cargar);
        };
        FM.alCambiarArchivos(function() {
          recargar();
          if (deOffice) FM.reconvertirOffice(filtroOffice());
          if (deExcel) self.pintarLibro();
        });
        recargar();
        if (deExcel) cont.addEventListener("change", function(e) {
          var t = e.target, a = FM.archivos()[+t.dataset.f];
          if (!t.dataset.l || !a || !a.libro) return;
          var lista = t.dataset.l === "ver" ? a.libro.elegidas : a.libro.apa;
          lista[+t.dataset.i] = t.checked;
          if (t.dataset.l === "ver" && a.libro.elegidas.indexOf(true) < 0) {
            lista[+t.dataset.i] = true;
            t.checked = true;
            return;
          }
          FM.reconvertirOffice(filtroOffice());
        });
        $$(".h-opciones [data-a]").forEach(function(i) {
          i.addEventListener("input", function() {
            self.pintar();
          });
        });
        FM.alCambiarOpcion(function() {
          var rd = $(".h-opciones [data-reducir]");
          if (rd) rd.hidden = !/^Reducir/.test(FM.opcion("Calidad") || "");
          self.pintar();
          if (deOffice) FM.reconvertirOffice(filtroOffice());
          if (deExcel) self.pintarLibro();
        });
      },
      pintarLibro: function() {
        var cont = this.c && this.c.querySelector(".libro");
        if (!cont) return;
        var arch = FM.archivos(), elegir = /^Las que/.test(FM.opcion("Hojas del libro") || ""), varios = arch.filter(function(a) {
          return a.libro;
        }).length > 1;
        var filas = [], pend = [];
        arch.forEach(function(a, f) {
          if (!a.libro || !a.libro.hojas.length) return;
          if (!a.hojasPdf || a.hojasPdf.file !== a.file) {
            pend.push(a);
            a.hojasPdf = {
              file: a.file,
              datos: null
            };
            FMMotor.hojasCalc(a).then(function(d) {
              if (a.hojasPdf && a.hojasPdf.file === a.file) {
                a.hojasPdf.datos = d;
                excelVista.pintarLibro();
              }
            }, function() {});
          }
          var datos = a.hojasPdf && a.hojasPdf.datos || [];
          if (varios) filas.push('<p class="libro-archivo">' + esc(a.original ? a.original.name : a.file.name) + "</p>");
          a.libro.hojas.forEach(function(h, i) {
            var ve = elegir ? a.libro.elegidas[i] : a.libro.ver[i];
            if (!elegir && !ve) return;
            var d = datos.filter(function(x) {
              return x.nombre === h.nombre;
            })[0];
            filas.push('<div class="libro-fila">' + (elegir ? '<label class="libro-nombre"><input type="checkbox" data-l="ver" data-f="' + f + '" data-i="' + i + '"' + (ve ? " checked" : "") + "> " + esc(h.nombre) + "</label>" : '<span class="libro-nombre">' + esc(h.nombre) + "</span>") + '<span class="libro-letra">' + (ve && d && d.letra ? "Letra de " + String(d.letra).replace(".", ",") + " pt" : "") + "</span>" + '<label class="libro-apa"><input type="checkbox" data-l="apa" data-f="' + f + '" data-i="' + i + '"' + (a.libro.apa[i] ? " checked" : "") + (ve ? "" : " disabled") + "> Apaisada</label></div>");
          });
        });
        cont.innerHTML = filas.join("");
        cont.hidden = !filas.length;
      },
      plan: function() {
        var self = this, it = (this.items || []).filter(function(x) {
          return self.medidas[x.a.id + ":" + x.p];
        }), out = [];
        var hojaNom = FM.opcion("Tamaño de hoja") || "", hoja = HOJAS[hojaNom], or = FM.opcion("Orientación") || "";
        if (hojaNom === "Otro") {
          var an = +this.campo("ancho"), al = +this.campo("alto");
          hoja = an > 0 && al > 0 ? [ Math.min(an, al) * MM, Math.max(an, al) * MM ] : null;
        }
        var marg = {
          "Sin margen": 0,
          Chico: 18,
          Grande: 54
        }[FM.opcion("Margen") || "Sin margen"] || 0, varias = /^Varias/.test(FM.opcion("Imágenes por hoja") || "") || /^Varias/.test(FM.opcion("Diapositivas por hoja") || "");
        var med = function(x) {
          return self.medidas[x.a.id + ":" + x.p];
        };
        var apaisada = function(m) {
          return /verticales/.test(or) ? false : /horizontales/.test(or) ? true : m.w > m.h;
        };
        var hojaPara = function(x) {
          var m = med(x);
          if (!hoja) {
            var W = m.w + 2 * marg, H = m.h + 2 * marg;
            if (/verticales/.test(or) && W > H || /horizontales/.test(or) && H > W) {
              var t = W;
              W = H;
              H = t;
            }
            return [ W, H ];
          }
          return apaisada(m) ? [ hoja[1], hoja[0] ] : [ hoja[0], hoja[1] ];
        };
        var grupo = function(lista) {
          var d = hojaPara(lista[0]), cols = lista.length > 1 ? 2 : 1, filas = lista.length > 2 ? 2 : lista.length > 1 && d[0] <= d[1] ? 2 : 1;
          if (lista.length === 2 && d[0] > d[1]) cols = 2;
          if (lista.length === 2 && d[0] <= d[1]) cols = 1;
          var cw = (d[0] - 2 * marg) / cols, ch = (d[1] - 2 * marg) / filas, hj = {
            ancho: d[0],
            alto: d[1],
            piezas: [],
            lineas: [],
            archivo: lista[0].f
          };
          if (!/verticales|horizontales/.test(or) && d[0] > d[1]) hj.rotulo = "Apaisada";
          lista.forEach(function(x, k) {
            var m = med(x), c = k % cols, r = Math.floor(k / cols), e = encajar(m.w, m.h, cw - (cols > 1 ? 6 : 0), ch - (filas > 1 ? 6 : 0));
            hj.piezas.push({
              f: x.f,
              p: x.p,
              src: [ 0, 0, 1, 1 ],
              dst: [ marg + c * cw + (cw - e.w) / 2, d[1] - marg - (r + 1) * ch + (ch - e.h) / 2, e.w, e.h ],
              escala: e.e,
              it: x
            });
          });
          return hj;
        };
        if (varias) {
          for (var i = 0; i < it.length; i += 4) out.push(grupo(it.slice(i, i + 4)));
        } else it.forEach(function(x) {
          out.push(grupo([ x ]));
        });
        return out;
      },
      pintar: function() {
        return ajustar.pintar.call(this);
      },
      tal: function() {
        return !HOJAS[FM.opcion("Tamaño de hoja") || ""] && FM.opcion("Tamaño de hoja") !== "Otro" && !{
          Chico: 1,
          Grande: 1
        }[FM.opcion("Margen") || ""] && !/verticales|horizontales/.test(FM.opcion("Orientación") || "") && !/^Varias/.test(FM.opcion("Imágenes por hoja") || "") && !/^Varias/.test(FM.opcion("Diapositivas por hoja") || "");
      },
      sinCambios: function() {
        var arch = FM.archivos();
        if (soloImagenes || deOffice || !arch.length || !arch.every(function(a) {
          return a.tipo === "pdf" && !a.original && !a.libro;
        }) || !this.tal() || /^PDF\/A/.test(FM.opcion("Formato") || "")) return null;
        if (arch.length > 1 && !/^Un PDF por/.test(FM.opcion("Resultado") || "")) return null;
        return arch.length === 1 ? "Ya es un PDF: queda igual." : "Ya son PDF: quedan iguales.";
      },
      lienzoDe: function(x) {
        return ajustar.lienzoDe.call(this, x);
      },
      campo: function(k) {
        return ajustar.campo.call(this, k);
      },
      modo: function() {
        return "";
      },
      procesar: function() {
        var plan = this.plan(), arch = FM.archivos();
        if (!plan.length) return;
        var porArchivo = /^Un PDF por/.test(FM.opcion("Resultado") || ""), salidas = [];
        var limpiar = function(h) {
          return {
            ancho: h.ancho,
            alto: h.alto,
            lineas: [],
            piezas: h.piezas.map(function(p) {
              return {
                f: p.f,
                p: p.p,
                src: p.src,
                dst: p.dst
              };
            })
          };
        };
        if (porArchivo) arch.forEach(function(a, f) {
          var hs = plan.filter(function(h) {
            return h.piezas.some(function(p) {
              return p.f === f;
            });
          });
          if (hs.length) salidas.push({
            nombre: base(a.file.name) + ".pdf",
            hojas: hs.map(limpiar)
          });
        }); else salidas.push({
          nombre: arch.length > 1 ? arch.length + "-archivos.pdf" : base(arch[0].file.name) + ".pdf",
          hojas: plan.map(limpiar)
        });
        var igual = this.tal();
        if (igual) salidas = salidas.map(function(s) {
          var fs = [];
          s.hojas.forEach(function(hj) {
            hj.piezas.forEach(function(p) {
              if (fs.indexOf(p.f) < 0) fs.push(p.f);
            });
          });
          return fs.length === 1 && arch[fs[0]].tipo === "pdf" ? {
            nombre: s.nombre,
            doc: fs[0]
          } : s;
        });
        var cq = $('.h-opciones [data-c2="calidad"]'), reducir = !!cq && /^Reducir/.test(FM.opcion("Calidad") || ""), q = (cq && +cq.value || 70) / 100;
        var op = {
          zip: true,
          nombreZip: salidas.length + "-pdf.zip"
        };
        if (reducir) op.preparar = function(avance, cancelado) {
          var fuentes = arch.slice(), cadena = Promise.resolve(), imgs = arch.map(function(a, i) {
            return i;
          }).filter(function(i) {
            return arch[i].tipo === "img";
          });
          imgs.forEach(function(i, k) {
            cadena = cadena.then(function() {
              if (cancelado()) throw {
                codigo: "cancelado"
              };
              return createImageBitmap(arch[i].file).then(function(bm) {
                var e = Math.min(1, 2400 / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
                c.width = Math.round(bm.width * e);
                c.height = Math.round(bm.height * e);
                var x = c.getContext("2d");
                x.fillStyle = "#fff";
                x.fillRect(0, 0, c.width, c.height);
                x.drawImage(bm, 0, 0, c.width, c.height);
                return new Promise(function(ok) {
                  c.toBlob(ok, "image/jpeg", q);
                }).then(function(b) {
                  fuentes[i] = {
                    file: new File([ b ], arch[i].file.name.replace(/\.[^.]+$/, ".jpg"), {
                      type: "image/jpeg"
                    }),
                    tipo: "img",
                    ppp: (arch[i].ppp || 96) * e
                  };
                  avance(k + 1, imgs.length);
                });
              });
            });
          });
          return cadena.then(function() {
            return {
              fuentes: fuentes
            };
          });
        };
        if (/^PDF\/A/.test(FM.opcion("Formato") || "")) {
          var prep = op.preparar;
          op.preparar = function(avance, cancelado) {
            return Promise.resolve(prep ? prep(avance, cancelado) : {
              fuentes: arch.slice()
            }).then(function(r) {
              return FMMotor.ejecutar(r.fuentes, salidas, {
                alAvanzar: function(h, t) {
                  avance(h, t);
                }
              });
            }).then(function(res) {
              var listos = [], cad = Promise.resolve();
              res.forEach(function(r0) {
                cad = cad.then(function() {
                  if (cancelado()) throw {
                    codigo: "cancelado"
                  };
                  return FMPdfa(r0.bytes, r0.nombre, function(tx) {
                    avance(0, 0, tx);
                  }).then(function(b) {
                    listos.push({
                      nombre: r0.nombre,
                      bytes: b
                    });
                  });
                });
              });
              return cad.then(function() {
                return {
                  listos: listos
                };
              });
            });
          };
          return FM.procesar([], op);
        }
        return FM.procesar(salidas, op);
      }
    };
  }
  var CSS_FUSION = {
    grises: "saturation",
    invertir: "difference",
    fondo: "multiply",
    texto: "screen"
  };
  function hexARgb(h) {
    return [ 1, 3, 5 ].map(function(i) {
      return parseInt(h.substr(i, 2), 16) / 255;
    });
  }
  var colores = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Qué cambiar") return h.grupo("Qué cambiar", [ "Escala de grises", "Blanco y negro puro", "Invertir los colores (fondo oscuro, letra clara)", "Color del fondo", "Color del texto", "Brillo, contraste y saturación", "Efecto escaneado" ]) + '<label class="opc-campo" data-col="color" hidden>Color <input type="color" value="#f4e9d0" data-k="color"></label>' + '<div class="col-bcs" data-col="bcs" hidden>' + '<label class="opc-campo">Brillo <input type="range" min="-60" max="60" value="0" data-k="bri"></label>' + '<label class="opc-campo">Contraste <input type="range" min="-60" max="60" value="0" data-k="con"></label>' + '<label class="opc-campo">Saturación <input type="range" min="-100" max="100" value="0" data-k="sat"></label></div>';
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        decorar: function(it) {
          return self.decoDe(it);
        },
        alCambiar: function() {
          self.v.decorarTodo();
          pdfAJpg.boton.call(self);
        }
      });
      var cambio = function() {
        var m = self.modo();
        if (m !== self.ultimoModo) {
          var c = $('.h-opciones [data-k="color"]');
          c.value = m === "texto" ? "#1d3a8a" : "#f4e9d0";
          self.ultimoModo = m;
        }
        $('.h-opciones [data-col="color"]').hidden = !(m === "fondo" || m === "texto");
        $('.h-opciones [data-col="bcs"]').hidden = m !== "bcs";
        pdfAJpg.campos.call(self);
        self.v.decorarTodo();
      };
      FM.alCambiarOpcion(cambio);
      $$(".h-opciones [data-k]").forEach(function(i) {
        i.addEventListener("input", cambio);
      });
      cambio();
    },
    modo: function() {
      var q = FM.opcion("Qué cambiar") || "";
      return /^Escala/.test(q) ? "grises" : /^Invertir/.test(q) ? "invertir" : /^Color del fondo/.test(q) ? "fondo" : /^Color del texto/.test(q) ? "texto" : /^Blanco/.test(q) ? "bn" : /^Brillo/.test(q) ? "bcs" : "escaneado";
    },
    efecto: function() {
      var m = this.modo(), c = hexARgb($('.h-opciones [data-k="color"]').value);
      if (m === "grises") return {
        modo: "grises",
        color: [ .5, .5, .5 ]
      };
      if (m === "invertir") return {
        modo: "invertir",
        color: [ 1, 1, 1 ]
      };
      if (m === "fondo" || m === "texto") return {
        modo: m,
        color: c
      };
      if (m === "bn") return {
        modo: "bn"
      };
      if (m === "bcs") {
        var v = function(k) {
          return 1 + +$('.h-opciones [data-k="' + k + '"]').value / 100;
        };
        return {
          modo: "bcs",
          bri: v("bri"),
          con: v("con"),
          sat: v("sat")
        };
      }
      return {
        modo: "escaneado",
        color: [ .93, .93, .91 ]
      };
    },
    paginas: pdfAJpg.paginas,
    boton: pdfAJpg.boton,
    decoDe: function(it) {
      var el = /^Elegir/.test(FM.opcion("Páginas") || "");
      if (el && !this.v.sel[it.id]) return null;
      var e = this.efecto();
      if (e.modo === "bn") return {
        filtro: "grayscale(1) contrast(5)"
      };
      if (e.modo === "bcs") return {
        filtro: "saturate(" + e.sat + ") contrast(" + e.con + ") brightness(" + e.bri + ")"
      };
      if (e.modo === "escaneado") return [ {
        filtro: "grayscale(1) contrast(1.08) brightness(0.92)"
      }, {
        fusion: "multiply",
        color: [ 1, 1, 1 ],
        escaneado: true
      } ];
      return {
        fusion: CSS_FUSION[e.modo],
        color: e.color
      };
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch], it = a && this.v.items.filter(function(x) {
        return x.aid === a.id && x.p === pagina;
      })[0];
      return it ? this.decoDe(it) : null;
    },
    procesar: function() {
      var self = this, e = this.efecto(), arch = FM.archivos(), pags = this.paginas();
      if (e.modo !== "escaneado") {
        var salidas = [];
        arch.forEach(function(a, f) {
          var ks = pags.filter(function(it) {
            return it.aid === a.id;
          }).map(function(it) {
            return it.p;
          });
          if (!ks.length) return;
          var c = Object.assign({}, e, {
            paginas: ks
          });
          if (a.tipo === "pdf") salidas.push({
            nombre: base(a.file.name) + "-colores.pdf",
            doc: f,
            colores: c
          }); else if (a.tipo === "img") salidas.push({
            nombre: base(a.file.name) + "-colores.pdf",
            items: [ {
              f: f,
              p: 0
            } ],
            colores: c
          });
        });
        return FM.procesar(salidas, {
          zip: true,
          nombreZip: salidas.length + "-pdf-colores.zip"
        });
      }
      return FM.procesar([], {
        zip: true,
        nombreZip: FM.archivos().length + "-pdf-escaneados.zip",
        preparar: function(avance, cancelado) {
          var fuentes = [], salidas = [], cadena = Promise.resolve(), k = 0, todas = self.v.items;
          arch.forEach(function(a) {
            if (a.tipo !== "pdf" && a.tipo !== "img") return;
            var s = {
              nombre: base(a.file.name) + "-escaneado.pdf",
              items: []
            };
            salidas.push(s);
            todas.filter(function(it) {
              return it.aid === a.id;
            }).forEach(function(it) {
              var aplicar = pags.indexOf(it) >= 0;
              cadena = cadena.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                var dib = it.a.tipo === "img" ? createImageBitmap(it.a.file).then(function(bm) {
                  return {
                    bm: bm,
                    r: null
                  };
                }) : FMMotor.aImagen(it.a, it.p, 150, "image/png").then(function(r) {
                  return createImageBitmap(r.blob).then(function(bm) {
                    return {
                      bm: bm,
                      r: r
                    };
                  });
                });
                return dib.then(function(o) {
                  var c = document.createElement("canvas");
                  c.width = o.bm.width;
                  c.height = o.bm.height;
                  var x = c.getContext("2d");
                  x.fillStyle = "#fff";
                  x.fillRect(0, 0, c.width, c.height);
                  if (aplicar) {
                    var ang = (Math.random() * .8 - .4) * Math.PI / 180;
                    x.translate(c.width / 2, c.height / 2);
                    x.rotate(ang);
                    x.translate(-c.width / 2, -c.height / 2);
                    x.filter = "grayscale(1) contrast(1.08) brightness(0.97)";
                  }
                  x.drawImage(o.bm, 0, 0);
                  x.setTransform(1, 0, 0, 1, 0, 0);
                  x.filter = "none";
                  if (aplicar) {
                    var d = x.getImageData(0, 0, c.width, c.height), p = d.data;
                    for (var i = 0; i < p.length; i += 4) {
                      var n = (Math.random() - .5) * 18;
                      p[i] = Math.max(0, Math.min(255, p[i] * .95 + n));
                      p[i + 1] = Math.max(0, Math.min(255, p[i + 1] * .95 + n));
                      p[i + 2] = Math.max(0, Math.min(255, p[i + 2] * .94 + n));
                    }
                    x.putImageData(d, 0, 0);
                  }
                  return new Promise(function(ok) {
                    c.toBlob(ok, "image/jpeg", .82);
                  }).then(function(b) {
                    fuentes.push({
                      file: new File([ b ], "p.jpg", {
                        type: "image/jpeg"
                      }),
                      tipo: "img",
                      ppp: o.r ? 72 * c.width / o.r.w : it.a.ppp
                    });
                    s.items.push({
                      f: fuentes.length - 1,
                      p: 0,
                      giro: 0
                    });
                    k++;
                    avance(k, todas.length);
                  });
                });
              });
            });
          });
          return cadena.then(function() {
            return {
              salidas: salidas,
              fuentes: fuentes
            };
          });
        }
      });
    }
  };
  var ROTULO_NIVEL = {
    "Sin pérdida": "Sin pérdida",
    "Compresión baja": "Bajo",
    "Compresión media": "Medio",
    "Compresión alta": "Alto"
  };
  var NIVELES = {
    "Sin pérdida": null,
    Bajo: {
      lado: 3e3,
      calidad: .85
    },
    Medio: {
      lado: 2e3,
      calidad: .72
    },
    Alto: {
      lado: 1400,
      calidad: .55
    }
  };
  function resultadosPorNombre(res) {
    var m = {};
    (res || []).forEach(function(r) {
      if (!r.bytes || !r.bytes.byteLength) return;
      if (/\.zip$/i.test(r.nombre)) {
        var z;
        try {
          z = fflate.unzipSync(new Uint8Array(r.bytes));
        } catch (e) {
          return;
        }
        Object.keys(z).forEach(function(k) {
          m[k] = z[k];
        });
      } else m[r.nombre] = r.bytes;
    });
    return m;
  }
  function Comparador(cont) {
    this.cont = cont;
    this.pasos = [];
    this.i = 0;
    this.n = 1;
    this.turno = 0;
  }
  Comparador.prototype.limpiar = function() {
    this.pasos = [];
    this.cont.innerHTML = "";
    this.cont.hidden = true;
    this.turno++;
    FM.comparando(null);
  };
  Comparador.prototype.mostrar = function(pares) {
    var self = this, turno = ++this.turno;
    if (!pares.length) {
      this.limpiar();
      return;
    }
    var conPaginas = pares.map(function(x) {
      var r = {
        file: new File([ x.bytes ], x.nombre, {
          type: "application/pdf"
        }),
        tipo: "pdf"
      };
      return FMMotor.contarPaginas(r).then(function(n) {
        return {
          nombre: x.nombre,
          a: x.a,
          r: r,
          n: n
        };
      }, function() {
        return null;
      });
    });
    Promise.all(conPaginas).then(function(l) {
      if (turno !== self.turno) return;
      self.pasos = [];
      l.forEach(function(x) {
        if (x) for (var p = 0; p < x.n; p++) self.pasos.push({
          x: x,
          p: p
        });
      });
      if (!self.pasos.length) {
        self.limpiar();
        return;
      }
      self.i = 0;
      self.n = Math.min(self.n, self.pasos.length > 1 ? 3 : 1);
      self.cont.hidden = false;
      self.cont.innerHTML = '<div class="ver-barra dz-barra"></div><div class="dz-grilla"></div>';
      self.cont.onclick = function(e) {
        var v = e.target.closest("[data-ver]");
        if (v) {
          self.n = +v.dataset.ver;
          self.ir(Math.floor(self.i / self.n) * self.n);
          return;
        }
        var lo = e.target.closest("[data-lote]");
        if (lo && !lo.disabled) self.ir(self.i + +lo.dataset.lote * self.n);
      };
      FM.comparando({
        id: self.pasos[0].x.a.id,
        ir: function(id) {
          for (var k = 0; k < self.pasos.length; k++) if (self.pasos[k].x.a.id === id) {
            self.ir(k);
            return;
          }
        }
      });
      self.ir(0);
    });
  };
  Comparador.prototype.barra = function() {
    var total = this.pasos.length, n = this.n, i = this.i;
    var b = function(k, min) {
      return total >= min ? '<button type="button" data-ver="' + k + '" aria-pressed="' + (n === k) + '">' + k + "</button>" : "";
    };
    var nav = total > n ? '<span class="ver-lote"><button type="button" data-lote="-1" aria-label="' + (n > 1 ? "Anteriores" : "Anterior") + '"' + (i <= 0 ? " disabled" : "") + ">‹</button><span>" + (n > 1 ? i + 1 + "–" + Math.min(total, i + n) : i + 1) + " de " + total + '</span><button type="button" data-lote="1" aria-label="' + (n > 1 ? "Siguientes" : "Siguiente") + '"' + (i + n >= total ? " disabled" : "") + ">›</button></span>" : "";
    return (total > 1 ? '<span class="ver-n"><span>Ver:</span>' + b(1, 1) + b(3, 2) + "</span>" : "") + nav;
  };
  Comparador.prototype.ir = function(i) {
    var self = this;
    if (!this.pasos.length) return;
    i = Math.max(0, Math.min(this.pasos.length - 1, i));
    this.i = i;
    var turno = ++this.turno, vis = this.pasos.slice(i, i + this.n), g = $(".dz-grilla", this.cont);
    $(".dz-barra", this.cont).innerHTML = this.barra();
    g.style.setProperty("--n", vis.length > 1 ? 3 : 1);
    FM.comparando({
      id: vis[0].x.a.id,
      ir: function(id) {
        for (var k = 0; k < self.pasos.length; k++) if (self.pasos[k].x.a.id === id) {
          self.ir(k);
          return;
        }
      }
    });
    var ancho = Math.round(Math.min(1400, (g.clientWidth || 880) / (vis.length > 1 ? 3 : 1) * 2));
    var celdas = vis.map(function(paso) {
      var f = document.createElement("figure");
      f.className = "dz-celda";
      f.innerHTML = '<div class="dz-desliza" style="--p:50%"><div class="dz-res"></div><div class="dz-orig"></div>' + '<span class="dz-et izq">Original</span><span class="dz-et der">Resultado</span>' + '<span class="dz-linea" role="slider" tabindex="0" aria-label="Línea entre el original y el resultado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span class="dz-tirador"></span></span></div>' + '<figcaption class="dz-cual"></figcaption>';
      $(".dz-cual", f).textContent = paso.x.nombre + " · Página " + (paso.p + 1) + " de " + paso.x.n;
      var caja = $(".dz-desliza", f);
      var poner = function(pct) {
        pct = Math.max(0, Math.min(100, pct));
        caja.style.setProperty("--p", pct + "%");
        $(".dz-linea", caja).setAttribute("aria-valuenow", Math.round(pct));
      };
      var mover = function(e) {
        var r = caja.getBoundingClientRect();
        poner((e.clientX - r.left) / r.width * 100);
      };
      caja.addEventListener("pointerdown", function(e) {
        caja.setPointerCapture(e.pointerId);
        mover(e);
        caja.onpointermove = mover;
      });
      caja.addEventListener("pointerup", function() {
        caja.onpointermove = null;
      });
      $(".dz-linea", caja).addEventListener("keydown", function(e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        poner(parseFloat(caja.style.getPropertyValue("--p")) + (e.key === "ArrowLeft" ? -5 : 5));
      });
      var orig = paso.x.a.tipo === "img" ? FMMotor.bitmap(paso.x.a.file, ancho).then(function(bm) {
        var c = document.createElement("canvas");
        c.width = bm.width;
        c.height = bm.height;
        c.getContext("2d").drawImage(bm, 0, 0);
        return c;
      }) : FMMotor.dibujar(paso.x.a, paso.p, ancho);
      return Promise.all([ orig, FMMotor.dibujar(paso.x.r, paso.p, ancho) ]).then(function(cs) {
        $(".dz-orig", f).replaceChildren(cs[0]);
        $(".dz-res", f).replaceChildren(cs[1]);
        return f;
      }, function() {
        return f;
      });
    });
    Promise.all(celdas).then(function(fs) {
      if (turno !== self.turno) return;
      g.replaceChildren.apply(g, fs);
    });
  };
  var comprimir = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Nivel") return h.grupo("Nivel", [ "Sin pérdida", "Compresión baja", "*Compresión media", "Compresión alta" ]);
      if (rotulo === "Peso objetivo") return '<label class="opc-campo">Peso objetivo <span class="peso-obj"><input type="number" min="0" step="any" placeholder="opcional" data-z="peso"><select data-z="unidad"><option>KB</option><option selected>MB</option></select></span></label>';
      if (rotulo === "Imágenes") return h.grupo("Imágenes", [ "Según el nivel", "Elegir resolución y calidad" ]) + '<label class="opc-campo" data-cz-propio hidden>Lado máximo (px) <input type="number" min="300" max="10000" step="100" value="2000" data-z="lado"></label>' + '<label class="opc-campo" data-cz-propio hidden><span>Calidad</span><input type="range" min="30" max="95" value="72" data-z="calidad"></label>';
      if (rotulo === "Abrir en la web") return "";
      return null;
    },
    montar: function(cont) {
      cont.innerHTML = '<p class="cz-info">Elegí el nivel, o escribí el peso que necesitás.</p>';
      cont.hidden = true;
      var propio = function() {
        var e = /^Elegir/.test(FM.opcion("Imágenes") || "");
        $$(".h-opciones [data-cz-propio]").forEach(function(l) {
          l.hidden = !e;
        });
      };
      FM.alCambiarOpcion(propio);
      propio();
      var cmp = this.cmp = new Comparador(cont);
      var b = function() {
        cmp.limpiar();
        FM.botonHabilitado(FM.archivos().some(function(a) {
          return a.tipo === "pdf" || a.tipo === "img";
        }));
      };
      FM.alCambiarArchivos(b);
      b();
    },
    procesar: function() {
      var arch = FM.archivos(), nivel = ROTULO_NIVEL[FM.opcion("Nivel")] || "Medio", peso = +$('.h-opciones [data-z="peso"]').value || 0;
      var objetivo = peso ? Math.round(peso * ($('.h-opciones [data-z="unidad"]').value === "KB" ? 1024 : 1048576)) : 0;
      var orden = [ "Sin pérdida", "Bajo", "Medio", "Alto" ], desde = orden.indexOf(nivel);
      var niveles = objetivo ? orden.slice(desde).map(function(n) {
        return NIVELES[n];
      }).concat([ {
        lado: 1e3,
        calidad: .4
      }, {
        lado: 700,
        calidad: .3
      } ]) : [ NIVELES[nivel] ];
      if (/^Elegir/.test(FM.opcion("Imágenes") || "")) {
        var lado = Math.max(300, +$('.h-opciones [data-z="lado"]').value || 2e3), cal = (+$('.h-opciones [data-z="calidad"]').value || 72) / 100, propio = {
          lado: lado,
          calidad: cal
        };
        niveles = objetivo ? [ propio ].concat([ {
          lado: 1e3,
          calidad: .4
        }, {
          lado: 700,
          calidad: .3
        } ].filter(function(n) {
          return n.lado < lado;
        })) : [ propio ];
      }
      var grises = /grises/.test(FM.opcion("Color") || ""), quitar = /^Quitarlos/.test(FM.opcion("Datos ocultos") || ""), zip = /ZIP/.test(FM.opcion("Salida") || "");
      var salidas = [], antes = 0;
      arch.forEach(function(a, f) {
        if (a.tipo !== "pdf" && a.tipo !== "img") return;
        antes += a.file.size;
        salidas.push({
          nombre: base(a.file.name) + "-comprimido.pdf",
          comprimir: {
            doc: f,
            niveles: niveles,
            objetivo: objetivo,
            grises: grises,
            quitarDatos: quitar,
            siempre: FM.capturando() || !!(window.FMSecuencia && FMSecuencia.activa())
          }
        });
      });
      if (!salidas.length) return;
      var p = FM.procesar(salidas, {
        zip: zip,
        nombreZip: salidas.length + "-pdf-comprimidos.zip"
      });
      return p && p.then(function(res) {
        if (!res || !res.length) return res;
        var iguales = res[0] && res[0].iguales || [], llenos = res.filter(function(r) {
          return r.bytes && r.bytes.byteLength;
        });
        if (!llenos.length) {
          FM.aviso(iguales.length > 1 ? "Ninguno se pudo achicar más: quedan iguales." : "No se pudo achicar más: queda igual.");
          return res;
        }
        var antesLlenos = antes - arch.filter(function(a) {
          return (a.tipo === "pdf" || a.tipo === "img") && iguales.indexOf(base(a.file.name) + "-comprimido.pdf") >= 0;
        }).reduce(function(t, a) {
          return t + a.file.size;
        }, 0);
        var ahora = llenos.reduce(function(t, r) {
          return t + r.bytes.byteLength;
        }, 0), pct = Math.round((1 - ahora / antesLlenos) * 100);
        var msj = pct > 0 ? "Pesaba " + pesoTxt(antesLlenos) + ". Ahora pesa " + pesoTxt(ahora) + " (" + pct + " % menos)." : "Pesaba " + pesoTxt(antesLlenos) + ". Ahora pesa " + pesoTxt(ahora) + ".";
        if (iguales.length) msj += iguales.length === 1 ? " 1 archivo no se pudo achicar más: queda igual." : " " + iguales.length + " archivos no se pudieron achicar más: quedan iguales.";
        if (objetivo && res.some(function(r) {
          return r.bytes.byteLength > objetivo;
        }) && !zip) msj += " No se llegó al peso pedido.";
        FM.aviso(msj);
        var m = resultadosPorNombre(res);
        comprimir.cmp.mostrar(arch.filter(function(a) {
          return a.tipo === "pdf" || a.tipo === "img";
        }).map(function(a) {
          var n = base(a.file.name) + "-comprimido.pdf";
          return m[n] ? {
            nombre: n,
            a: a,
            bytes: m[n]
          } : null;
        }).filter(Boolean));
        return res;
      });
    }
  };
  function firmaImagen(im) {
    if (im.firma) return im.firma;
    var c = document.createElement("canvas");
    c.width = 8;
    c.height = 8;
    var x = c.getContext("2d");
    x.drawImage(im.lienzo, 0, 0, 8, 8);
    return im.firma = im.ancho + "x" + im.alto + ":" + Array.prototype.join.call(x.getImageData(0, 0, 8, 8).data, ",");
  }
  var extraerImagenes = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      if (rotulo === "Imágenes") return "";
      if (rotulo === "Formato") return h.grupo("Formato", [ "Original (tal como está en el PDF)", "JPG", "PNG" ]);
      if (rotulo === "Tamaño mínimo") return h.grupo("Tamaño mínimo", [ "Ignorar las muy chicas, como íconos y logos", "Incluirlas" ]);
      if (rotulo === "Repetidas") return h.grupo("Repetidas", [ "Guardar una sola vez", "Guardar todas" ]);
      if (rotulo === "Salida") return h.grupo("Salida", [ "Todas juntas en un ZIP", "Imágenes sueltas" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.encontradas = {};
      this.fuera = {};
      cont.innerHTML = '<div class="tarjeta-herr ei-tarjeta"><p class="aj-resumen ei-resumen"></p><div class="ei-grilla"></div></div><div class="firma-paginas"></div>';
      this.c = cont;
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        alCambiar: function() {
          self.pintar();
        }
      });
      var recargar = function() {
        self.v.cargar(FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        })).then(function() {
          var cadena = Promise.resolve();
          self.v.items.forEach(function(it) {
            var k = it.aid + ":" + it.p;
            if (self.encontradas[k]) return;
            cadena = cadena.then(function() {
              return FMMotor.imagenesPagina(it.a, it.p).then(function(l) {
                self.encontradas[k] = l;
              }, function() {
                self.encontradas[k] = [];
              });
            });
          });
          return cadena;
        }).then(function() {
          self.pintar();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      FM.alCambiarOpcion(function() {
        pdfAJpg.campos.call(self);
        self.pintar();
      });
      cont.addEventListener("change", function(e) {
        var i = e.target.closest("[data-img]");
        if (!i) return;
        if (i.checked) delete self.fuera[i.dataset.img]; else self.fuera[i.dataset.img] = 1;
        self.boton();
      });
      pdfAJpg.campos.call(this);
    },
    lista: function() {
      var self = this, chicas = !/^Incluirlas/.test(FM.opcion("Tamaño mínimo") || ""), unaVez = !/^Guardar todas/.test(FM.opcion("Repetidas") || ""), vistas = {}, out = [];
      var el = /^Elegir/.test(FM.opcion("Páginas") || "");
      this.v.items.forEach(function(it) {
        if (el && !self.v.sel[it.id]) return;
        (self.encontradas[it.aid + ":" + it.p] || []).forEach(function(im, n) {
          if (chicas && (im.ancho < 64 || im.alto < 64)) return;
          var clave = firmaImagen(im);
          if (unaVez && vistas[clave]) return;
          vistas[clave] = 1;
          out.push({
            it: it,
            im: im,
            k: it.aid + ":" + it.p + ":" + n
          });
        });
      });
      return out;
    },
    pintar: function() {
      var self = this, l = this.lista(), g = $(".ei-grilla", this.c);
      $(".ei-resumen", this.c).textContent = this.v.items.length ? l.length === 1 ? "Se encontró 1 imagen." : l.length ? "Se encontraron " + l.length + " imágenes." : "No se encontraron imágenes." : "";
      g.innerHTML = "";
      var grupos = [], porId = {};
      l.forEach(function(x) {
        var id = x.it.a.id;
        if (!porId[id]) {
          porId[id] = {
            a: x.it.a,
            l: []
          };
          grupos.push(porId[id]);
        }
        porId[id].l.push(x);
      });
      grupos.forEach(function(gr) {
        var caja = document.createElement("div");
        caja.className = "ei-grupo";
        caja.innerHTML = '<p class="ei-titulo" data-no-traducir title="' + esc(gr.a.file.name) + '">' + esc(gr.a.file.name) + '</p><div class="ei-celdas"></div>';
        var celdas = $(".ei-celdas", caja);
        gr.l.forEach(function(x) {
          var f = document.createElement("label");
          f.className = "ei-img";
          var c = document.createElement("canvas"), e = Math.min(1, 150 / Math.max(x.im.ancho, x.im.alto));
          c.width = Math.max(1, Math.round(x.im.ancho * e));
          c.height = Math.max(1, Math.round(x.im.alto * e));
          c.getContext("2d").drawImage(x.im.lienzo, 0, 0, c.width, c.height);
          var marco = document.createElement("span");
          marco.className = "ei-marco";
          marco.appendChild(c);
          f.appendChild(marco);
          f.insertAdjacentHTML("beforeend", '<span class="ei-pie"><input type="checkbox" data-img="' + x.k + '"' + (self.fuera[x.k] ? "" : " checked") + "> " + x.im.ancho + " × " + x.im.alto + " · pág. " + (x.it.p + 1) + "</span>");
          celdas.appendChild(f);
        });
        g.appendChild(caja);
      });
      this.boton();
    },
    elegidas: function() {
      var f = this.fuera;
      return this.lista().filter(function(x) {
        return !f[x.k];
      });
    },
    boton: function() {
      FM.botonHabilitado(this.elegidas().length > 0);
    },
    procesar: function() {
      var l = this.elegidas(), original = /^Original/.test(FM.opcion("Formato") || "Original"), png = original || /PNG/.test(FM.opcion("Formato") || ""), zip = /ZIP/.test(FM.opcion("Salida") || "ZIP"), cuenta = {};
      var pdfsImg = {};
      l.forEach(function(x) {
        pdfsImg[x.it.a.id] = 1;
      });
      return FM.procesar([], {
        zip: zip,
        nombreZip: Object.keys(pdfsImg).length < 2 ? nombreBase() + "-imagenes.zip" : l.length + "-imagenes.zip",
        preparar: function(avance, cancelado) {
          var listos = [], cadena = Promise.resolve(), orig = {};
          if (original) {
            var porPdf = {};
            l.forEach(function(x) {
              (porPdf[x.it.a.id] = porPdf[x.it.a.id] || {
                a: x.it.a,
                pags: {}
              }).pags[x.it.p] = 1;
            });
            Object.keys(porPdf).forEach(function(id) {
              cadena = cadena.then(function() {
                var o = porPdf[id], pags = Object.keys(o.pags).map(Number);
                return FMMotor.ejecutar([ o.a ], [ {
                  nombre: "x",
                  jpgOriginales: 0,
                  paginas: pags
                } ], {}).then(function(rr) {
                  rr.forEach(function(r) {
                    if (r.bytes && r.bytes.byteLength) (orig[id + ":" + r.nombre] = orig[id + ":" + r.nombre] || []).push(r.bytes);
                  });
                }, function() {});
              });
            });
          }
          l.forEach(function(x, k) {
            cadena = cadena.then(function() {
              if (cancelado()) throw {
                codigo: "cancelado"
              };
              var cola = original && orig[x.it.a.id + ":p" + x.it.p + "-" + x.im.ancho + "x" + x.im.alto];
              if (cola && cola.length) {
                var pre0 = base(x.it.a.file.name) + "-pagina-" + (x.it.p + 1);
                cuenta[pre0] = (cuenta[pre0] || 0) + 1;
                listos.push({
                  nombre: pre0 + "-imagen-" + cuenta[pre0] + ".jpg",
                  bytes: cola.shift()
                });
                avance(k + 1, l.length);
                return;
              }
              var c = x.im.lienzo;
              if (!png) {
                var c2 = document.createElement("canvas");
                c2.width = c.width;
                c2.height = c.height;
                var cx = c2.getContext("2d");
                cx.fillStyle = "#fff";
                cx.fillRect(0, 0, c2.width, c2.height);
                cx.drawImage(c, 0, 0);
                c = c2;
              }
              return new Promise(function(ok) {
                c.toBlob(ok, png ? "image/png" : "image/jpeg", .92);
              }).then(function(b) {
                return b.arrayBuffer();
              }).then(function(b) {
                var pre = base(x.it.a.file.name) + "-pagina-" + (x.it.p + 1);
                cuenta[pre] = (cuenta[pre] || 0) + 1;
                listos.push({
                  nombre: pre + "-imagen-" + cuenta[pre] + (png ? ".png" : ".jpg"),
                  bytes: new Uint8Array(b)
                });
                avance(k + 1, l.length);
              });
            });
          });
          return cadena.then(function() {
            return {
              listos: listos
            };
          });
        }
      });
    }
  };
  var enderezar = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Las que elijas en las miniaturas" ]);
      if (rotulo === "Ángulo") return h.grupo("Ángulo", [ "Automático (se mide la inclinación de cada página)", "A mano, en grados" ]) + '<label class="opc-campo" data-mano hidden>Grados <input type="number" data-paso step="0.1" min="-20" max="20" value="0" data-e="grados"></label>';
      if (/^Páginas al revés/.test(rotulo)) return h.grupo("Páginas al revés o de costado", [ "Que se corrijan solas", "Dejarlas como están" ]);
      if (rotulo === "Calidad de la imagen") return "";
      if (/^Bordes/.test(rotulo)) return h.grupo("Bordes que aparecen al girar", [ "Rellenar con blanco", "Recortarlos" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.angulos = {};
      this.giros = {};
      cont.innerHTML = '<div class="ez-vista"></div><div class="ez-comparar" hidden></div>';
      this.cmp = new Comparador($(".ez-comparar", cont));
      FM.alCambiarArchivos(function() {
        self.cmp.limpiar();
      });
      this.v = montarVista($(".ez-vista", cont), {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Las que/.test(FM.opcion("Páginas") || "");
        },
        alCambiar: function() {
          self.medir();
          self.mostrar();
        },
        decorar: function() {
          setTimeout(function() {
            self.mostrar();
          }, 0);
          return null;
        }
      });
      FM.alCambiarOpcion(function() {
        $(".h-opciones [data-mano]").hidden = !/^A mano/.test(FM.opcion("Ángulo") || "");
        pdfAJpg.campos.call(self);
        self.mostrar();
      });
      $('.h-opciones [data-e="grados"]').addEventListener("input", function() {
        self.mostrar();
      });
      this.v.conf.seleccion = false;
    },
    boton: function() {
      var self = this, its = this.v.items, aMano = /^A mano/.test(FM.opcion("Ángulo") || ""), elegir = /^Las que/.test(FM.opcion("Páginas") || "");
      var usadas = its.filter(function(it) {
        return !elegir || self.v.sel[it.id];
      });
      var medidas = its.every(function(it) {
        return self.angulos[it.id] !== undefined && self.angulos[it.id] !== null;
      });
      if (its.length && usadas.length && !aMano && medidas && usadas.every(function(it) {
        return !self.angulo(it) && !self.giro(it);
      })) {
        nada(this, elegir ? "Las páginas elegidas ya están derechas." : usadas.length === 1 ? "La página ya está derecha." : "Todas las páginas ya están derechas.");
        return;
      }
      nada(this, null);
      FM.botonHabilitado(its.length > 0 && (!aMano || !!+$('.h-opciones [data-e="grados"]').value) && usadas.length > 0);
    },
    giroMini: function(arch) {
      var a = FM.archivos()[arch], it = a && this.v && this.v.items.filter(function(x) {
        return x.aid === a.id && x.p === 0;
      })[0];
      return it ? this.angulo(it) : 0;
    },
    medir: function() {
      var self = this, cadena = Promise.resolve();
      this.v.items.forEach(function(it) {
        if (self.angulos[it.id] !== undefined) return;
        self.angulos[it.id] = null;
        cadena = cadena.then(function() {
          return FMMotor.orientacion(it.a, it.a.tipo === "pdf" ? it.p : 0, function(h, t) {
            FM.aviso("Descargando el detector de orientación: " + Math.round(h / t * 100) + " %.");
          }).catch(function() {
            return 0;
          }).then(function(g) {
            self.giros[it.id] = g || 0;
            if (it.a.tipo === "pdf") return g ? FMMotor.dibujar(it.a, it.p, 700, g).then(FMMotor.inclinacionImagen) : FMMotor.inclinacion(it.a, it.p);
            return FMMotor.bitmap(it.a.file, 700).then(function(b) {
              var c = document.createElement("canvas"), x = c.getContext("2d"), de = (g || 0) % 180, w = b.ancho, h = b.alto;
              c.width = de ? h : w;
              c.height = de ? w : h;
              x.translate(c.width / 2, c.height / 2);
              x.rotate((g || 0) * Math.PI / 180);
              x.drawImage(b, -w / 2, -h / 2, w, h);
              var foto = analizarFoto(c), r0 = foto.rect;
              if ((r0[2] < .97 || r0[3] < .97) && foto.lleno > .9) return -anguloBorde(c, foto.ang);
              return FMMotor.inclinacionImagen(c);
            });
          }).then(function(a) {
            self.angulos[it.id] = a || 0;
            self.mostrar();
          }, function() {
            self.angulos[it.id] = 0;
            self.mostrar();
          });
        });
      });
    },
    giro: function(it) {
      if (!/^Que se corrijan/.test(FM.opcion("Páginas al revés o de costado") || "Que se corrijan")) return 0;
      var el = /^Las que/.test(FM.opcion("Páginas") || "");
      if (el && !this.v.sel[it.id]) return 0;
      return this.giros[it.id] || 0;
    },
    angulo: function(it) {
      var el = /^Las que/.test(FM.opcion("Páginas") || "");
      if (el && !this.v.sel[it.id]) return 0;
      if (/^A mano/.test(FM.opcion("Ángulo") || "")) return +$('.h-opciones [data-e="grados"]').value || 0;
      var g = this.angulos[it.id] || 0;
      return Math.abs(g) >= .3 ? g : 0;
    },
    cubrir: function(it, a) {
      if (!/^Recortarlos/.test(FM.opcion("Bordes que aparecen al girar") || "")) return 1;
      var m = this.medida(it), t = Math.abs(a) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      return Math.max((m.w * c + m.h * s) / m.w, (m.w * s + m.h * c) / m.h);
    },
    medida: function(it) {
      var c = $('.pag[data-id="' + it.id + '"] canvas', this.v.grilla);
      return c ? {
        w: +c.dataset.anchoPt,
        h: +c.dataset.altoPt
      } : {
        w: 595,
        h: 842
      };
    },
    mostrar: function() {
      var self = this;
      this.v.items.forEach(function(it) {
        var d = $('.pag[data-id="' + it.id + '"]', self.v.grilla);
        if (!d) return;
        var a = self.angulo(it), k = self.cubrir(it, a), g = $(".pag-giro canvas", d), gg = self.giro(it);
        if ((it.giro || 0) !== gg) {
          it.giro = gg;
          self.v.pintarMarcas();
        }
        if (g) {
          g.style.transform = "rotate(" + -a + "deg) scale(" + k + ")";
          g.parentNode.classList.add("enderezando");
        }
        var t = $(".pag-grados", d);
        if (!t) {
          t = document.createElement("span");
          t.className = "pag-grados";
          $(".pag-pie", d).appendChild(t);
        }
        if (window.FMDecorarLista) FMDecorarLista();
        var fino = a ? (a > 0 ? "↺ " : "↻ ") + Math.abs(a).toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR", {
          maximumFractionDigits: 2
        }) + "°" : "";
        t.textContent = self.angulos[it.id] === null && !/^A mano/.test(FM.opcion("Ángulo") || "") ? T("midiendo…") : gg || a ? [ gg ? "↻ " + gg + "°" : "", fino ].filter(Boolean).join(" · ") : T("derecha");
      });
      this.boton();
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), salidas = [], iguales = 0;
      arch.forEach(function(a, f) {
        if (self.v.items.filter(function(it) {
          return it.aid === a.id;
        }).every(function(it) {
          return !self.angulo(it) && !self.giro(it);
        })) {
          iguales++;
          return;
        }
        var hojas = self.v.items.filter(function(it) {
          return it.aid === a.id;
        }).map(function(it) {
          var m = self.medida(it), ang = self.angulo(it);
          return {
            ancho: m.w,
            alto: m.h,
            lineas: [],
            giro: self.giro(it),
            piezas: [ {
              f: f,
              p: it.p,
              src: [ 0, 0, 1, 1 ],
              dst: [ 0, 0, m.w, m.h ],
              ang: ang,
              escala2: self.cubrir(it, ang)
            } ]
          };
        });
        salidas.push({
          nombre: base(a.file.name) + "-derecho.pdf",
          hojas: hojas
        });
      });
      if (!salidas.length) return;
      var p = FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-derechos.zip"
      });
      return p && p.then(function(res) {
        if (res && iguales) FM.aviso(iguales === 1 ? T("1 archivo ya estaba derecho: no se incluye.") : T("{0} archivos ya estaban derechos: no se incluyen.", [ iguales ]));
        var m = resultadosPorNombre(res);
        self.cmp.mostrar(arch.map(function(a) {
          var n = base(a.file.name) + "-derecho.pdf";
          return m[n] ? {
            nombre: n,
            a: a,
            bytes: m[n]
          } : null;
        }).filter(Boolean));
        return res;
      });
    }
  };
  function anguloBorde(img, a0) {
    var e = Math.min(1, 600 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * e)), h = Math.max(1, Math.round(img.height * e));
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var x = c.getContext("2d");
    x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, borde = [];
    for (var k = 0; k < w; k += 3) borde.push(k, k + (h - 1) * w);
    for (var y = 0; y < h; y += 3) borde.push(y * w, y * w + w - 1);
    var med = [ 0, 1, 2 ].map(function(cn) {
      var v = borde.map(function(i) {
        return d[i * 4 + cn];
      }).sort(function(a, b) {
        return a - b;
      });
      return v[v.length >> 1];
    });
    var px = [], py = [], dentro = function(i) {
      return Math.abs(d[i * 4] - med[0]) + Math.abs(d[i * 4 + 1] - med[1]) + Math.abs(d[i * 4 + 2] - med[2]) > 60;
    };
    for (var yy = 1; yy < h - 1; yy++) for (var xx = 1; xx < w - 1; xx++) {
      var i = yy * w + xx;
      if (dentro(i) && (!dentro(i - 1) || !dentro(i + 1) || !dentro(i - w) || !dentro(i + w))) {
        px.push(xx - w / 2);
        py.push(yy - h / 2);
      }
    }
    if (px.length < 50) return a0;
    var L = Math.ceil(Math.hypot(w, h)) + 2, mejor = a0, nota = -1;
    for (var a = a0 - 1.5; a <= a0 + 1.501; a += .05) {
      var t = a * Math.PI / 180, co = Math.cos(t), si = Math.sin(t), fx = new Float32Array(L), fy = new Float32Array(L);
      for (var j = 0; j < px.length; j++) {
        fx[Math.round(px[j] * co - py[j] * si + L / 2)]++;
        fy[Math.round(px[j] * si + py[j] * co + L / 2)]++;
      }
      var s2 = 0;
      for (var q = 0; q < L; q++) s2 += fx[q] * fx[q] + fy[q] * fy[q];
      if (s2 > nota) {
        nota = s2;
        mejor = a;
      }
    }
    return Math.round(mejor * 10) / 10;
  }
  function letraGrupo(n) {
    var r = "";
    n++;
    while (n > 0) {
      n--;
      r = String.fromCharCode(65 + n % 26) + r;
      n = Math.floor(n / 26);
    }
    return r;
  }
  var MEDIDAS_DOC = {
    tarjeta: [ 85.6, 54 ],
    pasaporte: [ 125, 88 ]
  };
  function analizarFoto(img) {
    var e = Math.min(1, 420 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * e)), h = Math.max(1, Math.round(img.height * e));
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var x = c.getContext("2d");
    x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, borde = [];
    for (var k = 0; k < w; k += 3) {
      borde.push(k, k + (h - 1) * w);
    }
    for (var y = 0; y < h; y += 3) {
      borde.push(y * w, y * w + w - 1);
    }
    var med = [ 0, 1, 2 ].map(function(cn) {
      var v = borde.map(function(i) {
        return d[i * 4 + cn];
      }).sort(function(a, b) {
        return a - b;
      });
      return v[v.length >> 1];
    });
    var pts = [], umbrales = [ 60, 35, 20 ];
    for (var u = 0; u < umbrales.length; u++) {
      pts = [];
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var i = (yy * w + xx) * 4;
        if (Math.abs(d[i] - med[0]) + Math.abs(d[i + 1] - med[1]) + Math.abs(d[i + 2] - med[2]) > umbrales[u]) pts.push(xx - w / 2, yy - h / 2);
      }
      if (pts.length >= w * h * .1 && pts.length <= w * h * 1.9) break;
    }
    if (pts.length < w * h * .1 || pts.length > w * h * 1.9) return {
      ang: 0,
      rect: [ 0, 0, 1, 1 ]
    };
    var mejor = null;
    var paso = Math.max(1, Math.ceil(pts.length / 2 / 2e4)), n = Math.floor(pts.length / 2 / paso), px = new Float32Array(n), py = new Float32Array(n);
    for (var z = 0; z < n; z++) {
      px[z] = pts[z * paso * 2];
      py[z] = pts[z * paso * 2 + 1];
    }
    var xs = new Float32Array(n), ys = new Float32Array(n);
    var probar = function(a) {
      var t = a * Math.PI / 180, co = Math.cos(t), si = Math.sin(t);
      for (var j = 0; j < n; j++) {
        xs[j] = px[j] * co - py[j] * si;
        ys[j] = px[j] * si + py[j] * co;
      }
      xs.sort();
      ys.sort();
      var q = Math.floor(xs.length * .01), x0 = xs[q], x1 = xs[xs.length - 1 - q], y0 = ys[q], y1 = ys[ys.length - 1 - q], area = (x1 - x0) * (y1 - y0);
      if (!mejor || area < mejor.area) mejor = {
        area: area,
        ang: a,
        x0: x0,
        x1: x1,
        y0: y0,
        y1: y1
      };
    };
    for (var a0 = -12; a0 <= 12; a0 += .5) probar(a0);
    var base0 = mejor.ang;
    for (var a1 = -.4; a1 <= .41; a1 += .1) if (Math.abs(a1) > .05) probar(Math.round((base0 + a1) * 10) / 10);
    var t2 = mejor.ang * Math.PI / 180, W = w * Math.abs(Math.cos(t2)) + h * Math.abs(Math.sin(t2)), H = w * Math.abs(Math.sin(t2)) + h * Math.abs(Math.cos(t2));
    var m = -.004;
    return {
      ang: mejor.ang,
      lleno: pts.length / 2 / Math.max(1, mejor.area),
      rect: [ Math.max(0, (mejor.x0 + W / 2) / W - m), Math.max(0, (mejor.y0 + H / 2) / H - m), Math.min(1, (mejor.x1 - mejor.x0) / W + 2 * m), Math.min(1, (mejor.y1 - mejor.y0) / H + 2 * m) ]
    };
  }
  function enderezarFoto(img, ang, maxLado) {
    var t = ang * Math.PI / 180, W = img.width * Math.abs(Math.cos(t)) + img.height * Math.abs(Math.sin(t)), H = img.width * Math.abs(Math.sin(t)) + img.height * Math.abs(Math.cos(t));
    var e = Math.min(1, (maxLado || 1e9) / Math.max(W, H)), c = document.createElement("canvas");
    c.width = Math.round(W * e);
    c.height = Math.round(H * e);
    var x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.translate(c.width / 2, c.height / 2);
    x.rotate(t);
    x.scale(e, e);
    x.drawImage(img, -img.width / 2, -img.height / 2);
    return c;
  }
  var documento = {
    conPrevia: true,
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Tipo de documento") return h.grupo("Tipo de documento", [ "Tarjeta (como un documento de identidad o una licencia de conducir)", "Pasaporte (página de datos)", "Otro: indicás las medidas de tu documento" ]) + '<div class="mm" data-otro-doc hidden><label class="opc-campo">Ancho (mm) <input type="number" min="10" value="100" data-d="ancho"></label><label class="opc-campo">Alto (mm) <input type="number" min="10" value="70" data-d="alto"></label></div>';
      if (rotulo === "Tamaño en la hoja") return h.grupo("Tamaño en la hoja", [ "Real", "Ampliado (para que se lea mejor)" ]);
      if (rotulo === "Recorte") return h.grupo("Recorte", [ "Automático por los bordes del documento", "A mano" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.fotos = {};
      this.solos = {};
      cont.innerHTML = '<div class="tarjeta-herr doc-tarjeta"><p class="doc-ayuda">Cada grupo toma dos archivos seguidos y los pone juntos. Para cambiar un grupo, arrastrá los archivos de la lista, o una imagen de la vista previa sobre otra.</p><div class="doc-recortes"></div></div><p class="aj-resumen"></p><div class="aj-hojas"></div>';
      this.c = cont;
      var recargar = function() {
        var arch = FM.archivos(), cadena = Promise.resolve(), listo;
        FM.esperarPrevia(new Promise(function(r) {
          listo = r;
        }));
        arch.forEach(function(a) {
          if (self.fotos[a.id]) return;
          cadena = cadena.then(function() {
            return new Promise(function(r) {
              setTimeout(r, 0);
            });
          }).then(function() {
            return self.cargarFoto(a).then(function(f) {
              var an = analizarFoto(f.chica);
              self.fotos[a.id] = {
                img: f.img,
                chica: f.chica,
                ang: an.ang,
                rect: an.rect,
                auto: an
              };
            }, function() {
              self.fotos[a.id] = null;
            });
          });
        });
        cadena.then(function() {
          FM.junto(function() {
            self.pintarRecortes();
            self.pintar();
          });
          listo();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      FM.alCambiarOpcion(function() {
        $(".h-opciones [data-otro-doc]").hidden = !/^Otro/.test(FM.opcion("Tipo de documento") || "");
        var mano = /^A mano/.test(FM.opcion("Recorte") || "");
        Object.keys(self.fotos).forEach(function(k) {
          var f = self.fotos[k];
          if (f && !mano) {
            f.ang = f.auto.ang;
            f.rect = f.auto.rect.slice();
          }
        });
        self.pintarRecortes();
        self.pintar();
      });
      $$(".h-opciones [data-d]").forEach(function(i) {
        i.addEventListener("input", function() {
          self.pintar();
        });
      });
      if (!documento.escuchando) {
        documento.escuchando = true;
        document.addEventListener("change", function(e) {
          var c = e.target.closest && e.target.closest("[data-solo]");
          if (c && documento.alCambiarSolo) documento.alCambiarSolo(c);
        });
      }
      this.alCambiarSolo = function(c) {
        if (c) {
          if (c.checked) self.solos[c.dataset.solo] = 1; else delete self.solos[c.dataset.solo];
          FM.repintarLista();
          FM.condicionar();
          self.pintar();
        }
      };
      this.arrastre();
      this.arrastrePrevia();
    },
    arrastrePrevia: function() {
      var cont = $(".aj-hojas", this.c), op = null;
      var limpiar = function() {
        if (op) {
          if (op.fantasma) op.fantasma.remove();
          op.el.classList.remove("origen");
          if (op.dest) op.dest.classList.remove("destino");
        }
        op = null;
      };
      cont.addEventListener("pointerdown", function(e) {
        var z = e.target.closest(".doc-pieza");
        if (!z || e.button) return;
        e.preventDefault();
        var r = z.getBoundingClientRect(), c = z.parentNode.querySelector("canvas"), rc = c.getBoundingClientRect(), f = document.createElement("canvas"), sx = c.width / rc.width;
        f.width = Math.max(1, Math.round(r.width * sx));
        f.height = Math.max(1, Math.round(r.height * sx));
        f.getContext("2d").drawImage(c, (r.left - rc.left) * sx, (r.top - rc.top) * sx, f.width, f.height, 0, 0, f.width, f.height);
        f.className = "doc-fantasma";
        f.style.width = r.width * 1.6 + "px";
        document.body.appendChild(f);
        op = {
          el: z,
          id: +z.dataset.id,
          fantasma: f,
          dx: (e.clientX - r.left) * 1.6,
          dy: (e.clientY - r.top) * 1.6,
          dest: null
        };
        z.classList.add("origen");
        z.setPointerCapture(e.pointerId);
        f.style.left = e.clientX - op.dx + "px";
        f.style.top = e.clientY - op.dy + "px";
      });
      cont.addEventListener("pointermove", function(e) {
        if (!op) return;
        op.fantasma.style.left = e.clientX - op.dx + "px";
        op.fantasma.style.top = e.clientY - op.dy + "px";
        var bajo = document.elementFromPoint(e.clientX, e.clientY), d = bajo && bajo.closest && bajo.closest(".doc-pieza");
        if (d === op.el) d = null;
        if (d !== op.dest) {
          if (op.dest) op.dest.classList.remove("destino");
          op.dest = d;
          if (d) d.classList.add("destino");
        }
      });
      cont.addEventListener("pointerup", function() {
        if (!op) return;
        var a = op.id, b = op.dest && +op.dest.dataset.id;
        limpiar();
        if (b) FM.intercambiar(a, b);
      });
      cont.addEventListener("pointercancel", limpiar);
    },
    cargarFoto: function(a) {
      if (a.tipo === "pdf") return FMMotor.dibujar(a, 0, 1400, 0).then(function(c) {
        return {
          img: c,
          chica: c
        };
      });
      return Promise.all([ FMMotor.bitmap(a.file), FMMotor.bitmap(a.file, 1400) ]).then(function(r) {
        return {
          img: r[0],
          chica: r[1]
        };
      });
    },
    grupos: function() {
      var arch = FM.archivos(), g = [], i = 0;
      while (i < arch.length) {
        var letra = letraGrupo(g.length), solo = this.solos[arch[i].id] || i === arch.length - 1;
        if (solo) {
          g.push({
            letra: letra,
            archivos: [ arch[i] ]
          });
          i++;
        } else {
          g.push({
            letra: letra,
            archivos: [ arch[i], arch[i + 1] ]
          });
          i += 2;
        }
      }
      return g;
    },
    marcarLista: function(ul) {
      var self = this, gs = this.grupos(), porId = {};
      gs.forEach(function(g) {
        g.archivos.forEach(function(a, k) {
          porId[a.id] = {
            g: g,
            k: k
          };
        });
      });
      $$("li", ul).forEach(function(li) {
        var x = porId[+li.dataset.id];
        if (!x) return;
        li.dataset.grupo = x.g.letra;
        li.classList.toggle("g-ini", x.k === 0);
        li.classList.toggle("g-fin", x.k === x.g.archivos.length - 1);
        var r = $(".g-rot", li);
        if (r) r.remove();
        var o0 = $(".g-solo", li);
        if (o0) o0.remove();
        var su0 = $(".g-suelto", li);
        if (su0) su0.remove();
        r = document.createElement("span");
        r.className = "g-rot";
        li.insertBefore(r, $(".nombre", li));
        if (x.k === 0) {
          var ultimo = FM.archivos().length - 1, esUltimo = FM.archivos()[ultimo] && FM.archivos()[ultimo].id === +li.dataset.id;
          r.textContent = x.g.letra;
          if (x.g.archivos.length === 1) {
            var su = document.createElement("span");
            su.className = "g-suelto";
            su.textContent = "· Un solo archivo en la hoja";
            li.insertBefore(su, $(".peso", li));
          }
          if (!esUltimo) {
            var o = document.createElement("label");
            o.className = "g-solo";
            o.innerHTML = '<input type="checkbox" data-solo="' + li.dataset.id + '"' + (self.solos[li.dataset.id] ? " checked" : "") + "> Usar un solo archivo";
            li.insertBefore(o, $(".peso", li));
          }
        }
      });
    },
    pintarRecortes: function() {
      var self = this, cont = $(".doc-recortes", this.c);
      cont.innerHTML = "";
      FM.archivos().forEach(function(a) {
        var f = self.fotos[a.id];
        if (!f) return;
        var fig = document.createElement("figure"), c = enderezarFoto(f.chica, f.ang, 520);
        fig.className = "doc-recorte";
        fig.dataset.id = a.id;
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo";
        c.style.width = "100%";
        w.appendChild(c);
        var caja = document.createElement("div");
        caja.className = "recorte-caja";
        caja.innerHTML = [ "nw", "ne", "sw", "se" ].map(function(k) {
          return '<span class="tirador-r" data-t="' + k + '"></span>';
        }).join("");
        w.appendChild(caja);
        fig.appendChild(w);
        var cap = document.createElement("figcaption");
        cap.textContent = a.file.name;
        fig.appendChild(cap);
        cont.appendChild(fig);
        self.pintarCaja(a.id);
      });
    },
    pintarCaja: function(id) {
      var f = this.fotos[id], caja = $('.doc-recorte[data-id="' + id + '"] .recorte-caja', this.c);
      if (!f || !caja) return;
      var r = f.rect;
      caja.style.left = r[0] * 100 + "%";
      caja.style.top = r[1] * 100 + "%";
      caja.style.width = r[2] * 100 + "%";
      caja.style.height = r[3] * 100 + "%";
    },
    arrastre: function() {
      var self = this, op = null;
      this.c.addEventListener("pointerdown", function(e) {
        var caja = e.target.closest(".recorte-caja");
        if (!caja) return;
        e.preventDefault();
        var id = +caja.closest(".doc-recorte").dataset.id, f = self.fotos[id], fr = caja.parentNode.getBoundingClientRect();
        op = {
          id: id,
          t: e.target.dataset.t || "mover",
          x: e.clientX,
          y: e.clientY,
          ini: f.rect.slice(),
          fw: fr.width,
          fh: fr.height
        };
        caja.setPointerCapture(e.pointerId);
      });
      this.c.addEventListener("pointermove", function(e) {
        if (!op) return;
        var f = self.fotos[op.id], dx = (e.clientX - op.x) / op.fw, dy = (e.clientY - op.y) / op.fh, r = op.ini.slice(), min = .05;
        if (op.t === "mover") {
          r[0] = Math.min(1 - r[2], Math.max(0, r[0] + dx));
          r[1] = Math.min(1 - r[3], Math.max(0, r[1] + dy));
        } else {
          var x0 = r[0], y0 = r[1], x1 = r[0] + r[2], y1 = r[1] + r[3];
          if (/w/.test(op.t)) x0 = Math.min(x1 - min, Math.max(0, x0 + dx)); else x1 = Math.max(x0 + min, Math.min(1, x1 + dx));
          if (/n/.test(op.t)) y0 = Math.min(y1 - min, Math.max(0, y0 + dy)); else y1 = Math.max(y0 + min, Math.min(1, y1 + dy));
          r = [ x0, y0, x1 - x0, y1 - y0 ];
        }
        f.rect = r;
        self.pintarCaja(op.id);
      });
      var fin = function() {
        if (op) {
          op = null;
          self.pintar();
        }
      };
      this.c.addEventListener("pointerup", fin);
      this.c.addEventListener("pointercancel", fin);
    },
    recorte: function(a, maxLado) {
      var f = this.fotos[a.id], c = enderezarFoto(maxLado && maxLado <= 1400 ? f.chica : f.img, f.ang, maxLado), r = f.rect;
      var o = document.createElement("canvas");
      o.width = Math.max(1, Math.round(c.width * r[2]));
      o.height = Math.max(1, Math.round(c.height * r[3]));
      var x = o.getContext("2d");
      x.drawImage(c, c.width * r[0], c.height * r[1], o.width, o.height, 0, 0, o.width, o.height);
      if (/grises/.test(FM.opcion("Color") || "")) {
        var d = x.getImageData(0, 0, o.width, o.height), p = d.data;
        for (var i = 0; i < p.length; i += 4) {
          var g = p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114;
          p[i] = p[i + 1] = p[i + 2] = g;
        }
        x.putImageData(d, 0, 0);
      }
      return o;
    },
    medidaDoc: function(ancho, alto) {
      var t = FM.opcion("Tipo de documento") || "Tarjeta", m = /^Pasaporte/.test(t) ? MEDIDAS_DOC.pasaporte : /^Otro/.test(t) ? [ +$('.h-opciones [data-d="ancho"]').value || 100, +$('.h-opciones [data-d="alto"]').value || 70 ] : MEDIDAS_DOC.tarjeta;
      var largo = Math.max(m[0], m[1]), w, h;
      if (alto > ancho) {
        h = largo;
        w = largo * ancho / alto;
      } else {
        w = largo;
        h = largo * alto / Math.max(1, ancho);
      }
      return [ w * 72 / 25.4, h * 72 / 25.4 ];
    },
    plan: function() {
      var self = this, hoja = HOJAS[FM.opcion("Hoja") || "A4"], W = hoja[0], H = hoja[1], marg = 42.5, gap = 20;
      var ladoPedido = /^Uno al lado/.test(FM.opcion("Ubicación") || ""), varios = /^Varios/.test(FM.opcion("Documentos en la hoja") || ""), out = [], hj = null, y = 0;
      var ampliado = /^Ampliado/.test(FM.opcion("Tamaño en la hoja") || "");
      out.avisos = {};
      var nueva = function() {
        hj = {
          ancho: W,
          alto: H,
          piezas: [],
          lineas: []
        };
        out.push(hj);
        y = H - marg;
      };
      var lado0 = function(a) {
        var n = base((a.original || a.file).name).toLowerCase(), b = "(^|[^a-záéíóúñ])", e = "([^a-záéíóúñ]|$)";
        return new RegExp(b + "(frente|anverso|front)" + e).test(n) ? -1 : new RegExp(b + "(dorso|reverso|back)" + e).test(n) ? 1 : 0;
      };
      this.grupos().forEach(function(g, gi) {
        var orden = g.archivos.length === 2 && lado0(g.archivos[0]) > lado0(g.archivos[1]) ? [ g.archivos[1], g.archivos[0] ] : g.archivos;
        var ps = orden.filter(function(a) {
          return self.fotos[a.id];
        }).map(function(a) {
          var f = self.fotos[a.id], r = f.rect, t = f.ang * Math.PI / 180, c0 = Math.abs(Math.cos(t)), s0 = Math.abs(Math.sin(t));
          var cw = f.img.width * c0 + f.img.height * s0, ch = f.img.width * s0 + f.img.height * c0, m = self.medidaDoc(r[2] * cw, r[3] * ch);
          return {
            a: a,
            w: m[0],
            h: m[1]
          };
        });
        if (!ps.length) return;
        var libreW = W - 2 * marg, libreH = H - 2 * marg;
        var medir = function(enFila, k) {
          var an = enFila ? ps.reduce(function(t, p) {
            return t + p.w * k;
          }, 0) + gap * (ps.length - 1) : Math.max.apply(null, ps.map(function(p) {
            return p.w * k;
          }));
          var al = enFila ? Math.max.apply(null, ps.map(function(p) {
            return p.h * k;
          })) : ps.reduce(function(t, p) {
            return t + p.h * k;
          }, 0) + gap * (ps.length - 1);
          return Math.min(libreW / an, libreH / al);
        };
        var lado = ladoPedido;
        if (lado && ps.length > 1 && medir(true, 1) < 1) {
          lado = false;
          out.avisos.lado = 1;
        }
        var k = ampliado ? Math.min(1.5, medir(lado, 1)) : 1;
        if (ampliado && k < 1.5) out.avisos.ampliado = 1;
        if (medir(lado, 1) < 1) {
          k = medir(lado, 1);
          out.avisos.achicado = 1;
          delete out.avisos.ampliado;
        }
        ps.forEach(function(p) {
          p.w *= k;
          p.h *= k;
        });
        var ancho = lado ? ps.reduce(function(t, p) {
          return t + p.w;
        }, 0) + gap * (ps.length - 1) : Math.max.apply(null, ps.map(function(p) {
          return p.w;
        }));
        var alto = lado ? Math.max.apply(null, ps.map(function(p) {
          return p.h;
        })) : ps.reduce(function(t, p) {
          return t + p.h;
        }, 0) + gap * (ps.length - 1);
        if (!hj || !varios || y - alto < marg) nueva();
        if (!varios) hj.letra = g.letra;
        var x = (W - ancho) / 2, yy = y;
        ps.forEach(function(p) {
          if (lado) {
            hj.piezas.push({
              a: p.a,
              dst: [ x, yy - p.h, p.w, p.h ]
            });
            x += p.w + gap;
          } else {
            hj.piezas.push({
              a: p.a,
              dst: [ (W - p.w) / 2, yy - p.h, p.w, p.h ]
            });
            yy -= p.h + gap;
          }
        });
        y -= alto + gap * 2;
      });
      return out;
    },
    pintar: function() {
      var self = this, plan = this.plan(), cont = $(".aj-hojas", this.c);
      var pal = this.filtroOffice ? [ "página", "páginas" ] : [ "hoja", "hojas" ];
      var av = plan.avisos || {}, frases = plan.length ? [ plan.length === 1 ? T("1 " + pal[0] + ".") : T("{0} " + pal[1] + ".", [ plan.length ]) ] : [];
      if (plan.length && av.lado) frases.push("Uno al lado del otro no entra en la " + pal[0] + ": van uno arriba del otro.");
      if (plan.length && av.ampliado) frases.push("Ampliado lo más que entra en la " + pal[0] + ".");
      if (plan.length && av.achicado) frases.push("El documento es más grande que la " + pal[0] + ": se achicó para que entre y no está a tamaño real.");
      $(".aj-resumen", this.c).innerHTML = frases.map(function(f) {
        return "<span>" + esc(f) + "</span>";
      }).join(" ");
      FM.botonHabilitado(plan.length > 0);
      cont.innerHTML = "";
      plan.forEach(function(hj, i) {
        var fig = document.createElement("figure"), c = document.createElement("canvas"), esc2 = 200 / hj.ancho;
        c.width = Math.round(hj.ancho * esc2 * 2);
        c.height = Math.round(hj.alto * esc2 * 2);
        c.style.width = hj.ancho * esc2 + "px";
        var x = c.getContext("2d"), k = esc2 * 2;
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, c.height);
        hj.piezas.forEach(function(p) {
          var r = self.recorte(p.a, 600);
          x.drawImage(r, p.dst[0] * k, c.height - (p.dst[1] + p.dst[3]) * k, p.dst[2] * k, p.dst[3] * k);
        });
        var marco = document.createElement("div");
        marco.className = "doc-hoja";
        marco.appendChild(c);
        hj.piezas.forEach(function(p) {
          var z = document.createElement("div");
          z.className = "doc-pieza";
          z.dataset.id = p.a.id;
          z.title = (p.a.original || p.a.file).name;
          z.style.left = p.dst[0] * esc2 + "px";
          z.style.top = (hj.alto - p.dst[1] - p.dst[3]) * esc2 + "px";
          z.style.width = p.dst[2] * esc2 + "px";
          z.style.height = p.dst[3] * esc2 + "px";
          marco.appendChild(z);
        });
        fig.appendChild(marco);
        var cap = document.createElement("figcaption");
        cap.textContent = i + 1;
        fig.appendChild(cap);
        cont.appendChild(fig);
        if (hj.letra && plan.length > 1) {
          var lt = document.createElement("span");
          lt.className = "aj-rotulo";
          lt.textContent = hj.letra;
          cap.appendChild(document.createTextNode(" · "));
          cap.appendChild(lt);
        }
      });
    },
    porDocumento: function() {
      return this.grupos().length > 1 && !/^Varios/.test(FM.opcion("Documentos en la hoja") || "") && !/^Todo en un PDF/.test(FM.opcion("Resultado") || "");
    },
    procesar: function() {
      var self = this, plan = this.plan(), porDocumento = this.porDocumento();
      if (!plan.length) return;
      return FM.procesar([], {
        zip: true,
        nombreZip: plan.length + "-documentos-en-una-hoja.zip",
        preparar: function(avance, cancelado) {
          var fuentes = [], indice = {}, n = 0, total = 0, cadena = Promise.resolve();
          plan.forEach(function(h) {
            total += h.piezas.length;
          });
          plan.forEach(function(h) {
            h.piezas.forEach(function(p) {
              cadena = cadena.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                if (indice[p.a.id] !== undefined) {
                  n++;
                  avance(n, total);
                  return;
                }
                var f = self.fotos[p.a.id], gris = /grises/.test(FM.opcion("Color") || "");
                var hecho = (typeof ImageBitmap !== "undefined" && f.img instanceof ImageBitmap ? FMMotor.recortarFoto(f.img, f.ang, 2400, f.rect, gris) : Promise.reject()).catch(function() {
                  var r = self.recorte(p.a, 2400);
                  return new Promise(function(ok) {
                    r.toBlob(ok, "image/jpeg", .9);
                  });
                });
                return hecho.then(function(b) {
                  fuentes.push({
                    file: new File([ b ], "doc.jpg", {
                      type: "image/jpeg"
                    }),
                    tipo: "img"
                  });
                  indice[p.a.id] = fuentes.length - 1;
                  n++;
                  avance(n, total);
                });
              });
            });
          });
          return cadena.then(function() {
            var hoja = function(h) {
              return {
                ancho: h.ancho,
                alto: h.alto,
                lineas: [],
                piezas: h.piezas.map(function(p) {
                  return {
                    f: indice[p.a.id],
                    p: 0,
                    src: [ 0, 0, 1, 1 ],
                    dst: p.dst
                  };
                })
              };
            };
            if (!porDocumento) return {
              fuentes: fuentes,
              salidas: [ {
                nombre: "documento-en-una-hoja.pdf",
                hojas: plan.map(hoja)
              } ]
            };
            return {
              fuentes: fuentes,
              salidas: plan.map(function(h) {
                return {
                  nombre: "documento-" + h.letra + "-en-una-hoja.pdf",
                  hojas: [ hoja(h) ]
                };
              })
            };
          });
        }
      });
    }
  };
  var reparar = {
    montar: function(cont) {
      cont.hidden = true;
      var b = function() {
        FM.botonHabilitado(FM.archivos().some(function(a) {
          return a.tipo === "pdf";
        }));
      };
      FM.alCambiarArchivos(b);
      b();
    },
    procesar: function() {
      var arch = FM.archivos(), pdfs = arch.map(function(a, i) {
        return {
          a: a,
          i: i
        };
      }).filter(function(x) {
        return x.a.tipo === "pdf";
      });
      var fuentes = arch.map(function(a) {
        return a.tipo === "pdf" ? {
          file: a.file,
          tipo: "pdf",
          tolerante: true,
          id: a.id
        } : a;
      });
      var esperadas = {}, lineas = [];
      var p = FM.procesar([], {
        zip: true,
        nombreZip: pdfs.length + "-pdf-reparados.zip",
        preparar: function(avance, cancelado) {
          var cadena = Promise.resolve(), res = [], res2 = [], perdidos = [], ocrBien = {};
          pdfs.forEach(function(x) {
            cadena = cadena.then(function() {
              return FMMotor.contarPaginas(x.a).then(function(n) {
                esperadas[x.a.id] = n;
              }, function() {
                esperadas[x.a.id] = 0;
              });
            });
          });
          return cadena.then(function() {
            var tarea = FMMotor.ejecutar(fuentes, pdfs.map(function(x) {
              return {
                nombre: base(x.a.file.name) + "-reparado.pdf",
                reparar: x.i
              };
            }), {});
            var mb = pdfs.reduce(function(t, x) {
              return t + x.a.file.size;
            }, 0) / 1048576, espera;
            return Promise.race([ tarea, new Promise(function(ok) {
              espera = setTimeout(function() {
                try {
                  tarea.cancelar();
                } catch (e) {}
                ok([]);
              }, (30 + 15 * mb) * 1e3);
            }) ]).then(function(r) {
              clearTimeout(espera);
              return r;
            }, function(e) {
              clearTimeout(espera);
              if (e && e.codigo === "cancelado" && cancelado()) throw e;
              return [];
            });
          }).then(function(r) {
            res = r || [];
            perdidos = pdfs.filter(function(x, k) {
              return !(res[k] && res[k].recuperadas) && esperadas[x.a.id] > 0;
            });
            if (!perdidos.length) return [];
            var fuentes2 = [], salidas2 = [], c2 = Promise.resolve(), hechas = 0, idiomas = null;
            var tot = perdidos.reduce(function(t, x) {
              return t + esperadas[x.a.id];
            }, 0);
            var paso = function() {
              return "Reconociendo el texto… Página " + Math.min(hechas + 1, tot) + " de " + tot + ".";
            };
            perdidos.forEach(function(x) {
              var s2 = {
                nombre: base(x.a.file.name) + "-reparado.pdf",
                items: [],
                textoOculto: [],
                aid: x.a.id
              };
              salidas2.push(s2);
              for (var pgn = 0; pgn < esperadas[x.a.id]; pgn++) (function(pgn) {
                c2 = c2.then(function() {
                  if (cancelado()) throw {
                    codigo: "cancelado"
                  };
                  avance(hechas, tot, paso());
                  return aImagenLectura(x.a, pgn).then(function(r) {
                    return createImageBitmap(r.blob).then(function(bm) {
                      var c = document.createElement("canvas");
                      c.width = bm.width;
                      c.height = bm.height;
                      var cx = c.getContext("2d");
                      cx.fillStyle = "#fff";
                      cx.fillRect(0, 0, c.width, c.height);
                      cx.drawImage(bm, 0, 0);
                      var k = s2.items.length;
                      var e = Math.min(1, 200 / (r.ppp || 300)), ch = document.createElement("canvas");
                      ch.width = Math.round(c.width * e);
                      ch.height = Math.round(c.height * e);
                      ch.getContext("2d").drawImage(c, 0, 0, ch.width, ch.height);
                      return new Promise(function(ok) {
                        ch.toBlob(ok, "image/jpeg", .85);
                      }).then(function(bj) {
                        fuentes2.push({
                          file: new File([ bj ], "p.jpg", {
                            type: "image/jpeg"
                          }),
                          tipo: "img",
                          ppp: 72 * ch.width / r.w
                        });
                        s2.items.push({
                          f: fuentes2.length - 1,
                          p: 0,
                          giro: 0
                        });
                        return new Promise(function(ok) {
                          c.toBlob(ok, "image/png");
                        });
                      }).then(function(b) {
                        return b.arrayBuffer();
                      }).then(function(ab) {
                        var datos = new Uint8Array(ab), este = idiomas, pre = idiomas ? Promise.resolve() : FMMotor.ocrIdiomaAuto(datos, c.width, c.height, function(tx) {
                          if (tx) avance(0, 0, tx);
                        }).then(function(l) {
                          idiomas = este = l;
                        }, function(e) {
                          if (e && e.codigo === "idioma-desconocido") este = "eng"; else throw e;
                        });
                        return pre.then(function() {
                          return FMMotor.ocrIniciar(este, function(tx) {
                            if (tx) avance(0, 0, tx);
                          });
                        }).then(function() {
                          avance(hechas, tot, paso());
                          return FMMotor.ocrReconocer(datos, c.width, c.height);
                        }).then(function(o) {
                          s2.textoOculto.push({
                            pagina: k,
                            palabras: o.palabras.map(function(w) {
                              return {
                                t: w.t,
                                x: w.x,
                                y: w.y,
                                w: w.w,
                                h: w.h,
                                r: w.renglon,
                                pegado: w.pegado
                              };
                            })
                          });
                          if (o.palabras.length) ocrBien[x.a.id] = true;
                        }, function() {});
                      }).then(function() {
                        c.width = c.height = 0;
                      });
                    });
                  }, function() {}).then(function() {
                    hechas++;
                    avance(hechas, tot, paso());
                  });
                });
              })(pgn);
            });
            return c2.then(function() {
              var plan = salidas2.filter(function(s) {
                return s.items.length;
              });
              return plan.length ? FMMotor.ejecutar(fuentes2, plan.map(function(s) {
                return {
                  nombre: s.nombre,
                  items: s.items,
                  textoOculto: s.textoOculto
                };
              }), {}).then(function(rr) {
                return rr.map(function(x, k) {
                  x.aid = plan[k].aid;
                  return x;
                });
              }) : [];
            });
          }).then(function(r2) {
            res2 = r2 || [];
            var listos = [];
            pdfs.forEach(function(x, k) {
              var ok = res[k] && res[k].recuperadas, otra = res2.filter(function(y) {
                return y.aid === x.a.id && y.bytes && y.bytes.byteLength;
              })[0];
              if (ok) {
                listos.push({
                  nombre: res[k].nombre,
                  bytes: res[k].bytes
                });
                lineas.push(x.a.file.name + ": se recuperaron " + res[k].recuperadas + " de " + Math.max(esperadas[x.a.id] || 0, res[k].leidas || 0) + (Math.max(esperadas[x.a.id] || 0, res[k].leidas || 0) === 1 ? " página." : " páginas."));
              } else if (otra) {
                listos.push({
                  nombre: otra.nombre,
                  bytes: otra.bytes
                });
                lineas.push(x.a.file.name + ": se recuperaron " + esperadas[x.a.id] + (ocrBien[x.a.id] ? " páginas como imagen, con el texto reconocido (puede tener errores)." : " páginas como imagen (el texto ya no se puede seleccionar)."));
              } else lineas.push(x.a.file.name + ": no se pudo recuperar ninguna página.");
            });
            return {
              listos: listos
            };
          });
        }
      });
      return p && p.then(function(r) {
        if (r && lineas.length) FM.aviso(lineas.join(" "));
        return r;
      });
    }
  };
  var NOMBRE_DATO = {
    Author: "Autor",
    Creator: "Programa con que se hizo",
    Producer: "Programa que armó el PDF",
    Title: "Título",
    Subject: "Asunto",
    Keywords: "Palabras clave",
    CreationDate: "Creado",
    ModDate: "Modificado",
    Company: "Empresa"
  };
  function fechaLocal(v) {
    var m = /D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?\d{2}'?)?/.exec(v || "");
    if (!m) return null;
    if (!m[7]) return {
      y: +m[1],
      mo: +m[2],
      d: +m[3],
      h: +(m[4] || 0),
      mi: +(m[5] || 0),
      hora: !!m[4]
    };
    var off = m[7] === "Z" ? 0 : (m[7][0] === "-" ? -1 : 1) * (+m[7].substr(1, 2) * 60 + +m[7].replace(/'/g, "").substr(3, 2));
    var f = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) - off * 6e4);
    return {
      y: f.getFullYear(),
      mo: f.getMonth() + 1,
      d: f.getDate(),
      h: f.getHours(),
      mi: f.getMinutes(),
      hora: true
    };
  }
  function dos(n) {
    return ("0" + n).slice(-2);
  }
  function fechaPdf(v) {
    var f = fechaLocal(v);
    return f ? dos(f.d) + "/" + dos(f.mo) + "/" + f.y + (f.hora ? " " + dos(f.h) + ":" + dos(f.mi) : "") : v;
  }
  var radiografiaHerr = {
    montar: function(cont) {
      var self = this;
      this.inf = {};
      this.edit = {};
      cont.innerHTML = '<div class="rx"></div>';
      this.c = cont;
      cont.addEventListener("change", function() {
        self.boton();
      });
      cont.addEventListener("input", function() {
        self.boton();
      });
      cont.addEventListener("click", function(e) {
        var b = e.target.closest("[data-rxc]"), ap = e.target.closest("[data-rxa]");
        if (b) {
          var f = $('[data-rxf="' + b.dataset.rxc + '"]', cont);
          f.hidden = false;
          b.hidden = true;
          $('[data-rxd="' + b.dataset.rxc + '"]', cont).hidden = true;
          $("input", f).focus();
          return;
        }
        if (ap) {
          var id = ap.dataset.rxa;
          self.edit[id] = self.cambios(id);
          $('[data-rxf="' + id + '"]', cont).hidden = true;
          $('[data-rxc="' + id + '"]', cont).hidden = false;
          var ld = $('[data-rxd="' + id + '"]', cont);
          ld.innerHTML = self.listaDatos(id);
          ld.hidden = false;
          self.boton();
        }
      });
      var revisar = function() {
        var arch = FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        }), cadena = Promise.resolve();
        arch.forEach(function(a) {
          if (self.inf[a.id]) return;
          cadena = cadena.then(function() {
            return FMMotor.radiografia(a).then(function(r) {
              self.inf[a.id] = r;
            }, function() {
              self.inf[a.id] = null;
            });
          });
        });
        cadena.then(function() {
          self.pintar();
        });
      };
      FM.alCambiarArchivos(revisar);
      revisar();
    },
    pintar: function() {
      var self = this, html = "";
      FM.archivos().filter(function(a) {
        return a.tipo === "pdf";
      }).forEach(function(a) {
        var r = self.inf[a.id];
        if (!r) {
          html += '<section class="rx-pdf"><h3>' + esc(a.file.name) + '</h3><p class="rx-nada">No se pudo leer.</p></section>';
          return;
        }
        var hallados = [], limpios = [];
        var item = function(clave, titulo, detalle, hay, sinTxt, siempre) {
          if (!hay && !siempre) {
            limpios.push(sinTxt);
            return;
          }
          hallados.push('<div class="rx-item' + (hay ? " hay" : "") + '"><label>' + (hay ? '<input type="checkbox" data-rx="' + clave + '" data-pdf="' + a.id + '" checked>' : "") + "<b>" + titulo + "</b></label><div>" + detalle + "</div></div>");
        };
        var com = Object.keys(r.comentarios).reduce(function(t, k) {
          return t + r.comentarios[k];
        }, 0);
        var tams = {};
        r.paginas.forEach(function(p) {
          var k = p[0] + " × " + p[1] + " mm, <span>" + (p[0] > p[1] ? "apaisada" : "vertical") + "</span>";
          tams[k] = (tams[k] || 0) + 1;
        });
        var pags = "<span>" + (r.paginas.length === 1 ? "1 página" : r.paginas.length + " páginas") + "</span> · " + Object.keys(tams).map(function(k) {
          return (Object.keys(tams).length > 1 ? "<span>" + tams[k] + " de</span> " : "") + k;
        }).join("; ");
        var nada = !(r.datos.length || r.xmp || r.versiones || (r.escondidos || []).length || r.adjuntos.length || com || r.capas.length || r.gps || r.codigo || r.enlaces.length || r.formularios.length);
        item("datos", "Quién y cómo", '<div data-rxd="' + a.id + '">' + self.listaDatos(a.id) + "</div>" + self.formDatos(a, r), r.datos.length > 0 || r.xmp, "", true);
        item("versiones", "Versiones anteriores", r.versiones === 1 ? "Guarda 1 versión anterior." : "Guarda " + r.versiones + " versiones anteriores.", r.versiones > 0, "Sin versiones anteriores");
        item("escondido", "Texto escondido", self.txtEscondido(r), (r.escondidos || []).length > 0, "Sin texto escondido");
        item("adjuntos", "Adjuntos", "<span data-no-traducir>" + r.adjuntos.map(esc).join("<br>") + "</span>", r.adjuntos.length > 0, "Sin adjuntos");
        item("comentarios", "Comentarios y notas", (com === 1 ? "1 anotación" : com + " anotaciones") + " (" + ((r.pagComentarios || []).length === 1 ? "página " : "páginas ") + (r.pagComentarios || []).join(", ").replace(/, (\d+)$/, " y $1") + ').<p class="rx-aviso">Los comentarios se ven en el documento: al quitarlos, cambia lo que se ve.</p>', com > 0, "Sin comentarios ni notas");
        item("capas", "Capas ocultas", "<span data-no-traducir>" + r.capas.map(esc).join("<br>") + "</span>", r.capas.length > 0, "Sin capas ocultas");
        item("gps", "Fotos con ubicación", r.gps === 1 ? "1 foto guarda dónde y cuándo se tomó." : r.gps + " fotos guardan dónde y cuándo se tomaron.", r.gps > 0, "Sin fotos con ubicación");
        item("codigo", "Código y enlaces", (r.codigo ? "Tiene instrucciones que se ejecutan al abrirlo.<br>" : "No tiene instrucciones que se ejecuten.<br>") + (r.enlaces.length ? "<span>Enlaces:</span> <span data-no-traducir>" + r.enlaces.filter(function(u, i, l) {
          return l.indexOf(u) === i;
        }).map(esc).join("<br>") + "</span>" : "No tiene enlaces."), r.codigo || r.enlaces.length > 0, "Sin código ni enlaces");
        item("formularios", "Formularios con datos", "<span data-no-traducir>" + r.formularios.map(esc).join(", ") + "</span>", r.formularios.length > 0, "Sin formularios con datos");
        html += '<section class="rx-pdf"><h3>' + esc(a.file.name) + '</h3><p class="rx-meta">' + pags + "</p>" + (nada ? '<p class="rx-nada">No encontramos datos ocultos.</p>' : "") + '<div class="rx-items">' + hallados.join("") + "</div>" + (limpios.length ? '<p class="rx-limpio"><span class="rx-tilde" aria-hidden="true">✓</span> ' + limpios.map(function(t) {
          return "<span>" + t + "</span>";
        }).join(" · ") + "</p>" : "") + "</section>";
      });
      $(".rx", this.c).innerHTML = html;
      this.boton();
    },
    formDatos: function(a, r) {
      var v = {};
      r.datos.forEach(function(d) {
        v[d[0]] = d[1];
      });
      var fecha = function(x) {
        var f = fechaLocal(x);
        return f ? f.y + "-" + dos(f.mo) + "-" + dos(f.d) + "T" + dos(f.h) + ":" + dos(f.mi) : "";
      };
      var EDITABLES = [ "Author", "Title", "Subject", "Keywords", "Creator", "Producer", "CreationDate", "ModDate" ];
      var otros = r.datos.filter(function(d) {
        return EDITABLES.indexOf(d[0]) < 0;
      }).map(function(d) {
        return "<span>" + esc((NOMBRE_DATO[d[0]] || d[0]) + ":") + "</span> <span data-no-traducir>" + esc(d[1]) + "</span>";
      }).join("<br>");
      if (otros) otros = '<p class="rx-otros">' + otros + "</p>";
      var campo = function(k, tipo) {
        var val = tipo === "fecha" ? fecha(v[k]) : v[k] || "";
        return "<label>" + NOMBRE_DATO[k] + ' <input type="' + (tipo === "fecha" ? "datetime-local" : "text") + '" data-dato="' + k + '" data-pdf="' + a.id + '" data-orig="' + esc(val) + '" value="' + esc(val) + '"></label>';
      };
      return '<div class="rx-cambiar"><button type="button" class="enlace" data-rxc="' + a.id + '">Cambiar</button><div class="rx-tarjeta" data-rxf="' + a.id + '" hidden>' + otros + '<div class="rx-campos">' + campo("Author") + campo("Title") + campo("Subject") + campo("Keywords") + campo("Creator") + campo("Producer") + campo("CreationDate", "fecha") + campo("ModDate", "fecha") + '</div><div class="rx-aplicar"><button type="button" class="boton-borde" data-rxa="' + a.id + '">Aplicar</button></div></div></div>';
    },
    listaDatos: function(id) {
      var r = this.inf[id], ed = this.edit[id] || {}, l = r.datos.filter(function(d) {
        return !(d[0] in ed);
      }).map(function(d) {
        return [ d[0], /Date/.test(d[0]) ? fechaPdf(d[1]) : d[1] ];
      });
      Object.keys(ed).forEach(function(k) {
        if (!ed[k]) return;
        var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(ed[k]);
        l.push([ k, m ? m[3] + "/" + m[2] + "/" + m[1] + " " + m[4] + ":" + m[5] : ed[k] ]);
      });
      var orden = [ "Author", "Creator", "Producer", "Title", "Subject", "Keywords", "CreationDate", "ModDate", "Company" ];
      l.sort(function(x, y) {
        return (orden.indexOf(x[0]) + 1 || 99) - (orden.indexOf(y[0]) + 1 || 99);
      });
      return l.length ? l.map(function(d) {
        return "<span>" + esc((NOMBRE_DATO[d[0]] || d[0]) + ":") + "</span> <span data-no-traducir>" + esc(d[1]) + "</span>";
      }).join("<br>") + (r.xmp && !Object.keys(ed).length ? "<br>Además guarda datos internos (XMP)." : "") : "No guarda datos.";
    },
    txtEscondido: function(r) {
      var l = r.escondidos || [];
      if (!l.length) return "No se encontró texto escondido.";
      var POR = {
        tapado: "tapado por algo dibujado encima",
        fondo: "del mismo color que el fondo",
        diminuto: "en letra diminuta"
      };
      var corto = function(t) {
        return t.length > 60 ? t.slice(0, 57) + "…" : t;
      };
      return l.slice(0, 20).map(function(e) {
        return "<span>" + esc("Página " + (e.p + 1) + ", " + POR[e.por] + ":") + "</span> <span data-no-traducir>«" + esc(corto(e.t)) + "»</span>";
      }).join("<br>") + (l.length > 20 ? "<br>" + esc("Y " + (l.length - 20) + " más.") : "");
    },
    cambios: function(id) {
      var c = {};
      $$('[data-dato][data-pdf="' + id + '"]', this.c).forEach(function(i) {
        if (i.value !== i.dataset.orig) c[i.dataset.dato] = i.value;
      });
      return c;
    },
    boton: function() {
      var self = this, hay = FM.archivos().some(function(a) {
        return Object.keys(self.edit[a.id] || {}).length;
      });
      FM.botonHabilitado($$("[data-rx]:checked", this.c).length > 0 || hay);
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), salidas = [];
      arch.forEach(function(a, f) {
        if (a.tipo !== "pdf" || !self.inf[a.id]) return;
        var op = {};
        $$('[data-rx][data-pdf="' + a.id + '"]:checked', self.c).forEach(function(c) {
          op[c.dataset.rx] = true;
        });
        if (op.escondido) op.escondido = self.inf[a.id].escondidos.map(function(e) {
          return {
            p: e.p,
            x: e.x,
            y: e.y,
            w: e.w,
            h: e.h
          };
        });
        var cm = self.edit[a.id] || {};
        if (Object.keys(cm).length) {
          op.poner = {};
          $$('[data-dato][data-pdf="' + a.id + '"]', self.c).forEach(function(i) {
            if (op.datos ? i.value && i.value !== i.dataset.orig : i.value !== i.dataset.orig) op.poner[i.dataset.dato] = i.value;
          });
        }
        if (!Object.keys(op).length) return;
        salidas.push({
          nombre: base(a.file.name) + "-limpio.pdf",
          doc: f,
          radiografia: op
        });
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-limpios.zip"
      });
    }
  };
  function diferencias(a, b, limite) {
    var n = a.length, m = b.length, max = n + m, v = new Int32Array(2 * max + 2), traza = [], off = max + 1;
    for (var d = 0; d <= max; d++) {
      if (d > limite) return null;
      traza.push(v.slice());
      for (var k = -d; k <= d; k += 2) {
        var x = k === -d || k !== d && v[off + k - 1] < v[off + k + 1] ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
        while (x < n && y < m && a[x] === b[y]) {
          x++;
          y++;
        }
        v[off + k] = x;
        if (x >= n && y >= m) {
          var ops = [], cx = n, cy = m;
          for (var dd = d; dd > 0; dd--) {
            var vv = traza[dd], kk = cx - cy, pk = kk === -dd || kk !== dd && vv[off + kk - 1] < vv[off + kk + 1] ? kk + 1 : kk - 1, px = vv[off + pk], py = px - pk;
            while (cx > px && cy > py) {
              cx--;
              cy--;
              ops.push([ "=", cx, cy ]);
            }
            if (cx === px) {
              cy--;
              ops.push([ "+", cy ]);
            } else {
              cx--;
              ops.push([ "-", cx ]);
            }
          }
          while (cx > 0 && cy > 0) {
            cx--;
            cy--;
            ops.push([ "=", cx, cy ]);
          }
          return ops.reverse();
        }
      }
    }
    return null;
  }
  var COLOR_DIF = {
    agregado: [ .16, .6, .3 ],
    quitado: [ .8, .2, .2 ],
    cambiado: [ .85, .55, .1 ]
  };
  var comparar = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Qué comparar") return h.grupo("Qué comparar", [ "El texto", "Cómo se ve cada página", "Las dos cosas" ]);
      if (rotulo === "Cómo mostrarlo") return h.grupo("Cómo mostrarlo", [ "Lado a lado", "Una encima de la otra, con las diferencias marcadas" ]);
      if (rotulo === "Resultado") return h.grupo("Resultado", [ "Verlo en pantalla", "Descargar un PDF con las diferencias marcadas" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.c = cont;
      this.res = null;
      cont.innerHTML = '<div class="cmp-barra" hidden><span class="cmp-cuenta"></span><span class="cmp-ley"><i class="ag"></i>Agregado <i class="qu"></i>Quitado <i class="ca"></i>Cambiado</span><span class="cmp-nav"><button type="button" data-cmp="-1" aria-label="Diferencia anterior">‹</button><span></span><button type="button" data-cmp="1" aria-label="Diferencia siguiente">›</button></span></div><div class="cmp-paginas"></div>';
      cont.addEventListener("click", function(e) {
        var b = e.target.closest("[data-cmp]");
        if (b) self.ir(+b.dataset.cmp);
      });
      var cambio = function() {
        self.res = null;
        $(".cmp-barra", cont).hidden = true;
        $(".cmp-paginas", cont).innerHTML = "";
        FM.botonHabilitado(FM.archivos().length === 2);
      };
      FM.alCambiarArchivos(cambio);
      FM.alCambiarOpcion(function() {
        if (self.res) self.mostrar();
      });
      cambio();
    },
    procesar: function() {
      var self = this, arch = FM.archivos();
      if (arch.length !== 2) return;
      return FM.procesar([], {
        preparar: function(avance, cancelado) {
          return self.calcular(avance, cancelado).then(function() {
            self.mostrar();
            if (/^Descargar/.test(FM.opcion("Resultado") || "")) return self.informe();
            return {
              listos: []
            };
          });
        }
      });
    },
    calcular: function(avance, cancelado) {
      var self = this, arch = FM.archivos(), queTexto = !/^Cómo se ve/.test(FM.opcion("Qué comparar") || ""), queVista = !/^El texto/.test(FM.opcion("Qué comparar") || "");
      var r = {
        a: arch[0],
        b: arch[1],
        marcasA: [],
        marcasB: [],
        grupos: [],
        visual: {}
      };
      var paso = Promise.all([ comoPdfComparable(arch[0]), comoPdfComparable(arch[1]) ]).then(function(xs) {
        r.a = xs[0];
        r.b = xs[1];
        return palabrasConOcr(r.a, null, avance).then(function(pa) {
          return palabrasConOcr(r.b, pa.idioma, avance).then(function(pb) {
            return [ pa, pb ];
          });
        });
      }).then(function(pp) {
        r.pa = pp[0].paginas;
        r.pb = pp[1].paginas;
        r.girosA = pp[0].giros || {};
        r.girosB = pp[1].giros || {};
        r.angsA = pp[0].angs || {};
        r.angsB = pp[1].angs || {};
        avance(1, 3);
        if (!queTexto) return;
        var A = pp[0].palabras, B = pp[1].palabras, ops = diferencias(A.map(function(w) {
          return w.t;
        }), B.map(function(w) {
          return w.t;
        }), 6e3);
        if (!ops) throw {
          codigo: "error"
        };
        var i = 0;
        while (i < ops.length) {
          if (ops[i][0] === "=") {
            i++;
            continue;
          }
          var q = [], ag = [];
          while (i < ops.length && ops[i][0] !== "=") {
            if (ops[i][0] === "-") q.push(A[ops[i][1]]); else ag.push(B[ops[i][1]]);
            i++;
          }
          var tipo = q.length && ag.length ? "cambiado" : q.length ? "quitado" : "agregado";
          q.forEach(function(w) {
            r.marcasA.push({
              w: w,
              tipo: tipo === "cambiado" ? "cambiado" : "quitado",
              g: r.grupos.length
            });
          });
          ag.forEach(function(w) {
            r.marcasB.push({
              w: w,
              tipo: tipo === "cambiado" ? "cambiado" : "agregado",
              g: r.grupos.length
            });
          });
          r.grupos.push({
            tipo: tipo,
            pa: q.length ? q[0].p : null,
            pb: ag.length ? ag[0].p : null,
            texto: (q.map(function(w) {
              return w.t;
            }).join(" ") + (ag.length && q.length ? " → " : "") + ag.map(function(w) {
              return w.t;
            }).join(" ")).slice(0, 80)
          });
        }
      }).then(function() {
        avance(2, 3);
        if (!queVista) return;
        var n = Math.min(r.pa, r.pb), cadena = Promise.resolve();
        for (var k = 0; k < n; k++) (function(k) {
          cadena = cadena.then(function() {
            if (cancelado()) throw {
              codigo: "cancelado"
            };
            return Promise.all([ FMMotor.dibujar(r.a, k, 400, r.girosA[k] || 0), FMMotor.dibujar(r.b, k, 400, r.girosB[k] || 0) ]).then(function(cs) {
              var w = Math.min(cs[0].width, cs[1].width), h = Math.min(cs[0].height, cs[1].height);
              var da = cs[0].getContext("2d").getImageData(0, 0, w, h).data, db = cs[1].getContext("2d").getImageData(0, 0, w, h).data;
              var o = document.createElement("canvas");
              o.width = w;
              o.height = h;
              var ox = o.getContext("2d"), im = ox.createImageData(w, h), cuenta = 0;
              for (var i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 90) {
                im.data[i] = 220;
                im.data[i + 1] = 60;
                im.data[i + 2] = 40;
                im.data[i + 3] = 150;
                cuenta++;
              }
              ox.putImageData(im, 0, 0);
              if (cuenta > 20) r.visual[k] = o;
            });
          });
        })(k);
        return cadena;
      }).then(function() {
        avance(3, 3);
        self.res = r;
        self.actual = -1;
      });
      return paso;
    },
    mostrar: function() {
      var self = this, r = this.res;
      if (!r) return;
      var encima = /^Una encima/.test(FM.opcion("Cómo mostrarlo") || ""), cont = $(".cmp-paginas", this.c), n = Math.max(r.pa, r.pb);
      var nv = Object.keys(r.visual).length;
      $(".cmp-barra", this.c).hidden = false;
      $(".cmp-cuenta", this.c).textContent = (r.grupos.length === 1 ? T("1 diferencia en el texto") : T("{0} diferencias en el texto", [ r.grupos.length ])) + (nv ? " · " + (nv === 1 ? T("1 página se ve distinta") : T("{0} páginas se ven distintas", [ nv ])) : "") + (/^(ja|zh)$/.test(window.FM_LANG || "") ? "。" : ".");
      $(".cmp-nav", this.c).hidden = !r.grupos.length;
      cont.innerHTML = "";
      cont.classList.toggle("encima", encima);
      for (var k0 = 0; k0 < n; k0++) (function(k) {
        var fila = document.createElement("div");
        fila.className = "cmp-fila";
        fila.dataset.p = k;
        [ [ "a", r.a, r.pa, r.marcasA, r.girosA || {}, r.angsA || {} ], [ "b", r.b, r.pb, r.marcasB, r.girosB || {}, r.angsB || {} ] ].forEach(function(lado) {
          if (encima && lado[0] === "a") return;
          var col = document.createElement("div");
          col.className = "cmp-col";
          fila.appendChild(col);
          var cap = document.createElement("p");
          cap.className = "cmp-cap";
          cap.textContent = lado[1].file.name + " · página " + (k + 1);
          col.appendChild(cap);
          if (k >= lado[2]) {
            col.insertAdjacentHTML("beforeend", '<div class="cmp-falta">No tiene esta página.</div>');
            return;
          }
          var w = document.createElement("div");
          w.className = "lienzo cmp-hoja";
          col.appendChild(w);
          FMMotor.dibujar(lado[1], k, 330, lado[4][k] || 0).then(function(c) {
            c.style.width = "100%";
            if (lado[5][k]) c.style.transform = "rotate(" + -lado[5][k] + "deg)";
            w.appendChild(c);
            var marcas = lado[3].filter(function(m) {
              return m.w.p === k;
            });
            if (encima) marcas = marcas.concat(r.marcasA.filter(function(m) {
              return m.w.p === k && m.tipo === "quitado";
            }));
            marcas.forEach(function(m) {
              var e = document.createElement("span");
              e.className = "cmp-marca " + m.tipo;
              e.dataset.g = m.g;
              e.style.left = m.w.x * 100 + "%";
              e.style.top = m.w.y * 100 + "%";
              e.style.width = m.w.w * 100 + "%";
              e.style.height = m.w.h * 100 + "%";
              w.appendChild(e);
            });
            if (lado[0] === "b" && r.visual[k]) {
              var v = r.visual[k];
              v.className = "cmp-visual";
              w.appendChild(v);
            }
          });
        });
        cont.appendChild(fila);
      })(k0);
      this.navTexto();
    },
    navTexto: function() {
      var r = this.res;
      $(".cmp-nav span", this.c).textContent = r.grupos.length ? this.actual < 0 ? "Ir a las diferencias" : this.actual + 1 + " de " + r.grupos.length : "";
    },
    ir: function(d) {
      var r = this.res;
      if (!r || !r.grupos.length) return;
      this.actual = (this.actual + d + r.grupos.length) % r.grupos.length;
      if (this.actual < 0) this.actual = 0;
      var g = r.grupos[this.actual], p = g.pb != null ? g.pb : g.pa, fila = $('.cmp-fila[data-p="' + p + '"]', this.c);
      if (fila) fila.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
      $$(".cmp-marca.activa", this.c).forEach(function(e) {
        e.classList.remove("activa");
      });
      $$('.cmp-marca[data-g="' + this.actual + '"]', this.c).forEach(function(e) {
        e.classList.add("activa");
      });
      this.navTexto();
    },
    informe: function() {
      var r = this.res, n = Math.max(r.pa, r.pb), hojas = [], W = 841.89, H = 595.28, marg = 30, cw = (W - 3 * marg) / 2, ch = H - 2 * marg - 20;
      return Promise.all([ 0, 1 ].map(function(q) {
        var a = q ? r.b : r.a, np = q ? r.pb : r.pa, l = [];
        for (var k = 0; k < np; k++) l.push(FMMotor.medidas(a, k));
        return Promise.all(l);
      })).then(function(meds) {
        for (var k = 0; k < n; k++) {
          var hj = {
            ancho: W,
            alto: H,
            piezas: [],
            lineas: [ [ W / 2, marg, W / 2, H - marg ] ],
            rects: [],
            textos: []
          };
          [ 0, 1 ].forEach(function(q) {
            var m = meds[q][k];
            if (!m) return;
            var gi = ((q ? r.girosB : r.girosA) || {})[k] || 0, an = ((q ? r.angsB : r.angsA) || {})[k] || 0, vuelta = gi % 180 !== 0;
            var e = encajar(vuelta ? m.h : m.w, vuelta ? m.w : m.h, cw, ch), x0 = marg + q * (cw + marg) + (cw - e.w) / 2, y0 = marg + (ch - e.h) / 2;
            if (!gi && !an) hj.piezas.push({
              f: q,
              p: k,
              src: [ 0, 0, 1, 1 ],
              dst: [ x0, y0, e.w, e.h ]
            }); else {
              var cx = x0 + e.w / 2, cy = y0 + e.h / 2, dw = vuelta ? e.h : e.w, dh = vuelta ? e.w : e.h;
              hj.piezas.push({
                f: q,
                p: k,
                src: [ 0, 0, 1, 1 ],
                dst: [ cx - dw / 2, cy - dh / 2, dw, dh ],
                ang: an - gi
              });
            }
            hj.textos.push([ marg + q * (cw + marg), H - marg - 8, (q ? r.b : r.a).file.name + " · página " + (k + 1), 9 ]);
            (q ? r.marcasB : r.marcasA).filter(function(mm) {
              return mm.w.p === k;
            }).forEach(function(mm) {
              hj.rects.push([ x0 + mm.w.x * e.w, y0 + e.h - (mm.w.y + mm.w.h) * e.h, mm.w.w * e.w, mm.w.h * e.h, COLOR_DIF[mm.tipo] ]);
            });
          });
          hojas.push(hj);
        }
        return {
          fuentes: [ r.a, r.b ],
          salidas: [ {
            nombre: base(r.a.file.name) + "-comparado.pdf",
            hojas: hojas
          } ]
        };
      });
    }
  };
  function comoPdfComparable(a) {
    if (a.tipo === "pdf") return Promise.resolve(a);
    return FMMotor.ejecutar([ a ], [ {
      nombre: "v.pdf",
      items: [ {
        f: 0,
        p: 0,
        giro: 0
      } ]
    } ], {}).then(function(rr) {
      return {
        file: new File([ rr[0].bytes ], a.file.name, {
          type: "application/pdf"
        }),
        tipo: "pdf",
        id: a.id
      };
    });
  }
  function palabrasConOcr(x, idioma, avance) {
    return FMMotor.palabras(x).then(function(o) {
      var con = {};
      o.palabras.forEach(function(w) {
        con[w.p] = true;
      });
      var faltan = [];
      for (var k = 0; k < o.paginas; k++) if (!con[k]) faltan.push(k);
      var cadena = Promise.resolve();
      faltan.forEach(function(k) {
        cadena = cadena.then(function() {
          var aviso = function(tx) {
            if (tx && avance) avance(0, 0, tx);
          };
          aviso("Reconociendo el texto de " + x.file.name + "… Página " + (k + 1) + " de " + o.paginas + ".");
          return aImagenLectura(x, k).then(function(im) {
            return im.blob.arrayBuffer().then(function(ab) {
              var q0 = null;
              return pararParaOcr(x, k, im.blob, ab, avance).then(function(q) {
                q0 = q;
                ab = q.ab;
                o.giros = o.giros || {};
                o.angs = o.angs || {};
                if (q.giro) o.giros[k] = q.giro;
                if (q.ang) o.angs[k] = q.ang;
                return {
                  width: q.W,
                  height: q.H
                };
              }).then(function(bm) {
                var W = bm.width, H = bm.height, pasos = Promise.resolve();
                if (!idioma) pasos = FMMotor.ocrIdiomaAuto(new Uint8Array(ab), W, H, aviso).then(function(l) {
                  idioma = l;
                }, function(e) {
                  if (e && e.codigo === "idioma-desconocido") idioma = "eng"; else throw e;
                });
                return pasos.then(function() {
                  return FMMotor.ocrIniciar(idioma, aviso);
                }).then(function() {
                  return FMMotor.ocrReconocer(new Uint8Array(ab), W, H);
                }).then(function(r) {
                  r.palabras.forEach(function(w) {
                    o.palabras.push({
                      t: w.t,
                      f: "",
                      p: k,
                      x: w.x,
                      y: w.y,
                      w: w.w,
                      h: w.h
                    });
                  });
                });
              });
            });
          }, function() {});
        });
      });
      return cadena.then(function() {
        o.palabras.sort(function(a, b) {
          return a.p - b.p;
        });
        o.idioma = idioma;
        return o;
      });
    });
  }
  function textoParaIA(datos, op) {
    var R = datos.renglones.map(function(r) {
      return {
        p: r.p,
        y: r.y,
        alto: r.alto || 842,
        tam: r.tam,
        texto: (r.texto || "").replace(/\s+/g, " ").trim(),
        tabla: r.tabla
      };
    }).filter(function(r) {
      return r.texto || r.tabla;
    });
    var tams0 = R.map(function(r) {
      return r.tam;
    }).sort(function(a, b) {
      return a - b;
    }), cuerpo0 = tams0[Math.floor(tams0.length / 2)] || 10;
    if (op.quitarRepetidos && datos.paginas > 2) {
      var norm = function(t) {
        return t.replace(/\d+/g, "#").toLowerCase();
      }, cuenta = {}, bordes = {};
      for (var p = 0; p < datos.paginas; p++) {
        var de = R.filter(function(r) {
          return r.p === p;
        }).sort(function(a, b) {
          return b.y - a.y;
        });
        de.slice(0, 2).concat(de.slice(-2)).forEach(function(r) {
          if (r.tabla) return;
          if (r.tam > cuerpo0 * 1.05 || r.y < r.alto * .9 && r.y > r.alto * .1) return;
          var k = norm(r.texto);
          bordes[k] = 1;
          cuenta[k] = (cuenta[k] || 0) + 1;
        });
      }
      var fuera = {};
      Object.keys(cuenta).forEach(function(k) {
        if (cuenta[k] >= Math.max(3, datos.paginas * .5)) fuera[k] = 1;
      });
      R = R.filter(function(r) {
        return r.tabla || r.tam > cuerpo0 * 1.05 || !fuera[norm(r.texto)] && !/^(página\s*)?#(\s*(de|\/)\s*#)?$/i.test(norm(r.texto));
      });
    }
    var tams = R.map(function(r) {
      return r.tam;
    }).sort(function(a, b) {
      return a - b;
    }), cuerpo = tams[Math.floor(tams.length / 2)] || 10;
    var niveles = R.map(function(r) {
      return r.tam;
    }).filter(function(v, i, a) {
      return v >= cuerpo * 1.25 && a.indexOf(v) === i;
    }).sort(function(a, b) {
      return b - a;
    }).slice(0, 3);
    var out = [], parrafo = [], ultP = null;
    var cerrar = function() {
      if (parrafo.length) {
        out.push(parrafo.join(" "));
        parrafo = [];
      }
    };
    R.forEach(function(r) {
      if (op.saltos && ultP !== null && r.p !== ultP) cerrar();
      ultP = r.p;
      if (r.tabla) {
        cerrar();
        out.push(tablaParaIA(r.tabla, op.formato));
        return;
      }
      var nv = niveles.indexOf(r.tam);
      if (op.formato && nv >= 0 && r.texto.length < 120) {
        cerrar();
        out.push(new Array(nv + 2).join("#") + " " + r.texto);
        return;
      }
      var lista = /^([•●▪◦\-–*]|\d+[.)])\s+/.exec(r.texto);
      if (lista) {
        cerrar();
        out.push(op.formato ? /^\d/.test(lista[1]) ? r.texto : "- " + r.texto.slice(lista[0].length) : r.texto);
        return;
      }
      if (/[A-Za-zÀ-ÿ][-‐]$/.test(r.texto)) {
        parrafo.push(r.texto.slice(0, -1) + "\0");
        return;
      }
      parrafo.push(r.texto);
      if (/[.:!?]$/.test(r.texto) && r.texto.length < 60) cerrar();
    });
    cerrar();
    return out.join("\n\n").replace(/\u0000 (?=[a-záéíóúñü])/g, "").replace(/\u0000/g, "-") + "\n";
  }
  function mdAHtml(t) {
    var out = [], ls = t.split("\n"), i = 0, celdas = function(l) {
      return l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split(/(?<!\\)\|/).map(function(c) {
        return esc(c.replace(/\\\|/g, "|").trim());
      });
    };
    while (i < ls.length) {
      var l = ls[i];
      if (!l.trim()) {
        i++;
        continue;
      }
      if (/^\s*\|/.test(l)) {
        var filas = [];
        while (i < ls.length && /^\s*\|/.test(ls[i])) {
          if (!/^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(ls[i])) filas.push(celdas(ls[i]));
          i++;
        }
        out.push("<table>" + filas.map(function(f, k) {
          var tg = k ? "td" : "th";
          return "<tr>" + f.map(function(c) {
            return "<" + tg + (k && /^[-+]?[$€£]?\s?[\d.,]+%?$/.test(c) ? ' class="ia-num"' : "") + ">" + c + "</" + tg + ">";
          }).join("") + "</tr>";
        }).join("") + "</table>");
        continue;
      }
      var h = /^(#{1,6})\s+(.*)$/.exec(l);
      if (h) {
        var n = Math.min(6, h[1].length + 2);
        out.push("<h" + n + ">" + esc(h[2]) + "</h" + n + ">");
        i++;
        continue;
      }
      if (/^(- |\d+[.)] )/.test(l)) {
        var items = [];
        while (i < ls.length && /^(- |\d+[.)] )/.test(ls[i])) {
          items.push("<li>" + esc(ls[i].replace(/^- /, "")) + "</li>");
          i++;
        }
        out.push("<ul>" + items.join("") + "</ul>");
        continue;
      }
      var par = [];
      while (i < ls.length && ls[i].trim() && !/^\s*\||^#{1,6}\s|^(- |\d+[.)] )/.test(ls[i])) {
        par.push(esc(ls[i]));
        i++;
      }
      out.push("<p>" + par.join("<br>") + "</p>");
    }
    return out.join("");
  }
  function tablaParaIA(filas, md) {
    if (!md) return filas.map(function(f) {
      return f.join("\t");
    }).join("\n");
    var celda = function(v) {
      return (v || "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
    };
    var lin = function(f) {
      return "| " + f.map(celda).join(" | ") + " |";
    };
    return [ lin(filas[0]), "| " + filas[0].map(function() {
      return "---";
    }).join(" | ") + " |" ].concat(filas.slice(1).map(lin)).join("\n");
  }
  function datosIA(a, ocr, tablas, avance, cancelado) {
    return FMMotor.contarPaginas(a).then(function(n) {
      var out = [], cadena = Promise.resolve();
      for (var p = 0; p < n; p++) (function(p) {
        cadena = cadena.then(function() {
          if (cancelado && cancelado()) throw {
            codigo: "cancelado"
          };
          if (avance) avance(p, n, "Leyendo el PDF… Página " + (p + 1) + " de " + n + ".");
          return FMMotor.estructura(a, p).then(function(pg) {
            var letras = pg.renglones.reduce(function(s, r) {
              return s + r.texto.length;
            }, 0);
            var escaneada = letras < 20 && pg.imagenes.some(function(im) {
              return im.w * im.h > pg.ancho * pg.alto * .5;
            });
            if (!escaneada || !ocr) return pg;
            return aImagenLectura(a, p).then(function(r) {
              return r.blob.arrayBuffer().then(function(ab) {
                return pararParaOcr(a, p, r.blob, ab, avance).then(function(q) {
                  ab = q.ab;
                  if (q.giro % 180) {
                    var t0 = pg.ancho;
                    pg.ancho = pg.alto;
                    pg.alto = t0;
                  }
                  return {
                    width: q.W,
                    height: q.H
                  };
                }).then(function(bm) {
                  var W = bm.width, H = bm.height, este = ocr.idioma, pre = este ? Promise.resolve() : FMMotor.ocrIdiomaAuto(new Uint8Array(ab), W, H, function(tx) {
                    if (tx && avance) avance(0, 0, tx);
                  }).then(function(l) {
                    ocr.idioma = este = l;
                  }, function(e) {
                    if (e && e.codigo === "idioma-desconocido") este = "eng"; else throw e;
                  });
                  return pre.then(function() {
                    return FMMotor.ocrIniciar(este, function(tx) {
                      if (tx && avance) avance(0, 0, tx);
                    });
                  }).then(function() {
                    if (avance) avance(p, n, "Reconociendo el texto… Página " + (p + 1) + " de " + n + ".");
                    return FMMotor.ocrReconocer(new Uint8Array(ab), W, H);
                  }).then(function(o) {
                    var porR = {}, orden = [];
                    o.palabras.forEach(function(w) {
                      if (!porR[w.renglon]) {
                        porR[w.renglon] = [];
                        orden.push(w.renglon);
                      }
                      porR[w.renglon].push(w);
                    });
                    pg.renglones = orden.map(function(k) {
                      var ws = porR[k], alto = ws.map(function(w) {
                        return w.h * pg.alto;
                      }).sort(function(x, y) {
                        return x - y;
                      })[Math.floor(ws.length / 2)];
                      var piezas = ws.map(function(w) {
                        return {
                          t: w.t,
                          x: w.x * pg.ancho,
                          w: w.w * pg.ancho,
                          base: (w.y + w.h) * pg.alto,
                          tam: Math.max(6, alto * 1.25),
                          letra: "Arial"
                        };
                      });
                      var rr = {
                        piezas: piezas,
                        tam: piezas[0].tam,
                        base: Math.max.apply(null, piezas.map(function(q) {
                          return q.base;
                        }))
                      };
                      rr.x = piezas[0].x;
                      rr.w = piezas[piezas.length - 1].x + piezas[piezas.length - 1].w - rr.x;
                      rr.y = rr.base - rr.tam;
                      rr.texto = piezas.map(function(q) {
                        return q.t;
                      }).join(" ");
                      return rr;
                    }).sort(function(x, y) {
                      return x.y - y.y;
                    });
                    return pg;
                  }, function() {
                    return pg;
                  });
                });
              });
            });
          }).then(function(pg) {
            var enTabla = {};
            if (tablas) tablasDe(pg).forEach(function(tb) {
              for (var k = tb.desde; k <= tb.hasta; k++) enTabla[k] = tb;
            });
            pg.renglones.forEach(function(r, k) {
              var tb = enTabla[k], y = pg.alto - r.y;
              if (tb) {
                if (tb.desde === k) out.push({
                  p: p,
                  y: y,
                  alto: pg.alto,
                  tam: r.tam,
                  tabla: tb.filas
                });
                return;
              }
              out.push({
                p: p,
                y: y,
                alto: pg.alto,
                tam: r.tam,
                texto: r.texto
              });
            });
          });
        });
      })(p);
      return cadena.then(function() {
        return {
          renglones: out,
          paginas: n
        };
      });
    });
  }
  var prepararIA = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Resultado") return h.grupo("Resultado", [ "Texto con formato (títulos, listas y tablas)", "Texto simple", "PDF más liviano" ]);
      if (/^Encabezados/.test(rotulo)) return h.grupo("Encabezados, pies y números de página repetidos", [ "Quitarlos", "Dejarlos" ]);
      if (rotulo === "Páginas escaneadas") return h.grupo("Páginas escaneadas", [ "Reconocer el texto", "Dejarlas como imagen" ]);
      if (rotulo === "Tablas") return h.grupo("Tablas", [ "Como tablas", "Como texto corrido" ]);
      if (rotulo === "Documentos largos") return h.grupo("Documentos largos", [ "En un solo archivo", "En partes del tamaño que indiques" ]) + '<label class="opc-campo" data-partes hidden>Palabras por parte <input type="number" data-paso min="200" step="100" value="3000" data-ia="palabras"></label>';
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.cache = {};
      cont.innerHTML = '<p class="aj-resumen ia-resumen"></p><pre class="ia-vista"></pre>';
      this.c = cont;
      var actualizar = function() {
        $(".h-opciones [data-partes]").hidden = !/^En partes/.test(FM.opcion("Documentos largos") || "");
        var a = FM.archivos().filter(function(x) {
          return x.tipo === "pdf";
        })[0];
        FM.botonHabilitado(!!a);
        if (!a) {
          $(".ia-vista", cont).textContent = "";
          $(".ia-resumen", cont).textContent = "";
          return;
        }
        if (/^PDF más liviano/.test(FM.opcion("Resultado") || "")) {
          $(".ia-vista", cont).hidden = true;
          $(".ia-resumen", cont).textContent = "";
          return;
        }
        $(".ia-vista", cont).hidden = false;
        var tb = self.op().tablas, ck = a.id + ":vista:" + tb;
        (self.cache[ck] || (self.cache[ck] = datosIA(a, null, tb))).then(function(d) {
          var t = textoParaIA(d, self.op()), palabras = (t.match(/\S+/g) || []).length;
          var varios = FM.archivos().filter(function(x) {
            return x.tipo === "pdf";
          }).length > 1;
          $(".ia-resumen", cont).textContent = (varios ? a.file.name + ": " : "") + T("{0} palabras.", [ tal(palabras.toLocaleString(window.FM_LANG && window.FM_LANG !== "es" ? window.FM_LANG : "es-AR")) ]);
          var v = $(".ia-vista", cont), corto = t.length > 6e3 ? t.slice(0, 6e3) + "…" : t, fmt = self.op().formato;
          v.classList.toggle("ia-formato", fmt);
          if (fmt) v.innerHTML = mdAHtml(corto); else v.textContent = corto;
        });
      };
      FM.alCambiarArchivos(actualizar);
      FM.alCambiarOpcion(actualizar);
      actualizar();
    },
    op: function() {
      return {
        formato: /^Texto con formato/.test(FM.opcion("Resultado") || "Texto con formato"),
        quitarRepetidos: !/^Dejarlos/.test(FM.opcion("Encabezados, pies y números de página repetidos") || ""),
        saltos: false,
        tablas: !/^Como texto corrido/.test(FM.opcion("Tablas") || ""),
        ocr: !/^Dejarlas/.test(FM.opcion("Páginas escaneadas") || "")
      };
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), pdfs = arch.map(function(a, i) {
        return {
          a: a,
          i: i
        };
      }).filter(function(x) {
        return x.a.tipo === "pdf";
      });
      if (/^PDF más liviano/.test(FM.opcion("Resultado") || "")) return FM.procesar(pdfs.map(function(x) {
        return {
          nombre: base(x.a.file.name) + "-para-ia.pdf",
          comprimir: {
            doc: x.i,
            niveles: [ NIVELES.Alto ],
            quitarDatos: true
          }
        };
      }), {
        zip: true,
        nombreZip: pdfs.length + "-documentos-para-ia.zip"
      });
      var ext = this.op().formato ? ".md" : ".txt", partes = /^En partes/.test(FM.opcion("Documentos largos") || ""), porParte = Math.max(200, +$('.h-opciones [data-ia="palabras"]').value || 3e3);
      var o0 = this.op(), estadoOcr = o0.ocr ? {
        idioma: null
      } : null;
      return FM.procesar([], {
        zip: true,
        nombreZip: pdfs.length < 2 ? nombreBase() + "-para-ia.zip" : pdfs.length + "-documentos-para-ia.zip",
        preparar: function(avance, cancelado) {
          var listos = [], cadena = Promise.resolve();
          pdfs.forEach(function(x, k) {
            cadena = cadena.then(function() {
              return datosIA(x.a, estadoOcr, o0.tablas, avance, cancelado);
            }).then(function(d) {
              var t = textoParaIA(d, self.op()), enc = function(s) {
                return (new TextEncoder).encode(s);
              };
              if (!partes) listos.push({
                nombre: base(x.a.file.name) + ext,
                bytes: enc(t)
              }); else {
                var ps = t.split("\n\n"), act = [], n = 0, num = 1;
                var sacar = function() {
                  if (act.length) {
                    listos.push({
                      nombre: base(x.a.file.name) + "-parte-" + num++ + ext,
                      bytes: enc(act.join("\n\n") + "\n")
                    });
                    act = [];
                    n = 0;
                  }
                };
                ps.forEach(function(pp) {
                  var w = (pp.match(/\S+/g) || []).length;
                  if (n + w > porParte && act.length) sacar();
                  act.push(pp);
                  n += w;
                });
                sacar();
              }
              avance(k + 1, pdfs.length);
            });
          });
          return cadena.then(function() {
            return {
              listos: listos
            };
          });
        }
      });
    }
  };
  function sel(nombre, opciones, valor) {
    return '<select data-tr="' + nombre + '">' + opciones.map(function(o) {
      return "<option" + (o === valor ? " selected" : "") + ">" + esc(o) + "</option>";
    }).join("") + "</select>";
  }
  function contiene(b, t) {
    var q = (new TextEncoder).encode(t), n = q.length, i, k;
    for (i = 0; i <= b.length - n; i++) {
      if (b[i] !== q[0]) continue;
      for (k = 1; k < n && b[i + k] === q[k]; k++) ;
      if (k === n) return true;
    }
    return false;
  }
  function aPdfa(bytes, nombre, avance) {
    var f = new File([ bytes ], nombre, {
      type: "application/pdf"
    }), x = {
      file: f,
      tipo: "pdf"
    };
    return FMMotor.ejecutar([ x ], [ {
      nombre: nombre,
      doc: 0,
      pdfaRevisar: true,
      pdfa: {
        titulo: base(nombre)
      }
    } ], {}).then(function(rr) {
      var r = rr[0], malas = r.sinPdfa || [];
      if (!malas.length) return r.bytes;
      var fuentes = [ x ], items = [], ocultas = [], cadena = FMMotor.contarPaginas(x).then(function(n) {
        return FMMotor.palabras(x).then(function(pw) {
          return {
            n: n,
            pw: pw.palabras
          };
        }, function() {
          return {
            n: n,
            pw: []
          };
        });
      });
      return cadena.then(function(o) {
        var c2 = Promise.resolve();
        for (var k = 0; k < o.n; k++) (function(k) {
          c2 = c2.then(function() {
            if (malas.indexOf(k) < 0) {
              items.push({
                f: 0,
                p: k,
                giro: 0
              });
              return;
            }
            if (avance) avance("Preparando PDF/A… Página " + (k + 1) + " de " + o.n + ".");
            return FMMotor.aImagen(x, k, 200, "image/jpeg", .85).then(function(im) {
              fuentes.push({
                file: new File([ im.blob ], "p.jpg", {
                  type: "image/jpeg"
                }),
                tipo: "img",
                ppp: 72 * im.px / im.w
              });
              items.push({
                f: fuentes.length - 1,
                p: 0,
                giro: 0
              });
              var pw = o.pw.filter(function(w) {
                return w.p === k;
              }).map(function(w) {
                return {
                  t: w.t,
                  x: w.x,
                  y: w.y,
                  w: w.w,
                  h: w.h
                };
              });
              if (pw.length) ocultas.push({
                pagina: k,
                palabras: pw
              });
            });
          });
        })(k);
        return c2;
      }).then(function() {
        return FMMotor.ejecutar(fuentes, [ {
          nombre: nombre,
          items: items,
          textoOculto: ocultas,
          pdfa: {
            titulo: base(nombre)
          }
        } ], {}).then(function(rr2) {
          return rr2[0].bytes;
        });
      });
    });
  }
  window.FMPdfa = aPdfa;
  var MM = 72 / 25.4;
  var tramite = {
    montar: function(cont) {
      var self = this;
      this.c = cont;
      cont.innerHTML = '<div class="tr-req"><h3>Requisitos que te piden</h3>' + '<label>Peso máximo por archivo <span class="peso-obj"><input type="number" min="0" step="any" placeholder="sin límite" data-tr="peso">' + sel("unidad", [ "KB", "MB" ], "MB") + "</span></label>" + "<label>Tamaño de hoja " + sel("hoja", [ "Como el original", "A4", "Carta", "Oficio", "Otro" ], "Como el original") + "</label>" + '<label class="tr-medida" hidden>Ancho y alto <span class="peso-obj"><input type="number" min="20" max="2000" step="any" placeholder="ancho" data-tr="ancho"><input type="number" min="20" max="2000" step="any" placeholder="alto" data-tr="alto"> mm</span></label>' + "<label>Formato " + sel("formato", [ "PDF común", "PDF/A" ], "PDF común") + "</label>" + "<label>Contraseña " + sel("clave", [ "Quitarla", "Dejarla" ], "Quitarla") + "</label>" + "<label>Color " + sel("color", [ "Original", "Escala de grises" ], "Original") + "</label>" + "<label>Archivos " + sel("juntos", [ "Un archivo por documento", "Todos juntos en uno" ], "Un archivo por documento") + "</label>" + '<label>Nombre de cada archivo <input type="text" placeholder="el de cada archivo" data-tr="nombre-salida"></label>' + '<div class="tr-guardar"><input type="text" placeholder="Nombre de estos requisitos" data-tr-nombre><button type="button" class="boton-borde" data-tr-guardar>Guardar</button></div><div class="tr-guardados"></div></div>';
      var conClave = {}, mirar = function(a) {
        if (a.tipo !== "pdf" || conClave[a.id] != null) return Promise.resolve();
        conClave[a.id] = false;
        var f = a.file, trozos = [ f.slice(0, 65536), f.slice(Math.max(0, f.size - 262144)) ];
        return Promise.all(trozos.map(function(t) {
          return t.arrayBuffer();
        })).then(function(bs) {
          conClave[a.id] = bs.some(function(x) {
            return contiene(new Uint8Array(x), "/Encrypt");
          });
        }, function() {});
      };
      var b = function() {
        var arch = FM.archivos().filter(function(a) {
          return a.tipo !== "otro";
        });
        if (!arch.length) {
          nada(self, null);
          FM.botonHabilitado(false);
          return;
        }
        return Promise.all(arch.map(mirar)).then(function() {
          var r = self.requisitos(), pide = !!+r.peso || r.hoja !== "Como el original" || r.formato !== "PDF común" || r.color !== "Original" || /^Todos/.test(r.juntos) || !!(r["nombre-salida"] || "").trim();
          var hay = pide || arch.some(function(a) {
            return a.tipo !== "pdf" || r.clave !== "Dejarla" && (conClave[a.id] || a.clave != null);
          });
          var distintas = /^Todos/.test(r.juntos) && r.clave === "Dejarla" && arch.map(function(a) {
            return a.clave;
          }).filter(function(c, i, l) {
            return c != null && l.indexOf(c) === i;
          }).length > 1;
          if (!nada(self, distintas ? "Los archivos tienen contraseñas distintas: no pueden ir juntos con su contraseña." : !hay ? arch.length === 1 ? "Con estos requisitos no hay nada que cambiarle a este archivo." : "Con estos requisitos no hay nada que cambiarles a estos archivos." : null)) FM.botonHabilitado(true);
        });
      };
      FM.alCambiarArchivos(b);
      this.revisarNada = b;
      var ajustar = function() {
        $(".tr-medida", cont).hidden = $('[data-tr="hoja"]', cont).value !== "Otro";
        var pdfa = $('[data-tr="formato"]', cont).value === "PDF/A", cl = $('[data-tr="clave"]', cont);
        if (pdfa) cl.value = "Quitarla";
        $("option:last-child", cl).disabled = pdfa;
      };
      cont.addEventListener("change", ajustar);
      ajustar();
      this.ajustar = ajustar;
      cont.addEventListener("change", b);
      cont.addEventListener("input", b);
      b();
      $("[data-tr-guardar]", cont).addEventListener("click", function() {
        var n = $("[data-tr-nombre]", cont).value.trim();
        if (!n) return;
        var g = self.guardados();
        g[n] = self.requisitos();
        self.guardar(g);
        $("[data-tr-nombre]", cont).value = "";
        self.pintarGuardados();
      });
      cont.addEventListener("click", function(e) {
        var c = e.target.closest("[data-tr-usar]");
        if (c) self.usar(self.guardados()[c.dataset.trUsar]);
        var x = e.target.closest("[data-tr-borrar]");
        if (x) {
          var g = self.guardados();
          delete g[x.dataset.trBorrar];
          self.guardar(g);
          self.pintarGuardados();
        }
      });
      this.pintarGuardados();
    },
    guardados: function() {
      try {
        return JSON.parse(localStorage.getItem("foliomakk-requisitos") || "{}");
      } catch (e) {
        return {};
      }
    },
    guardar: function(g) {
      try {
        localStorage.setItem("foliomakk-requisitos", JSON.stringify(g));
      } catch (e) {}
    },
    pintarGuardados: function() {
      var g = this.guardados(), k = Object.keys(g);
      $(".tr-guardados", this.c).innerHTML = k.map(function(n) {
        return '<span class="tr-chip"><button type="button" data-tr-usar="' + esc(n) + '">' + esc(n) + '</button><button type="button" data-tr-borrar="' + esc(n) + '" aria-label="Borrar ' + esc(n) + '">×</button></span>';
      }).join("");
    },
    requisitos: function() {
      var r = {};
      $$("[data-tr]", this.c).forEach(function(e) {
        r[e.dataset.tr] = e.value;
      });
      return r;
    },
    usar: function(r) {
      var c = this.c;
      Object.keys(r || {}).forEach(function(k) {
        var e = $('[data-tr="' + k + '"]', c);
        if (e) e.value = r[k];
      });
      this.ajustar();
      if (this.revisarNada) this.revisarNada();
    },
    hoja: function(r) {
      if (r.hoja === "Otro") {
        var a = +r.ancho, h = +r.alto;
        return a > 0 && h > 0 ? [ Math.min(a, h) * MM, Math.max(a, h) * MM ] : null;
      }
      return HOJAS[r.hoja] || null;
    },
    procesar: function() {
      var self = this, r = this.requisitos(), arch = FM.archivos().filter(function(a) {
        return a.tipo !== "otro";
      });
      var maximo = +r.peso ? Math.round(+r.peso * (r.unidad === "KB" ? 1024 : 1048576)) : 0, hoja = this.hoja(r), grises = r.color === "Escala de grises", juntos = /^Todos/.test(r.juntos);
      if (juntos && r.clave === "Dejarla" && arch.map(function(a) {
        return a.clave;
      }).filter(function(c, i, l) {
        return c != null && l.indexOf(c) === i;
      }).length > 1) {
        if (this.revisarNada) this.revisarNada();
        var c = this.c, poner = function(k, v) {
          $('[data-tr="' + k + '"]', c).value = v;
          if (self.ajustar) self.ajustar();
          var h = self.revisarNada && self.revisarNada();
          Promise.resolve(h).then(function() {
            var bp = document.getElementById("procesar");
            if (bp && !bp.disabled) bp.click();
          });
        };
        FM.dialogo({
          titulo: "Contraseñas distintas",
          texto: "Los archivos tienen contraseñas distintas y un PDF puede llevar una sola. Para seguir, elegí cómo:",
          botones: [ {
            texto: "Un archivo por documento",
            accion: function() {
              poner("juntos", "Un archivo por documento");
            }
          }, {
            texto: "Todos juntos, sin contraseña",
            accion: function() {
              poner("clave", "Quitarla");
            }
          } ]
        });
        return;
      }
      var pdfa = r.formato === "PDF/A", quitar = r.clave !== "Dejarla", nombreSal = (r["nombre-salida"] || "").trim().replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-");
      var todos = FM.archivos();
      var nombreZip = nombreSal ? nombreSal + ".zip" : arch.length + "-pdf.zip";
      var p = FM.procesar([], {
        zip: true,
        nombreZip: nombreZip,
        preparar: function(avance, cancelado) {
          var informe = [], listos = [];
          var paginas = [], cadena = Promise.resolve();
          arch.forEach(function(a) {
            cadena = cadena.then(function() {
              return a.tipo === "pdf" ? FMMotor.contarPaginas(a) : 1;
            }).then(function(n) {
              var l = [];
              for (var k = 0; k < n; k++) l.push(FMMotor.medidas(a, k).then(function(m) {
                return m;
              }, function() {
                return {
                  w: 595,
                  h: 842
                };
              }));
              return Promise.all(l).then(function(ms) {
                ms.forEach(function(m, k) {
                  paginas.push({
                    a: a,
                    f: todos.indexOf(a),
                    p: k,
                    m: m
                  });
                });
              });
            });
          });
          var nombreDe = function(a, k, n) {
            return nombreSal ? (n > 1 ? nombreSal + "-" + (k + 1) : nombreSal) + ".pdf" : a ? base(a.file.name) + ".pdf" : arch.length > 1 ? arch.length + "-archivos.pdf" : nombreBase() + ".pdf";
          };
          return cadena.then(function() {
            var grupos = juntos ? [ {
              nombre: nombreDe(null, 0, 1),
              pags: paginas
            } ] : arch.map(function(a, k) {
              return {
                nombre: nombreDe(a, k, arch.length),
                pags: paginas.filter(function(x) {
                  return x.a === a;
                })
              };
            });
            var salidas = grupos.map(function(g) {
              var hojas = g.pags.map(function(x) {
                if (!hoja) return {
                  ancho: x.m.w,
                  alto: x.m.h,
                  lineas: [],
                  piezas: [ {
                    f: x.f,
                    p: x.p,
                    src: [ 0, 0, 1, 1 ],
                    dst: [ 0, 0, x.m.w, x.m.h ]
                  } ]
                };
                var W = x.m.w > x.m.h ? hoja[1] : hoja[0], H = x.m.w > x.m.h ? hoja[0] : hoja[1], e = encajar(x.m.w, x.m.h, W, H);
                return {
                  ancho: W,
                  alto: H,
                  lineas: [],
                  piezas: [ {
                    f: x.f,
                    p: x.p,
                    src: [ 0, 0, 1, 1 ],
                    dst: [ (W - e.w) / 2, (H - e.h) / 2, e.w, e.h ]
                  } ]
                };
              });
              var simple = !hoja && g.pags.every(function(x) {
                return x.a.tipo === "pdf";
              });
              return simple ? {
                nombre: g.nombre,
                grises: grises,
                items: g.pags.map(function(x) {
                  return {
                    f: x.f,
                    p: x.p,
                    giro: 0
                  };
                })
              } : {
                nombre: g.nombre,
                grises: grises,
                hojas: hojas
              };
            });
            var t = paginas.length || 1;
            return FMMotor.ejecutar(todos, salidas, {
              alAvanzar: function(h) {
                avance(Math.min(h, t), t);
              }
            });
          }).then(function(res) {
            var cad = Promise.resolve();
            res.forEach(function(r0, k) {
              var claves = arch.map(function(a) {
                return a.clave;
              }).filter(function(c, i, l) {
                return c != null && l.indexOf(c) === i;
              });
              var fuente = juntos ? claves.length === 1 ? {
                clave: claves[0]
              } : null : arch[k];
              cad = cad.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                if (!pdfa) return r0;
                return aPdfa(r0.bytes, r0.nombre, function(tx) {
                  avance(0, 0, tx);
                }).then(function(b) {
                  return {
                    nombre: r0.nombre,
                    bytes: b
                  };
                });
              }).then(function(fin) {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                if (!maximo || fin.bytes.byteLength <= maximo) return fin;
                var f = new File([ fin.bytes ], fin.nombre, {
                  type: "application/pdf"
                });
                return FMMotor.ejecutar([ {
                  file: f,
                  tipo: "pdf"
                } ], [ {
                  nombre: fin.nombre,
                  comprimir: {
                    doc: 0,
                    objetivo: maximo,
                    siempre: true,
                    niveles: [ NIVELES.Bajo, NIVELES.Medio, NIVELES.Alto, {
                      lado: 1e3,
                      calidad: .4
                    }, {
                      lado: 700,
                      calidad: .3
                    } ]
                  }
                } ], {}).then(function(rr) {
                  return rr[0].bytes && rr[0].bytes.byteLength ? {
                    nombre: fin.nombre,
                    bytes: rr[0].bytes
                  } : fin;
                });
              }).then(function(fin) {
                if (quitar || pdfa || !fuente || fuente.clave == null) return fin;
                var f2 = new File([ fin.bytes ], fin.nombre, {
                  type: "application/pdf"
                }), todo = {
                  printing: "highResolution",
                  modifying: true,
                  copying: true,
                  annotating: true,
                  fillingForms: true,
                  contentAccessibility: true,
                  documentAssembly: true
                };
                return FMMotor.ejecutar([ {
                  file: f2,
                  tipo: "pdf"
                } ], [ {
                  nombre: fin.nombre,
                  doc: 0,
                  cifrar: {
                    usuario: fuente.clave,
                    dueno: fuente.clave,
                    permissions: todo
                  }
                } ], {}).then(function(rr) {
                  return rr[0];
                });
              }).then(function(fin) {
                var motivos = [], b = fin.bytes;
                if (maximo && b.byteLength > maximo) motivos.push("pesa " + pesoTxt(b.byteLength) + " y el máximo es " + pesoTxt(maximo));
                if (quitar && contiene(b, "/Encrypt")) motivos.push("tiene contraseña");
                if (pdfa && !contiene(b, "pdfaid:part")) motivos.push("no es PDF/A");
                var revisarHoja = !hoja ? Promise.resolve() : function() {
                  var fx = {
                    file: new File([ b ], fin.nombre, {
                      type: "application/pdf"
                    }),
                    tipo: "pdf"
                  };
                  return FMMotor.contarPaginas(fx).then(function(n) {
                    var l = [];
                    for (var q = 0; q < n; q++) l.push(FMMotor.medidas(fx, q));
                    return Promise.all(l);
                  }).then(function(ms) {
                    var mmTxt = function(v) {
                      return Math.round(v / MM);
                    };
                    var mal = ms.map(function(m, q) {
                      return {
                        q: q,
                        m: m
                      };
                    }).filter(function(o) {
                      var w = Math.min(o.m.w, o.m.h), h = Math.max(o.m.w, o.m.h);
                      return Math.abs(w - hoja[0]) > 2 || Math.abs(h - hoja[1]) > 2;
                    });
                    if (mal.length) motivos.push((mal.length === 1 ? "la página " + (mal[0].q + 1) + " mide " : mal.length + " páginas no miden lo pedido; la " + (mal[0].q + 1) + " mide ") + mmTxt(Math.min(mal[0].m.w, mal[0].m.h)) + " × " + mmTxt(Math.max(mal[0].m.w, mal[0].m.h)) + " mm y se pidió " + mmTxt(hoja[0]) + " × " + mmTxt(hoja[1]) + " mm");
                  }, function() {});
                }();
                var porPeso = maximo && b.byteLength > maximo;
                var paginas = !porPeso ? Promise.resolve(0) : FMMotor.contarPaginas({
                  file: new File([ b ], fin.nombre, {
                    type: "application/pdf"
                  }),
                  tipo: "pdf"
                }).catch(function() {
                  return 1;
                });
                return Promise.all([ revisarHoja, paginas ]).then(function(v) {
                  var partible = porPeso && v[1] > 1;
                  informe.push({
                    nombre: fin.nombre,
                    cumple: !motivos.length,
                    motivos: motivos,
                    bytes: partible ? b : null,
                    partible: partible,
                    unaPagina: porPeso && !partible
                  });
                  listos.push({
                    nombre: fin.nombre,
                    bytes: b
                  });
                });
              });
            });
            return cad;
          }).then(function() {
            return {
              listos: listos,
              detalle: detalleTramite(informe, maximo)
            };
          });
        }
      });
      return p;
    }
  };
  function detalleTramite(items, maximo) {
    var d = {
      items: items,
      partido: null,
      partiendo: false
    };
    var plural = function(n, uno, varios) {
      return (n === 1 ? uno : varios) + " (" + n + ")";
    };
    var motivos = function(x) {
      return x.motivos.map(function(m) {
        return "<span>" + esc(m) + "</span>";
      }).join("<span>, </span>") + "<span>.</span>";
    };
    d.html = function(nombreRes) {
      var no = items.filter(function(x) {
        return !x.cumple;
      }), si = items.filter(function(x) {
        return x.cumple;
      });
      var partidos = d.partido ? no.filter(function(x) {
        return x.partible;
      }) : [], quedan = d.partido ? no.filter(function(x) {
        return !x.partible;
      }) : no;
      var hay = !d.partido && no.some(function(x) {
        return x.partible;
      }), h = "";
      if (quedan.length) {
        h += '<div class="rd-tarjeta rd-no"><p class="rd-titulo"><span>' + plural(quedan.length, "No cumple con los requisitos", "No cumplen con los requisitos") + "</span>" + (hay ? '<button type="button" class="boton-borde" data-d="partir"' + (d.partiendo ? " disabled" : "") + ">Partir en partes que entren</button>" : "") + "</p>" + quedan.map(function(x) {
          return '<div class="rd-linea"><b data-no-traducir title="' + esc(x.nombre) + '">' + esc(x.nombre) + "</b><span>" + motivos(x) + (x.unaPagina ? " <span>Tiene una sola página y no se puede partir.</span> <span>Queda como está en <span data-no-traducir>" + esc(nombreRes) + "</span>.</span>" : "") + "</span></div>";
        }).join("") + "</div>";
      }
      if (partidos.length) h += '<div class="rd-tarjeta"><p class="rd-titulo"><span>' + plural(partidos.length, "Partido en partes que entran", "Partidos en partes que entran") + '</span></p><p class="rd-nota">Las partes están en <span data-no-traducir>' + esc(d.partido) + '</span>.</p><ul class="rd-lista" data-no-traducir>' + partidos.map(function(x) {
        return "<li>" + esc(x.nombre) + "</li>";
      }).join("") + "</ul></div>";
      if (si.length) h += '<div class="rd-tarjeta"><p class="rd-titulo"><span>' + plural(si.length, "Cumple con los requisitos", "Cumplen con los requisitos") + '</span></p><ul class="rd-lista" data-no-traducir>' + si.map(function(x) {
        return '<li title="' + esc(x.nombre) + '">' + esc(x.nombre) + "</li>";
      }).join("") + "</ul></div>";
      return h;
    };
    d.alClic = function(e, repintar) {
      var b = e.target.closest('[data-d="partir"]');
      if (!b || d.partiendo || d.partido) return;
      var nombreRes = FM_ES_nombre(b), todas = [], partibles = items.filter(function(x) {
        return x.partible && x.bytes;
      });
      d.partiendo = true;
      b.disabled = true;
      var cad = Promise.resolve();
      partibles.forEach(function(x) {
        cad = cad.then(function() {
          var f = {
            file: new File([ x.bytes ], x.nombre, {
              type: "application/pdf"
            }),
            tipo: "pdf"
          };
          return FMMotor.contarPaginas(f).then(function(n) {
            var its = [];
            for (var k = 0; k < n; k++) its.push({
              f: 0,
              p: k,
              giro: 0
            });
            return FMMotor.ejecutar([ f ], [ {
              nombre: base(x.nombre) + "-parte-",
              porPeso: maximo,
              items: its
            } ], {});
          }).then(function(res) {
            res.forEach(function(r) {
              if (r.bytes && r.bytes.byteLength) todas.push({
                nombre: r.nombre,
                bytes: r.bytes
              });
            });
          });
        });
      });
      cad.then(function() {
        var zipNombre = (window.FM_NOMBRE || String)(base(nombreRes) + "-partes.zip"), m = {};
        todas.forEach(function(t) {
          m[(window.FM_NOMBRE || String)(t.nombre)] = [ t.bytes, {
            level: 0
          } ];
        });
        var partes = todas.map(function(t) {
          var pasa = t.bytes.byteLength > maximo;
          return {
            nombre: t.nombre,
            cumple: !pasa,
            motivos: pasa ? [ "pesa " + pesoTxt(t.bytes.byteLength) + " y el máximo es " + pesoTxt(maximo) ] : [],
            partible: false,
            unaPagina: pasa
          };
        });
        partibles.forEach(function(x) {
          x.bytes = null;
        });
        d.partido = zipNombre;
        d.partiendo = false;
        FM.entregar([ new File([ fflate.zipSync(m) ], zipNombre, {
          type: "application/zip"
        }) ], zipNombre, detalleTramite(partes, maximo));
        d.partido = FM.ultimoNombre ? FM.ultimoNombre() : zipNombre;
        repintar();
      }, function() {
        d.partiendo = false;
        b.disabled = false;
        FM.aviso("No se pudo partir " + nombreRes + ".");
      });
    };
    return d;
  }
  function FM_ES_nombre(b) {
    var li = b.closest(".res-fila"), n = li && li.querySelector(".nombre");
    return n ? n.getAttribute("title") || n.textContent : "resultado";
  }
  var DETECTORES = {
    Correos: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    "Teléfonos": /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]\d{4}\b|\+\d{1,3}(?:[\s.-]?\(?\d{1,4}\)?){2,5}/g,
    Tarjetas: /\b(?:\d[ -]?){13,19}\b/g,
    "Cuentas bancarias": /\b(?:[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?|\d{22})\b/g,
    "Números de documento": /\b(?:\d{2}-\d{8}-\d|\d{1,2}\.\d{3}\.\d{3}|\d{7,8}|[A-Z]\d{7}[A-Z]?|\d{3}-\d{2}-\d{4})\b/g
  };
  function grupoTc(m) {
    return m.grupo || m.tipo + ": " + m.texto;
  }
  function luhn(t) {
    var d = t.replace(/\D/g, ""), s = 0;
    for (var i = 0; i < d.length; i++) {
      var n = +d[d.length - 1 - i];
      if (i % 2) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      s += n;
    }
    return d.length >= 13 && s % 10 === 0;
  }
  function sinAcentos(t) {
    return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  var tachar = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Qué detectar") return h.varias("Qué detectar", Object.keys(DETECTORES), true);
      if (rotulo === "Al buscar") return h.grupo("Al buscar", [ "Encontrar el número aunque esté escrito con espacios, guiones o puntos", "Solo escrito exactamente igual" ]);
      if (rotulo === "Mayúsculas y acentos") return h.grupo("Mayúsculas y acentos", [ "No distinguir", "Distinguir" ]);
      if (rotulo === "Color del tachado") return h.grupo("Color del tachado", [ "Negro", "Blanco", "Otro a elección" ]) + '<label class="opc-campo" data-tc-otro hidden>Color <input type="color" value="#7a1f1f" data-tc="color"></label>';
      if (rotulo === "Texto sobre el tachado") return h.grupo("Texto sobre el tachado", [ "Ninguno", "“Tachado”", "El que escribas" ]) + '<label class="opc-campo" data-tc-texto hidden>Texto <input type="text" value="Confidencial" data-tc="texto"></label>';
      if (/^Lo que marques a mano/.test(rotulo)) return h.grupo("Lo que marques a mano", [ "Solo en esa página", "En todas las páginas, en el mismo lugar" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.c = cont;
      this.marcas = [];
      this.descartadas = {};
      this.actual = 0;
      this.palabrasDe = {};
      this.buscadas = [];
      this.manuales = [];
      this.hallazgos = [];
      this.hallBusqueda = [];
      this.descAuto = {};
      this.elegidos = {};
      cont.innerHTML = '<div class="tarjeta-herr tc-tarjeta"><div class="tc-buscar"><input type="text" placeholder="Palabra, número o frase" data-tc="buscar"><button type="button" class="boton-borde" data-tc-buscar>Buscar</button></div>' + '<div class="tc-hallazgos" hidden><p class="tc-hall-txt"></p><ul class="tc-hall-lista"></ul><div class="tc-hall-botones"><button type="button" class="boton-borde" data-tc-todas>Tachar todos</button><button type="button" class="boton-borde" data-tc-elegidas>Tachar los elegidos</button><button type="button" class="quitar" data-tc-descartar>Descartar</button></div></div></div>' + '<p class="aj-resumen tc-resumen"></p><ul class="tc-lista"></ul>' + '<div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="firma-lienzo tc-hoja"></div></div><div class="firma-paginas"></div>';
      this.v = new VistaPaginas($(".firma-paginas", cont), {
        seleccion: false,
        decorar: function(it) {
          return self.decoDe(it);
        },
        alCambiar: function() {}
      });
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (d) self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      $("[data-tc-buscar]", cont).addEventListener("click", function() {
        self.buscar($('[data-tc="buscar"]', cont).value);
      });
      $('[data-tc="buscar"]', cont).addEventListener("keydown", function(e) {
        if (e.key === "Enter") self.buscar(this.value);
      });
      cont.addEventListener("click", function(e) {
        var q = e.target.closest("[data-tc-quitar]");
        if (q) {
          self.descartadas[q.dataset.tcQuitar] = !self.descartadas[q.dataset.tcQuitar];
          self.refrescar();
        }
        var m = e.target.closest(".tc-marca");
        if (m && !self.dibujando) {
          if (m.dataset.h) {
            self.elegidos[m.dataset.h] = !self.elegidos[m.dataset.h];
            self.pintarHallazgos();
          } else {
            self.descartadas[m.dataset.k] = !self.descartadas[m.dataset.k];
            self.refrescar();
          }
        }
        var xh = e.target.closest("[data-tc-xh]");
        if (xh) {
          var g = self.gruposHall[+xh.dataset.tcXh], de = function(h) {
            return grupoTc(h) === g;
          };
          self.hallazgos.filter(de).forEach(function(h) {
            self.descAuto[self.clave(h)] = 1;
            delete self.elegidos[self.clave(h)];
          });
          self.hallBusqueda = self.hallBusqueda.filter(function(h) {
            return !de(h);
          });
          self.detectar();
          return;
        }
        var xt = e.target.closest("[data-tc-xt]");
        if (xt) {
          var g2 = self.gruposTach[+xt.dataset.tcXt];
          self.activas().filter(function(m) {
            return grupoTc(m) === g2;
          }).forEach(function(m) {
            self.descartadas[self.clave(m)] = true;
          });
          self.refrescar();
          return;
        }
        if (e.target.closest("[data-tc-todas]")) self.tacharHallazgos(self.hallazgos);
        if (e.target.closest("[data-tc-elegidas]")) self.tacharHallazgos(self.hallazgos.filter(function(h) {
          return self.elegidos[self.clave(h)];
        }));
        if (e.target.closest("[data-tc-descartar]")) {
          self.hallazgos.forEach(function(h) {
            self.descAuto[self.clave(h)] = 1;
          });
          self.hallBusqueda = [];
          self.elegidos = {};
          self.detectar();
        }
      });
      var recargar = function() {
        var pdfs = FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        });
        self.v.cargar(pdfs).then(function() {
          return Promise.all(pdfs.map(function(a) {
            return self.palabrasDe[a.id] ? null : FMMotor.palabras(a).then(function(p) {
              self.palabrasDe[a.id] = p.palabras;
            }, function() {
              self.palabrasDe[a.id] = [];
            });
          }));
        }).then(function() {
          return self.reconocerEscaneos(pdfs);
        }).then(function() {
          self.detectar();
          self.ir(0);
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      FM.alCambiarOpcion(function() {
        $(".h-opciones [data-tc-otro]").hidden = !/^Otro/.test(FM.opcion("Color del tachado") || "");
        $(".h-opciones [data-tc-texto]").hidden = !/^El que/.test(FM.opcion("Texto sobre el tachado") || "");
        self.detectar();
      });
      this.dibujo();
    },
    clave: function(m) {
      return m.aid + ":" + m.p + ":" + m.x.toFixed(4) + ":" + m.y.toFixed(4);
    },
    reconocerEscaneos: function(pdfs) {
      var self = this;
      this.ocrHecho = this.ocrHecho || {};
      var tareas = [];
      pdfs.forEach(function(a) {
        var n = {};
        (self.palabrasDe[a.id] || []).forEach(function(w) {
          n[w.p] = (n[w.p] || 0) + 1;
        });
        self.v.items.filter(function(it) {
          return it.aid === a.id;
        }).forEach(function(it) {
          var k = a.id + ":" + it.p;
          if (!self.ocrHecho[k] && (n[it.p] || 0) < 3) tareas.push({
            a: a,
            p: it.p,
            k: k
          });
        });
      });
      if (!tareas.length) return Promise.resolve();
      return Promise.all(tareas.map(function(t) {
        return FMMotor.enBlanco(t.a, t.p).then(function(b) {
          t.blanco = b;
        }, function() {});
      })).then(function() {
        tareas = tareas.filter(function(t) {
          if (t.blanco) {
            self.ocrHecho[t.k] = 1;
            return false;
          }
          return true;
        });
        if (!tareas.length) return;
        var capa = FM.capaEspera(), cancelo = false, cerrada = false, idioma = null, cadena = Promise.resolve();
        var cerrar = function() {
          if (!cerrada) {
            cerrada = true;
            capa.cerrar();
          }
        };
        capa.alCancelar(function() {
          cancelo = true;
          FMMotor.cortar();
          cerrar();
        });
        var paso = function(i) {
          capa.texto("Reconociendo el texto… Página " + i + " de " + tareas.length + ".");
        };
        var aviso = function(tx) {
          if (tx && !cancelo) capa.texto(tx);
        };
        paso(1);
        tareas.forEach(function(t, i) {
          cadena = cadena.then(function() {
            if (cancelo) return;
            return aImagenLectura(t.a, t.p).then(function(r) {
              return createImageBitmap(r.blob).then(function(bm) {
                var w = bm.width, h = bm.height;
                bm.close();
                return r.blob.arrayBuffer().then(function(ab) {
                  return {
                    ab: ab,
                    w: w,
                    h: h
                  };
                });
              });
            }).then(function(o) {
              var pasos = Promise.resolve();
              if (!idioma) pasos = FMMotor.ocrIdiomaAuto(new Uint8Array(o.ab), o.w, o.h, aviso).then(function(l) {
                idioma = l;
              }, function(e) {
                if (e && e.codigo === "idioma-desconocido") idioma = "eng"; else throw e;
              });
              return pasos.then(function() {
                if (!/(^|\+)eng(\+|$)/.test(idioma)) idioma += "+eng";
                return FMMotor.ocrIniciar(idioma, aviso);
              }).then(function() {
                if (!cancelo) paso(i + 1);
                return FMMotor.ocrReconocer(new Uint8Array(o.ab), o.w, o.h);
              }).then(function(r) {
                var l = (self.palabrasDe[t.a.id] || []).filter(function(w) {
                  return w.p !== t.p;
                });
                r.palabras.forEach(function(w) {
                  l.push({
                    t: w.t,
                    f: "",
                    p: t.p,
                    x: w.x,
                    y: w.y,
                    w: w.w,
                    h: w.h
                  });
                });
                if (cancelo) return;
                self.palabrasDe[t.a.id] = l;
                self.ocrHecho[t.k] = 1;
              });
            }).catch(function() {
              if (!cancelo) self.ocrHecho[t.k] = 1;
            });
          });
        });
        return cadena.then(cerrar, cerrar);
      });
    },
    hallar: function(re, origen, filtro) {
      var self = this, out = [];
      FM.archivos().forEach(function(a) {
        var ws = self.palabrasDe[a.id] || [], porPag = {};
        ws.forEach(function(w) {
          (porPag[w.p] = porPag[w.p] || []).push(w);
        });
        Object.keys(porPag).forEach(function(p) {
          var lista = porPag[p], texto = "", pos = [];
          lista.forEach(function(w) {
            pos.push(texto.length);
            texto += w.t + " ";
          });
          var t2 = origen.normalizar ? origen.normalizar(texto) : texto, m;
          re.lastIndex = 0;
          while (m = re.exec(t2)) {
            if (!m[0].trim()) {
              re.lastIndex++;
              continue;
            }
            if (filtro && !filtro(m[0])) continue;
            var ini = origen.mapa ? origen.mapa(m.index) : m.index, fin = origen.mapa ? origen.mapa(m.index + m[0].length - 1) + 1 : m.index + m[0].length;
            var visto = texto.substr(m.index, m[0].length).trim();
            lista.forEach(function(w, i) {
              if (pos[i] < fin && pos[i] + w.t.length > ini) out.push({
                aid: a.id,
                p: w.p,
                x: w.x,
                y: w.y,
                w: w.w,
                h: w.h,
                texto: visto,
                tipo: origen.tipo
              });
            });
          }
        });
      });
      return out;
    },
    detectar: function() {
      var self = this, tipos = FM.multi("Qué detectar"), auto = [];
      var prioridad = [ "Correos", "Tarjetas", "Cuentas bancarias", "Números de documento", "Teléfonos" ];
      tipos.sort(function(x, y) {
        return prioridad.indexOf(x) - prioridad.indexOf(y);
      });
      tipos.forEach(function(t) {
        auto = auto.concat(self.hallar(new RegExp(DETECTORES[t].source, "g"), {
          tipo: t
        }, t === "Tarjetas" ? luhn : t === "Teléfonos" ? function(v) {
          return v.replace(/\D/g, "").length >= 7;
        } : null));
      });
      var vistas = {};
      var todasPag = /^En todas/.test(FM.opcion("Lo que marques a mano") || ""), its = this.v ? this.v.items : [];
      var manos = todasPag ? [].concat.apply([], this.manuales.map(function(m) {
        return its.filter(function(x) {
          return x.aid === m.aid;
        }).map(function(x) {
          return Object.assign({}, m, {
            p: x.p
          });
        });
      })) : this.manuales;
      this.marcas = this.buscadas.concat(manos).filter(function(m) {
        var k = self.clave(m);
        if (vistas[k]) return false;
        vistas[k] = 1;
        return true;
      });
      this.hallazgos = auto.filter(function(m) {
        return !self.descAuto[self.clave(m)];
      }).concat(this.hallBusqueda).filter(function(m) {
        var k = self.clave(m);
        if (vistas[k]) return false;
        vistas[k] = 1;
        return true;
      });
      this.refrescar();
      this.pintarHallazgos();
    },
    buscar: function(q) {
      q = (q || "").trim();
      if (!q) return;
      var flexible = !/^Solo/.test(FM.opcion("Al buscar") || ""), igual = /^Distinguir/.test(FM.opcion("Mayúsculas y acentos") || "");
      var esc2 = function(t) {
        return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      };
      var base1 = igual ? q : sinAcentos(q), patron;
      if (flexible && /\d/.test(base1) && /^[\d\s.\-]+$/.test(base1)) patron = base1.replace(/[^\d]/g, "").split("").join("[\\s.\\-]?"); else patron = base1.split(/\s+/).map(esc2).join("\\s+");
      var re = new RegExp(patron, igual ? "g" : "gi");
      var self = this, ya = {};
      this.marcas.forEach(function(m) {
        if (!self.descartadas[self.clave(m)]) ya[self.clave(m)] = 1;
      });
      var nuevas = this.hallar(re, {
        tipo: "Búsqueda",
        normalizar: igual ? null : sinAcentos
      }).filter(function(m) {
        return !ya[self.clave(m)];
      });
      nuevas.forEach(function(h) {
        h.grupo = "Búsqueda: " + q.trim();
      });
      this.hallBusqueda = this.hallBusqueda.concat(nuevas);
      nuevas.forEach(function(h) {
        delete self.descAuto[self.clave(h)];
      });
      this.detectar();
      if (nuevas.length) {
        var k0 = this.v.items.findIndex(function(it) {
          return it.aid === nuevas[0].aid && it.p === nuevas[0].p;
        });
        if (k0 >= 0 && k0 !== this.actual) this.ir(k0 - this.actual);
      }
      FM.aviso(nuevas.length ? "" : "No aparece en el documento.");
    },
    pintarHallazgos: function() {
      var self = this, n = this.hallazgos.length, el = this.hallazgos.filter(function(h) {
        return self.elegidos[self.clave(h)];
      }).length, c = $(".tc-hallazgos", this.c);
      c.hidden = !n;
      if (n) {
        var paginas = {};
        this.hallazgos.forEach(function(h) {
          paginas[h.aid + ":" + h.p] = 1;
        });
        var np = Object.keys(paginas).length;
        var veces = {}, por = {};
        this.hallazgos.forEach(function(h) {
          var v = h.aid + ":" + h.p + ":" + h.tipo + ":" + h.texto + ":" + Math.round(h.y * 1e3);
          if (!veces[v]) {
            veces[v] = 1;
            var k = grupoTc(h);
            por[k] = (por[k] || 0) + 1;
          }
        });
        var nv = Object.keys(veces).length;
        $(".tc-hall-txt", c).textContent = (nv === 1 ? "1 resaltado" : nv + " resaltados") + (np > 1 ? " en " + np + " páginas" : "") + ". Tocá en la hoja los que querés tachar, o tachalos todos.";
        this.gruposHall = Object.keys(por);
        $(".tc-hall-lista", c).innerHTML = this.gruposHall.map(function(k, i) {
          return "<li><span>" + esc(k) + (por[k] > 1 ? " ×" + por[k] : "") + '</span><button type="button" class="tc-x" data-tc-xh="' + i + '" aria-label="Quitar ' + esc(k) + '" title="Quitar">✕</button></li>';
        }).join("");
        $("[data-tc-elegidas]", c).disabled = !el;
      }
      this.v.decorarTodo();
      this.pintarMarcas();
    },
    tacharHallazgos: function(l) {
      if (!l.length) return;
      var self = this, k = {};
      l.forEach(function(h) {
        k[self.clave(h)] = 1;
        delete self.elegidos[self.clave(h)];
      });
      this.buscadas = this.buscadas.concat(l);
      this.hallBusqueda = this.hallBusqueda.filter(function(h) {
        return !k[self.clave(h)];
      });
      this.detectar();
    },
    activas: function() {
      var d = this.descartadas, self = this;
      return this.marcas.filter(function(m) {
        return !d[self.clave(m)];
      });
    },
    refrescar: function() {
      var self = this, act = this.activas(), por = {};
      var vez = function(m) {
        return m.tipo === "A mano" ? self.clave(m) : m.aid + ":" + m.p + ":" + m.tipo + ":" + m.texto + ":" + Math.round(m.y * 1e3);
      };
      var vistos = {};
      act.forEach(function(m) {
        var v = vez(m);
        if (vistos[v]) return;
        vistos[v] = 1;
        var k = grupoTc(m);
        por[k] = (por[k] || 0) + 1;
      });
      var nAct = Object.keys(vistos).length, vd = {};
      this.marcas.forEach(function(m) {
        if (self.descartadas[self.clave(m)]) vd[vez(m)] = 1;
      });
      var desc = Object.keys(vd).length;
      $(".tc-resumen", this.c).textContent = nAct ? (nAct === 1 ? "1 tachado" : nAct + " tachados") + (desc ? " (" + desc + (desc === 1 ? " descartado)" : " descartados)") : "") + ". Tocá uno para descartarlo." : this.hallazgos && this.hallazgos.length ? "" : "No hay nada marcado para tachar.";
      var paginasCon = {};
      act.forEach(function(m) {
        paginasCon[m.aid + ":" + m.p] = 1;
      });
      this.gruposTach = Object.keys(por);
      $(".tc-lista", this.c).innerHTML = this.gruposTach.map(function(k, i) {
        return "<li><span>" + esc(k) + (por[k] > 1 ? " ×" + por[k] : "") + '</span><button type="button" class="tc-x" data-tc-xt="' + i + '" aria-label="Quitar ' + esc(k) + '" title="Quitar">✕</button></li>';
      }).join("");
      $$(".pag", this.v.grilla).forEach(function(d) {
        var it = self.v.items[self.v.pos(+d.dataset.id)];
        d.classList.toggle("con-tachado", !!(it && paginasCon[it.aid + ":" + it.p]));
      });
      this.v.decorarTodo();
      this.pintarMarcas();
      FM.botonHabilitado(act.length > 0);
    },
    color: function() {
      var c = FM.opcion("Color del tachado") || "Negro";
      return c === "Negro" ? [ 0, 0, 0 ] : c === "Blanco" ? [ 1, 1, 1 ] : hexARgb($('.h-opciones [data-tc="color"]').value);
    },
    rotulo: function() {
      var t = FM.opcion("Texto sobre el tachado") || "Ninguno";
      return /^Ninguno/.test(t) ? "" : /^El que/.test(t) ? $('.h-opciones [data-tc="texto"]').value : window.TR ? TR("Tachado") : "Tachado";
    },
    decoDe: function(it) {
      var self = this, l = this.activas().filter(function(m) {
        return m.aid === it.aid && m.p === it.p;
      }).map(function(m) {
        return {
          x: m.x,
          y: m.y,
          w: m.w,
          h: m.h,
          estado: "tachado"
        };
      });
      (this.hallazgos || []).forEach(function(h) {
        if (h.aid === it.aid && h.p === it.p) l.push({
          x: h.x,
          y: h.y,
          w: h.w,
          h: h.h,
          estado: self.elegidos[self.clave(h)] ? "hallazgo-elegido" : "hallazgo"
        });
      });
      return l.length ? {
        anots: l
      } : null;
    },
    ir: function(delta) {
      var n = this.v.items.length, l = $(".tc-hoja", this.c);
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        l.innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      var self = this, it = this.v.items[this.actual];
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      FMMotor.dibujar(it.a, it.p, 560, 0).then(function(c) {
        c.style.width = "100%";
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo tc-fondo";
        w.appendChild(c);
        l.appendChild(w);
        self.pintarMarcas();
      });
    },
    pintarMarcas: function() {
      var w = $(".tc-fondo", this.c), it = this.v.items[this.actual], self = this;
      if (!w || !it) return;
      $$(".tc-marca", w).forEach(function(e) {
        e.remove();
      });
      var col = this.color(), css = "rgb(" + col.map(function(x) {
        return Math.round(x * 255);
      }).join(",") + ")";
      this.marcas.filter(function(m) {
        return m.aid === it.aid && m.p === it.p;
      }).forEach(function(m) {
        var e = document.createElement("span"), k = self.clave(m);
        e.className = "tc-marca" + (self.descartadas[k] ? " descartada" : "");
        e.dataset.k = k;
        e.style.left = m.x * 100 + "%";
        e.style.top = m.y * 100 + "%";
        e.style.width = m.w * 100 + "%";
        e.style.height = m.h * 100 + "%";
        if (!self.descartadas[k]) e.style.background = css;
        e.title = m.tipo + ": " + m.texto;
        w.appendChild(e);
      });
      (this.hallazgos || []).filter(function(h) {
        return h.aid === it.aid && h.p === it.p;
      }).forEach(function(h) {
        var e = document.createElement("span"), k = self.clave(h);
        e.className = "tc-marca tc-hallazgo" + (self.elegidos[k] ? " elegido" : "");
        e.dataset.h = k;
        e.style.left = h.x * 100 + "%";
        e.style.top = h.y * 100 + "%";
        e.style.width = h.w * 100 + "%";
        e.style.height = h.h * 100 + "%";
        e.title = h.texto;
        w.appendChild(e);
      });
    },
    dibujo: function() {
      var self = this, op = null;
      this.c.addEventListener("pointerdown", function(e) {
        var w = e.target.closest(".tc-fondo");
        if (!w || e.target.closest(".tc-marca")) return;
        e.preventDefault();
        var r = w.getBoundingClientRect();
        op = {
          w: w,
          r: r,
          x: (e.clientX - r.left) / r.width,
          y: (e.clientY - r.top) / r.height,
          el: document.createElement("span")
        };
        op.el.className = "tc-marca nueva";
        w.appendChild(op.el);
        w.setPointerCapture(e.pointerId);
        self.dibujando = true;
      });
      this.c.addEventListener("pointermove", function(e) {
        if (!op) return;
        var x = (e.clientX - op.r.left) / op.r.width, y = (e.clientY - op.r.top) / op.r.height;
        op.x1 = Math.max(0, Math.min(1, x));
        op.y1 = Math.max(0, Math.min(1, y));
        var s0 = op.el.style;
        s0.left = Math.min(op.x, op.x1) * 100 + "%";
        s0.top = Math.min(op.y, op.y1) * 100 + "%";
        s0.width = Math.abs(op.x1 - op.x) * 100 + "%";
        s0.height = Math.abs(op.y1 - op.y) * 100 + "%";
      });
      this.c.addEventListener("pointerup", function() {
        if (!op) return;
        var o = op;
        op = null;
        setTimeout(function() {
          self.dibujando = false;
        }, 0);
        if (o.x1 === undefined || Math.abs(o.x1 - o.x) < .01 || Math.abs(o.y1 - o.y) < .005) {
          o.el.remove();
          return;
        }
        var it = self.v.items[self.actual], todas = /^En todas/.test(FM.opcion("Lo que marques a mano") || "");
        var base0 = {
          x: Math.min(o.x, o.x1),
          y: Math.min(o.y, o.y1),
          w: Math.abs(o.x1 - o.x),
          h: Math.abs(o.y1 - o.y),
          texto: "recuadro",
          tipo: "A mano"
        };
        self.manuales = (self.manuales || []).concat([ Object.assign({
          aid: it.aid,
          p: it.p
        }, base0) ]);
        self.detectar();
      });
    },
    procesar: function() {
      var self = this, act = this.activas(), arch = FM.archivos(), col = this.color(), rot = this.rotulo();
      return FM.procesar([], {
        zip: true,
        nombreZip: arch.length + "-pdf-tachados.zip",
        preparar: function(avance, cancelado) {
          var fuentes = arch.slice(), salidas = [], cadena = Promise.resolve(), tareas = 0, hechas = 0;
          var porPag = {};
          act.forEach(function(m) {
            (porPag[m.aid + ":" + m.p] = porPag[m.aid + ":" + m.p] || []).push(m);
          });
          tareas = Object.keys(porPag).length;
          arch.forEach(function(a, f) {
            if (a.tipo !== "pdf" || !act.some(function(m) {
              return m.aid === a.id;
            })) return;
            var s0 = {
              nombre: base(a.file.name) + "-tachado.pdf",
              items: [],
              textoOculto: []
            };
            salidas.push(s0);
            self.v.items.filter(function(it) {
              return it.aid === a.id;
            }).forEach(function(it) {
              var marcas = porPag[a.id + ":" + it.p];
              if (!marcas) {
                s0.items.push({
                  f: f,
                  p: it.p,
                  giro: 0
                });
                return;
              }
              var lugar = s0.items.length;
              s0.items.push(null);
              var toca = function(w) {
                return marcas.some(function(m) {
                  return w.x < m.x + m.w && w.x + w.w > m.x && w.y < m.y + m.h && w.y + w.h > m.y;
                });
              };
              var libres = (self.palabrasDe[a.id] || []).filter(function(w) {
                return w.p === it.p && !toca(w);
              }).map(function(w) {
                return {
                  t: w.t,
                  x: w.x,
                  y: w.y,
                  w: w.w,
                  h: w.h
                };
              });
              if (libres.length) s0.textoOculto.push({
                pagina: lugar,
                palabras: libres
              });
              cadena = cadena.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                return FMMotor.aImagen(a, it.p, 200, "image/png").then(function(r) {
                  return createImageBitmap(r.blob).then(function(bm) {
                    return {
                      bm: bm,
                      r: r
                    };
                  });
                }).then(function(o) {
                  var c = document.createElement("canvas");
                  c.width = o.bm.width;
                  c.height = o.bm.height;
                  var x = c.getContext("2d");
                  x.drawImage(o.bm, 0, 0);
                  x.fillStyle = "rgb(" + col.map(function(v) {
                    return Math.round(v * 255);
                  }).join(",") + ")";
                  var unidas = [];
                  marcas.slice().sort(function(p1, p2) {
                    return p1.y - p2.y || p1.x - p2.x;
                  }).forEach(function(m) {
                    var u = unidas[unidas.length - 1];
                    if (u && m.tipo !== "A mano" && u.tipo === m.tipo && u.texto === m.texto && Math.abs(u.y - m.y) < m.h * .5 && m.x - (u.x + u.w) < m.h * 1.5) {
                      var x1 = Math.max(u.x + u.w, m.x + m.w), y1 = Math.max(u.y + u.h, m.y + m.h);
                      u.x = Math.min(u.x, m.x);
                      u.y = Math.min(u.y, m.y);
                      u.w = x1 - u.x;
                      u.h = y1 - u.y;
                    } else unidas.push({
                      x: m.x,
                      y: m.y,
                      w: m.w,
                      h: m.h,
                      tipo: m.tipo,
                      texto: m.texto
                    });
                  });
                  unidas.forEach(function(m) {
                    var px = m.tipo === "A mano" ? 2 : Math.max(3, m.h * c.height * .3);
                    var hp = m.h * c.height, pa = m.tipo === "A mano" ? 2 : Math.max(2, hp * .2), pb = m.tipo === "A mano" ? 2 : Math.max(2, hp * .35);
                    var mx = m.x * c.width - px, my = m.y * c.height - pa, mw = m.w * c.width + 2 * px, mh = hp + pa + pb;
                    x.fillRect(mx, my, mw, mh);
                    if (rot) {
                      x.save();
                      x.fillStyle = col[0] + col[1] + col[2] > 1.5 ? "#000" : "#fff";
                      x.font = Math.max(10, mh * .6) + "px Helvetica, Arial";
                      x.textBaseline = "middle";
                      x.beginPath();
                      x.rect(mx, my, mw, mh);
                      x.clip();
                      x.fillText(rot, mx + 4, my + mh / 2);
                      x.restore();
                    }
                  });
                  return new Promise(function(ok) {
                    c.toBlob(ok, "image/jpeg", .9);
                  }).then(function(b) {
                    fuentes.push({
                      file: new File([ b ], "p.jpg", {
                        type: "image/jpeg"
                      }),
                      tipo: "img",
                      ppp: 72 * c.width / o.r.w
                    });
                    s0.items[lugar] = {
                      f: fuentes.length - 1,
                      p: 0,
                      giro: 0
                    };
                    hechas++;
                    avance(hechas, tareas + 1);
                  });
                });
              });
            });
          });
          return cadena.then(function() {
            return FMMotor.ejecutar(fuentes, salidas, {});
          }).then(function(res) {
            var buscados = act.filter(function(m) {
              return m.tipo !== "A mano";
            }).map(function(m) {
              return m.texto.replace(/\s+/g, "");
            }).filter(function(v, i, l) {
              return v && l.indexOf(v) === i;
            });
            return Promise.all(res.map(function(r0) {
              var f = {
                file: new File([ r0.bytes ], r0.nombre, {
                  type: "application/pdf"
                }),
                tipo: "pdf"
              };
              return FMMotor.palabras(f).then(function(p) {
                var todo = p.palabras.map(function(w) {
                  return w.t;
                }).join("");
                return buscados.filter(function(b) {
                  return todo.indexOf(b) >= 0;
                });
              });
            })).then(function(quedan) {
              var q = [].concat.apply([], quedan);
              avance(tareas + 1, tareas + 1);
              self.comprobante = q.length ? "Atención: estos datos siguen en el archivo: " + q.join(", ") + "." : "Comprobante: ninguno de los datos tachados quedó adentro del archivo.";
              return {
                listos: res.map(function(r0) {
                  return {
                    nombre: r0.nombre,
                    bytes: r0.bytes
                  };
                })
              };
            });
          });
        }
      }).then(function(res) {
        if (self.comprobante) FM.aviso(self.comprobante);
        return res;
      });
    }
  };
  var FAMILIA = {
    Helvetica: "Helvetica, Arial, sans-serif",
    Times: "'Times New Roman', Times, serif",
    Courier: "'Courier New', Courier, monospace"
  };
  var COLOR_ED = {
    Negro: [ .1, .1, .1 ],
    Azul: [ .11, .23, .54 ],
    Rojo: [ .75, .12, .12 ],
    Verde: [ .1, .5, .25 ],
    Amarillo: [ 1, .9, .2 ],
    Blanco: [ 1, 1, 1 ]
  };
  function cssColor(c) {
    return "rgb(" + c.map(function(x) {
      return Math.round(x * 255);
    }).join(",") + ")";
  }
  function escXml(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  var reglaEd = null;
  function anchoTexto(t, tam, fuente, negrita) {
    if (!reglaEd) reglaEd = document.createElement("canvas").getContext("2d");
    reglaEd.font = (negrita ? "700 " : "400 ") + "100px " + FAMILIA[fuente || "Helvetica"];
    return reglaEd.measureText(t).width * tam / 100;
  }
  function cajaObj(o) {
    if (o.t === "texto" || o.t === "corregir" || o.t === "nota") {
      if (o.t === "nota") return [ o.x, o.y, 18, 18 ];
      var ls = (o.texto || " ").split("\n"), w = Math.max.apply(null, ls.map(function(l) {
        return anchoTexto(l, o.tam, o.fuente, o.negrita);
      }));
      return [ o.x, o.y, Math.max(w, o.tam * .6), ls.length * o.tam * 1.2 ];
    }
    if (o.t === "sello") return [ o.x, o.y, anchoTexto(o.texto, o.tam, "Helvetica", true) + o.tam * 1.2, o.tam * 1.8 ];
    if (o.t === "linea" || o.t === "flecha") return [ Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.abs(o.x2 - o.x1), Math.abs(o.y2 - o.y1) ];
    if (o.t === "mano") {
      var xs = o.puntos.map(function(p) {
        return p[0];
      }), ys = o.puntos.map(function(p) {
        return p[1];
      });
      var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
      return [ x0, y0, Math.max.apply(null, xs) - x0, Math.max.apply(null, ys) - y0 ];
    }
    return [ o.x, o.y, o.w, o.h ];
  }
  function puntaFlecha(o) {
    var a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = Math.max(8, o.grosor * 4.5), d = .42;
    return [ [ o.x2, o.y2 ], [ o.x2 - L * Math.cos(a - d), o.y2 - L * Math.sin(a - d) ], [ o.x2 - L * Math.cos(a + d), o.y2 - L * Math.sin(a + d) ] ];
  }
  function svgObj(o, imgs) {
    var c = cssColor(o.color || [ 0, 0, 0 ]), id = ' data-oid="' + o.id + '"', s = "";
    if (o.t === "texto" || o.t === "corregir") {
      if (o.t === "corregir") s += '<rect x="' + o.tapa[0] + '" y="' + o.tapa[1] + '" width="' + o.tapa[2] + '" height="' + o.tapa[3] + '" fill="' + cssColor(o.fondo) + '"/>';
      if (o.oculto) return s;
      s += "<text" + id + ' font-size="' + o.tam + '" font-family="' + FAMILIA[o.fuente].replace(/'/g, "&#39;") + '" font-weight="' + (o.negrita ? 700 : 400) + '" fill="' + c + '" xml:space="preserve">' + (o.texto || "").split("\n").map(function(l, i) {
        return '<tspan x="' + o.x + '" y="' + (o.y + o.tam * .8 + i * o.tam * 1.2) + '">' + escXml(l) + "</tspan>";
      }).join("") + "</text>";
      return s;
    }
    if (o.t === "imagen") {
      var im = imgs && imgs[o.img];
      return im ? "<image" + id + ' href="' + im.url + '" x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" preserveAspectRatio="none"/>' : "";
    }
    if (o.t === "rect" || o.t === "tapar") return "<rect" + id + ' x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '"' + (o.t === "tapar" || o.relleno ? ' fill="' + c + '"' : ' fill="none"') + (o.t === "rect" ? ' stroke="' + c + '" stroke-width="' + o.grosor + '"' : "") + "/>";
    if (o.t === "elipse") return "<ellipse" + id + ' cx="' + (o.x + o.w / 2) + '" cy="' + (o.y + o.h / 2) + '" rx="' + o.w / 2 + '" ry="' + o.h / 2 + '" fill="' + (o.relleno ? c : "none") + '" stroke="' + c + '" stroke-width="' + o.grosor + '"/>';
    if (o.t === "linea" || o.t === "flecha") {
      s = "<line" + id + ' x1="' + o.x1 + '" y1="' + o.y1 + '" x2="' + o.x2 + '" y2="' + o.y2 + '" stroke="' + c + '" stroke-width="' + o.grosor + '" stroke-linecap="round"/>';
      if (o.t === "flecha") s += "<polygon" + id + ' points="' + puntaFlecha(o).map(function(p) {
        return p.join(",");
      }).join(" ") + '" fill="' + c + '"/>';
      return s;
    }
    if (o.t === "tilde" || o.t === "cruz") return "<rect" + id + ' x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" fill="transparent"/><path d="' + caminoMarca(o) + '" fill="none" stroke="' + c + '" stroke-width="' + Math.max(.8, Math.min(o.w, o.h) * .12) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    if (o.t === "mano") return "<path" + id + ' d="' + caminoMano(o.puntos) + '" fill="none" stroke="' + c + '" stroke-width="' + o.grosor + '" stroke-linecap="round" stroke-linejoin="round"/>';
    if (o.t === "resaltar") return "<rect" + id + ' x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" fill="' + c + '"/>';
    if (o.t === "subrayar" || o.t === "tachado") {
      var yy = o.y + o.h * (o.t === "subrayar" ? .95 : .6);
      return "<rect" + id + ' x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" fill="transparent"/><line x1="' + o.x + '" y1="' + yy + '" x2="' + (o.x + o.w) + '" y2="' + yy + '" stroke="' + c + '" stroke-width="' + Math.max(.8, o.h * .07) + '"/>';
    }
    if (o.t === "nota") return "<g" + id + '><rect x="' + o.x + '" y="' + o.y + '" width="18" height="15" rx="2" fill="#f5c842" stroke="#a07d10" stroke-width="0.8"/><path d="M' + (o.x + 4) + " " + (o.y + 15) + " l0 4 l4 -4z" + '" fill="#f5c842" stroke="#a07d10" stroke-width="0.8"/><path d="M' + (o.x + 4) + " " + (o.y + 5) + "h10M" + (o.x + 4) + " " + (o.y + 9) + 'h7" stroke="#7a5d08" stroke-width="1"/></g>';
    if (o.t === "sello") {
      var k = cajaObj(o);
      return "<g" + id + '><rect x="' + (k[0] + o.tam * .08) + '" y="' + (k[1] + o.tam * .08) + '" width="' + (k[2] - o.tam * .16) + '" height="' + (k[3] - o.tam * .16) + '" rx="' + o.tam * .3 + '" fill="none" stroke="' + c + '" stroke-width="' + o.tam * .12 + '"/><text x="' + (k[0] + o.tam * .6) + '" y="' + (k[1] + o.tam * 1.24) + '" font-size="' + o.tam + '" font-family="Helvetica, Arial, sans-serif" font-weight="700" fill="' + c + '">' + escXml(o.texto) + "</text></g>";
    }
    return "";
  }
  function caminoMarca(o) {
    var x = o.x, y = o.y, w = o.w, h = o.h;
    if (o.t === "tilde") return "M" + (x + w * .14) + " " + (y + h * .55) + " L" + (x + w * .4) + " " + (y + h * .82) + " L" + (x + w * .88) + " " + (y + h * .18);
    return "M" + (x + w * .2) + " " + (y + h * .2) + " L" + (x + w * .8) + " " + (y + h * .8) + " M" + (x + w * .8) + " " + (y + h * .2) + " L" + (x + w * .2) + " " + (y + h * .8);
  }
  function caminoMano(p) {
    if (!p.length) return "";
    var d = "M" + p[0][0].toFixed(2) + " " + p[0][1].toFixed(2);
    for (var i = 1; i < p.length; i++) d += " L" + p[i][0].toFixed(2) + " " + p[i][1].toFixed(2);
    return p.length === 1 ? d + " l0.1 0" : d;
  }
  function svgCapas(objs, vw, vh, imgs) {
    var hoja = objs.filter(function(o) {
      return o.t === "corregir";
    }), abajo = objs.filter(function(o) {
      return o.t === "resaltar";
    }), arriba = objs.filter(function(o) {
      return o.t !== "resaltar" && o.t !== "corregir";
    });
    var cab = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw + " " + vh + '" preserveAspectRatio="none"';
    return cab + ' class="ed-capa">' + hoja.map(function(o) {
      return svgObj(o, imgs);
    }).join("") + "</svg>" + cab + ' class="ed-capa ed-resaltado">' + abajo.map(function(o) {
      return svgObj(o, imgs);
    }).join("") + "</svg>" + cab + ' class="ed-capa">' + arriba.map(function(o) {
      return svgObj(o, imgs);
    }).join("") + "</svg>";
  }
  var HERR_ED = [ [ "mover", "Mover y elegir", '<path d="M5 3l12 9-5 1 3 6-2 1-3-6-4 3z"/>' ], [ "corregir", "Corregir texto", '<path d="M4 18h6M7 18V6M3 6h8"/><path d="M14 18l6-6-2-2-6 6v2z"/>' ], [ "texto", "Texto nuevo", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>' ], [ "imagen", "Imagen", '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="m3 17 5-4 4 3 3-2 6 4"/>' ], [ "resaltar", "Resaltar", '<path d="M4 20h7"/><path d="M8 16l-2-2 9-9 4 4-9 9z"/>' ], [ "subrayar", "Subrayar", '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>' ], [ "tachado", "Tachar", '<path d="M4 12h16"/><path d="M16 6.5C15 5 13.6 4.5 12 4.5c-2.5 0-4 1.3-4 3 0 1.4 1 2.2 2.5 2.8M8 17.5c1 1.5 2.4 2 4 2 2.5 0 4-1.3 4-3 0-.7-.2-1.3-.6-1.8"/>' ], [ "rect", "Rectángulo", '<rect x="4" y="6" width="16" height="12" rx="1"/>' ], [ "elipse", "Círculo", '<ellipse cx="12" cy="12" rx="8" ry="7"/>' ], [ "linea", "Línea", '<path d="M5 19 19 5"/>' ], [ "flecha", "Flecha", '<path d="M5 19 19 5M10 5h9v9"/>' ], [ "mano", "A mano alzada", '<path d="M3 17c3-6 5 2 8-3s4-7 6-3 3 3 4 1"/>' ], [ "nota", "Nota", '<path d="M4 4h16v12H9l-5 4z"/>' ], [ "tapar", "Tapar", '<rect x="4" y="7" width="16" height="10" rx="1" fill="currentColor"/>' ], [ "sello", "Sello", '<path d="M9 13V9a3 3 0 1 1 6 0v4"/><path d="M5 13h14v4H5zM7 20h10"/>' ] ];
  var AYUDA_ED = {
    mover: "Tocá un cambio para elegirlo. Arrastralo para moverlo o desde la esquina para cambiarle el tamaño.",
    corregir: "Tocá un renglón del PDF para corregirlo.",
    texto: "Tocá la página donde va el texto.",
    imagen: "Tocá la página donde va la imagen.",
    resaltar: "Arrastrá sobre el texto.",
    subrayar: "Arrastrá sobre el texto.",
    tachado: "Arrastrá sobre el texto.",
    rect: "Arrastrá sobre la página.",
    elipse: "Arrastrá sobre la página.",
    linea: "Arrastrá sobre la página.",
    flecha: "Arrastrá sobre la página.",
    mano: "Dibujá sobre la página.",
    nota: "Tocá la página donde va la nota.",
    tapar: "Arrastrá sobre lo que querés tapar.",
    sello: "Tocá la página donde va el sello."
  };
  var ARRASTRE_ED = [ "resaltar", "subrayar", "tachado", "rect", "elipse", "linea", "flecha", "mano", "tapar" ];
  var GROSOR_ED = {
    Fino: 1,
    Medio: 2,
    Grueso: 4
  };
  var editar = {
    montar: function(cont) {
      var self = this;
      this.c = cont;
      this.objs = {};
      this.imgs = {};
      this.hist = [];
      this.adelante = [];
      this.nid = 1;
      this.herr = "mover";
      this.selId = null;
      this.actual = 0;
      this.palabras = {};
      this.prop = {
        texto: {
          color: "Negro",
          tam: 12,
          fuente: "Helvetica",
          negrita: false
        },
        corregir: {
          color: "Negro",
          negrita: false
        },
        resaltar: {
          color: "Amarillo"
        },
        subrayar: {
          color: "Rojo"
        },
        tachado: {
          color: "Rojo"
        },
        rect: {
          color: "Rojo",
          grosor: "Medio",
          relleno: false
        },
        elipse: {
          color: "Rojo",
          grosor: "Medio",
          relleno: false
        },
        linea: {
          color: "Rojo",
          grosor: "Medio"
        },
        flecha: {
          color: "Rojo",
          grosor: "Medio"
        },
        mano: {
          color: "Azul",
          grosor: "Medio"
        },
        tapar: {
          color: "Blanco"
        },
        sello: {
          color: "Rojo",
          sello: "Aprobado",
          otro: ""
        },
        nota: {},
        imagen: {},
        mover: {}
      };
      cont.innerHTML = '<div class="ed-barra" role="toolbar" aria-label="Herramientas">' + HERR_ED.map(function(h) {
        return '<button type="button" data-herr="' + h[0] + '" aria-label="' + h[1] + '" title="' + h[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + h[2] + "</svg></button>";
      }).join("") + '<span class="ed-sep"></span><button type="button" data-hacer="deshacer" aria-label="Deshacer" title="Deshacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3"/></svg></button>' + '<button type="button" data-hacer="rehacer" aria-label="Rehacer" title="Rehacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5"/><path d="M20 12H9a5 5 0 0 0 0 10h3"/></svg></button>' + '<button type="button" data-hacer="borrar" aria-label="Borrar lo elegido" title="Borrar lo elegido"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>' + '<div class="ed-props"></div>' + '<div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="ed-lienzo"></div></div>' + '<div class="ed-paginas"></div><input type="file" accept="image/*" hidden data-ed-img>';
      this.v = new VistaPaginas($(".ed-paginas", cont), {
        seleccion: false,
        decorar: function(it) {
          return self.decoDe(it);
        }
      });
      var recargar = function() {
        self.v.cargar(FM.archivos()).then(function() {
          self.ir(0);
          self.boton();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (d) self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      $(".ed-barra", cont).addEventListener("click", function(e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.herr) self.elegirHerr(b.dataset.herr); else if (b.dataset.hacer === "deshacer") self.deshacer(); else if (b.dataset.hacer === "rehacer") self.rehacer(); else self.borrarSel();
      });
      $("[data-ed-img]", cont).addEventListener("change", function() {
        var f = this.files[0];
        this.value = "";
        if (f) self.cargarImagen(f);
      });
      this.teclas = function(e) {
        if (!document.body.contains(self.c)) {
          document.removeEventListener("keydown", self.teclas);
          return;
        }
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest && e.target.closest(".sel-mod")) return;
        var k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === "z") {
          e.preventDefault();
          if (e.shiftKey) self.rehacer(); else self.deshacer();
        } else if ((e.ctrlKey || e.metaKey) && k === "y") {
          e.preventDefault();
          self.rehacer();
        } else if ((k === "delete" || k === "backspace") && self.selId) {
          e.preventDefault();
          self.borrarSel();
        } else if (k === "escape") {
          self.selId = null;
          self.pintar();
        }
      };
      document.addEventListener("keydown", this.teclas);
      this.elegirHerr("mover");
    },
    clave: function() {
      var it = this.v.items[this.actual];
      return it ? it.aid + ":" + it.p : null;
    },
    lista: function(k) {
      k = k || this.clave();
      return k ? this.objs[k] = this.objs[k] || [] : [];
    },
    obj: function(id) {
      var l = this.lista();
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    guardar: function() {
      this.hist.push(JSON.stringify(this.objs));
      if (this.hist.length > 200) this.hist.shift();
      this.adelante = [];
      this.pintarBarra();
    },
    deshacer: function() {
      if (!this.hist.length) return;
      this.terminarEdicion(true);
      this.adelante.push(JSON.stringify(this.objs));
      this.objs = JSON.parse(this.hist.pop());
      this.selId = null;
      this.cambio();
    },
    rehacer: function() {
      if (!this.adelante.length) return;
      this.terminarEdicion(true);
      this.hist.push(JSON.stringify(this.objs));
      this.objs = JSON.parse(this.adelante.pop());
      this.selId = null;
      this.cambio();
    },
    borrarSel: function() {
      if (!this.selId) return;
      var k = this.clave(), id = this.selId;
      this.guardar();
      this.objs[k] = this.lista(k).filter(function(o) {
        return o.id !== id;
      });
      this.selId = null;
      this.cambio();
    },
    cambio: function() {
      this.pintar();
      this.pintarProps();
      this.pintarBarra();
      this.v.decorarTodo();
      this.boton();
    },
    pintarBarra: function() {
      var self = this;
      $$(".ed-barra [data-herr]", this.c).forEach(function(b) {
        b.setAttribute("aria-pressed", b.dataset.herr === self.herr);
      });
      $('[data-hacer="deshacer"]', this.c).disabled = !this.hist.length;
      $('[data-hacer="rehacer"]', this.c).disabled = !this.adelante.length;
      $('[data-hacer="borrar"]', this.c).disabled = !this.selId;
    },
    elegirHerr: function(h) {
      this.terminarEdicion();
      this.herr = h;
      this.selId = null;
      var f = $(".ed-fondo", this.c);
      if (f) f.dataset.herr = h;
      if (h === "corregir") {
        this.cargarPalabras();
        this.estiloEn(0, 0, 0);
      }
      this.pintar();
      this.pintarProps();
      this.pintarBarra();
    },
    pintarProps: function() {
      var self = this, sel = this.selId && this.obj(this.selId), tipo = sel ? sel.t === "corregir" ? "corregir" : sel.t : this.herr;
      var p = sel ? this.propDe(sel) : this.prop[tipo] || {}, nombre = ((this.herrs || HERR_ED).filter(function(h) {
        return h[0] === tipo;
      })[0] || [ "", "" ])[1];
      var h = '<p class="ed-ayuda"><b>' + nombre + "</b> " + (sel ? "" : (this.ayudas || AYUDA_ED)[tipo] || "") + "</p>";
      var colores = p.color ? '<div class="ed-colores" role="radiogroup" aria-label="Color">' + Object.keys(COLOR_ED).filter(function(c) {
        return c !== "Blanco" || tipo === "tapar";
      }).map(function(c) {
        return '<button type="button" role="radio" aria-checked="' + (p.color === c) + '" data-color="' + c + '" title="' + c + '" aria-label="' + c + '" style="background:' + cssColor(COLOR_ED[c]) + '"></button>';
      }).join("") + "</div>" : "";
      var campos = colores;
      if (p.grosor) campos += '<div class="ed-elegir" role="radiogroup" aria-label="Grosor">' + Object.keys(GROSOR_ED).map(function(g) {
        return '<button type="button" role="radio" aria-checked="' + (p.grosor === g) + '" data-grosor="' + g + '">' + g + "</button>";
      }).join("") + "</div>";
      if (p.relleno !== undefined) campos += '<label class="ed-check"><input type="checkbox" data-relleno' + (p.relleno ? " checked" : "") + "> Relleno</label>";
      if (p.fuente) campos += '<div class="ed-elegir" role="radiogroup" aria-label="Letra">' + Object.keys(FAMILIA).map(function(f) {
        return '<button type="button" role="radio" aria-checked="' + (p.fuente === f) + '" data-fuente="' + f + '" style="font-family:' + FAMILIA[f].replace(/"/g, "") + '">' + f + "</button>";
      }).join("") + "</div>";
      if (p.tam) campos += '<label class="ed-num">Tamaño <input type="number" data-paso min="4" max="200" step="1" value="' + Math.round(p.tam * 10) / 10 + '" data-tam> pt</label>';
      if (p.negrita !== undefined) campos += '<label class="ed-check"><input type="checkbox" data-negrita' + (p.negrita ? " checked" : "") + "> Negrita</label>";
      if (p.sello) campos += '<div class="ed-elegir" role="radiogroup" aria-label="Sello">' + [ "Aprobado", "Recibido", "Pagado", "Otro", "Imagen" ].map(function(s) {
        return '<button type="button" role="radio" aria-checked="' + (p.sello === s) + '" data-sello="' + s + '">' + (s === "Imagen" ? "Una imagen de tu sello" : s) + "</button>";
      }).join("") + "</div>" + (p.sello === "Otro" ? '<label class="ed-num">Texto <input type="text" data-otro value="' + escXml(p.otro || "") + '"></label>' : "");
      var caja = $(".ed-props", this.c);
      caja.innerHTML = h + (campos ? '<div class="ed-campos">' + campos + "</div>" : "");
      var aplicar = function(cambios) {
        if (sel) {
          self.guardar();
          self.aplicarA(sel, cambios);
          self.cambio();
        } else {
          Object.assign(self.prop[tipo], cambios);
          self.pintarProps();
        }
      };
      caja.onclick = function(e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.color) aplicar({
          color: b.dataset.color
        }); else if (b.dataset.grosor) aplicar({
          grosor: b.dataset.grosor
        }); else if (b.dataset.fuente) aplicar({
          fuente: b.dataset.fuente
        }); else if (b.dataset.sello) {
          Object.assign(self.prop.sello, {
            sello: b.dataset.sello
          });
          if (sel) aplicar({
            sello: b.dataset.sello
          }); else self.pintarProps();
        }
      };
      caja.onchange = function(e) {
        var t = e.target;
        if (t.matches("[data-relleno]")) aplicar({
          relleno: t.checked
        });
        if (t.matches("[data-negrita]")) aplicar({
          negrita: t.checked
        });
        if (t.matches("[data-tam]") && +t.value >= 4) aplicar({
          tam: Math.min(200, +t.value)
        });
        if (t.matches("[data-otro]")) {
          self.prop.sello.otro = t.value;
          if (sel && sel.t === "sello") aplicar({
            otro: t.value
          });
        }
      };
    },
    propDe: function(o) {
      var nombreColor = function(c) {
        var k = Object.keys(COLOR_ED).filter(function(n) {
          return COLOR_ED[n].join() === (c || []).join();
        })[0];
        return k || "Negro";
      };
      var p = {};
      if (o.color) p.color = nombreColor(o.color);
      if (o.grosor) p.grosor = Object.keys(GROSOR_ED).filter(function(g) {
        return GROSOR_ED[g] === o.grosor;
      })[0] || "Medio";
      if (o.t === "rect" || o.t === "elipse") p.relleno = !!o.relleno;
      if (o.t === "texto" || o.t === "corregir") {
        p.fuente = o.fuente;
        p.tam = o.tam;
        p.negrita = !!o.negrita;
      }
      if (o.t === "sello") {
        p.tam = o.tam;
      }
      return p;
    },
    aplicarA: function(o, c) {
      if (c.color) o.color = COLOR_ED[c.color].slice();
      if (c.grosor) o.grosor = GROSOR_ED[c.grosor];
      if (c.relleno !== undefined) o.relleno = c.relleno;
      if (c.fuente) o.fuente = c.fuente;
      if (c.negrita !== undefined) o.negrita = c.negrita;
      if (c.tam) o.tam = c.tam;
      if (o.t === "sello" && c.sello && c.sello !== "Otro" && c.sello !== "Imagen") o.texto = c.sello.toUpperCase();
      if (o.t === "sello" && c.otro !== undefined && c.otro.trim()) o.texto = c.otro.trim().toUpperCase();
    },
    ir: function(delta) {
      this.terminarEdicion();
      var n = this.v.items.length, self = this, l = $(".ed-lienzo", this.c);
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        l.innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      this.selId = null;
      var it = this.v.items[this.actual], pedido = this.pedido = {};
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      FMMotor.dibujar(it.a, it.p, 820, 0).then(function(c) {
        if (pedido !== self.pedido) return;
        c.style.width = "100%";
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo ed-fondo";
        w.dataset.herr = self.herr;
        w.appendChild(c);
        var capas = document.createElement("div");
        capas.className = "ed-capas";
        w.appendChild(capas);
        l.appendChild(w);
        self.fondo = c;
        self.vw = +c.dataset.anchoPt;
        self.vh = +c.dataset.altoPt;
        self.punteros(w);
        self.pintar();
        self.pintarProps();
        self.pintarBarra();
        if (self.herr === "corregir") {
          self.cargarPalabras();
          self.estiloEn(0, 0, 0);
        }
      });
    },
    pintar: function() {
      var w = $(".ed-fondo", this.c);
      if (!w || !this.vw) return;
      var l = this.lista(), self = this, sel = this.selId && this.obj(this.selId);
      var marco = "";
      if (sel && !(this.edicion && this.edicion.o === sel)) {
        var k = cajaObj(sel), m = 3;
        marco = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + this.vw + " " + this.vh + '" preserveAspectRatio="none" class="ed-capa ed-marco"><rect x="' + (k[0] - m) + '" y="' + (k[1] - m) + '" width="' + (k[2] + 2 * m) + '" height="' + (k[3] + 2 * m) + '" fill="none" vector-effect="non-scaling-stroke"/></svg>';
        var asas = sel.t === "linea" || sel.t === "flecha" ? [ [ "a1", sel.x1, sel.y1 ], [ "a2", sel.x2, sel.y2 ] ] : sel.t === "nota" ? [] : [ [ "esq", k[0] + k[2] + m, k[1] + k[3] + m ] ];
        marco += asas.map(function(a) {
          return '<span class="ed-asa" data-asa="' + a[0] + '" style="left:' + a[1] / self.vw * 100 + "%;top:" + a[2] / self.vh * 100 + '%"></span>';
        }).join("");
      }
      $(".ed-capas", w).innerHTML = svgCapas(l, this.vw, this.vh, this.imgs) + marco;
    },
    aPt: function(e) {
      var r = this.fondo.getBoundingClientRect();
      return [ (e.clientX - r.left) / r.width * this.vw, (e.clientY - r.top) / r.height * this.vh ];
    },
    tocado: function(p) {
      var l = this.lista();
      for (var i = l.length - 1; i >= 0; i--) {
        var o = l[i], k = cajaObj(o), m = 4;
        if (p[0] >= k[0] - m && p[0] <= k[0] + k[2] + m && p[1] >= k[1] - m && p[1] <= k[1] + k[3] + m) {
          if (o.t === "linea" || o.t === "flecha") {
            var dx = o.x2 - o.x1, dy = o.y2 - o.y1, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - o.x1) * dx + (p[1] - o.y1) * dy) / L));
            if (Math.hypot(p[0] - o.x1 - t * dx, p[1] - o.y1 - t * dy) > o.grosor + 5) continue;
          }
          return o;
        }
      }
      return null;
    },
    nuevo: function(o) {
      o.id = this.nid++;
      this.lista().push(o);
      return o;
    },
    colorDe: function(h) {
      return COLOR_ED[this.prop[h].color].slice();
    },
    punteros: function(w) {
      var self = this, op = null;
      w.addEventListener("dblclick", function(e) {
        var o = self.tocado(self.aPt(e));
        if (o && (o.t === "texto" || o.t === "corregir" || o.t === "nota")) {
          self.selId = o.id;
          self.editarTexto(o, false);
        }
      });
      w.addEventListener("pointerdown", function(e) {
        if (e.target.closest(".ed-edicion")) return;
        if (e.button) return;
        var p = self.aPt(e), asa = e.target.closest(".ed-asa");
        self.terminarEdicion();
        var h = self.herr;
        if (!asa && self.alTocar && self.alTocar(p)) {
          e.preventDefault();
          return;
        }
        if (asa && self.selId) {
          var so = self.obj(self.selId);
          self.guardar();
          op = {
            tipo: "asa",
            asa: asa.dataset.asa,
            o: so,
            ini: JSON.parse(JSON.stringify(so)),
            caja: cajaObj(so),
            p: p
          };
        } else if (h === "mover") {
          var o = self.tocado(p);
          self.selId = o ? o.id : null;
          if (o) {
            self.guardar();
            op = {
              tipo: "mover",
              o: o,
              ini: JSON.parse(JSON.stringify(o)),
              p: p,
              movio: false
            };
          }
          self.pintar();
          self.pintarProps();
          self.pintarBarra();
        } else if (ARRASTRE_ED.indexOf(h) >= 0) {
          self.guardar();
          var pr = self.prop[h], c = self.colorDe(h), n;
          if (h === "linea" || h === "flecha") n = {
            t: h,
            x1: p[0],
            y1: p[1],
            x2: p[0],
            y2: p[1],
            color: c,
            grosor: GROSOR_ED[pr.grosor]
          }; else if (h === "mano") n = {
            t: h,
            puntos: [ p ],
            color: c,
            grosor: GROSOR_ED[pr.grosor]
          }; else n = {
            t: h,
            x: p[0],
            y: p[1],
            w: 0,
            h: 0,
            color: c,
            grosor: pr.grosor ? GROSOR_ED[pr.grosor] : undefined,
            relleno: pr.relleno
          };
          op = {
            tipo: "crear",
            o: self.nuevo(n),
            p: p
          };
        } else {
          self.clic(p);
          return;
        }
        if (op) {
          w.setPointerCapture(e.pointerId);
          e.preventDefault();
        }
      });
      w.addEventListener("pointermove", function(e) {
        if (!op) return;
        var p = self.aPt(e), o = op.o, dx = p[0] - op.p[0], dy = p[1] - op.p[1];
        if (op.tipo === "crear") {
          if (o.t === "linea" || o.t === "flecha") {
            o.x2 = p[0];
            o.y2 = p[1];
          } else if (o.t === "mano") o.puntos.push(p); else {
            o.x = Math.min(op.p[0], p[0]);
            o.y = Math.min(op.p[1], p[1]);
            o.w = Math.abs(dx);
            o.h = Math.abs(dy);
          }
        } else if (op.tipo === "mover") {
          op.movio = true;
          self.mover(o, op.ini, dx, dy);
        } else self.estirar(op, p, dx, dy);
        self.pintar();
      });
      var fin = function() {
        if (!op) return;
        var o = op.o, t = op.tipo;
        op = null;
        if (t === "crear") {
          var k = cajaObj(o), chico = o.t === "mano" ? o.puntos.length < 2 : Math.max(k[2], k[3]) < 3;
          var l = self.lista();
          if (chico) {
            l.splice(l.indexOf(o), 1);
            self.hist.pop();
          } else if (o.t === "resaltar" || o.t === "subrayar" || o.t === "tachado") self.ajustarAlTexto(o);
          if (!chico && [ "rect", "elipse", "linea", "flecha", "tapar" ].indexOf(o.t) >= 0) {
            self.cambio();
            self.pasarAMover(o.id);
            return;
          }
        } else self.movido();
        self.cambio();
      };
      w.addEventListener("pointerup", fin);
      w.addEventListener("pointercancel", fin);
    },
    movido: function() {
      var a = this.hist[this.hist.length - 1];
      if (a === JSON.stringify(this.objs)) {
        this.hist.pop();
        this.pintarBarra();
        return false;
      }
      return true;
    },
    mover: function(o, ini, dx, dy) {
      if (o.x !== undefined) {
        o.x = ini.x + dx;
        o.y = ini.y + dy;
      }
      if (o.x1 !== undefined) {
        o.x1 = ini.x1 + dx;
        o.y1 = ini.y1 + dy;
        o.x2 = ini.x2 + dx;
        o.y2 = ini.y2 + dy;
      }
      if (o.puntos) o.puntos = ini.puntos.map(function(q) {
        return [ q[0] + dx, q[1] + dy ];
      });
    },
    estirar: function(op, p, dx, dy) {
      var o = op.o, ini = op.ini, k = op.caja;
      if (op.asa === "a1") {
        o.x1 = ini.x1 + dx;
        o.y1 = ini.y1 + dy;
        return;
      }
      if (op.asa === "a2") {
        o.x2 = ini.x2 + dx;
        o.y2 = ini.y2 + dy;
        return;
      }
      var f = Math.max(.1, (k[2] + dx) / Math.max(k[2], 1)), fy = Math.max(.1, (k[3] + dy) / Math.max(k[3], 1));
      if (o.t === "texto" || o.t === "corregir" || o.t === "sello") o.tam = Math.max(4, ini.tam * f); else if (o.t === "imagen") {
        o.w = Math.max(8, ini.w * f);
        o.h = o.w * ini.h / ini.w;
      } else if (o.t === "tilde" || o.t === "cruz") {
        o.w = Math.max(4, ini.w * f);
        o.h = o.w * ini.h / ini.w;
      } else if (o.t === "mano") o.puntos = ini.puntos.map(function(q) {
        return [ k[0] + (q[0] - k[0]) * f, k[1] + (q[1] - k[1]) * fy ];
      }); else {
        o.w = Math.max(3, ini.w + dx);
        o.h = Math.max(3, ini.h + dy);
      }
    },
    ajustarAlTexto: function(o) {
      var ps = this.palabrasPagina(), self = this;
      ps = (ps || []).concat(this.lista().filter(function(c) {
        return c.t === "corregir" && c.texto;
      }).map(function(c) {
        var k = cajaObj(c);
        return {
          x: k[0],
          y: k[1],
          w: k[2],
          h: k[3]
        };
      }));
      if (!ps.length) return;
      var dentro = ps.filter(function(w) {
        return w.x < o.x + o.w && w.x + w.w > o.x && w.y < o.y + o.h && w.y + w.h > o.y;
      });
      if (!dentro.length) return;
      var l = this.lista();
      l.splice(l.indexOf(o), 1);
      var grupos = [];
      dentro.forEach(function(w) {
        var g = grupos.filter(function(g) {
          return Math.abs(g.y + g.h / 2 - (w.y + w.h / 2)) < w.h * .5;
        })[0];
        if (g) {
          var x2 = Math.max(g.x + g.w, w.x + w.w);
          g.x = Math.min(g.x, w.x);
          g.w = x2 - g.x;
          var y2 = Math.max(g.y + g.h, w.y + w.h);
          g.y = Math.min(g.y, w.y);
          g.h = y2 - g.y;
        } else grupos.push({
          x: w.x,
          y: w.y,
          w: w.w,
          h: w.h
        });
      });
      grupos.forEach(function(g) {
        self.nuevo({
          t: o.t,
          x: g.x - .5,
          y: g.y - g.h * .08,
          w: g.w + 1,
          h: g.h * 1.22,
          color: o.color
        });
      });
    },
    cargarPalabras: function() {
      var it = this.v.items[this.actual], self = this;
      if (!it || this.palabras[it.aid]) return;
      this.palabras[it.aid] = "cargando";
      FMMotor.palabras(it.a).then(function(r) {
        self.palabras[it.aid] = r.palabras;
      }, function() {
        self.palabras[it.aid] = [];
      });
    },
    estiloEn: function(x, base, alto) {
      var it = this.v.items[this.actual], k = it && it.aid + ":" + it.p, self = this;
      if (!it) return null;
      this.estilos = this.estilos || {};
      if (this.estilos[k] === undefined) {
        this.estilos[k] = null;
        FMMotor.estructura(it.a, it.p).then(function(pg) {
          self.estilos[k] = pg;
        }, function() {
          self.estilos[k] = false;
        });
        return null;
      }
      var pg = this.estilos[k];
      if (!pg) return null;
      var mejor = null;
      pg.renglones.forEach(function(r) {
        r.piezas.forEach(function(pz) {
          if (Math.abs(pz.base - base) < alto * .5 && x >= pz.x - 2 && x <= pz.x + pz.w + 2) mejor = pz;
        });
      });
      return mejor;
    },
    palabrasPagina: function() {
      var it = this.v.items[this.actual], l = it && this.palabras[it.aid], self = this;
      if (!l || l === "cargando") {
        this.cargarPalabras();
        return null;
      }
      return l.filter(function(w) {
        return w.p === it.p;
      }).map(function(w) {
        return {
          t: w.t,
          f: w.f,
          x: w.x * self.vw,
          y: w.y * self.vh,
          w: w.w * self.vw,
          h: w.h * self.vh
        };
      });
    },
    pasarAMover: function(id) {
      this.herr = "mover";
      var f = $(".ed-fondo", this.c);
      if (f) f.dataset.herr = "mover";
      this.selId = id;
      this.pintar();
      this.pintarProps();
      this.pintarBarra();
    },
    clic: function(p) {
      var h = this.herr, pr = this.prop[h], self = this;
      if (h === "texto") {
        this.guardar();
        var o = this.nuevo({
          t: "texto",
          x: p[0],
          y: p[1] - pr.tam * .6,
          texto: "",
          tam: pr.tam,
          fuente: pr.fuente,
          negrita: pr.negrita,
          color: this.colorDe("texto")
        });
        this.selId = o.id;
        this.pasarTras = o.id;
        this.pintar();
        this.editarTexto(o, true);
      } else if (h === "nota") {
        this.guardar();
        var n = this.nuevo({
          t: "nota",
          x: p[0],
          y: p[1] - 18,
          texto: ""
        });
        this.selId = n.id;
        this.pasarTras = n.id;
        this.pintar();
        this.editarTexto(n, true);
      } else if (h === "imagen" || h === "sello" && pr.sello === "Imagen") {
        this.donde = p;
        $("[data-ed-img]", this.c).click();
      } else if (h === "sello") {
        var tx = pr.sello === "Otro" ? (pr.otro || "").trim() : pr.sello;
        if (!tx) {
          var ct = $("[data-otro]", this.c);
          if (ct) {
            ct.classList.add("ed-falta");
            setTimeout(function() {
              ct.focus();
            }, 0);
            ct.addEventListener("input", function() {
              ct.classList.remove("ed-falta");
            }, {
              once: true
            });
          }
          return;
        }
        this.guardar();
        var s = this.nuevo({
          t: "sello",
          x: 0,
          y: 0,
          texto: tx.toUpperCase(),
          tam: 16,
          color: this.colorDe("sello")
        }), k = cajaObj(s);
        s.x = p[0] - k[2] / 2;
        s.y = p[1] - k[3] / 2;
        this.selId = s.id;
        this.cambio();
        this.pasarAMover(s.id);
      } else if (h === "corregir") this.corregir(p);
    },
    corregir: function(p) {
      var ps = this.palabrasPagina();
      if (!ps) {
        var self = this;
        setTimeout(function() {
          if (self.palabrasPagina()) self.corregir(p);
        }, 300);
        return;
      }
      var it0 = this.v.items[this.actual], k0 = it0 && it0.aid + ":" + it0.p;
      if (k0 && this.estilos && this.estilos[k0] === null) {
        var self0 = this;
        setTimeout(function() {
          self0.corregir(p);
        }, 200);
        return;
      }
      var ya = this.tocado(p);
      if (ya && ya.t === "corregir") {
        this.selId = ya.id;
        this.editarTexto(ya, false);
        return;
      }
      var w0 = ps.filter(function(w) {
        return p[0] >= w.x - 2 && p[0] <= w.x + w.w + 2 && p[1] >= w.y - 2 && p[1] <= w.y + w.h + 2;
      })[0];
      if (!w0 && ps.length) {
        FM.aviso("Ahí no hay texto del PDF.");
        return;
      }
      if (!w0) {
        var selfI = this;
        FM.dialogo({
          titulo: "La página es una imagen",
          texto: "Esta página no tiene texto del PDF: es una imagen, así que no se puede corregir. Sí podés escribir encima con «Texto» o tapar lo que no va con «Tapar».",
          botones: [ {
            texto: "Usar «Texto»",
            accion: function() {
              selfI.elegirHerr("texto");
            }
          }, {
            texto: "Usar «Tapar»",
            accion: function() {
              selfI.elegirHerr("tapar");
            }
          } ]
        });
        return;
      }
      var renglon = ps.filter(function(w) {
        return Math.abs(w.y + w.h - (w0.y + w0.h)) < w0.h * .35;
      }).sort(function(a, b) {
        return a.x - b.x;
      });
      var i = renglon.indexOf(w0), a = i, b = i;
      while (a > 0 && renglon[a].x - (renglon[a - 1].x + renglon[a - 1].w) < w0.h * 1.6) a--;
      while (b < renglon.length - 1 && renglon[b + 1].x - (renglon[b].x + renglon[b].w) < w0.h * 1.6) b++;
      var ws = renglon.slice(a, b + 1), x0 = ws[0].x, x1 = ws[ws.length - 1].x + ws[ws.length - 1].w, top = Math.min.apply(null, ws.map(function(w) {
        return w.y;
      })), tam = w0.h, base = w0.y + w0.h;
      var fam = /mono|courier/i.test(w0.f || "") ? "Courier" : /serif/i.test(w0.f || "") && !/sans/i.test(w0.f || "") ? "Times" : "Helvetica";
      var est = this.estiloEn(w0.x + 1, base, tam), color = this.colorDe("corregir");
      if (est && est.color) color = [ 0, 2, 4 ].map(function(j) {
        return parseInt(est.color.substr(j, 2), 16) / 255;
      });
      this.guardar();
      var o = this.nuevo({
        t: "corregir",
        x: x0,
        y: base - tam * .8,
        tam: tam,
        fuente: fam,
        negrita: !!(est && est.neg),
        color: color,
        texto: ws.map(function(w) {
          return w.t;
        }).join(" "),
        tapa: [ x0 - 1, top - tam * .05, x1 - x0 + 2, base - top + tam * .3 ],
        fondo: this.fondoEn(x0, top, x1 - x0, base - top)
      });
      this.selId = o.id;
      this.pintar();
      this.editarTexto(o, true);
      if (!this.avisoLetra) {
        this.avisoLetra = true;
        FM.aviso("La letra original no está disponible: se usa " + fam + ", una parecida.");
      }
    },
    fondoEn: function(x, y, w, h) {
      var c = this.fondo, k = c.width / this.vw, cx = c.getContext("2d"), mejor = [ 1, 1, 1 ], luz = -1;
      [ [ x - 3, y + h / 2 ], [ x + w + 3, y + h / 2 ], [ x + w / 2, y - 3 ], [ x + w / 2, y + h + 4 ] ].forEach(function(q) {
        try {
          var d = cx.getImageData(Math.max(0, Math.round(q[0] * k)), Math.max(0, Math.round(q[1] * k)), 1, 1).data, l = d[0] + d[1] + d[2];
          if (l > luz) {
            luz = l;
            mejor = [ d[0] / 255, d[1] / 255, d[2] / 255 ];
          }
        } catch (e) {}
      });
      return mejor;
    },
    editarTexto: function(o, guardado) {
      var self = this, w = $(".ed-fondo", this.c);
      if (!w) return;
      this.terminarEdicion(true);
      if (!guardado) this.guardar();
      var ta = document.createElement("textarea"), k = cajaObj(o), esc = this.fondo.getBoundingClientRect().width / this.vw;
      ta.className = "ed-edicion" + (o.t === "nota" ? " ed-nota" : "");
      ta.value = o.texto;
      ta.spellcheck = true;
      if (o.t === "nota") {
        ta.placeholder = "Comentario";
        ta.style.left = Math.min(o.x + 22, this.vw * .6) / this.vw * 100 + "%";
        ta.style.top = o.y / this.vh * 100 + "%";
      } else {
        ta.style.left = o.x / this.vw * 100 + "%";
        ta.style.top = o.y / this.vh * 100 + "%";
        ta.style.font = (o.negrita ? "700 " : "400 ") + o.tam * esc + "px/" + 1.2 + " " + FAMILIA[o.fuente];
        ta.style.color = cssColor(o.color);
        o.oculto = true;
      }
      w.appendChild(ta);
      var medir = function() {
        if (o.t !== "nota") {
          var kk = cajaObj(o);
          ta.style.width = kk[2] * esc + o.tam * esc + 8 + "px";
        }
        ta.style.height = "auto";
        ta.style.height = ta.scrollHeight + "px";
      };
      ta.addEventListener("input", function() {
        o.texto = ta.value;
        medir();
        self.pintar();
      });
      ta.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
          e.preventDefault();
          ta.blur();
        }
      });
      ta.addEventListener("blur", function() {
        self.terminarEdicion();
      });
      this.edicion = {
        ta: ta,
        o: o
      };
      medir();
      this.pintar();
      setTimeout(function() {
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
      }, 0);
    },
    terminarEdicion: function(silencio) {
      var ed = this.edicion;
      if (!ed) return;
      this.edicion = null;
      delete ed.o.oculto;
      ed.ta.remove();
      var vacio = !ed.o.texto.trim();
      if (vacio && ed.o.t !== "corregir") {
        var l = this.lista(), i = l.indexOf(ed.o);
        if (i >= 0) l.splice(i, 1);
        this.selId = null;
      }
      this.movido();
      if (!silencio) this.cambio(); else this.pintar();
      var pt = this.pasarTras;
      this.pasarTras = null;
      if (pt && this.obj(pt)) this.pasarAMover(pt);
    },
    cargarImagen: function(f) {
      var self = this, url = URL.createObjectURL(f), im = new Image;
      im.onload = function() {
        var conservar = f.type === "image/jpeg" || f.type === "image/png";
        var listo = function(bytes, mime) {
          var id = "i" + self.nid++, p = self.donde || [ self.vw / 2, self.vh / 2 ], w = Math.min(self.vw * .35, im.naturalWidth * .75), h = w * im.naturalHeight / im.naturalWidth;
          self.imgs[id] = {
            url: url,
            bytes: bytes,
            mime: mime
          };
          self.guardar();
          var o = self.nuevo({
            t: "imagen",
            img: id,
            x: Math.max(0, p[0] - w / 2),
            y: Math.max(0, p[1] - h / 2),
            w: w,
            h: h
          });
          self.selId = o.id;
          self.herr = "mover";
          var fo = $(".ed-fondo", self.c);
          if (fo) fo.dataset.herr = "mover";
          self.cambio();
        };
        if (conservar) f.arrayBuffer().then(function(b) {
          listo(new Uint8Array(b), f.type);
        }); else {
          var c = document.createElement("canvas");
          c.width = im.naturalWidth;
          c.height = im.naturalHeight;
          c.getContext("2d").drawImage(im, 0, 0);
          c.toBlob(function(b) {
            b.arrayBuffer().then(function(ab) {
              listo(new Uint8Array(ab), "image/png");
            });
          }, "image/png");
        }
      };
      im.onerror = function() {
        FM.aviso("No se pudo abrir esa imagen.");
      };
      im.src = url;
    },
    decoDe: function(it) {
      var l = this.objs[it.aid + ":" + it.p];
      return l && l.length ? {
        objetos: l,
        imgs: this.imgs
      } : null;
    },
    decorar: function(arch, pagina) {
      var a = FM.archivos()[arch];
      return a ? this.decoDe({
        aid: a.id,
        p: pagina
      }) : null;
    },
    hayCambios: function() {
      var o = this.objs;
      return Object.keys(o).some(function(k) {
        return o[k].length;
      });
    },
    boton: function() {
      FM.botonHabilitado(FM.archivos().length > 0 && this.hayCambios());
    },
    procesar: function() {
      this.terminarEdicion(true);
      var self = this, arch = FM.archivos(), salidas = [];
      arch.forEach(function(a, f) {
        var objetos = [], fotos = {};
        Object.keys(self.objs).forEach(function(k) {
          var pz = k.split(":");
          if (+pz[0] !== a.id) return;
          self.objs[k].forEach(function(o) {
            var x = Object.assign({
              pagina: +pz[1]
            }, o);
            if (o.t === "imagen" && !fotos[o.img]) fotos[o.img] = {
              bytes: self.imgs[o.img].bytes,
              mime: self.imgs[o.img].mime
            };
            objetos.push(x);
          });
        });
        if (objetos.length) salidas.push({
          nombre: base(a.file.name) + "-editado.pdf",
          doc: f,
          objetos: objetos,
          fotos: fotos
        });
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-editados.zip"
      });
    }
  };
  var HERR_RF = [ [ "mover", "Mover y elegir", HERR_ED[0][2] ], [ "texto", "Texto", HERR_ED[2][2] ], [ "tilde", "Tilde", '<path d="M5 12.5l4.5 4.5L19 7"/>' ], [ "cruz", "Cruz", '<path d="M6 6l12 12M18 6 6 18"/>' ], [ "elipse", "Círculo", HERR_ED[8][2] ], [ "fecha", "Fecha", '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/>' ], [ "firma", "Firma", '<path d="M3 17c2-1 3-6 5-6s0 6 2 6 3-4 4-4 1 3 3 3 2-1 4-2"/><path d="M3 21h18"/>' ] ];
  var AYUDA_RF = {
    mover: "Tocá un renglón o casillero marcado para escribir. Tocá un cambio para elegirlo y arrastralo para moverlo.",
    texto: "Tocá la página donde va el texto.",
    tilde: "Tocá donde va la tilde.",
    cruz: "Tocá donde va la cruz.",
    elipse: "Arrastrá sobre lo que querés encerrar en un círculo.",
    fecha: "Tocá donde va la fecha de hoy.",
    firma: "Tocá la página donde va la firma."
  };
  function detectarHuecos(lienzo, vw, vh) {
    var E = 2, W = Math.max(1, Math.round(vw * E)), H = Math.max(1, Math.round(vh * E));
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var cx = c.getContext("2d", {
      willReadFrequently: true
    });
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, W, H);
    cx.drawImage(lienzo, 0, 0, W, H);
    var px = cx.getImageData(0, 0, W, H).data, n = W * H, gris = new Uint8Array(n), hist = new Array(256).fill(0), i, x, y;
    for (i = 0; i < n; i++) {
      var g = px[i * 4] * 77 + px[i * 4 + 1] * 151 + px[i * 4 + 2] * 28 >> 8;
      gris[i] = g;
      hist[g]++;
    }
    var suma = 0, sB = 0, wB = 0, mejor = 0, t = 128;
    for (i = 0; i < 256; i++) suma += i * hist[i];
    for (i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      var wF = n - wB;
      if (!wF) break;
      sB += i * hist[i];
      var mB = sB / wB, mF = (suma - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > mejor) {
        mejor = v;
        t = i;
      }
    }
    t = Math.max(90, Math.min(200, t));
    var B = new Uint8Array(n);
    for (i = 0; i < n; i++) B[i] = gris[i] < t ? 1 : 0;
    var D = new Uint8Array(n);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!B[y * W + x]) continue;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < H && xx >= 0 && xx < W) D[yy * W + xx] = 1;
      }
    }
    var oscuro = function(M, x0, y0, x1, y1) {
      var k = 0;
      for (var yy = Math.max(0, y0); yy <= Math.min(H - 1, y1); yy++) for (var xx = Math.max(0, x0); xx <= Math.min(W - 1, x1); xx++) k += M[yy * W + xx];
      return k;
    };
    var huecos = [];
    var et = new Int32Array(n), pila = new Int32Array(n), sig = 1;
    for (i = 0; i < n; i++) {
      if (D[i] || et[i]) continue;
      var tope = 0, area = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, borde = false;
      pila[tope++] = i;
      et[i] = sig;
      while (tope) {
        var q = pila[--tope], qx = q % W, qy = q / W | 0;
        area++;
        if (qx < x0) x0 = qx;
        if (qx > x1) x1 = qx;
        if (qy < y0) y0 = qy;
        if (qy > y1) y1 = qy;
        if (!qx || !qy || qx === W - 1 || qy === H - 1) borde = true;
        if (qx > 0 && !D[q - 1] && !et[q - 1]) {
          et[q - 1] = sig;
          pila[tope++] = q - 1;
        }
        if (qx < W - 1 && !D[q + 1] && !et[q + 1]) {
          et[q + 1] = sig;
          pila[tope++] = q + 1;
        }
        if (qy > 0 && !D[q - W] && !et[q - W]) {
          et[q - W] = sig;
          pila[tope++] = q - W;
        }
        if (qy < H - 1 && !D[q + W] && !et[q + W]) {
          et[q + W] = sig;
          pila[tope++] = q + W;
        }
      }
      sig++;
      if (borde) continue;
      var w = x1 - x0 + 1, h = y1 - y0 + 1, wp = (w + 2) / E, hp = (h + 2) / E;
      if (wp < 7 || hp < 7 || area < w * h * .85) continue;
      if (wp > vw * .85 && hp > vh * .5) continue;
      var mv = 2 + Math.ceil(w * .02), mh = 2 + Math.ceil(h * .02);
      if (w > 2 * mh + 2 && h > 2 * mv + 2 && oscuro(D, x0 + mh, y0 + mv, x1 - mh, y1 - mv) > (w - 2 * mh) * (h - 2 * mv) * .004) continue;
      var horiz = function(ya, yb) {
        var k = 0;
        for (var xx = x0; xx <= x1; xx++) if (oscuro(D, xx, ya, xx, yb)) k++;
        return k >= w * .85;
      };
      var vert = function(xa, xb) {
        var k = 0;
        for (var yy = y0; yy <= y1; yy++) if (oscuro(D, xa, yy, xb, yy)) k++;
        return k >= h * .85;
      };
      if (!(horiz(y0 - 2, y0 + mv - 2) && horiz(y1 - mv + 2, y1 + 2) && vert(x0 - 2, x0 + mh - 2) && vert(x1 - mh + 2, x1 + 2))) continue;
      var re = 1 + Math.max(mv, mh), esq = function(ex, ey) {
        return oscuro(D, ex - re, ey - re, ex + re, ey + re) >= 6;
      };
      if (!(esq(x0 - 1, y0 - 1) && esq(x1 + 1, y0 - 1) && esq(x0 - 1, y1 + 1) && esq(x1 + 1, y1 + 1))) continue;
      var casilla = wp <= 24 && hp <= 24 && wp / hp > .75 && wp / hp < 1.33;
      if (!casilla && (wp < 30 || hp < 9)) continue;
      huecos.push({
        tipo: casilla ? "casilla" : "caja",
        x: (x0 - 1) / E,
        y: (y0 - 1) / E,
        w: wp,
        h: hp
      });
    }
    var GAP = 3 * E, MIN = 6 * E, tramos = [], porFila = [];
    for (y = 0; y < H; y++) {
      var fila = [];
      x = 0;
      while (x < W) {
        if (!B[y * W + x]) {
          x++;
          continue;
        }
        var ini = x, fin = x, tinta = 0, hueco = 0;
        while (x < W && hueco <= GAP) {
          if (B[y * W + x]) {
            tinta++;
            fin = x;
            hueco = 0;
          } else hueco++;
          x++;
        }
        var largo = fin - ini + 1;
        if (largo >= MIN && tinta >= largo * .22) {
          var tr = {
            y: y,
            a: ini,
            b: fin,
            tinta: tinta,
            p: tramos.length
          };
          tramos.push(tr);
          fila.push(tr);
        }
      }
      porFila.push(fila);
    }
    var raiz = function(k) {
      while (tramos[k].p !== k) k = tramos[k].p = tramos[tramos[k].p].p;
      return k;
    };
    for (y = 1; y < H; y++) porFila[y].forEach(function(tr) {
      porFila[y - 1].forEach(function(an) {
        if (tr.a <= an.b + GAP && an.a <= tr.b + GAP) {
          var r1 = raiz(tr.p), r2 = raiz(an.p);
          if (r1 !== r2) tramos[r1].p = r2;
        }
      });
    });
    var segs = {};
    tramos.forEach(function(tr, k) {
      var r = raiz(k), sg = segs[r] || (segs[r] = {
        a: W,
        b: 0,
        y0: H,
        y1: 0,
        tinta: 0
      });
      if (tr.a < sg.a) sg.a = tr.a;
      if (tr.b > sg.b) sg.b = tr.b;
      if (tr.y < sg.y0) sg.y0 = tr.y;
      if (tr.y > sg.y1) sg.y1 = tr.y;
      sg.tinta += tr.tinta;
    });
    Object.keys(segs).forEach(function(k) {
      var sg = segs[k], largo = sg.b - sg.a + 1, alto = sg.y1 - sg.y0 + 1;
      if (largo < 36 * E || alto > 5 + largo * .035 || sg.tinta / largo > 4.5) return;
      var altas = 0, cols = 0;
      for (var xx = sg.a; xx <= sg.b; xx += 2) {
        cols++;
        var corr = 0, maxc = 0;
        for (var yy = sg.y0; yy <= sg.y1; yy++) {
          if (B[yy * W + xx]) {
            corr++;
            if (corr > maxc) maxc = corr;
          } else corr = 0;
        }
        if (maxc > 6) altas++;
      }
      if (altas > cols * .05) return;
      var vertical = function(cx0, ya, yb) {
        var k = 0;
        for (var yy = ya; yy <= yb; yy++) if (oscuro(B, cx0 - 2, yy, cx0 + 2, yy)) k++;
        return k >= (yb - ya) * .9;
      };
      if (vertical(sg.a, sg.y1 + 3, sg.y1 + 16) || vertical(sg.b, sg.y1 + 3, sg.y1 + 16) || vertical(sg.a, sg.y0 - 16, sg.y0 - 3) || vertical(sg.b, sg.y0 - 16, sg.y0 - 3)) return;
      var libre = 0, lim = 24 * E;
      for (var yy2 = sg.y0 - 2; yy2 >= 0 && libre < lim; yy2--) {
        if (oscuro(B, sg.a, yy2, sg.b, yy2) > largo * .02) break;
        libre++;
      }
      if (libre < 8 * E) return;
      var x0p = sg.a / E, x1p = (sg.b + 1) / E, base = sg.y0 / E, lp = (libre + 1) / E;
      if (huecos.some(function(hc) {
        return hc.tipo !== "renglon" && Math.min(x1p, hc.x + hc.w) - Math.max(x0p, hc.x) > (x1p - x0p) * .5 && (Math.abs(base - hc.y) < 3 || Math.abs(base - hc.y - hc.h) < 3);
      })) return;
      huecos.push({
        tipo: "renglon",
        x: x0p,
        y: base - lp,
        w: x1p - x0p,
        h: lp,
        base: base
      });
    });
    return huecos;
  }
  var rellenar = Object.assign(Object.create(editar), {
    herrs: HERR_RF,
    ayudas: AYUDA_RF,
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Letra") return "";
      if (rotulo === "Al terminar") return h.grupo("Al terminar", [ "Dejar los campos completables", "Fijarlos como texto, para que nadie los cambie" ]);
      if (/^Guardar lo escrito/.test(rotulo)) return h.grupo("Guardar lo escrito en este navegador", [ "Sí", "*No" ]) + '<button type="button" class="boton-borde rf-olvidar" data-olvidar-form' + (Object.keys(rellenar.guardado()).length ? "" : " hidden") + ">Borrar los datos guardados</button>";
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.c = cont;
      this.objs = {};
      this.imgs = {};
      this.hist = [];
      this.adelante = [];
      this.nid = 1;
      this.herr = "mover";
      this.selId = null;
      this.actual = 0;
      this.palabras = {};
      this.valores = {};
      this.campos = {};
      this.huecos = {};
      this.firmaLista = null;
      var letra = {
        color: "Negro",
        tam: 11,
        fuente: "Helvetica",
        negrita: false
      };
      this.prop = {
        texto: letra,
        fecha: letra,
        tilde: {
          color: "Negro"
        },
        cruz: {
          color: "Negro"
        },
        elipse: {
          color: "Negro",
          grosor: "Fino"
        },
        firma: {},
        mover: {}
      };
      cont.innerHTML = '<p class="rf-tipo" role="status" hidden></p><div class="ed-barra" role="toolbar" aria-label="Herramientas">' + HERR_RF.map(function(h) {
        return '<button type="button" data-herr="' + h[0] + '" aria-label="' + h[1] + '" title="' + h[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + h[2] + "</svg></button>";
      }).join("") + '<span class="ed-sep"></span><button type="button" data-hacer="deshacer" aria-label="Deshacer" title="Deshacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3"/></svg></button>' + '<button type="button" data-hacer="rehacer" aria-label="Rehacer" title="Rehacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5"/><path d="M20 12H9a5 5 0 0 0 0 10h3"/></svg></button>' + '<button type="button" data-hacer="borrar" aria-label="Borrar lo elegido" title="Borrar lo elegido"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>' + '<div class="ed-props"></div>' + '<div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="ed-lienzo"></div></div>' + '<div class="ed-paginas"></div>';
      this.v = new VistaPaginas($(".ed-paginas", cont), {
        seleccion: false,
        sinFormularios: true,
        decorar: function(it) {
          return self.decoDe(it);
        }
      });
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (d) self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      $(".ed-barra", cont).addEventListener("click", function(e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.herr) self.elegirHerr(b.dataset.herr); else if (b.dataset.hacer === "deshacer") self.deshacer(); else if (b.dataset.hacer === "rehacer") self.rehacer(); else self.borrarSel();
      });
      var olv = $(".h-opciones [data-olvidar-form]");
      if (olv) olv.addEventListener("click", function() {
        try {
          localStorage.removeItem("foliomakk-formulario");
        } catch (e) {}
        olv.hidden = true;
        FM.aviso("Se borraron los datos guardados.");
      });
      this.teclas = function(e) {
        if (!document.body.contains(self.c)) {
          document.removeEventListener("keydown", self.teclas);
          return;
        }
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest && e.target.closest(".sel-mod")) return;
        var k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === "z") {
          e.preventDefault();
          if (e.shiftKey) self.rehacer(); else self.deshacer();
        } else if ((e.ctrlKey || e.metaKey) && k === "y") {
          e.preventDefault();
          self.rehacer();
        } else if ((k === "delete" || k === "backspace") && self.selId) {
          e.preventDefault();
          self.borrarSel();
        } else if (k === "escape") {
          self.selId = null;
          self.pintar();
        }
      };
      document.addEventListener("keydown", this.teclas);
      var recargar = function() {
        self.v.cargar(FM.archivos()).then(function() {
          return Promise.all(self.v.items.map(function(it) {
            var k = it.aid + ":" + it.p;
            if (self.campos[k] || it.a.tipo !== "pdf") return null;
            return FMMotor.campos(it.a, it.p).then(function(cs) {
              self.campos[k] = cs;
              self.inicial(it, cs);
            }, function() {
              self.campos[k] = [];
            });
          }));
        }).then(function() {
          self.ir(0);
          self.v.decorarTodo();
          self.boton();
          self.contarTipo();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      this.elegirHerr("mover");
    },
    guardado: function() {
      try {
        return JSON.parse(localStorage.getItem("foliomakk-formulario") || "{}");
      } catch (e) {
        return {};
      }
    },
    inicial: function(it, cs) {
      var vals = this.valores[it.aid] = this.valores[it.aid] || {}, g = this.guardado();
      cs.forEach(function(c) {
        if (vals[c.nombre] !== undefined || c.boton) return;
        var v = c.valor;
        if (c.check) v = !!v && v !== "Off"; else if (c.radio) v = v && v !== "Off" ? v : ""; else if (Array.isArray(v)) v = v[0] || ""; else v = v || "";
        if (c.tipo === "Tx" && !v && g[c.nombre]) v = g[c.nombre];
        vals[c.nombre] = v;
      });
    },
    camposDe: function(it) {
      return (this.campos[it.aid + ":" + it.p] || []).filter(function(c) {
        return !c.boton;
      });
    },
    totalCampos: function() {
      var self = this, vistos = {};
      this.v.items.forEach(function(it) {
        self.camposDe(it).forEach(function(c) {
          vistos[it.aid + ":" + c.nombre] = 1;
        });
      });
      return Object.keys(vistos).length;
    },
    contarTipo: function() {
      var p = $(".rf-tipo", this.c);
      if (!p) return;
      if (!this.v.items.length) {
        p.hidden = true;
        return;
      }
      var n = this.totalCampos();
      if (n) {
        p.textContent = "Este formulario tiene " + n + (n === 1 ? " campo" : " campos") + " para completar. Con la tecla Tab pasás de uno a otro.";
        p.hidden = false;
        return;
      }
      p.textContent = "Este formulario no tiene campos: se marcan los renglones y casilleros en blanco de cada página, y se escribe tocándolos.";
      p.hidden = false;
    },
    letra: function() {
      var l = this.prop.texto;
      return {
        color: COLOR_ED[l.color].slice(),
        tam: l.tam,
        fuente: l.fuente,
        negrita: !!l.negrita
      };
    },
    ir: function(delta) {
      this.terminarEdicion();
      var n = this.v.items.length, self = this, l = $(".ed-lienzo", this.c);
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        l.innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      this.selId = null;
      var it = this.v.items[this.actual], pedido = this.pedido = {};
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      var dibujo = it.a.tipo === "img" ? lienzoImagen(it.a, 2e3) : FMMotor.dibujar(it.a, it.p, 820, 0, true);
      dibujo.then(function(c) {
        if (pedido !== self.pedido) return;
        c.style.width = "100%";
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo ed-fondo";
        w.dataset.herr = self.herr;
        w.appendChild(c);
        var capas = document.createElement("div");
        capas.className = "ed-capas";
        w.appendChild(capas);
        l.appendChild(w);
        self.fondo = c;
        self.vw = +c.dataset.anchoPt;
        self.vh = +c.dataset.altoPt;
        self.escalaHoja = it.a.tipo === "img" ? Math.max(1, Math.min(self.vw, self.vh) / 595) : 1;
        self.ponerCampos(w, it);
        self.punteros(w);
        self.pintar();
        self.pintarProps();
        self.pintarBarra();
        var k = it.aid + ":" + it.p;
        if (!self.camposDe(it).length && !self.huecos[k]) setTimeout(function() {
          if (pedido !== self.pedido || self.huecos[k]) return;
          try {
            self.huecos[k] = detectarHuecos(c, self.vw, self.vh);
          } catch (e) {
            self.huecos[k] = [];
          }
          self.pintar();
        }, 40);
      });
    },
    ponerCampos: function(w, it) {
      var self = this, vw = this.vw, vals = this.valores[it.aid] || {}, le = this.prop.texto;
      this.camposDe(it).forEach(function(cp) {
        var e, id = "fc-" + it.aid + "-" + cp.nombre.replace(/\W/g, "_");
        if (cp.check) {
          e = document.createElement("input");
          e.type = "checkbox";
          e.checked = !!vals[cp.nombre];
        } else if (cp.radio) {
          e = document.createElement("input");
          e.type = "radio";
          e.name = id;
          e.value = cp.valorBoton;
          e.checked = vals[cp.nombre] === cp.valorBoton;
        } else if (cp.tipo === "Ch") {
          e = document.createElement("select");
          e.innerHTML = '<option value=""></option>' + cp.opciones.map(function(o) {
            return "<option>" + esc(o) + "</option>";
          }).join("");
          e.value = vals[cp.nombre] || "";
        } else {
          e = document.createElement(cp.multilinea ? "textarea" : "input");
          if (!cp.multilinea) e.type = "text";
          e.value = vals[cp.nombre] || "";
        }
        e.className = "campo";
        e.disabled = cp.solo;
        e.setAttribute("aria-label", cp.nombre);
        if (!cp.check && !cp.radio) {
          e.style.background = cp.fondo || "transparent";
          if (cp.borde) e.style.border = "1px solid " + cp.borde;
        }
        e.style.left = cp.x * 100 + "%";
        e.style.top = cp.y * 100 + "%";
        e.style.width = cp.w * 100 + "%";
        e.style.height = cp.h * 100 + "%";
        e.style.fontSize = (cp.multilinea ? le.tam : Math.min(le.tam, cp.altoPt * .7)) / vw * 100 + "cqw";
        e.style.color = cssColor(COLOR_ED[le.color]);
        e.style.fontFamily = FAMILIA[le.fuente];
        e.style.fontWeight = le.negrita ? 700 : 400;
        var guardar = function() {
          var v = cp.check ? e.checked : cp.radio ? e.checked ? cp.valorBoton : vals[cp.nombre] : e.value;
          vals = self.valores[it.aid] = self.valores[it.aid] || {};
          vals[cp.nombre] = v;
          self.v.decorarTodo();
          self.boton();
        };
        e.addEventListener("input", guardar);
        e.addEventListener("change", guardar);
        e.addEventListener("pointerdown", function(ev) {
          ev.stopPropagation();
        });
        w.appendChild(e);
      });
    },
    pintarProps: function() {
      if (!(this.selId && this.obj(this.selId)) && this.herr === "firma") {
        this.pintarFirma();
        return;
      }
      editar.pintarProps.call(this);
      var self = this, it = this.v.items[this.actual], w = $(".ed-fondo", this.c);
      if (w && it) {
        $$(".campo", w).forEach(function(e) {
          e.remove();
        });
        this.ponerCampos(w, it);
      }
      this.v.decorarTodo();
    },
    pintarFirma: function() {
      var self = this, caja = $(".ed-props", this.c), guardada = null;
      try {
        guardada = localStorage.getItem("foliomakk-firma");
      } catch (e) {}
      caja.onclick = null;
      caja.onchange = null;
      caja.innerHTML = '<p class="ed-ayuda"><b>Firma</b> ' + (this.firmaLista ? AYUDA_RF.firma : "Firmá en el recuadro.") + '</p><canvas class="firma-pad rf-pad" width="900" height="270" aria-label="Lugar para firmar"></canvas>' + '<div class="firma-botones"><button type="button" class="boton-borde" data-borrar>Borrar</button>' + (guardada ? '<button type="button" class="boton-borde" data-usar>Usar la firma guardada</button>' : "") + "</div>";
      var pad = $(".rf-pad", caja), x = pad.getContext("2d"), dib = false, ult = null, trazos = 0;
      pintarFondoFirma(caja, "#1d3a8a");
      if (this.firmaLista) {
        var im0 = new Image;
        im0.onload = function() {
          var e = Math.min(pad.width * .9 / im0.width, pad.height * .9 / im0.height, 1);
          x.drawImage(im0, (pad.width - im0.width * e) / 2, (pad.height - im0.height * e) / 2, im0.width * e, im0.height * e);
        };
        im0.src = this.firmaLista.url;
      }
      var punto = function(e) {
        var r = pad.getBoundingClientRect();
        return [ (e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height ];
      };
      pad.addEventListener("pointerdown", function(e) {
        if (!trazos && self.firmaLista) x.clearRect(0, 0, pad.width, pad.height);
        dib = true;
        trazos++;
        ult = punto(e);
        pad.setPointerCapture(e.pointerId);
      });
      pad.addEventListener("pointermove", function(e) {
        if (!dib) return;
        var p = punto(e);
        x.strokeStyle = "#1d3a8a";
        x.lineWidth = 6;
        x.lineCap = "round";
        x.lineJoin = "round";
        x.beginPath();
        x.moveTo(ult[0], ult[1]);
        x.quadraticCurveTo(ult[0], ult[1], (ult[0] + p[0]) / 2, (ult[1] + p[1]) / 2);
        x.lineTo(p[0], p[1]);
        x.stroke();
        ult = p;
      });
      var fin = function() {
        if (!dib) return;
        dib = false;
        var r = recortar(pad);
        self.listaFirma(r.toDataURL("image/png"), r.width, r.height);
        $(".ed-ayuda", caja).innerHTML = "<b>Firma</b> " + AYUDA_RF.firma;
      };
      pad.addEventListener("pointerup", fin);
      pad.addEventListener("pointercancel", fin);
      $("[data-borrar]", caja).addEventListener("click", function() {
        x.clearRect(0, 0, pad.width, pad.height);
        trazos = 0;
        self.firmaLista = null;
        $(".ed-ayuda", caja).innerHTML = "<b>Firma</b> Firmá en el recuadro.";
      });
      var u = $("[data-usar]", caja);
      if (u) u.addEventListener("click", function() {
        var im = new Image;
        im.onload = function() {
          self.listaFirma(guardada, im.naturalWidth, im.naturalHeight);
          trazos = 0;
          self.pintarFirma();
        };
        im.src = guardada;
      });
    },
    listaFirma: function(url, ancho, alto) {
      var b64 = atob(url.split(",")[1]), b = new Uint8Array(b64.length);
      for (var i = 0; i < b64.length; i++) b[i] = b64.charCodeAt(i);
      this.firmaLista = {
        url: url,
        bytes: b,
        ancho: ancho,
        alto: alto
      };
    },
    clic: function(p) {
      var h = this.herr, self = this;
      var t0 = this.prop.texto.tam * this.escalaHoja;
      if (h === "texto") this.escribir(p[0], p[1] - t0 * .6, ""); else if (h === "fecha") this.escribir(p[0], p[1] - t0 * .6, (new Date).toLocaleDateString(document.documentElement.lang || undefined), true); else if (h === "tilde" || h === "cruz") {
        var s = 12 * this.escalaHoja;
        this.marca(h, p[0] - s / 2, p[1] - s / 2, s);
      } else if (h === "firma") {
        var f = this.firmaLista;
        if (!f) {
          var pd = $(".rf-pad", this.c);
          if (pd) {
            pd.classList.add("ed-falta");
            pd.scrollIntoView({
              block: "nearest",
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
            });
            pd.addEventListener("pointerdown", function() {
              pd.classList.remove("ed-falta");
            }, {
              once: true
            });
          }
          return;
        }
        var w = Math.min(this.vw * .35, 140 * this.escalaHoja), al = w * f.alto / f.ancho, id = "f" + this.nid++;
        this.imgs[id] = {
          url: f.url,
          bytes: f.bytes,
          mime: "image/png"
        };
        this.guardar();
        var o = this.nuevo({
          t: "imagen",
          img: id,
          x: Math.max(0, p[0] - w / 2),
          y: Math.max(0, p[1] - al / 2),
          w: w,
          h: al
        });
        this.selId = o.id;
        this.cambio();
        this.pasarAMover(o.id);
      }
    },
    escribir: function(x, y, texto, listo) {
      var pr = this.prop.texto, tam = arguments[4] || pr.tam * this.escalaHoja;
      this.guardar();
      var o = this.nuevo({
        t: "texto",
        x: x,
        y: y,
        texto: texto,
        tam: tam,
        fuente: pr.fuente,
        negrita: pr.negrita,
        color: COLOR_ED[pr.color].slice()
      });
      this.selId = o.id;
      if (listo) {
        this.cambio();
        if (this.herr === "fecha") this.pasarAMover(o.id);
      } else {
        if (this.herr === "texto") this.pasarTras = o.id;
        this.pintar();
        this.editarTexto(o, true);
      }
      return o;
    },
    propDe: function(o) {
      var p = editar.propDe.call(this, o);
      if (p.tam) p.tam = p.tam / this.escalaHoja;
      return p;
    },
    aplicarA: function(o, c) {
      if (c.tam) c = Object.assign({}, c, {
        tam: c.tam * this.escalaHoja
      });
      editar.aplicarA.call(this, o, c);
    },
    marca: function(t, x, y, s) {
      this.guardar();
      var o = this.nuevo({
        t: t,
        x: x,
        y: y,
        w: s,
        h: s,
        color: COLOR_ED[this.prop[t].color].slice()
      });
      this.selId = o.id;
      this.cambio();
      return o;
    },
    libres: function() {
      var l = this.lista(), hs = this.huecos[this.clave()] || [];
      return hs.filter(function(hc) {
        return !l.some(function(o) {
          var k = cajaObj(o);
          return k[0] < hc.x + hc.w && k[0] + k[2] > hc.x && k[1] < hc.y + hc.h && k[1] + k[3] > hc.y;
        });
      });
    },
    alTocar: function(p) {
      var h = this.herr;
      if ([ "mover", "texto", "fecha", "tilde", "cruz" ].indexOf(h) < 0) return false;
      if (h === "mover" && this.tocado(p)) return false;
      var m = 3, hc = this.libres().filter(function(q) {
        return p[0] >= q.x - m && p[0] <= q.x + q.w + m && p[1] >= q.y - m && p[1] <= q.y + q.h + m;
      })[0];
      if (!hc) return false;
      var tam = this.prop.texto.tam * this.escalaHoja;
      if (hc.tipo === "casilla") {
        var s = Math.min(hc.w, hc.h) * .8;
        this.marca(h === "cruz" ? "cruz" : "tilde", hc.x + (hc.w - s) / 2, hc.y + (hc.h - s) / 2, s);
        return true;
      }
      if (h === "tilde" || h === "cruz") return false;
      if (hc.tipo === "caja") {
        tam = Math.min(tam, hc.h * .75);
        var yc = hc.h > tam * 3 ? hc.y + 3 : hc.y + (hc.h - tam * 1.2) / 2 + tam * .1;
        this.escribir(hc.x + 3, yc, h === "fecha" ? (new Date).toLocaleDateString(document.documentElement.lang || undefined) : "", h === "fecha", tam);
        return true;
      }
      tam = Math.min(tam, hc.h * .85);
      this.escribir(hc.x + 2, hc.base - 2 - tam * .8 - tam * .2, h === "fecha" ? (new Date).toLocaleDateString(document.documentElement.lang || undefined) : "", h === "fecha", tam);
      return true;
    },
    pintar: function() {
      editar.pintar.call(this);
      var w = $(".ed-fondo", this.c);
      if (!w || !this.vw) return;
      var hs = this.libres();
      if (!hs.length) return;
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + this.vw + " " + this.vh + '" preserveAspectRatio="none" class="ed-capa rf-huecos">' + hs.map(function(q) {
        return '<rect x="' + q.x + '" y="' + q.y + '" width="' + q.w + '" height="' + q.h + '" vector-effect="non-scaling-stroke"/>';
      }).join("") + "</svg>";
      $(".ed-capas", w).insertAdjacentHTML("afterbegin", svg);
    },
    decoDe: function(it) {
      var vals = this.valores[it.aid] || {}, out = [], le = this.letra();
      this.camposDe(it).forEach(function(c) {
        var v = vals[c.nombre], t = "";
        if (c.check) t = v ? "✓" : ""; else if (c.radio) t = v === c.valorBoton ? "●" : ""; else t = v || "";
        if (t) out.push({
          texto: t,
          x: c.x,
          y: c.y,
          w: c.w,
          h: c.h,
          altoPt: c.altoPt,
          centro: c.check || c.radio,
          tam: c.multilinea ? le.tam : le.tam,
          color: le.color,
          fuente: le.fuente,
          negrita: le.negrita
        });
      });
      var d = [], l = this.objs[it.aid + ":" + it.p];
      if (out.length) d.push({
        campos: out
      });
      if (l && l.length) d.push({
        objetos: l,
        imgs: this.imgs
      });
      return d.length > 1 ? d : d[0] || null;
    },
    decorar: function(arch, pagina) {
      if (!this.v) return null;
      var a = FM.archivos()[arch];
      return a ? this.decoDe({
        aid: a.id,
        p: pagina
      }) : null;
    },
    hayCambios: function() {
      var self = this, o = this.objs;
      return Object.keys(o).some(function(k) {
        return o[k].length;
      }) || Object.keys(this.valores).some(function(aid) {
        var v = self.valores[aid];
        return Object.keys(v).some(function(n) {
          return !!v[n];
        });
      });
    },
    boton: function() {
      this.contarTipo();
      FM.botonHabilitado(FM.archivos().length > 0 && this.hayCambios());
    },
    procesar: function() {
      this.terminarEdicion(true);
      var self = this, arch = FM.archivos(), fijar = /^Fijarlos/.test(FM.opcion("Al terminar") || "");
      if (/^Sí/.test(FM.opcion("Guardar lo escrito en este navegador") || "No")) {
        var g = this.guardado(), hay = false;
        Object.keys(this.campos).forEach(function(k) {
          var aid = +k.split(":")[0];
          self.campos[k].forEach(function(c) {
            var v = (self.valores[aid] || {})[c.nombre];
            if (c.tipo === "Tx" && v) {
              g[c.nombre] = v;
              hay = true;
            }
          });
        });
        if (hay) {
          try {
            localStorage.setItem("foliomakk-formulario", JSON.stringify(g));
          } catch (e) {}
          var ol = $(".h-opciones [data-olvidar-form]");
          if (ol) ol.hidden = false;
        }
      }
      var salidas = [];
      arch.forEach(function(a, f) {
        var objetos = [], fotos = {};
        Object.keys(self.objs).forEach(function(k) {
          var pz = k.split(":");
          if (+pz[0] !== a.id) return;
          self.objs[k].forEach(function(o) {
            objetos.push(Object.assign({
              pagina: +pz[1]
            }, o));
            if (o.t === "imagen" && !fotos[o.img]) fotos[o.img] = {
              bytes: self.imgs[o.img].bytes,
              mime: self.imgs[o.img].mime
            };
          });
        });
        var vals = self.valores[a.id], hayVals = vals && Object.keys(vals).length;
        if (!objetos.length && !hayVals) return;
        var s = {
          nombre: base(a.file.name) + "-completo.pdf",
          objetos: objetos,
          fotos: fotos
        };
        if (a.tipo === "pdf") {
          s.doc = f;
          if (hayVals) s.formulario = {
            valores: vals,
            fijar: fijar,
            letra: self.letra()
          };
        } else s.items = [ {
          f: f,
          p: 0,
          giro: 0
        } ];
        salidas.push(s);
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-formularios-completos.zip"
      });
    }
  });
  var TIPOS_CF = [ [ "texto", "Texto", '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M7 10v4M6 10h2"/>' ], [ "casilla", "Casilla para tildar", '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="m8 12 3 3 5-6"/>' ], [ "opcion", "Opciones de las que se elige una", '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor"/>' ], [ "lista", "Lista desplegable", '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="m14 11 2 2 2-2"/>' ], [ "fecha", "Fecha", '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 9h16M8 3v4M16 3v4"/>' ], [ "firma", "Lugar para firmar", '<path d="M3 18c3-1 4-8 6-8s0 7 3 7 3-4 5-4 2 3 4 3"/><path d="M3 21h18"/>' ] ];
  var NOMBRE_CF = {
    texto: "Texto",
    casilla: "Casilla",
    opcion: "Opción",
    lista: "Lista",
    fecha: "Fecha",
    firma: "Firma"
  };
  var MEDIDA_CF = {
    texto: [ 160, 18 ],
    casilla: [ 12, 12 ],
    opcion: [ 12, 12 ],
    lista: [ 120, 18 ],
    fecha: [ 90, 18 ],
    firma: [ 170, 40 ]
  };
  function svgCampo(o, sel) {
    var cuadrado = o.t === "casilla" || o.t === "opcion";
    var s = '<g data-oid="' + o.id + '" class="cf-campo' + (sel ? " cf-sel" : "") + '">';
    if (o.t === "opcion") s += '<circle cx="' + (o.x + o.w / 2) + '" cy="' + (o.y + o.h / 2) + '" r="' + Math.min(o.w, o.h) / 2 + '"/>'; else s += '<rect x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" rx="1"/>';
    if (!cuadrado) {
      var tam = Math.max(4, Math.min(o.tam || Math.min(12, o.h * .6), o.h * .8));
      s += '<text x="' + (o.x + 3) + '" y="' + (o.y + o.h / 2 + tam * .35) + '" font-size="' + tam + '" font-family="' + FAMILIA[o.fuente || "Helvetica"].replace(/'/g, "&#39;") + '">' + escXml(o.t === "lista" ? (o.opciones[0] || o.nombre) + " ▾" : o.nombre) + "</text>";
    }
    return s + "</g>";
  }
  function svgCampos(l, vw, vh, selId) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw + " " + vh + '" preserveAspectRatio="none" class="ed-capa cf-capa">' + l.map(function(o) {
      return svgCampo(o, o.id === selId);
    }).join("") + "</svg>";
  }
  function detectarCampos(canvas, vw, vh) {
    var W = canvas.width, H = canvas.height, k = W / vw, d = canvas.getContext("2d").getImageData(0, 0, W, H).data;
    var oscuro = new Uint8Array(W * H);
    for (var i = 0, j = 0; i < d.length; i += 4, j++) oscuro[j] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 150 ? 1 : 0;
    var minLargo = Math.round(40 * k), tramos = [];
    for (var y = 0; y < H; y++) {
      var ini = -1;
      for (var x = 0; x <= W; x++) {
        var o = x < W && oscuro[y * W + x];
        if (o && ini < 0) ini = x;
        if (!o && ini >= 0) {
          if (x - ini >= Math.round(8 * k)) tramos.push([ ini, x, y ]);
          ini = -1;
        }
      }
    }
    var lineas = [];
    tramos.forEach(function(t) {
      var l = lineas.filter(function(L) {
        return t[2] - L.y1 <= 1 && Math.abs(L.x0 - t[0]) <= 2 && Math.abs(L.x1 - t[1]) <= 2;
      })[0];
      if (l) l.y1 = t[2]; else lineas.push({
        x0: t[0],
        x1: t[1],
        y0: t[2],
        y1: t[2]
      });
    });
    lineas = lineas.filter(function(L) {
      return L.y1 - L.y0 <= 3 * k && L.x1 - L.x0 >= minLargo;
    });
    var blanco = function(x0, y0, x1, y1) {
      x0 = Math.max(0, Math.round(x0));
      y0 = Math.max(0, Math.round(y0));
      x1 = Math.min(W, Math.round(x1));
      y1 = Math.min(H, Math.round(y1));
      if (x1 <= x0 || y1 <= y0) return false;
      var n = 0;
      for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) n += oscuro[yy * W + xx];
      return n / ((x1 - x0) * (y1 - y0)) < .01;
    };
    var campos = [], usadas = {};
    lineas.forEach(function(A, ia) {
      lineas.forEach(function(B, ib) {
        if (ib <= ia || usadas[ib] && usadas[ia]) return;
        var alto = B.y0 - A.y1, ancho = A.x1 - A.x0;
        if (Math.abs(A.x0 - B.x0) > 2 * k || Math.abs(A.x1 - B.x1) > 2 * k || alto < 5 * k || alto > 80 * k) return;
        var m = 2 * k;
        if (!blanco(A.x0 + m, A.y1 + m, A.x1 - m, B.y0 - m)) return;
        var lado = function(xc) {
          for (var xx = Math.round(xc - 2 * k); xx <= Math.round(xc + 2 * k); xx++) {
            if (xx < 0 || xx >= W) continue;
            var n = 0, tot = 0;
            for (var yy = Math.round(A.y1); yy <= Math.round(B.y0); yy++) {
              tot++;
              n += oscuro[yy * W + xx];
            }
            if (tot && n / tot > .8) return true;
          }
          return false;
        };
        if (!lado(A.x0) || !lado(A.x1 - 1)) return;
        usadas[ia] = usadas[ib] = 1;
        var x = A.x0 / k, yy = A.y1 / k, w = ancho / k, h = alto / k;
        if (w <= 24 && Math.abs(w - h) < Math.max(3, w * .3)) campos.push({
          t: "casilla",
          x: x + 1,
          y: yy + 1,
          w: w - 2,
          h: h - 2
        }); else campos.push({
          t: "texto",
          x: x + 2,
          y: yy + 1.5,
          w: w - 4,
          h: h - 3
        });
      });
    });
    var cortos = tramos.filter(function(t) {
      var l = (t[1] - t[0]) / k;
      return l >= 6 && l <= 22;
    });
    cortos.forEach(function(t) {
      var lado = t[1] - t[0];
      var abajo = cortos.filter(function(u) {
        return Math.abs(u[0] - t[0]) <= 1 && Math.abs(u[1] - t[1]) <= 1 && Math.abs(u[2] - t[2] - lado) <= Math.max(2, lado * .15);
      })[0];
      if (!abajo) return;
      var x = t[0] / k, y = t[2] / k, s = lado / k;
      if (campos.some(function(c) {
        return Math.abs(c.x - x) < s && Math.abs(c.y - y) < s;
      })) return;
      if (blanco(t[0] + 2 * k, t[2] + 2 * k, t[1] - 2 * k, abajo[2] - 2 * k)) campos.push({
        t: "casilla",
        x: x + 1,
        y: y + 1,
        w: s - 2,
        h: s - 2
      });
    });
    lineas.forEach(function(L, i) {
      if (usadas[i] || (L.x1 - L.x0) / k < 50) return;
      var alto = 16 * k;
      if (!blanco(L.x0 + k, L.y0 - alto, L.x1 - k, L.y0 - k)) {
        alto = 11 * k;
        if (!blanco(L.x0 + k, L.y0 - alto, L.x1 - k, L.y0 - k)) return;
      }
      if (campos.some(function(c) {
        return c.t === "texto" && Math.abs(c.y + c.h - L.y0 / k) < 6 && c.x < L.x1 / k && c.x + c.w > L.x0 / k;
      })) return;
      campos.push({
        t: "texto",
        x: L.x0 / k,
        y: (L.y0 - alto) / k,
        w: (L.x1 - L.x0) / k,
        h: alto / k - 1
      });
    });
    return campos;
  }
  function rotuloCampo(e, ws) {
    var fila = function(w) {
      var cy = w.y + w.h / 2;
      return cy >= e.y - 3 && cy <= e.y + e.h + 5;
    };
    var juntar = function(l) {
      return l.map(function(w) {
        return w.t;
      }).join(" ").replace(/[\s:._–-]+$/, "").trim().slice(0, 60);
    };
    var grupo = function(l, haciaIzq) {
      if (!l.length) return [];
      var g = [ l[0] ];
      for (var i = 1; i < l.length; i++) {
        var a = g[g.length - 1], b = l[i], hueco = haciaIzq ? a.x - (b.x + b.w) : b.x - (a.x + a.w);
        if (hueco > Math.max(a.h, b.h) * 1.5) break;
        g.push(b);
      }
      return haciaIzq ? g.reverse() : g;
    };
    if (e.t === "casilla") {
      var der = ws.filter(function(w) {
        return fila(w) && w.x >= e.x + e.w - 1 && w.x - (e.x + e.w) < 40;
      }).sort(function(a, b) {
        return a.x - b.x;
      });
      var r = juntar(grupo(der, false));
      if (r) return r;
    }
    var izq = ws.filter(function(w) {
      return fila(w) && w.x + w.w <= e.x + 2 && e.x - (w.x + w.w) < 220;
    }).sort(function(a, b) {
      return b.x - a.x;
    });
    var t = juntar(grupo(izq, true));
    if (t) return t;
    var arriba = ws.filter(function(w) {
      var fondo = w.y + w.h;
      return fondo <= e.y + 2 && e.y - fondo < 14 && w.x < e.x + e.w && w.x + w.w > e.x;
    }).sort(function(a, b) {
      return a.x - b.x;
    });
    return juntar(arriba);
  }
  var crearForm = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Ubicarlos") return h.grupo("Ubicarlos", [ "Arrastrándolos sobre la página", "Que se detecten solos las líneas y recuadros en blanco" ]);
      if (rotulo === "Campos" || rotulo === "Cada campo" || /^Orden al pasar/.test(rotulo)) return "";
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.c = cont;
      this.campos = {};
      this.hist = [];
      this.adelante = [];
      this.nid = 1;
      this.tipo = "texto";
      this.selId = null;
      this.actual = 0;
      this.detectadas = {};
      this.cuenta = {};
      this.palCF = {};
      cont.innerHTML = '<div class="ed-barra" role="toolbar" aria-label="Campos">' + '<button type="button" data-tipo="mover" aria-label="Mover y elegir" title="Mover y elegir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l12 9-5 1 3 6-2 1-3-6-4 3z"/></svg></button>' + TIPOS_CF.map(function(t) {
        return '<button type="button" data-tipo="' + t[0] + '" aria-label="' + t[1] + '" title="' + t[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + t[2] + "</svg></button>";
      }).join("") + '<span class="ed-sep"></span><button type="button" data-hacer="deshacer" aria-label="Deshacer" title="Deshacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3"/></svg></button>' + '<button type="button" data-hacer="rehacer" aria-label="Rehacer" title="Rehacer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5"/><path d="M20 12H9a5 5 0 0 0 0 10h3"/></svg></button>' + '<button type="button" data-hacer="borrar" aria-label="Borrar el campo elegido" title="Borrar el campo elegido"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>' + '<div class="ed-props cf-props"></div>' + '<div class="firma-hoja"><div class="firma-nav"><button type="button" data-n="-1" aria-label="Página anterior">‹</button><span></span><button type="button" data-n="1" aria-label="Página siguiente">›</button></div><div class="ed-lienzo"></div></div>' + '<div class="ed-paginas"></div>';
      this.v = new VistaPaginas($(".ed-paginas", cont), {
        seleccion: false,
        decorar: function(it) {
          return self.decoDe(it);
        }
      });
      var recargar = function() {
        self.v.cargar(FM.archivos()).then(function() {
          self.ir(0);
          self.boton();
        });
      };
      FM.alCambiarArchivos(recargar);
      recargar();
      this.v.grilla.addEventListener("click", function(e) {
        var d = e.target.closest(".pag");
        if (d) self.ir(self.v.pos(+d.dataset.id) - self.actual);
      });
      $$(".firma-nav button", cont).forEach(function(b) {
        b.addEventListener("click", function() {
          self.ir(+b.dataset.n);
        });
      });
      $(".ed-barra", cont).addEventListener("click", function(e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.tipo) {
          self.tipo = b.dataset.tipo;
          self.selId = null;
          self.cambio();
        } else if (b.dataset.hacer === "deshacer") self.deshacer(); else if (b.dataset.hacer === "rehacer") self.rehacer(); else self.borrarSel();
      });
      FM.alCambiarOpcion(function() {
        if (self.auto()) self.detectar();
      });
      this.teclas = function(e) {
        if (!document.body.contains(self.c)) {
          document.removeEventListener("keydown", self.teclas);
          return;
        }
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest && e.target.closest(".sel-mod")) return;
        var k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === "z") {
          e.preventDefault();
          if (e.shiftKey) self.rehacer(); else self.deshacer();
        } else if ((e.ctrlKey || e.metaKey) && k === "y") {
          e.preventDefault();
          self.rehacer();
        } else if ((k === "delete" || k === "backspace") && self.selId) {
          e.preventDefault();
          self.borrarSel();
        }
      };
      document.addEventListener("keydown", this.teclas);
    },
    auto: function() {
      return /^Que se detecten/.test(FM.opcion("Ubicarlos") || "");
    },
    clave: function() {
      var it = this.v.items[this.actual];
      return it ? it.aid + ":" + it.p : null;
    },
    lista: function(k) {
      k = k || this.clave();
      return k ? this.campos[k] = this.campos[k] || [] : [];
    },
    obj: function(id) {
      var l = this.lista();
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    todos: function() {
      var c = this.campos, out = [];
      Object.keys(c).forEach(function(k) {
        out = out.concat(c[k]);
      });
      return out;
    },
    guardar: function() {
      this.hist.push(JSON.stringify([ this.campos, this.cuenta ]));
      this.adelante = [];
    },
    volver: function(de, a) {
      if (!de.length) return;
      a.push(JSON.stringify([ this.campos, this.cuenta ]));
      var x = JSON.parse(de.pop());
      this.campos = x[0];
      this.cuenta = x[1];
      this.selId = null;
      this.cambio();
    },
    deshacer: function() {
      this.volver(this.hist, this.adelante);
    },
    rehacer: function() {
      this.volver(this.adelante, this.hist);
    },
    movido: function() {
      if (this.hist[this.hist.length - 1] === JSON.stringify([ this.campos, this.cuenta ])) this.hist.pop();
    },
    borrarSel: function() {
      if (!this.selId) return;
      var id = this.selId, k = this.clave();
      this.guardar();
      this.campos[k] = this.lista(k).filter(function(o) {
        return o.id !== id;
      });
      this.selId = null;
      this.cambio();
    },
    nombreNuevo: function(t) {
      var usados = this.todos().map(function(o) {
        return o.nombre;
      }), n = 1;
      while (usados.indexOf(NOMBRE_CF[t] + " " + n) >= 0) n++;
      this.cuenta[t] = n;
      return NOMBRE_CF[t] + " " + n;
    },
    nuevo: function(t, x, y, w, h) {
      var o = {
        id: this.nid++,
        t: t,
        x: x,
        y: y,
        w: w,
        h: h,
        nombre: this.nombreNuevo(t),
        obligatorio: false,
        tam: 0,
        fuente: "Helvetica",
        ayuda: ""
      };
      if (t === "lista") o.opciones = [ "Opción 1", "Opción 2" ];
      if (t === "opcion") {
        o.grupo = this.ultimoGrupo || "Grupo 1";
        o.nombre = o.grupo;
        o.valor = "Opción " + (this.todos().filter(function(c) {
          return c.t === "opcion" && c.grupo === o.grupo;
        }).length + 1);
        this.ultimoGrupo = o.grupo;
      }
      if (t === "fecha") o.ayuda = "dd/mm/aaaa";
      this.lista().push(o);
      return o;
    },
    cambio: function() {
      var self = this;
      $$(".ed-barra [data-tipo]", this.c).forEach(function(b) {
        b.setAttribute("aria-pressed", b.dataset.tipo === self.tipo);
      });
      $('[data-hacer="deshacer"]', this.c).disabled = !this.hist.length;
      $('[data-hacer="rehacer"]', this.c).disabled = !this.adelante.length;
      $('[data-hacer="borrar"]', this.c).disabled = !this.selId;
      var f = $(".ed-fondo", this.c);
      if (f) f.dataset.herr = this.tipo === "mover" ? "mover" : "rect";
      this.pintar();
      this.pintarProps();
      this.v.decorarTodo();
      this.boton();
    },
    ir: function(delta) {
      var n = this.v.items.length, self = this, l = $(".ed-lienzo", this.c);
      $(".firma-nav", this.c).hidden = n < 2;
      if (this.v && this.v.grilla) this.v.grilla.hidden = n === 1;
      if (!n) {
        l.innerHTML = "";
        $(".firma-nav span", this.c).textContent = "";
        this.cambio();
        return;
      }
      this.actual = Math.max(0, Math.min(n - 1, this.actual + delta));
      this.selId = null;
      var it = this.v.items[this.actual], pedido = this.pedido = {};
      $(".firma-nav span", this.c).textContent = "Página " + (this.actual + 1) + " de " + n;
      $$(".pag", this.v.grilla).forEach(function(d, i) {
        d.classList.toggle("actual", i === self.actual);
      });
      var listo = function(c) {
        if (pedido !== self.pedido) return;
        c.style.width = "100%";
        l.innerHTML = "";
        var w = document.createElement("div");
        w.className = "lienzo firma-fondo ed-fondo";
        w.appendChild(c);
        var capas = document.createElement("div");
        capas.className = "ed-capas";
        w.appendChild(capas);
        l.appendChild(w);
        self.fondo = c;
        self.vw = +c.dataset.anchoPt;
        self.vh = +c.dataset.altoPt;
        self.punteros(w);
        self.cambio();
        if (self.auto()) self.detectar();
      };
      if (it.a.tipo === "img") {
        lienzoImagen(it.a, 2e3, .75).then(listo);
      } else FMMotor.dibujar(it.a, it.p, 820, 0).then(listo);
    },
    detectar: function() {
      var self = this, nuevos = 0, cadena = Promise.resolve(), hubo = false;
      this.v.items.forEach(function(it) {
        var k = it.aid + ":" + it.p;
        if (self.detectadas[k]) return;
        self.detectadas[k] = 1;
        cadena = cadena.then(function() {
          var dib = it.a.tipo === "img" ? lienzoImagen(it.a, 2e3, .75) : FMMotor.dibujar(it.a, it.p, 1100 / (window.devicePixelRatio || 1), 0);
          var pal = it.a.tipo === "pdf" ? self.palCF[it.aid] = self.palCF[it.aid] || FMMotor.palabras(it.a).then(function(r) {
            return r.palabras;
          }, function() {
            return [];
          }) : Promise.resolve([]);
          return Promise.all([ dib, pal ]).then(function(r) {
            var c = r[0], vw = +c.dataset.anchoPt, vh = +c.dataset.altoPt;
            var ws = r[1].filter(function(w) {
              return w.p === it.p;
            }).map(function(w) {
              return {
                t: w.t,
                x: w.x * vw,
                y: w.y * vh,
                w: w.w * vw,
                h: w.h * vh
              };
            });
            var enc = detectarCampos(c, vw, vh);
            enc.sort(function(p, q) {
              return Math.abs(p.y - q.y) > 4 ? p.y - q.y : p.x - q.x;
            });
            if (!enc.length) return;
            if (!hubo) {
              self.guardar();
              hubo = true;
            }
            var antes = self.actual;
            self.actual = self.v.items.indexOf(it);
            enc.forEach(function(e) {
              var rot = rotuloCampo(e, ws), t = e.t, n = sinAcentos(rot.toLowerCase());
              if (t === "texto" && /\b(fecha|date)\b/.test(n)) t = "fecha"; else if (t === "texto" && /\b(firma|firmar|signature|sign)\b/.test(n)) t = "firma";
              var o = self.nuevo(t, e.x, e.y, e.w, e.h);
              if (rot) {
                var usados = self.todos().filter(function(x) {
                  return x !== o;
                }).map(function(x) {
                  return x.nombre;
                }), nom = rot, k = 2;
                while (usados.indexOf(nom) >= 0) nom = rot + " " + k++;
                o.nombre = nom;
              }
              nuevos++;
            });
            self.actual = antes;
          });
        });
      });
      cadena.then(function() {
        self.cambio();
        if (hubo) FM.aviso(nuevos === 1 ? "Se detectó 1 campo." : "Se detectaron " + nuevos + " campos.");
      });
      return cadena;
    },
    pintar: function() {
      var w = $(".ed-fondo", this.c);
      if (!w || !this.vw) return;
      var sel = this.selId && this.obj(this.selId), self = this, asa = "";
      if (sel) asa = '<span class="ed-asa" data-asa="esq" style="left:' + (sel.x + sel.w) / this.vw * 100 + "%;top:" + (sel.y + sel.h) / this.vh * 100 + '%"></span>';
      $(".ed-capas", w).innerHTML = svgCampos(this.lista(), this.vw, this.vh, this.selId) + asa;
    },
    aPt: function(e) {
      var r = this.fondo.getBoundingClientRect();
      return [ (e.clientX - r.left) / r.width * this.vw, (e.clientY - r.top) / r.height * this.vh ];
    },
    tocado: function(p) {
      var l = this.lista();
      for (var i = l.length - 1; i >= 0; i--) {
        var o = l[i];
        if (p[0] >= o.x - 3 && p[0] <= o.x + o.w + 3 && p[1] >= o.y - 3 && p[1] <= o.y + o.h + 3) return o;
      }
      return null;
    },
    punteros: function(w) {
      var self = this, op = null;
      w.addEventListener("pointerdown", function(e) {
        if (e.button) return;
        var p = self.aPt(e), asa = e.target.closest(".ed-asa"), o = self.tocado(p);
        if (asa && self.selId) {
          var s = self.obj(self.selId);
          self.guardar();
          op = {
            tipo: "asa",
            o: s,
            ini: Object.assign({}, s),
            p: p
          };
        } else if (o) {
          self.selId = o.id;
          self.guardar();
          op = {
            tipo: "mover",
            o: o,
            ini: Object.assign({}, o),
            p: p
          };
          self.cambio();
        } else if (self.tipo === "mover") {
          self.selId = o ? o.id : null;
          self.cambio();
          return;
        } else {
          self.guardar();
          var n = self.nuevo(self.tipo, p[0], p[1], 0, 0);
          op = {
            tipo: "crear",
            o: n,
            p: p
          };
        }
        w.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      w.addEventListener("pointermove", function(e) {
        if (!op) return;
        var p = self.aPt(e), o = op.o, dx = p[0] - op.p[0], dy = p[1] - op.p[1];
        if (op.tipo === "crear") {
          o.x = Math.min(op.p[0], p[0]);
          o.y = Math.min(op.p[1], p[1]);
          o.w = Math.abs(dx);
          o.h = Math.abs(dy);
        } else if (op.tipo === "mover") {
          o.x = op.ini.x + dx;
          o.y = op.ini.y + dy;
        } else {
          o.w = Math.max(6, op.ini.w + dx);
          o.h = Math.max(6, op.ini.h + dy);
          if (o.t === "casilla" || o.t === "opcion") o.h = o.w;
        }
        self.pintar();
      });
      var fin = function() {
        if (!op) return;
        var o = op.o, t = op.tipo;
        op = null;
        if (t === "crear") {
          if (Math.max(o.w, o.h) < 4) {
            var m = MEDIDA_CF[o.t];
            o.w = m[0];
            o.h = m[1];
            o.x -= o.t === "casilla" || o.t === "opcion" ? m[0] / 2 : 0;
            o.y -= m[1] / 2;
          }
          if (o.t === "casilla" || o.t === "opcion") o.h = o.w = Math.max(6, Math.min(o.w, o.h) || o.w);
          self.selId = o.id;
          if (o.t !== "opcion") self.tipo = "mover";
        } else self.movido();
        self.cambio();
      };
      w.addEventListener("pointerup", fin);
      w.addEventListener("pointercancel", fin);
    },
    pintarProps: function() {
      var self = this, caja = $(".cf-props", this.c), o = this.selId && this.obj(this.selId);
      if (!o) {
        var t = TIPOS_CF.filter(function(x) {
          return x[0] === self.tipo;
        })[0];
        caja.innerHTML = '<p class="ed-ayuda">' + (t ? "<b>" + t[1] + "</b> Arrastrá sobre la página, o tocá donde va." : "<b>Mover y elegir</b> Tocá un campo para elegirlo y ver sus datos.") + "</p>";
        return;
      }
      var tipo = TIPOS_CF.filter(function(x) {
        return x[0] === o.t;
      })[0][1];
      var h = '<p class="ed-ayuda"><b>' + tipo + '</b></p><div class="ed-campos">';
      if (o.t === "opcion") h += '<label class="ed-num">Grupo <input type="text" data-p="grupo" value="' + escXml(o.grupo) + '"></label><label class="ed-num">Valor <input type="text" data-p="valor" value="' + escXml(o.valor) + '"></label>'; else h += '<label class="ed-num">Nombre <input type="text" data-p="nombre" value="' + escXml(o.nombre) + '"></label>';
      h += '<label class="ed-check"><input type="checkbox" data-p="obligatorio"' + (o.obligatorio ? " checked" : "") + "> Obligatorio</label>";
      if (o.t === "texto" || o.t === "lista" || o.t === "fecha") {
        h += '<div class="ed-elegir" role="radiogroup" aria-label="Letra">' + Object.keys(FAMILIA).map(function(f) {
          return '<button type="button" role="radio" aria-checked="' + (o.fuente === f) + '" data-fuente="' + f + '" style="font-family:' + FAMILIA[f].replace(/"/g, "") + '">' + f + "</button>";
        }).join("") + "</div>";
        h += '<label class="ed-num">Tamaño <input type="number" data-paso min="4" max="72" step="1" placeholder="Automático" value="' + (o.tam || "") + '" data-p="tam"> pt</label>';
      }
      if (o.t === "lista") h += '<label class="ed-num">Opciones <input type="text" data-p="opciones" value="' + escXml(o.opciones.join(", ")) + '"></label>';
      h += '<label class="ed-num">Texto de ayuda <input type="text" data-p="ayuda" value="' + escXml(o.ayuda || "") + '"></label></div>';
      caja.innerHTML = h;
      caja.onclick = function(e) {
        var b = e.target.closest("[data-fuente]");
        if (b) {
          self.guardar();
          o.fuente = b.dataset.fuente;
          self.cambio();
        }
      };
      caja.onchange = function(e) {
        var t = e.target, p = t.dataset.p;
        if (!p) return;
        self.guardar();
        if (p === "obligatorio") o.obligatorio = t.checked; else if (p === "tam") o.tam = Math.max(0, Math.min(72, +t.value || 0)); else if (p === "opciones") o.opciones = t.value.split(",").map(function(x) {
          return x.trim();
        }).filter(Boolean); else if (p === "grupo") {
          var viejo = o.grupo, nuevo = t.value.trim() || viejo;
          o.grupo = o.nombre = self.ultimoGrupo = nuevo;
        } else if (p === "nombre") {
          var nn = t.value.trim();
          if (nn && !self.todos().some(function(c) {
            return c !== o && c.t !== "opcion" && c.nombre === nn;
          })) o.nombre = nn; else if (nn && nn !== o.nombre) {
            setTimeout(function() {
              FM.dialogo({
                titulo: "Nombre en uso",
                texto: "No se puede usar «" + nn + "»: ya lo tiene otro campo.",
                alCerrar: function() {
                  if (self.todos().indexOf(o) >= 0) {
                    self.selId = o.id;
                    self.cambio();
                  }
                  var ci = $('[data-p="nombre"]', self.c);
                  if (ci) {
                    ci.focus();
                    ci.select();
                  }
                }
              });
            }, 0);
          }
        } else o[p] = t.value;
        self.movido();
        self.cambio();
      };
    },
    decoDe: function(it) {
      var l = this.campos[it.aid + ":" + it.p];
      return l && l.length ? {
        camposNuevos: l
      } : null;
    },
    decorar: function(arch, pagina) {
      var a = FM.archivos()[arch];
      return a ? this.decoDe({
        aid: a.id,
        p: pagina
      }) : null;
    },
    boton: function() {
      FM.botonHabilitado(FM.archivos().length > 0 && this.todos().length > 0);
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), salidas = [];
      arch.forEach(function(a, f) {
        var lista = [];
        self.v.items.forEach(function(it) {
          if (it.aid !== a.id) return;
          (self.campos[it.aid + ":" + it.p] || []).slice().sort(function(p, q) {
            return Math.abs(p.y - q.y) > 4 ? p.y - q.y : p.x - q.x;
          }).forEach(function(o) {
            lista.push(Object.assign({
              pagina: a.tipo === "pdf" ? it.p : 0
            }, o));
          });
        });
        if (!lista.length) return;
        var nombre = base(a.file.name) + "-formulario.pdf";
        if (a.tipo === "pdf") salidas.push({
          nombre: nombre,
          doc: f,
          camposNuevos: lista
        }); else salidas.push({
          nombre: nombre,
          items: [ {
            f: f,
            p: 0,
            giro: 0
          } ],
          camposNuevos: lista
        });
      });
      if (!salidas.length) return;
      return FM.procesar(salidas, {
        zip: true,
        nombreZip: salidas.length + "-pdf-formularios.zip"
      });
    }
  };
  var reconocer = {
    opcion: function(rotulo, valor, h) {
      if (rotulo === "Idioma") return h.varias("Idioma", [ "Se detecta solo" ].concat(Object.keys(FMMotor.IDIOMAS_OCR)));
      if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
      if (rotulo === "Páginas que ya tienen texto") return h.grupo("Páginas que ya tienen texto", [ "Dejarlas como están", "Reconocerlas de nuevo" ]);
      if (rotulo === "Páginas torcidas") return h.grupo("Páginas torcidas", [ "Enderezarlas antes", "Dejarlas como están" ]);
      if (rotulo === "Resultado") return h.grupo("Resultado", [ "PDF con el texto que se puede buscar", "Solo un archivo de texto", "También un archivo de texto aparte" ]);
      return null;
    },
    montar: function(cont) {
      var self = this;
      this.conTexto = {};
      this.blanco = {};
      this.v = montarVista(cont, {
        seleccion: false,
        nuevasMarcadas: function() {
          return /^Elegir/.test(FM.opcion("Páginas") || "");
        },
        decorar: function(it) {
          return self.conTexto[it.aid + ":" + it.p] ? {
            etiqueta: "Ya tiene texto"
          } : null;
        },
        alCambiar: function() {
          self.boton();
        }
      });
      var revisar = function() {
        FM.archivos().forEach(function(a) {
          if (a.revisado) return;
          a.revisado = true;
          a.revisando = true;
          if (a.tipo !== "pdf") {
            createImageBitmap(a.file, {
              resizeWidth: 60,
              resizeQuality: "low"
            }).then(function(bm) {
              var c = document.createElement("canvas");
              c.width = bm.width;
              c.height = bm.height;
              var x = c.getContext("2d");
              x.fillStyle = "#fff";
              x.fillRect(0, 0, c.width, c.height);
              x.drawImage(bm, 0, 0);
              bm.close();
              var d = x.getImageData(0, 0, c.width, c.height).data, os = 0;
              for (var i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 690) os++;
              if (os / (d.length / 4) < .004) self.blanco[a.id + ":0"] = 1;
            }).catch(function() {}).then(function() {
              a.revisando = false;
              self.boton();
            });
            return;
          }
          var pr = FMMotor.palabras(a);
          var pb = FMMotor.contarPaginas(a).then(function(n) {
            var l = [];
            for (var k = 0; k < n; k++) l.push(k);
            return Promise.all(l.map(function(k) {
              return FMMotor.enBlanco(a, k).then(function(b) {
                if (b) self.blanco[a.id + ":" + k] = 1;
              }, function() {});
            }));
          }, function() {});
          Promise.all([ pr.catch(function() {}), pb ]).then(fin, fin);
          function fin() {
            a.revisando = false;
            setTimeout(function() {
              self.boton();
            }, 0);
          }
          pr.then(function(r) {
            var n = {};
            r.palabras.forEach(function(w) {
              n[w.p] = (n[w.p] || 0) + 1;
            });
            Object.keys(n).forEach(function(p) {
              if (n[p] > 3) self.conTexto[a.id + ":" + p] = 1;
            });
            self.v.decorarTodo();
          }, function() {});
        });
      };
      FM.alCambiarArchivos(function() {
        setTimeout(revisar, 300);
      });
      setTimeout(revisar, 300);
      var cambio = function() {
        var elegir = /^Elegir/.test(FM.opcion("Páginas") || "");
        self.v.conf.seleccion = elegir;
        if (elegir !== !!self.eligiendo) {
          var v = self.v;
          v.sel = {};
          if (elegir) v.items.forEach(function(it) {
            v.sel[it.id] = 1;
          });
          v.pintarMarcas();
        }
        self.eligiendo = elegir;
        self.boton();
      };
      FM.alCambiarOpcion(cambio);
      cambio();
    },
    boton: function() {
      var auto = FM.multi("Idioma").indexOf("Se detecta solo") >= 0, self = this, v = this.v, arch = FM.archivos();
      var rehacer = /^Reconocerlas/.test(FM.opcion("Páginas que ya tienen texto") || ""), listos = arch.length && arch.every(function(a) {
        return a.revisado && !a.revisando;
      });
      var elegidas = v ? v.items.filter(function(it) {
        return !self.eligiendo || v.sel[it.id];
      }) : [];
      if (listos && elegidas.length && elegidas.every(function(it) {
        return self.blanco[it.aid + ":" + it.p];
      })) {
        nada(this, this.eligiendo ? "Las páginas elegidas están en blanco: no hay texto que reconocer." : elegidas.length === 1 ? "La página está en blanco: no hay texto que reconocer." : "Todas las páginas están en blanco: no hay texto que reconocer.");
        return;
      }
      if (!rehacer && listos && elegidas.length && elegidas.every(function(it) {
        return self.conTexto[it.aid + ":" + it.p];
      })) {
        nada(this, this.eligiendo ? "Las páginas elegidas ya tienen texto: no hay nada que reconocer." : elegidas.length === 1 ? "La página ya tiene texto: no hay nada que reconocer." : "Todas las páginas ya tienen texto: no hay nada que reconocer.");
        return;
      }
      nada(this, null);
      FM.botonHabilitado(FM.archivos().length > 0 && (auto || FM.multi("Idioma").length > 0) && (!this.eligiendo || this.v.marcadas().length > 0));
    },
    procesar: function() {
      var self = this, arch = FM.archivos(), v = this.v;
      var auto = FM.multi("Idioma").indexOf("Se detecta solo") >= 0, elegidos = FM.multi("Idioma").map(function(n) {
        return FMMotor.IDIOMAS_OCR[n];
      });
      var rehacer = /^Reconocerlas/.test(FM.opcion("Páginas que ya tienen texto") || ""), enderezar = /^Enderezarlas/.test(FM.opcion("Páginas torcidas") || "Enderezarlas");
      var conTxt = /^También/.test(FM.opcion("Resultado") || ""), soloTxt = /^Solo un archivo de texto/.test(FM.opcion("Resultado") || ""), elegir = this.eligiendo;
      return FM.procesar([], {
        zip: true,
        nombreZip: arch.length < 2 ? nombreBase() + "-con-texto.zip" : arch.length + "-pdf-con-texto.zip",
        preparar: function(avance, cancelado) {
          var fuentes = arch.slice(), salidas = [], txts = [], tareas = [], idiomas = auto ? null : elegidos.join("+"), hechas = 0;
          arch.forEach(function(a, f) {
            var its = v.items.filter(function(it) {
              return it.aid === a.id;
            });
            var s0 = {
              nombre: base(a.file.name) + "-con-texto.pdf",
              items: [],
              textoOculto: [],
              paginasTexto: []
            };
            its.forEach(function(it, k) {
              var va = (!elegir || v.sel[it.id]) && (rehacer || !self.conTexto[a.id + ":" + it.p]) && !self.blanco[a.id + ":" + (a.tipo === "pdf" ? it.p : 0)];
              s0.items.push({
                f: f,
                p: a.tipo === "pdf" ? it.p : 0,
                giro: 0
              });
              s0.paginasTexto.push(null);
              if (va) tareas.push({
                s: s0,
                k: k,
                a: a,
                it: it,
                conTexto: !!self.conTexto[a.id + ":" + it.p]
              }); else s0.paginasTexto[k] = a.tipo === "pdf" ? {
                a: a,
                p: it.p
              } : "";
            });
            salidas.push(s0);
          });
          if (!tareas.length) throw {
            codigo: "sin-ocr"
          };
          var cadena = Promise.resolve();
          var imagenDe = function(t) {
            var p = t.a.tipo === "pdf" ? aImagenLectura(t.a, t.it.p).then(function(r) {
              return createImageBitmap(r.blob).then(function(bm) {
                return {
                  bm: bm,
                  blob: r.blob,
                  wpt: r.w,
                  hpt: r.h,
                  ppp: r.ppp
                };
              });
            }) : createImageBitmap(t.a.file, {
              imageOrientation: "from-image"
            }).then(function(bm) {
              return {
                bm: bm,
                blob: null,
                wpt: bm.width * .75,
                hpt: bm.height * .75
              };
            });
            return p.then(function(o) {
              if (!enderezar) return o;
              return FMMotor.orientacion(t.a, t.a.tipo === "pdf" ? t.it.p : 0, function(h, tt) {
                avance(0, 0, "Descargando el detector de orientación: " + Math.round(h / tt * 100) + " %.");
              }).catch(function() {
                return 0;
              }).then(function(g) {
                g = ((g || 0) % 360 + 360) % 360;
                if (!g) return o;
                return FMMotor.girar90(o.bm, g).then(function(bm2) {
                  return {
                    bm: bm2,
                    blob: null,
                    wpt: g % 180 ? o.hpt : o.wpt,
                    hpt: g % 180 ? o.wpt : o.hpt,
                    giro: g,
                    ppp: o.ppp
                  };
                });
              });
            }).then(function(o) {
              var medir = enderezar ? FMMotor.inclinacionImagen(o.bm) : Promise.resolve(0);
              return medir.then(function(g) {
                var ang = Math.abs(g) >= .3 ? g : 0, cambia = ang || o.giro;
                var jpg = t.a.tipo === "pdf" ? cambia || t.conTexto ? Math.min(1, 200 / (o.ppp || 300)) : 0 : cambia ? 1 : 0;
                if (!ang && !jpg && o.blob) {
                  var w = o.bm.width, h = o.bm.height;
                  o.bm.close();
                  return {
                    png: o.blob,
                    w: w,
                    h: h,
                    ang: 0,
                    wpt: o.wpt,
                    hpt: o.hpt
                  };
                }
                return FMMotor.girarImagen(o.bm, ang, jpg).then(function(r) {
                  return {
                    png: r.png,
                    w: r.w,
                    h: r.h,
                    ang: ang,
                    wpt: o.wpt,
                    hpt: o.hpt,
                    jpg: r.jpg,
                    jw: r.jw
                  };
                });
              });
            });
          };
          tareas.forEach(function(t, i) {
            cadena = cadena.then(function() {
              if (cancelado()) throw {
                codigo: "cancelado"
              };
              return imagenDe(t).then(function(o) {
                return o.png.arrayBuffer().then(function(ab) {
                  var pasos = Promise.resolve();
                  if (!idiomas) {
                    pasos = FMMotor.ocrIdiomaAuto(new Uint8Array(ab), o.w, o.h, function(tx) {
                      if (tx) avance(0, 0, tx);
                    }).then(function(l) {
                      idiomas = l;
                    });
                  }
                  return pasos.then(function() {
                    return FMMotor.ocrIniciar(idiomas, function(tx) {
                      if (tx) avance(0, 0, tx);
                    });
                  }).then(function() {
                    avance(hechas, tareas.length, "Reconociendo el texto… Página " + (hechas + 1) + " de " + tareas.length + ".");
                    return FMMotor.ocrReconocer(new Uint8Array(ab), o.w, o.h);
                  }).then(function(r) {
                    t.s.paginasTexto[t.k] = r.texto;
                    t.s.textoOculto.push({
                      pagina: t.k,
                      palabras: r.palabras.map(function(w) {
                        return {
                          t: w.t,
                          x: w.x,
                          y: w.y,
                          w: w.w,
                          h: w.h,
                          r: w.renglon,
                          pegado: w.pegado
                        };
                      })
                    });
                    if (o.jpg) {
                      fuentes.push({
                        file: new File([ o.jpg ], "p.jpg", {
                          type: "image/jpeg"
                        }),
                        tipo: "img",
                        ppp: 72 * o.jw / o.wpt
                      });
                      t.s.items[t.k] = {
                        f: fuentes.length - 1,
                        p: 0,
                        giro: 0
                      };
                    }
                  });
                }).then(function() {
                  hechas++;
                  avance(hechas, tareas.length, "Reconociendo el texto… Página " + Math.min(hechas + 1, tareas.length) + " de " + tareas.length + ".");
                });
              });
            });
          });
          return cadena.then(function() {
            var faltan = Promise.resolve();
            salidas.forEach(function(s) {
              s.paginasTexto.forEach(function(x, k) {
                if (x && typeof x === "object") faltan = faltan.then(function() {
                  return FMMotor.textoPagina(x.a, x.p).then(function(tx) {
                    s.paginasTexto[k] = tx;
                  }, function() {
                    s.paginasTexto[k] = "";
                  });
                });
              });
            });
            return faltan;
          }).then(function() {
            if (soloTxt) return [];
            var plan = salidas.map(function(s) {
              return {
                nombre: s.nombre,
                items: s.items,
                textoOculto: s.textoOculto
              };
            });
            return FMMotor.ejecutar(fuentes, plan, {});
          }).then(function(res) {
            var listos = res.slice();
            if (conTxt || soloTxt) salidas.forEach(function(s) {
              listos.push({
                nombre: s.nombre.replace(/\.pdf$/, ".txt"),
                bytes: (new TextEncoder).encode(s.paginasTexto.map(function(x) {
                  return x || "";
                }).join("\n\n"))
              });
            });
            return {
              listos: listos
            };
          });
        }
      });
    }
  };
  function tamCuerpo(paginas) {
    var n = {};
    paginas.forEach(function(pg) {
      pg.renglones.forEach(function(r) {
        r.piezas.forEach(function(p) {
          var k = Math.round(p.tam * 2) / 2;
          n[k] = (n[k] || 0) + p.t.length;
        });
      });
    });
    var mejor = 11, max = -1;
    Object.keys(n).forEach(function(k) {
      if (n[k] > max) {
        max = n[k];
        mejor = +k;
      }
    });
    return mejor;
  }
  function celdasDe(r) {
    var out = [], act = null;
    r.piezas.forEach(function(p, i) {
      var hueco = i ? p.x - (r.piezas[i - 1].x + r.piezas[i - 1].w) : 0;
      if (!act || hueco > Math.max(p.tam * .9, 5)) {
        act = {
          x: p.x,
          x1: p.x + p.w,
          t: p.t
        };
        out.push(act);
      } else {
        act.t += (hueco > p.tam * .18 && !/\s$/.test(act.t) ? " " : "") + p.t;
        act.x1 = p.x + p.w;
      }
    });
    out.forEach(function(c) {
      c.t = c.t.replace(/\s+/g, " ").trim();
    });
    return out.filter(function(c) {
      return c.t;
    });
  }
  function filasVisuales(palabras) {
    var filas = [];
    palabras.slice().sort(function(p, q) {
      return p.y + p.h / 2 - (q.y + q.h / 2);
    }).forEach(function(w) {
      var c = w.y + w.h / 2, f = filas.filter(function(r) {
        return Math.abs(r.c - c) < Math.min(r.h, w.h) * .5;
      })[0];
      if (!f) {
        f = {
          c: c,
          h: w.h,
          n: 0,
          id: "f" + filas.length
        };
        filas.push(f);
      }
      f.c = (f.c * f.n + c) / (f.n + 1);
      f.h = Math.max(f.h, w.h);
      f.n++;
      w.renglon = f.id;
    });
  }
  function tablasDe(pg) {
    var rs = pg.renglones, out = [], i = 0;
    while (i < rs.length) {
      var c0 = celdasDe(rs[i]);
      if (c0.length < 2) {
        i++;
        continue;
      }
      var j = i + 1, grupo = [ c0 ];
      while (j < rs.length) {
        var cj = celdasDe(rs[j]), salto = rs[j].y - rs[j - 1].base;
        var cont = cj.length > 0 && cj.length < grupo[0].length && salto < rs[j].tam * 1 && cj[0].x > grupo[0][0].x + 14;
        if (cj.length < 2 && !cont || salto > rs[j].tam * 2.6) break;
        cj.cont = cont;
        grupo.push(cj);
        j++;
      }
      if (grupo.length >= 2) {
        var inicios = [];
        grupo.forEach(function(f) {
          f.forEach(function(c) {
            var k = inicios.filter(function(x) {
              return Math.abs(x.x - c.x) < 14 || c.x < x.x1 && c.x1 > x.x;
            })[0];
            if (k) {
              k.n++;
              k.x = Math.min(k.x, c.x);
              k.x1 = Math.max(k.x1, c.x1);
            } else inicios.push({
              x: c.x,
              x1: c.x1,
              n: 1
            });
          });
        });
        inicios.sort(function(a, b) {
          return a.x - b.x;
        });
        if (inicios.length >= 2 && inicios.filter(function(k) {
          return k.n >= 2;
        }).length >= 2) {
          var filas = grupo.map(function(f) {
            var fila = inicios.map(function() {
              return "";
            });
            f.forEach(function(c) {
              var k = 0;
              inicios.forEach(function(col, q) {
                if (c.x >= col.x - 14) k = q;
              });
              fila[k] = fila[k] ? fila[k] + " " + c.t : c.t;
            });
            return fila;
          });
          var unidas = [];
          filas.forEach(function(f, q) {
            var ant = unidas[unidas.length - 1];
            if (grupo[q].cont && ant) f.forEach(function(v, k) {
              if (v) ant[k] = ant[k] ? ant[k] + " " + v : v;
            }); else unidas.push(f);
          });
          filas = unidas;
          if (filas.length < 2) {
            i++;
            continue;
          }
          out.push({
            desde: i,
            hasta: j - 1,
            columnas: inicios,
            filas: filas,
            tam: rs[i].tam
          });
          i = j;
          continue;
        }
      }
      i++;
    }
    return out;
  }
  function bloquesWord(paginas, aspecto) {
    var cuerpo = tamCuerpo(paginas), bloques = [];
    var tamsTitulo = [];
    paginas.forEach(function(pg) {
      pg.renglones.forEach(function(r) {
        if (r.tam >= cuerpo * 1.18) {
          var k = Math.round(r.tam);
          if (tamsTitulo.indexOf(k) < 0) tamsTitulo.push(k);
        }
      });
    });
    tamsTitulo.sort(function(a, b) {
      return b - a;
    });
    var estiloDe = function(tam) {
      if (tam < cuerpo * 1.18) return null;
      var k = tamsTitulo.indexOf(Math.round(tam));
      return "Titulo" + Math.min(3, k + 1);
    };
    var corridasDe = function(r) {
      var out = [];
      r.piezas.forEach(function(p, i) {
        var esp = i && p.x - (r.piezas[i - 1].x + r.piezas[i - 1].w) > p.tam * .18 && !/\s$/.test(r.piezas[i - 1].t) && !/^\s/.test(p.t) ? " " : "";
        var u = out[out.length - 1], tam = Math.round(p.tam * 2) / 2;
        if (u && u.neg === !!p.neg && u.cur === !!p.cur && u.tam === tam && u.letra === p.letra && u.color === (p.color || null)) u.t += esp + p.t; else out.push({
          t: esp + p.t,
          neg: !!p.neg,
          cur: !!p.cur,
          tam: tam,
          letra: p.letra,
          color: p.color || null
        });
      });
      return out;
    };
    var viñeta = /^\s*([•·▪◦‣\-–—*]|\d{1,3}[.)]|[a-z][.)])\s/;
    paginas.forEach(function(pg, np) {
      if (np) bloques.push({
        tipo: "salto"
      });
      if (pg.escaneada && pg.imagenPagina) {
        bloques.push({
          tipo: "imagen",
          png: pg.imagenPagina,
          w: pg.ancho,
          h: pg.alto
        });
        return;
      }
      var izq = pg.renglones.length ? Math.min.apply(null, pg.renglones.map(function(r) {
        return r.x;
      })) : 72;
      var der = pg.renglones.length ? Math.max.apply(null, pg.renglones.map(function(r) {
        return r.x + r.w;
      })) : pg.ancho - 72;
      var tablas = tablasDe(pg), enTabla = {};
      tablas.forEach(function(t) {
        for (var k = t.desde; k <= t.hasta; k++) enTabla[k] = t;
      });
      var cosas = [], par = null, ultimoFin = 0;
      var cerrar = function() {
        if (par) {
          cosas.push(par);
          par = null;
        }
      };
      pg.renglones.forEach(function(r, k) {
        var t = enTabla[k];
        if (t) {
          cerrar();
          if (t.desde === k) cosas.push({
            y: r.y,
            fin: pg.renglones[t.hasta].base,
            tabla: t
          });
          return;
        }
        var est = estiloDe(r.tam), centro = Math.abs(r.x + r.w / 2 - (izq + der) / 2) < (der - izq) * .04 && r.x - izq > (der - izq) * .08;
        var sigue = par && !par.cerrado && est === par.estilo && Math.abs(r.tam - par.tam) < par.tam * .12 && r.y - par.fin < r.tam * .9 && !viñeta.test(r.texto) && centro === par.centro && Math.abs(r.x - par.x) < r.tam * 2.5;
        if (sigue) {
          var u = par.corridas[par.corridas.length - 1];
          if (/[-‐]$/.test(u.t) && /^[a-záéíóúñü]/.test(r.texto)) u.t = u.t.replace(/[-‐]$/, ""); else u.t += " ";
          par.corridas = par.corridas.concat(corridasDe(r));
          par.fin = r.base;
          par.lineas++;
          return;
        }
        cerrar();
        par = {
          y: r.y,
          fin: r.base,
          x: r.x,
          tam: r.tam,
          estilo: est,
          centro: centro,
          corridas: corridasDe(r),
          lineas: 1
        };
      });
      cerrar();
      pg.imagenes.forEach(function(im) {
        cosas.push({
          y: im.y,
          fin: im.y + im.h,
          imagen: im
        });
      });
      cosas.sort(function(a, b) {
        return a.y - b.y;
      });
      ultimoFin = cosas.length ? Math.min(cosas[0].y, 72) : 0;
      cosas.forEach(function(c) {
        var antes = aspecto ? Math.max(0, c.y - ultimoFin - (c.tabla || c.imagen ? 0 : (c.tam || cuerpo) * .25)) : null;
        if (c.tabla) {
          var anchos = c.tabla.columnas.map(function(col, q) {
            var sig = c.tabla.columnas[q + 1];
            return sig ? sig.x - col.x : Math.max(der, col.x1 || 0) - col.x + 12;
          });
          bloques.push({
            tipo: "tabla",
            filas: c.tabla.filas,
            anchos: anchos,
            tam: Math.round(c.tabla.tam * 2) / 2
          });
        } else if (c.imagen) {
          bloques.push({
            tipo: "imagen",
            lienzo: c.imagen.lienzo,
            w: c.imagen.w,
            h: c.imagen.h,
            alin: Math.abs(c.imagen.x + c.imagen.w / 2 - pg.ancho / 2) < pg.ancho * .05 ? "center" : null,
            antes: antes
          });
        } else {
          bloques.push({
            tipo: "p",
            estilo: c.estilo,
            alin: c.centro ? "center" : null,
            corridas: c.corridas,
            antes: antes,
            sangria: aspecto && !c.centro ? Math.max(0, c.x - izq) : 0
          });
        }
        ultimoFin = c.fin;
      });
    });
    return bloques;
  }
  function pngDe(lienzo) {
    return new Promise(function(ok) {
      lienzo.toBlob(function(b) {
        b.arrayBuffer().then(function(a) {
          ok(new Uint8Array(a));
        });
      }, "image/png");
    });
  }
  function pdfAOffice(destino) {
    var ext = {
      word: "docx",
      excel: "xlsx",
      powerpoint: "pptx"
    }[destino];
    return {
      opcion: function(rotulo, valor, h) {
        if (rotulo === "Páginas") return h.grupo("Páginas", [ "Todas", "Elegir cuáles" ]);
        if (rotulo === "Páginas escaneadas") return h.grupo("Páginas escaneadas", [ "Reconocer el texto para poder editarlo", "Dejarlas como imagen" ]);
        if (rotulo === "Idioma del texto escaneado") return h.grupo("Idioma del texto escaneado", [ "Se detecta solo" ].concat(Object.keys(FMMotor.IDIOMAS_OCR)));
        if (rotulo === "Salida") return h.grupo("Salida", [ "Archivos sueltos", "Todos juntos en un ZIP" ]);
        if (rotulo === "Formato") return h.grupo("Formato", [ ".docx", ".odt" ]);
        if (rotulo === "Diseño") return h.grupo("Diseño", [ "Conservar el aspecto del PDF", "Texto corrido, más fácil de editar" ]);
        if (rotulo === "Tablas") return h.grupo("Tablas", [ "Cada una en su propia hoja", "Todas en una sola hoja" ]);
        if (rotulo === "Texto fuera de las tablas") return h.grupo("Texto fuera de las tablas", [ "Dejarlo afuera", "Incluirlo" ]);
        if (rotulo === "Contenido") return h.grupo("Contenido", [ "Editable", "Cada página como imagen, idéntica al PDF" ]);
        return null;
      },
      montar: function(cont) {
        var self = this;
        this.v = montarVista(cont, {
          seleccion: false,
          nuevasMarcadas: function() {
            return /^Elegir/.test(FM.opcion("Páginas") || "");
          },
          alCambiar: function() {
            self.boton();
          }
        });
        var cambio = function() {
          var elegir = /^Elegir/.test(FM.opcion("Páginas") || "");
          if (elegir !== !!self.eligiendo) {
            var v = self.v;
            v.conf.seleccion = elegir;
            v.sel = {};
            if (elegir) v.items.forEach(function(it) {
              v.sel[it.id] = 1;
            });
            v.pintarMarcas();
          }
          self.eligiendo = elegir;
          self.boton();
        };
        FM.alCambiarOpcion(cambio);
        cambio();
      },
      boton: function() {
        FM.botonHabilitado(FM.archivos().some(function(a) {
          return a.tipo === "pdf";
        }) && (!this.eligiendo || this.v.marcadas().length > 0));
      },
      procesar: function() {
        var self = this, v = this.v, arch = FM.archivos().filter(function(a) {
          return a.tipo === "pdf";
        });
        var ocr = /^Reconocer/.test(FM.opcion("Páginas escaneadas") || "Reconocer"), idiomaElegido = FMMotor.IDIOMAS_OCR[FM.opcion("Idioma del texto escaneado")] || null;
        var aspecto = !/^Texto corrido/.test(FM.opcion("Diseño") || ""), sueltos = /^Archivos sueltos/.test(FM.opcion("Salida") || "");
        var fmt = destino === "word" && /odt/.test(FM.opcion("Formato") || "") ? "odt" : ext;
        return FM.procesar([], {
          zip: !sueltos,
          nombreZip: arch.length + "-" + fmt + ".zip",
          preparar: function(avance, cancelado) {
            var listos = [], cadena = Promise.resolve(), total = 0, hechas = 0, idioma = idiomaElegido;
            var tareas = arch.map(function(a) {
              var its = v.items.filter(function(it) {
                return it.aid === a.id && (!self.eligiendo || v.sel[it.id]);
              });
              total += its.length;
              return {
                a: a,
                its: its
              };
            });
            tareas.forEach(function(t) {
              if (!t.its.length) return;
              var paginas = [];
              t.its.forEach(function(it) {
                cadena = cadena.then(function() {
                  if (cancelado()) throw {
                    codigo: "cancelado"
                  };
                  avance(hechas, total, "Leyendo el PDF… Página " + (hechas + 1) + " de " + total + ".");
                  return FMMotor.estructura(t.a, it.p).then(function(pg) {
                    var letras = pg.renglones.reduce(function(s, r) {
                      return s + r.texto.length;
                    }, 0);
                    pg.escaneada = letras < 20 && pg.imagenes.some(function(im) {
                      return im.w * im.h > pg.ancho * pg.alto * .5;
                    });
                    if (pg.textoInvisible && letras >= 20) pg.imagenes = pg.imagenes.filter(function(im) {
                      return im.w * im.h <= pg.ancho * pg.alto * .5;
                    });
                    paginas.push(pg);
                    if (!pg.escaneada && !(destino === "powerpoint" && /^Cada página/.test(FM.opcion("Contenido") || ""))) return;
                    return aImagenLectura(t.a, it.p).then(function(r) {
                      return r.blob.arrayBuffer().then(function(ab) {
                        pg.imagenPagina = new Uint8Array(ab);
                        if (!pg.escaneada || !ocr || destino === "powerpoint" && /^Cada página/.test(FM.opcion("Contenido") || "")) return;
                        return pararParaOcr(t.a, it.p, r.blob, ab, avance).then(function(q) {
                          ab = q.ab;
                          if (q.giro % 180) {
                            var t0 = pg.ancho;
                            pg.ancho = pg.alto;
                            pg.alto = t0;
                          }
                          return {
                            width: q.W,
                            height: q.H
                          };
                        }).then(function(bm) {
                          var W = bm.width, H = bm.height, pasos = Promise.resolve();
                          if (!idioma) pasos = FMMotor.ocrIdiomaAuto(new Uint8Array(ab), W, H, function(tx) {
                            if (tx) avance(0, 0, tx);
                          }).then(function(l) {
                            idioma = l;
                          });
                          return pasos.then(function() {
                            return FMMotor.ocrIniciar(idioma, function(tx) {
                              if (tx) avance(0, 0, tx);
                            });
                          }).then(function() {
                            avance(hechas, total, "Reconociendo el texto… Página " + (hechas + 1) + " de " + total + ".");
                            return FMMotor.ocrReconocer(new Uint8Array(ab), W, H);
                          }).then(function(o) {
                            if (destino === "excel") {
                              o.palabras = o.palabras.filter(function(w) {
                                var an = w.t.replace(/[^\p{L}\p{N}]/gu, "");
                                return an.length && !(w.conf < 50 && an.length <= 2);
                              });
                              filasVisuales(o.palabras);
                            }
                            var porR = {}, orden = [];
                            o.palabras.forEach(function(w) {
                              if (!porR[w.renglon]) {
                                porR[w.renglon] = [];
                                orden.push(w.renglon);
                              }
                              porR[w.renglon].push(w);
                            });
                            if (destino === "excel") orden.forEach(function(k) {
                              porR[k].sort(function(p, q) {
                                return p.x - q.x;
                              });
                            });
                            pg.renglones = orden.map(function(k) {
                              var ws = porR[k], alto = ws.map(function(w) {
                                return w.h * pg.alto;
                              }).sort(function(a, b) {
                                return a - b;
                              })[Math.floor(ws.length / 2)];
                              var piezas = ws.map(function(w) {
                                return {
                                  t: w.t,
                                  x: w.x * pg.ancho,
                                  w: w.w * pg.ancho,
                                  base: (w.y + w.h) * pg.alto,
                                  tam: Math.max(6, alto * 1.25),
                                  letra: "Arial"
                                };
                              });
                              var r = {
                                piezas: piezas,
                                tam: piezas[0].tam,
                                base: Math.max.apply(null, piezas.map(function(p) {
                                  return p.base;
                                }))
                              };
                              r.x = piezas[0].x;
                              r.w = piezas[piezas.length - 1].x + piezas[piezas.length - 1].w - r.x;
                              r.y = r.base - r.tam;
                              r.texto = piezas.map(function(p) {
                                return p.t;
                              }).join(" ");
                              return r;
                            }).sort(function(a, b) {
                              return a.y - b.y;
                            });
                            pg.escaneada = false;
                            pg.imagenes = [];
                          });
                        });
                      });
                    });
                  }).then(function() {
                    hechas++;
                  });
                });
              });
              cadena = cadena.then(function() {
                var nombre = base(t.a.file.name) + "." + fmt;
                if (destino === "word") {
                  var bl = bloquesWord(paginas, aspecto), c2 = Promise.resolve();
                  bl.forEach(function(b) {
                    if (b.tipo === "imagen" && b.lienzo) c2 = c2.then(function() {
                      return pngDe(b.lienzo).then(function(png) {
                        b.png = png;
                      });
                    });
                  });
                  return c2.then(function() {
                    var p0 = paginas[0], izq = p0.renglones.length ? Math.min.apply(null, p0.renglones.map(function(r) {
                      return r.x;
                    })) : 72;
                    var mg = aspecto ? Math.max(18, Math.min(izq, 100)) : 72;
                    listos.push({
                      nombre: nombre,
                      bytes: FMOoxml[fmt === "odt" ? "odt" : "docx"](bl, {
                        ancho: p0.ancho,
                        alto: p0.alto,
                        margenes: [ aspecto ? 36 : 72, mg, aspecto ? 36 : 72, mg ]
                      })
                    });
                  });
                }
                if (destino === "excel") {
                  var hojas = [], juntas = /^Todas en una/.test(FM.opcion("Tablas") || ""), fuera = /^Incluirlo/.test(FM.opcion("Texto fuera de las tablas") || "");
                  paginas.forEach(function(pg, np) {
                    var ts = tablasDe(pg), usados = {};
                    ts.forEach(function(tb, k) {
                      for (var q = tb.desde; q <= tb.hasta; q++) usados[q] = 1;
                      hojas.push({
                        nombre: ts.length > 1 ? T("Página {0} · tabla {1}", [ np + 1, k + 1 ]) : T("Página {0}", [ np + 1 ]),
                        filas: tb.filas,
                        desde: tb.desde,
                        pagina: np
                      });
                    });
                    if (fuera) pg.renglones.forEach(function(r, q) {
                      if (!usados[q]) hojas.push({
                        texto: true,
                        pagina: np,
                        desde: q,
                        filas: [ celdasDe(r).map(function(c) {
                          return c.t;
                        }) ]
                      });
                    });
                  });
                  hojas.sort(function(a, b) {
                    return a.pagina - b.pagina || a.desde - b.desde;
                  });
                  var salida;
                  if (juntas || fuera) {
                    var filas = [];
                    hojas.forEach(function(h0, k) {
                      if (!h0.texto && filas.length) filas.push([]);
                      filas = filas.concat(h0.filas);
                      if (!h0.texto && hojas[k + 1]) filas.push([]);
                    });
                    salida = juntas ? [ {
                      nombre: "Tablas",
                      filas: filas
                    } ] : null;
                    if (!juntas) {
                      salida = hojas.filter(function(h0) {
                        return !h0.texto;
                      }).map(function(h0) {
                        return {
                          nombre: h0.nombre,
                          filas: h0.filas
                        };
                      });
                      var tx = [];
                      hojas.filter(function(h0) {
                        return h0.texto;
                      }).forEach(function(h0) {
                        tx = tx.concat(h0.filas);
                      });
                      if (tx.length) salida.push({
                        nombre: "Texto",
                        filas: tx
                      });
                    }
                  } else salida = hojas.filter(function(h0) {
                    return !h0.texto;
                  }).map(function(h0) {
                    return {
                      nombre: h0.nombre,
                      filas: h0.filas
                    };
                  });
                  if (!salida.length) throw {
                    codigo: "sin-tablas",
                    archivo: t.a.file.name
                  };
                  listos.push({
                    nombre: nombre,
                    bytes: FMOoxml.xlsx(salida)
                  });
                }
                if (destino === "powerpoint") {
                  var comoImagen = /^Cada página/.test(FM.opcion("Contenido") || ""), diap = [], c3 = Promise.resolve();
                  paginas.forEach(function(pg) {
                    c3 = c3.then(function() {
                      if (comoImagen || pg.escaneada) {
                        diap.push({
                          ancho: pg.ancho,
                          alto: pg.alto,
                          imagenes: [ {
                            png: pg.imagenPagina,
                            x: 0,
                            y: 0,
                            w: pg.ancho,
                            h: pg.alto
                          } ],
                          textos: []
                        });
                        return;
                      }
                      var d = {
                        ancho: pg.ancho,
                        alto: pg.alto,
                        imagenes: [],
                        textos: [],
                        tablas: []
                      }, c4 = Promise.resolve();
                      var enTablaP = {};
                      tablasDe(pg).forEach(function(tb) {
                        var rs = pg.renglones.slice(tb.desde, tb.hasta + 1), x0 = Math.min.apply(null, rs.map(function(r) {
                          return r.x;
                        })) - 4, x1 = Math.max.apply(null, rs.map(function(r) {
                          return r.x + r.w;
                        })) + 4;
                        for (var q = tb.desde; q <= tb.hasta; q++) enTablaP[q] = true;
                        var cols = tb.columnas.map(function(c, k) {
                          var ini = k ? c.x - 4 : x0, fin = k < tb.columnas.length - 1 ? tb.columnas[k + 1].x - 4 : x1;
                          return Math.max(12, fin - ini);
                        });
                        var y0 = rs[0].y - 3, y1 = rs[rs.length - 1].base + rs[rs.length - 1].tam * .35;
                        d.tablas.push({
                          orden: Math.min.apply(null, rs.map(function(r) {
                            return Math.min.apply(null, r.piezas.map(function(p) {
                              return p.orden || 0;
                            }));
                          })),
                          x: x0,
                          y: y0,
                          w: cols.reduce(function(a, b) {
                            return a + b;
                          }, 0),
                          h: y1 - y0,
                          cols: cols,
                          filas: tb.filas,
                          tam: tb.tam
                        });
                      });
                      pg.imagenes.forEach(function(im) {
                        c4 = c4.then(function() {
                          return pngDe(im.lienzo).then(function(png) {
                            d.imagenes.push({
                              orden: im.orden,
                              png: png,
                              x: im.x,
                              y: im.y,
                              w: im.w,
                              h: im.h
                            });
                          });
                        });
                      });
                      var grupos = [], act = null, segs = [];
                      pg.renglones.forEach(function(r, q) {
                        if (enTablaP[q]) return;
                        var act0 = null;
                        r.piezas.forEach(function(p, i) {
                          var hueco = i ? p.x - (r.piezas[i - 1].x + r.piezas[i - 1].w) : 0;
                          if (!act0 || hueco > Math.max(p.tam * .9, 5)) {
                            act0 = {
                              piezas: [],
                              tam: r.tam,
                              base: r.base,
                              y: r.y
                            };
                            segs.push(act0);
                          }
                          act0.piezas.push(p);
                        });
                      });
                      segs.forEach(function(s) {
                        s.x = s.piezas[0].x;
                        var u = s.piezas[s.piezas.length - 1];
                        s.w = u.x + u.w - s.x;
                      });
                      segs.sort(function(a, b) {
                        return a.x - b.x || a.y - b.y;
                      });
                      segs.forEach(function(r) {
                        var g = grupos.filter(function(gr) {
                          return Math.abs(r.tam - gr.tam) < gr.tam * .15 && r.y - gr.fin < r.tam * .9 && r.y >= gr.y && Math.abs(r.x - gr.x) < r.tam * 1.5;
                        })[0];
                        if (g) {
                          g.renglones.push(r);
                          g.fin = r.base;
                          g.x1 = Math.max(g.x1, r.x + r.w);
                        } else grupos.push({
                          x: r.x,
                          y: r.y,
                          fin: r.base,
                          x1: r.x + r.w,
                          tam: r.tam,
                          renglones: [ r ]
                        });
                      });
                      grupos.forEach(function(g) {
                        var difs = g.renglones.slice(1).map(function(r, q) {
                          return r.base - g.renglones[q].base;
                        }).sort(function(a, b) {
                          return a - b;
                        });
                        var inter = difs.length ? difs[Math.floor(difs.length / 2)] : 0;
                        d.textos.push({
                          orden: Math.min.apply(null, g.renglones.map(function(r) {
                            return Math.min.apply(null, r.piezas.map(function(p) {
                              return p.orden || 0;
                            }));
                          })),
                          interlineado: inter > g.tam * .9 && inter < g.tam * 3 ? inter : 0,
                          x: g.x,
                          y: g.y,
                          w: g.x1 - g.x,
                          h: g.fin - g.y + g.tam * .3,
                          parrafos: g.renglones.map(function(r) {
                            return r.piezas.map(function(p, i) {
                              return {
                                t: (i && p.x - (r.piezas[i - 1].x + r.piezas[i - 1].w) > p.tam * .18 ? " " : "") + p.t,
                                tam: p.tam,
                                neg: p.neg,
                                cur: p.cur,
                                letra: p.letra,
                                color: p.color || null
                              };
                            });
                          })
                        });
                      });
                      return c4.then(function() {
                        diap.push(d);
                      });
                    });
                  });
                  return c3.then(function() {
                    listos.push({
                      nombre: nombre,
                      bytes: FMOoxml.pptx(diap)
                    });
                  });
                }
              });
            });
            return cadena.then(function() {
              return {
                listos: listos
              };
            });
          }
        });
      }
    };
  }
  excelVista = convertirHerr(false, true, true);
  function hayCampos(ctx) {
    return ctx.archivos.some(function(a) {
      if (a.tipo !== "pdf") return false;
      if (a.campos === undefined) {
        a.campos = null;
        FMMotor.tieneCampos(a).then(function(si) {
          a.campos = si;
          if (si) FM.condicionar();
        });
      }
      return !!a.campos;
    });
  }
  var escaneadas = function(ctx) {
    return {
      "Idioma del texto escaneado": /^Reconocer/.test(ctx.opcion("Páginas escaneadas") || "")
    };
  };
  var porArchivoSalvoSueltas = function(ctx) {
    var r = document.querySelector(".opc-visible input:checked");
    return {
      Resultado: ctx.n > 1 && !(r && +r.value === 1)
    };
  };
  var CONDICIONES = {
    "intercalar-paginas": function(ctx) {
      return {
        "Segundo archivo": ctx.n === 2
      };
    },
    "unir-a-pdf": function(ctx) {
      return {
        "Imágenes": ctx.imagenes,
        "Separación": ctx.n > 1,
        Formularios: hayCampos(ctx)
      };
    },
    "convertir-a-pdf": function(ctx) {
      return {
        "Imágenes por hoja": ctx.imagenes,
        "Calidad de las imágenes": ctx.imagenes
      };
    },
    "txt-a-pdf": function(ctx) {
      return {
        "Imágenes por hoja": ctx.imagenes,
        "Calidad de las imágenes": ctx.imagenes
      };
    },
    "preparar-para-la-ia": function(ctx) {
      var liv = /^PDF más liviano/.test(ctx.opcion("Resultado") || "");
      return {
        "Páginas escaneadas": !liv,
        Tablas: !liv
      };
    },
    "pdf-a-word": escaneadas,
    "pdf-a-excel": escaneadas,
    "pdf-a-powerpoint": escaneadas,
    "pdf-a-texto": escaneadas,
    "pdf-a-jpg": function(ctx) {
      return {
        Calidad: /^JPG/.test(ctx.opcion("Formato") || ""),
        Salida: ctx.n > 1 || ctx.paginas == null || ctx.paginas > 1
      };
    },
    "pdf-a-png": function(ctx) {
      return {
        Calidad: /^JPG/.test(ctx.opcion("Formato") || ""),
        Salida: ctx.n > 1 || ctx.paginas == null || ctx.paginas > 1
      };
    },
    "pdf-a-imagen": function(ctx) {
      return {
        Calidad: /^JPG/.test(ctx.opcion("Formato") || ""),
        Salida: ctx.n > 1 || ctx.paginas == null || ctx.paginas > 1
      };
    },
    "poner-contrasena": function(ctx) {
      return {
        "Contraseña para cambiar las restricciones": (ctx.opcion("Restricciones, además") || "Ninguna") !== "Ninguna"
      };
    },
    "dividir-en-pdf": function() {
      return {
        Salida: true
      };
    },
    "documento-de-identidad-en-una-hoja": function() {
      return {
        Resultado: documento.grupos().length > 1 && !/^Varios/.test(FM.opcion("Documentos en la hoja") || "")
      };
    },
    "extraer-paginas": porArchivoSalvoSueltas,
    "borrar-paginas": porArchivoSalvoSueltas,
    "ajustar-a-la-hoja": function(ctx) {
      var v = /^Varias páginas por hoja/.test(ctx.opcion("Cómo ajustar") || "");
      return {
        "Orden de las páginas en la hoja": v,
        "Separación entre páginas": v
      };
    },
    "marca-de-agua": function(ctx) {
      return {
        Letra: /^Un texto/.test(ctx.opcion("Qué poner") || "")
      };
    }
  };
  var imprimirHerr = {
    montar: function(cont) {
      var self = this;
      var v = montarVista(cont, {
        alCambiar: function() {
          self.estado();
        }
      });
      this.v = v;
      var cargarOriginal = v.cargar.bind(v);
      v.cargar = function(a) {
        return cargarOriginal(a).then(function(r) {
          self.marcar();
          return r;
        });
      };
      FM.alCambiarOpcion(function() {
        self.marcar(true);
      });
      this.marcar(true);
    },
    modo: function() {
      return FM.opcion("Qué imprimir") || "";
    },
    elegir: function() {
      return /^Las páginas que elija/.test(this.modo());
    },
    marcar: function(cambioModo) {
      var v = this.v, m = this.modo();
      v.conf.seleccion = this.elegir();
      v.mostrarNumeros(this.elegir());
      if (this.elegir()) {
        if (cambioModo && this.ultimoModo !== m) {
          v.sel = {};
          var n = $(".pag-numeros input", v.c);
          if (n) n.value = "";
        }
      } else {
        v.sel = {};
        var vistos = {};
        v.items.forEach(function(it) {
          if (it.blanco || !it.a || it.a.tipo !== "pdf") return;
          if (/^Todas/.test(m) || !vistos[it.aid]) {
            v.sel[it.id] = 1;
            vistos[it.aid] = 1;
          }
        });
      }
      this.ultimoModo = m;
      v.pintarMarcas();
      this.estado();
    },
    estado: function() {
      var n = this.v ? this.v.marcadas().filter(function(it) {
        return it.a && it.a.tipo === "pdf";
      }).length : 0;
      FM.marcadas(n);
      FM.botonHabilitado(n > 0);
    },
    procesar: function() {
      var self = this, items = this.v.marcadas().filter(function(it) {
        return it.a && it.a.tipo === "pdf";
      });
      if (!items.length) return;
      var arch = [], vistos = {};
      items.forEach(function(it) {
        if (!vistos[it.aid]) {
          vistos[it.aid] = 1;
          arch.push(it.a);
        }
      });
      var fuera = [], hojas = null;
      return FM.procesar([], {
        sinPermisos: true,
        preparar: function(avance, cancelado) {
          return Promise.all(arch.map(function(a) {
            return FMMotor.impresion(a).then(function(q) {
              return q;
            }, function(e) {
              if (e && (e.codigo === "contrasena" || e.codigo === "clave-mal")) throw {
                codigo: e.codigo,
                archivo: a.file.name,
                archivoLista: a
              };
              throw e;
            });
          })).then(function(qs) {
            var calidad = {};
            arch.forEach(function(a, i) {
              calidad[a.id] = qs[i];
              if (qs[i] === "no") fuera.push(a.file.name);
            });
            var usar = items.filter(function(it) {
              return calidad[it.aid] !== "no";
            }), listas = [], cad = Promise.resolve();
            usar.forEach(function(it, k) {
              cad = cad.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                avance(k + 1, usar.length, "Preparando la impresión… Página " + (k + 1) + " de " + usar.length + ".");
                var ppp = calidad[it.aid] === "baja" ? 150 : 300;
                return FMMotor.medidas(it.a, it.p).then(function(md) {
                  return FMMotor.dibujar(it.a, it.p, md.w / 72 * ppp / (window.devicePixelRatio || 1), 0).then(function(c) {
                    return new Promise(function(ok) {
                      c.toBlob(function(b) {
                        c.width = c.height = 0;
                        ok(b);
                      }, "image/jpeg", .92);
                    }).then(function(b) {
                      listas.push({
                        url: URL.createObjectURL(b),
                        w: md.w,
                        h: md.h
                      });
                    });
                  });
                });
              });
            });
            return cad.then(function() {
              hojas = listas;
              return {
                listos: []
              };
            });
          });
        }
      }).then(function() {
        if (hojas && hojas.length) imprimirHojas(hojas);
        if (fuera.length) FM.aviso(fuera.length === 1 ? fuera[0] + " no deja imprimir: quedó afuera de la impresión." : "Estos PDF no dejan imprimir y quedaron afuera de la impresión: " + fuera.join(", ") + ".");
      });
    }
  };
  function imprimirHojas(hojas) {
    var viejo = document.getElementById("fm-impresion");
    if (viejo) viejo.remove();
    var cont = document.createElement("div");
    cont.id = "fm-impresion";
    cont.setAttribute("aria-hidden", "true");
    var tam = {}, css = "", n = 0;
    hojas.forEach(function(h) {
      var k = Math.round(h.w * 100) + "x" + Math.round(h.h * 100);
      if (!tam[k]) {
        tam[k] = "fmimp" + n++;
        css += "@page " + tam[k] + "{size:" + h.w.toFixed(2) + "pt " + h.h.toFixed(2) + "pt;margin:0}";
      }
      var d = document.createElement("div");
      d.className = "imp-hoja";
      d.style.page = tam[k];
      d.style.width = h.w.toFixed(2) + "pt";
      d.style.height = h.h.toFixed(2) + "pt";
      var img = new Image;
      img.alt = "";
      img.src = h.url;
      d.appendChild(img);
      cont.appendChild(d);
    });
    var st = document.createElement("style");
    st.id = "fm-impresion-css";
    st.textContent = "@media print{" + css + "}";
    cont.appendChild(st);
    document.body.appendChild(cont);
    var limpiar = function() {
      document.documentElement.classList.remove("fm-imprimiendo");
      hojas.forEach(function(h) {
        URL.revokeObjectURL(h.url);
      });
      cont.remove();
    };
    Promise.all($$("img", cont).map(function(i) {
      return i.decode ? i.decode().catch(function() {}) : Promise.resolve();
    })).then(function() {
      document.documentElement.classList.add("fm-imprimiendo");
      setTimeout(function() {
        window.addEventListener("afterprint", function() {
          setTimeout(limpiar, 0);
        }, {
          once: true
        });
        window.print();
      }, 500);
    });
  }
  var pdfaHerr = {
    montar: function(cont) {
      cont.hidden = true;
      var b = function() {
        FM.botonHabilitado(FM.archivos().some(function(a) {
          return a.tipo === "pdf";
        }));
      };
      FM.alCambiarArchivos(b);
      b();
    },
    procesar: function() {
      var arch = FM.archivos(), pdfs = arch.map(function(a, i) {
        return {
          a: a,
          i: i
        };
      }).filter(function(x) {
        return x.a.tipo === "pdf";
      });
      return FM.procesar([], {
        zip: true,
        nombreZip: pdfs.length + "-pdfa.zip",
        preparar: function(avance, cancelado) {
          var salidas = pdfs.map(function(x) {
            return {
              nombre: base(x.a.file.name) + "-pdfa.pdf",
              doc: x.i
            };
          });
          return FMMotor.ejecutar(arch, salidas, {
            alAvanzar: function(h, t) {
              avance(h, t);
            }
          }).then(function(res) {
            var listos = [], cad = Promise.resolve();
            res.forEach(function(r0) {
              cad = cad.then(function() {
                if (cancelado()) throw {
                  codigo: "cancelado"
                };
                return FMPdfa(r0.bytes, r0.nombre, function(tx) {
                  avance(0, 0, tx);
                }).then(function(b) {
                  listos.push({
                    nombre: r0.nombre,
                    bytes: b
                  });
                });
              });
            });
            return cad.then(function() {
              return {
                listos: listos
              };
            });
          });
        }
      });
    }
  };
  window.FMHerramientas = {
    "pdf-a-pdfa": pdfaHerr,
    "imprimir-paginas": imprimirHerr,
    "tachar-datos": tachar,
    "listo-para-el-tramite": tramite,
    "preparar-para-la-ia": prepararIA,
    "comparar-pdf": comparar,
    radiografia: radiografiaHerr,
    "reparar-pdf": reparar,
    "documento-de-identidad-en-una-hoja": documento,
    "enderezar-escaneos": enderezar,
    "extraer-imagenes": extraerImagenes,
    "comprimir-a-pdf": comprimir,
    colores: colores,
    "convertir-a-pdf": convertirHerr(false),
    "word-a-pdf": convertirHerr(false, true),
    "excel-a-pdf": excelVista,
    "powerpoint-a-pdf": convertirHerr(false, true),
    "jpg-a-pdf": convertirHerr(true),
    "png-a-pdf": convertirHerr(true),
    "heic-a-pdf": convertirHerr(true),
    "txt-a-pdf": convertirHerr(false),
    "imagen-a-pdf": convertirHerr(true),
    "pdf-a-texto": pdfATexto,
    "pdf-a-jpg": pdfAJpg,
    "pdf-a-png": pdfAJpg,
    "pdf-a-imagen": pdfAJpg,
    "aplanar-y-limpiar": aplanarHerr,
    "marcadores-e-indice": marcadoresHerr,
    adjuntos: adjuntosHerr,
    recortar: recorteHerr,
    "ajustar-a-la-hoja": ajustar,
    "rellenar-formulario": rellenar,
    firmar: firmar,
    "marca-de-agua": marca,
    "numerar-paginas": numerar,
    "poner-contrasena": ponerClave,
    "quitar-contrasena": quitarClave,
    "extraer-paginas": extraerBorrar("extraer-paginas"),
    "borrar-paginas": extraerBorrar("borrar-paginas"),
    "unir-a-pdf": unir,
    "dividir-en-pdf": dividir,
    rotar: rotar,
    "ordenar-paginas": ordenar,
    "intercalar-paginas": intercalar,
    "editar-pdf": editar,
    "crear-formularios": crearForm,
    "reconocer-texto-ocr": reconocer,
    "pdf-a-word": pdfAOffice("word"),
    "pdf-a-excel": pdfAOffice("excel"),
    "pdf-a-powerpoint": pdfAOffice("powerpoint"),
    _rangos: rangos,
    _partesPorRangos: partesPorRangos,
    _condiciones: CONDICIONES
  };
})();