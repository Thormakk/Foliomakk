(function() {
  "use strict";
  var C = window.FOLIOMAKK, $ = function(s, r) {
    return (r || document).querySelector(s);
  }, $$ = function(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function nombre(s) {
    return C.herramientas[s] ? C.herramientas[s].nombre : s;
  }
  var INICIO = [ "unir-a-pdf", "intercalar-paginas", "documento-de-identidad-en-una-hoja", "reparar-pdf", "convertir-a-pdf", "jpg-a-pdf", "imagen-a-pdf", "word-a-pdf", "excel-a-pdf", "powerpoint-a-pdf" ];
  var MEDIO = [ "ordenar-paginas", "borrar-paginas", "extraer-paginas", "rotar", "ajustar-a-la-hoja", "recortar", "enderezar-escaneos", "reconocer-texto-ocr", "tachar-datos", "radiografia", "aplanar-y-limpiar", "numerar-paginas", "marca-de-agua", "colores", "marcadores-e-indice", "adjuntos", "quitar-contrasena", "comprimir-a-pdf", "editar-pdf", "firmar", "rellenar-formulario", "crear-formularios" ];
  var FINAL = [ "poner-contrasena", "pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "pdf-a-texto", "preparar-para-la-ia", "dividir-en-pdf" ];
  var A_MANO = [ "editar-pdf", "firmar", "rellenar-formulario", "crear-formularios" ];
  var ORDEN = [ [ "enderezar-escaneos", "reconocer-texto-ocr" ], [ "reconocer-texto-ocr", "tachar-datos" ], [ "ordenar-paginas", "numerar-paginas" ], [ "borrar-paginas", "numerar-paginas" ], [ "aplanar-y-limpiar", "comprimir-a-pdf" ] ];
  var LISTAS = [ [ "Escaneo prolijo", [ "enderezar-escaneos", "reconocer-texto-ocr", "comprimir-a-pdf" ] ], [ "Fotos a un PDF liviano", [ "convertir-a-pdf", "comprimir-a-pdf" ] ], [ "Unir y achicar", [ "unir-a-pdf", "comprimir-a-pdf" ] ], [ "Enviar sin datos de más", [ "tachar-datos", "radiografia", "comprimir-a-pdf" ] ] ];
  var CLAVE = "foliomakk-secuencias";
  var pasos = [], corrida = null, config = null, avisoTxt = "", pideClave = null;
  function lugar(s) {
    return INICIO.indexOf(s) >= 0 ? "inicio" : MEDIO.indexOf(s) >= 0 ? "medio" : FINAL.indexOf(s) >= 0 ? "final" : "no";
  }
  function motivo(l, s, i) {
    var lu = lugar(s);
    if (lu === "no") return nombre(s) + " no entra en una secuencia.";
    if (lu === "inicio" && i > 0) return "No puede ir acá: " + nombre(s) + " va solo al principio.";
    var antes = l.slice(0, i), despues = l.slice(i);
    var fin = antes.filter(function(x) {
      return lugar(x) === "final";
    })[0];
    if (fin) return "No puede ir acá: después de " + nombre(fin) + " ya no hay un PDF.";
    if (lu === "final" && despues.length) return "No puede ir acá: " + nombre(s) + " va solo al final.";
    if (despues.some(function(x) {
      return lugar(x) === "inicio";
    })) return "No puede ir acá: " + nombre(despues.filter(function(x) {
      return lugar(x) === "inicio";
    })[0]) + " va solo al principio.";
    return "";
  }
  function avisosOrden(l) {
    var out = [];
    ORDEN.forEach(function(p) {
      var a = l.indexOf(p[0]), b = l.indexOf(p[1]);
      if (a >= 0 && b >= 0 && a > b) out.push("Conviene " + nombre(p[0]) + " antes de " + nombre(p[1]) + ".");
    });
    var c = l.indexOf("comprimir-a-pdf");
    if (c >= 0 && l.slice(c + 1).some(function(x) {
      return x !== "poner-contrasena" && lugar(x) !== "final";
    })) out.push("Conviene " + nombre("comprimir-a-pdf") + " al final (antes de " + nombre("poner-contrasena") + ").");
    return out;
  }
  function guardadas() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) || "[]");
    } catch (e) {
      return [];
    }
  }
  function guardar(l) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(l));
    } catch (e) {}
  }
  function panel() {
    return $("#panel-sec .secuencias");
  }
  function pintar() {
    var p = panel();
    if (!p) return;
    var escrita = $("[data-clave]", p), valorClave = escrita ? escrita.value : "";
    var lista = pasos.map(function(x) {
      return x.slug;
    });
    var herrs = INICIO.concat(MEDIO, FINAL).filter(function(s) {
      return C.herramientas[s];
    });
    var gs = guardadas();
    p.innerHTML = '<p class="sec-listas"><span>Secuencias listas:</span> ' + LISTAS.map(function(l, i) {
      return '<button type="button" class="boton-borde" data-lista="' + i + '">' + esc(l[0]) + "</button>";
    }).join(" ") + "</p>" + '<div class="sec-fila" aria-label="Pasos de la secuencia">' + (pasos.length ? pasos.map(function(x, i) {
      return '<span class="sec-paso" draggable="true" data-i="' + i + '"><button type="button" class="sec-nombre" data-config="' + i + '" title="Opciones de este paso">' + (i + 1) + ". " + esc(nombre(x.slug)) + (x.opciones ? " <small>· con opciones</small>" : "") + "</button>" + '<button type="button" data-mover="-1" data-i="' + i + '" aria-label="Antes"' + (i ? "" : " disabled") + '>‹</button><button type="button" data-mover="1" data-i="' + i + '" aria-label="Después"' + (i < pasos.length - 1 ? "" : " disabled") + '>›</button><button type="button" data-quitar="' + i + '" aria-label="Quitar">✕</button></span>';
    }).join("") : '<span class="sec-vacia">Arrastrá las herramientas a la fila de pasos, en el orden en que querés que se apliquen. Podés reordenarlas arrastrándolas y quitar cualquiera.</span>') + "</div>" + '<p class="sec-aviso" role="status"' + (avisoTxt ? "" : " hidden") + ">" + esc(avisoTxt) + "</p>" + (pideClave ? '<div class="aviso-herr sec-clave" role="status"><span>' + (pideClave.mal ? "La contraseña de <b>" + esc(pideClave.a.file.name) + "</b> no es correcta." : "<b>" + esc(pideClave.a.file.name) + "</b> tiene contraseña.") + "</span>" + '<span class="clave-fila"><input type="password" data-clave aria-label="Contraseña de ' + esc(pideClave.a.file.name) + '" autocomplete="current-password"><button type="button" class="boton-borde" data-abrir-clave>Abrir</button></span></div>' : "") + (avisosOrden(lista).length ? '<p class="sec-orden">' + avisosOrden(lista).map(esc).join(" ") + "</p>" : "") + '<div class="sec-herrs">' + herrs.map(function(s) {
      var m = motivo(lista, s, lista.length);
      return '<span class="sec-herr' + (m ? " gris" : "") + '" draggable="true" data-slug="' + s + '"' + (m ? ' data-motivo="' + esc(m) + '"' : "") + ">" + esc(nombre(s)) + '<button type="button" data-agregar="' + s + '" aria-label="Agregar a la secuencia" title="Agregar a la secuencia">+</button></span>';
    }).join("") + "</div>" + '<div class="sec-acciones"><button type="button" class="boton-principal" data-correr' + (pasos.length ? "" : " disabled") + ">Procesar</button>" + appBotones() + '<label class="sec-guardar">Guardar la secuencia <input type="text" placeholder="Nombre" data-nombre><button type="button" class="boton-borde" data-guardar' + (pasos.length ? "" : " disabled") + ">Guardar</button></label></div>" + (gs.length ? '<div class="sec-guardadas"><p>Secuencias guardadas:</p>' + gs.map(function(g, i) {
      return "<p><b>" + esc(g.nombre) + "</b> <small>(" + g.pasos.map(function(x) {
        return esc(nombre(x.slug));
      }).join(" → ") + ')</small> <button type="button" data-usar="' + i + '">usar</button> · <button type="button" data-cambiar="' + i + '">cambiar</button> · <button type="button" data-borrar="' + i + '">borrar</button></p>';
    }).join("") + "</div>" : "");
    var campo = $("[data-clave]", p);
    if (campo) {
      campo.value = valorClave;
    }
    if (window.FM && FM.marcarSecArmada) FM.marcarSecArmada();
  }
  function appBotones() {
    if (!window.FOLIOMAKK_ESCRITORIO) return "";
    var mano = pasos.some(function(x) {
      return A_MANO.indexOf(x.slug) >= 0;
    });
    return '<button type="button" class="boton-borde" data-sec-archivos' + (mano ? " disabled" : "") + ">Elegir archivos</button>" + '<button type="button" class="boton-borde" data-sec-carpeta' + (pasos.length && !mano ? "" : " disabled") + ">Una carpeta entera</button>";
  }
  function avisar(t) {
    avisoTxt = t;
    pintar();
    clearTimeout(avisar.t);
    if (t) avisar.t = setTimeout(function() {
      avisoTxt = "";
      pintar();
    }, 6e3);
  }
  function insertar(slug, i) {
    var l = pasos.map(function(x) {
      return x.slug;
    }), m = motivo(l, slug, i);
    if (m) {
      avisar(m);
      return;
    }
    pasos.splice(i, 0, {
      slug: slug,
      opciones: null
    });
    avisoTxt = "";
    pintar();
  }
  function mover(i, j) {
    if (j < 0 || j >= pasos.length) return;
    var copia = pasos.slice(), x = copia.splice(i, 1)[0];
    copia.splice(j, 0, x);
    var l = copia.map(function(p) {
      return p.slug;
    }), m = "";
    l.some(function(s, k) {
      m = motivo(l.slice(0, k).concat(l.slice(k + 1)), s, k);
      return m;
    });
    if (m) {
      avisar(m);
      return;
    }
    pasos = copia;
    avisoTxt = "";
    pintar();
  }
  var editando = null;
  var cargada = null;
  function eventos() {
    var p = panel();
    if (!p || p.dataset.listo) return;
    p.dataset.listo = "1";
    p.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && e.target.hasAttribute && e.target.hasAttribute("data-clave")) abrirConClave();
    });
    p.addEventListener("click", function(e) {
      var b = e.target.closest("button"), h = e.target.closest(".sec-herr");
      if (h && h.dataset.motivo && (!b || b.dataset.agregar)) {
        avisar(h.dataset.motivo);
        return;
      }
      if (!b) return;
      if (b.hasAttribute("data-sec-archivos") || b.hasAttribute("data-sec-carpeta")) {
        var api = window.FOLIOMAKK_ESCRITORIO_API;
        if (!api) return;
        if (!pasos.length) {
          api.elegirArchivos();
          return;
        }
        var nom = (($("[data-nombre]", p) || {}).value || "").trim() || cargada;
        api.correrSecuencia(JSON.parse(JSON.stringify(pasos)), b.hasAttribute("data-sec-carpeta") ? "carpeta" : "archivos", nom || (window.TR ? TR("Secuencia") : "Secuencia"));
        return;
      }
      if (b.dataset.lista) {
        pasos = LISTAS[+b.dataset.lista][1].map(function(s) {
          return {
            slug: s,
            opciones: null
          };
        });
        cargada = LISTAS[+b.dataset.lista][0];
        avisoTxt = "";
        pintar();
      } else if (b.dataset.agregar) insertar(b.dataset.agregar, pasos.length); else if (b.dataset.quitar) {
        pasos.splice(+b.dataset.quitar, 1);
        pintar();
      } else if (b.dataset.mover) mover(+b.dataset.i, +b.dataset.i + +b.dataset.mover); else if (b.dataset.config) configurar(+b.dataset.config); else if (b.hasAttribute("data-correr")) correr(); else if (b.hasAttribute("data-abrir-clave")) abrirConClave(); else if (b.hasAttribute("data-guardar")) {
        var n = ($("[data-nombre]", p).value || "").trim();
        if (!n) {
          avisar("Escribí un nombre para la secuencia.");
          return;
        }
        var gs = guardadas(), k = gs.findIndex(function(g) {
          return g.nombre === n;
        }), nueva = {
          nombre: n,
          pasos: JSON.parse(JSON.stringify(pasos))
        };
        nueva.pasos.forEach(function(x) {
          if (x.opciones) Object.keys(x.opciones).forEach(function(k2) {
            if (/^pw:/.test(k2)) delete x.opciones[k2];
          });
        });
        if (k >= 0) gs[k] = nueva; else if (editando !== null && gs[editando]) gs[editando] = nueva; else gs.push(nueva);
        guardar(gs);
        editando = null;
        cargada = n;
        avisar("Secuencia guardada: " + n + ".");
      } else if (b.dataset.usar) {
        var u = guardadas()[+b.dataset.usar];
        pasos = JSON.parse(JSON.stringify(u.pasos));
        cargada = u.nombre;
        pintar();
      } else if (b.dataset.cambiar) {
        var g = guardadas()[+b.dataset.cambiar];
        pasos = JSON.parse(JSON.stringify(g.pasos));
        editando = +b.dataset.cambiar;
        cargada = g.nombre;
        pintar();
        $("[data-nombre]", p).value = g.nombre;
      } else if (b.dataset.borrar) {
        var gs2 = guardadas();
        gs2.splice(+b.dataset.borrar, 1);
        guardar(gs2);
        pintar();
      }
    });
    var arrastre = null;
    p.addEventListener("dragstart", function(e) {
      var h = e.target.closest(".sec-herr"), ps = e.target.closest(".sec-paso");
      arrastre = h ? {
        slug: h.dataset.slug
      } : ps ? {
        desde: +ps.dataset.i
      } : null;
      if (arrastre) {
        e.dataTransfer.effectAllowed = "move";
        try {
          e.dataTransfer.setData("text/plain", "foliomakk-paso");
        } catch (x) {}
      }
    });
    var lugarDe = function(e) {
      var ps = $$(".sec-paso", p);
      for (var i = 0; i < ps.length; i++) {
        var r = ps[i].getBoundingClientRect();
        if (e.clientY < r.bottom && e.clientX < r.left + r.width / 2 && e.clientY > r.top - 4) return i;
      }
      return ps.length;
    };
    p.addEventListener("dragover", function(e) {
      if (!arrastre || !e.target.closest(".sec-fila")) return;
      e.preventDefault();
      var i = lugarDe(e), l = pasos.map(function(x) {
        return x.slug;
      }), m;
      if (arrastre.slug) m = motivo(l, arrastre.slug, i); else {
        var c = l.slice();
        var s = c.splice(arrastre.desde, 1)[0];
        m = motivo(c, s, i > arrastre.desde ? i - 1 : i);
      }
      $$(".sec-paso", p).forEach(function(x, k) {
        x.classList.toggle("guia", k === i);
        x.classList.toggle("guia-gris", k === i && !!m);
      });
      var fila = $(".sec-fila", p);
      fila.classList.toggle("guia-fin", i === pasos.length);
      fila.classList.toggle("guia-gris", i === pasos.length && !!m);
      var a = $(".sec-aviso", p);
      if (m) {
        a.textContent = m;
        a.hidden = false;
      } else if (!avisoTxt) a.hidden = true;
    });
    p.addEventListener("drop", function(e) {
      if (!arrastre) return;
      e.preventDefault();
      var i = lugarDe(e), ar = arrastre;
      arrastre = null;
      if (!e.target.closest(".sec-fila")) {
        pintar();
        return;
      }
      if (ar.slug) insertar(ar.slug, i); else mover(ar.desde, i > ar.desde ? i - 1 : i);
    });
    p.addEventListener("dragend", function() {
      arrastre = null;
      $$(".guia,.guia-gris,.guia-fin", p).forEach(function(x) {
        x.classList.remove("guia", "guia-gris", "guia-fin");
      });
    });
  }
  function configurar(i) {
    config = {
      i: i
    };
    FM.ir(pasos[i].slug);
  }
  function banda(texto, sub) {
    var v = $("#vista-herramienta"), b = $(".sec-banda", v);
    if (!b) {
      b = document.createElement("div");
      b.className = "sec-banda";
      b.setAttribute("role", "status");
      var c = $(".h-cabeza", v);
      if (c) c.insertAdjacentElement("afterend", b); else v.prepend(b);
    }
    b.innerHTML = "<b>" + esc(texto) + "</b>" + (sub ? " " + esc(sub) : "");
  }
  function esperarListo(ms) {
    var t0 = Date.now(), listo = 0;
    return new Promise(function(ok) {
      (function mirar() {
        if (FM.botonListo()) listo++; else listo = 0;
        if (listo >= 4 || Date.now() - t0 > ms) {
          ok(FM.botonListo());
          return;
        }
        setTimeout(mirar, 300);
      })();
    });
  }
  function correr() {
    if (!FM.hayArchivos()) {
      avisar("Soltá tus archivos en la zona de arriba.");
      return;
    }
    var l = pasos.map(function(x) {
      return x.slug;
    }), m = "";
    l.some(function(s, k) {
      m = motivo(l.slice(0, k), s, k);
      return m;
    });
    if (m) {
      avisar(m);
      return;
    }
    claveFaltante().then(function(a) {
      if (a) {
        pideClave = {
          a: a,
          mal: false
        };
        pintar();
        var c = $("[data-clave]", panel());
        if (c) c.focus();
        return;
      }
      pideClave = null;
      pintar();
      corrida = {
        i: 0,
        originales: FM.archivos().map(function(x) {
          return x.original || x.file;
        })
      };
      paso();
    });
  }
  function claveFaltante() {
    var pdfs = FM.archivos().filter(function(a) {
      return a.tipo === "pdf" && a.clave == null;
    });
    return pdfs.reduce(function(cad, a) {
      return cad.then(function(hallado) {
        return hallado || FMMotor.proteccion(a).then(function(r) {
          return r.abrir ? a : null;
        }, function() {
          return null;
        });
      });
    }, Promise.resolve(null));
  }
  function abrirConClave() {
    var p = panel(), c = $("[data-clave]", p), x = pideClave;
    if (!x || !c || !c.value) return;
    x.a.clave = c.value;
    FMMotor.contarPaginas(x.a).then(function() {
      pideClave = null;
      correr();
    }, function() {
      x.a.clave = null;
      pideClave = {
        a: x.a,
        mal: true
      };
      pintar();
      var c2 = $("[data-clave]", panel());
      if (c2) c2.focus();
    });
  }
  function paso() {
    var c = corrida, p = pasos[c.i];
    if (!p) return;
    c.esperando = false;
    FM.ir(p.slug);
  }
  var alLlegar = null, ultimoPaso = false;
  function aPortada(texto) {
    if (FM.vistaUnica()) {
      FM.ir("secuencias");
      if (texto) avisar(texto); else pintar();
      return;
    }
    alLlegar = {
      aviso: texto || ""
    };
    FM.ir("secuencias");
  }
  function terminar(texto) {
    var c = corrida;
    corrida = null;
    if (texto && c) {
      FM.archivosNuevos(c.originales);
      aPortada(texto);
    }
  }
  function procesarPaso() {
    var c = corrida, p = pasos[c.i], ultimo = c.i === pasos.length - 1;
    if (ultimo) {
      FM.capturar(null);
      corrida = null;
      banda("Paso " + (c.i + 1) + " de " + pasos.length + ": " + nombre(p.slug) + ".", "Es el último: revisá el resultado y tocá «Descargar».");
      ultimoPaso = true;
      try {
        FM.procesarHerramienta();
      } finally {
        ultimoPaso = false;
      }
      return;
    }
    FM.capturar({
      ok: function(res) {
        if (!res.length) {
          terminar("La secuencia se detuvo en el paso " + (c.i + 1) + ": " + nombre(p.slug) + " no dejó ningún archivo. Tus archivos siguen cargados.");
          return;
        }
        var files = res.map(function(r) {
          var ext = (r.nombre.match(/\.(\w+)$/) || [ , "pdf" ])[1].toLowerCase();
          return new File([ r.bytes ], r.nombre, {
            type: ext === "pdf" ? "application/pdf" : "application/octet-stream"
          });
        });
        FM.archivosNuevos(files);
        c.i++;
        paso();
      },
      mal: function(e, texto) {
        terminar(e.codigo === "cancelado" ? "Cancelado en el paso " + (c.i + 1) + ": " + nombre(p.slug) + ". Tus archivos siguen cargados." : "La secuencia se detuvo en el paso " + (c.i + 1) + ": " + nombre(p.slug) + ". " + texto + " Tus archivos siguen cargados.");
      }
    });
    FM.procesarHerramienta();
  }
  window.FMSecuencia = {
    guardadas: function() {
      return guardadas();
    },
    aMano: A_MANO,
    alMostrar: function(slug) {
      if (config) {
        if (pasos[config.i] && pasos[config.i].slug === slug) {
          banda("Opciones del paso " + (config.i + 1) + ": " + nombre(slug) + ".", "Elegí las opciones y tocá «Listo».");
          FM.ponerOpciones(pasos[config.i].opciones);
          FM.botonTexto("Listo");
          var b = $("#procesar");
          if (b) {
            b.disabled = false;
            setTimeout(function() {
              b.disabled = false;
            }, 400);
          }
        } else config = null;
        return;
      }
      if (!corrida) return;
      var p = pasos[corrida.i];
      if (!p || p.slug !== slug) {
        corrida = null;
        return;
      }
      var c = corrida, n = "Paso " + (c.i + 1) + " de " + pasos.length + ": " + nombre(slug) + ".";
      FM.ponerOpciones(p.opciones);
      if (A_MANO.indexOf(slug) >= 0) {
        banda(n, "Hacé tu parte en la página y tocá «Seguir».");
        FM.botonTexto(c.i === pasos.length - 1 ? null : "Seguir");
        c.esperando = true;
        return;
      }
      banda(n, "Procesando…");
      esperarListo(2e4).then(function(si) {
        if (corrida !== c) return;
        if (!si) {
          terminar("La secuencia se detuvo en el paso " + (c.i + 1) + ": " + nombre(slug) + " no puede trabajar con estos archivos. Tus archivos siguen cargados.");
          return;
        }
        setTimeout(function() {
          if (corrida === c) {
            FM.ponerOpciones(p.opciones);
            procesarPaso();
          }
        }, 300);
      });
    },
    alBoton: function() {
      if (config) {
        var i = config.i;
        pasos[i].opciones = FM.leerOpciones();
        config = null;
        aPortada("");
        return true;
      }
      if (corrida && corrida.esperando) {
        corrida.esperando = false;
        procesarPaso();
        return true;
      }
      return false;
    },
    activa: function() {
      return !!corrida || ultimoPaso;
    },
    estado: function() {
      if (!corrida && !config && !alLlegar) return null;
      var e = {
        pasos: pasos,
        config: config,
        corrida: corrida ? {
          i: corrida.i,
          originales: corrida.originales
        } : null,
        alLlegar: alLlegar
      };
      alLlegar = null;
      return e;
    },
    restaurar: function(e, slug) {
      if (!e) return;
      pasos = e.pasos || pasos;
      config = e.config;
      corrida = e.corrida ? {
        i: e.corrida.i,
        originales: e.corrida.originales,
        esperando: false
      } : null;
      pintar();
      if (e.alLlegar && e.alLlegar.aviso) avisar(e.alLlegar.aviso);
      if (slug) this.alMostrar(slug);
    }
  };
  function iniciar() {
    eventos();
    pintar();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();