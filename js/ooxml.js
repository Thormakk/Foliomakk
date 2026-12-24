/* Escribe archivos de Word (.docx), Excel (.xlsx) y PowerPoint (.pptx) a mano: son ZIP con XML adentro (fflate arma el ZIP).
   Sin librerías aparte: solo lo que Foliomakk necesita. */
(function () {
  "use strict";
  var enc = new TextEncoder();
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""); }
  function zip(archivos) { var m = {}; Object.keys(archivos).forEach(function (k) { m[k] = typeof archivos[k] === "string" ? enc.encode(archivos[k]) : archivos[k]; }); return fflate.zipSync(m, { level: 6 }); }
  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var EMU = 12700; // por punto

  /* ---------- Word ----------
     bloques: { tipo: "p", estilo: "Titulo1"|"Titulo2"|"Titulo3"|null, alin, sangria (pt), antes (pt), corridas: [{ t, neg, cur, tam, letra }] }
              { tipo: "tabla", filas: [[texto]], anchos: [pt] } · { tipo: "imagen", png: Uint8Array, w, h (pt) } · { tipo: "salto" }
     hoja: { ancho, alto, margenes: [arriba, derecha, abajo, izquierda] } en pt */
  function docx(bloques, hoja) {
    var media = {}, rels = [], nImg = 0, cuerpo = "";
    var corrida = function (c) {
      var pr = "";
      if (c.letra) pr += '<w:rFonts w:ascii="' + esc(c.letra) + '" w:hAnsi="' + esc(c.letra) + '" w:cs="' + esc(c.letra) + '"/>';
      if (c.neg) pr += "<w:b/>"; if (c.cur) pr += "<w:i/>"; if (c.color) pr += '<w:color w:val="' + c.color + '"/>';
      if (c.tam) pr += '<w:sz w:val="' + Math.max(2, Math.round(c.tam * 2)) + '"/><w:szCs w:val="' + Math.max(2, Math.round(c.tam * 2)) + '"/>';
      return "<w:r>" + (pr ? "<w:rPr>" + pr + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + esc(c.t) + "</w:t></w:r>";
    };
    var parrafo = function (b) {
      var pr = "";
      if (b.estilo) pr += '<w:pStyle w:val="' + b.estilo + '"/>';
      if (b.antes != null) pr += '<w:spacing w:before="' + Math.max(0, Math.round(b.antes * 20)) + '" w:after="0"/>';
      if (b.sangria) pr += '<w:ind w:left="' + Math.max(0, Math.round(b.sangria * 20)) + '"/>';
      if (b.alin) pr += '<w:jc w:val="' + b.alin + '"/>';
      return "<w:p>" + (pr ? "<w:pPr>" + pr + "</w:pPr>" : "") + (b.corridas || []).map(corrida).join("") + "</w:p>";
    };
    var anchoUtil = hoja.ancho - hoja.margenes[1] - hoja.margenes[3];
    bloques.forEach(function (b) {
      if (b.tipo === "p") cuerpo += parrafo(b);
      else if (b.tipo === "salto") cuerpo += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      else if (b.tipo === "imagen") {
        nImg++; var nombre = "imagen" + nImg + ".png", id = "rIdImg" + nImg;
        media["word/media/" + nombre] = b.png;
        rels.push('<Relationship Id="' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + nombre + '"/>');
        var esc2 = Math.min(1, anchoUtil / b.w), cx = Math.round(b.w * esc2 * EMU), cy = Math.round(b.h * esc2 * EMU);
        cuerpo += "<w:p>" + (b.alin ? '<w:pPr><w:jc w:val="' + b.alin + '"/></w:pPr>' : "") + '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + nImg + '" name="Imagen ' + nImg + '"/>' +
          '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
          '<pic:nvPicPr><pic:cNvPr id="' + nImg + '" name="' + nombre + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
          '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
      } else if (b.tipo === "tabla") {
        var cols = Math.max.apply(null, b.filas.map(function (f) { return f.length; })), anchos = b.anchos && b.anchos.length === cols ? b.anchos : b.filas[0].map(function () { return anchoUtil / cols; });
        while (anchos.length < cols) anchos.push(anchoUtil / cols);
        var tw = anchos.map(function (a) { return Math.max(300, Math.round(a * 20)); });
        cuerpo += '<w:tbl><w:tblPr><w:tblStyle w:val="Tabla"/><w:tblW w:w="' + tw.reduce(function (s, a) { return s + a; }, 0) + '" w:type="dxa"/><w:tblBorders>' +
          ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (l) { return "<w:" + l + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>'; }).join("") + "</w:tblBorders></w:tblPr><w:tblGrid>" +
          tw.map(function (a) { return '<w:gridCol w:w="' + a + '"/>'; }).join("") + "</w:tblGrid>" +
          b.filas.map(function (f) {
            var celdas = []; for (var i = 0; i < cols; i++) celdas.push(f[i] || "");
            return "<w:tr>" + celdas.map(function (c, i) { return '<w:tc><w:tcPr><w:tcW w:w="' + tw[i] + '" w:type="dxa"/></w:tcPr>' + parrafo({ corridas: [{ t: c, tam: b.tam }] }) + "</w:tc>"; }).join("") + "</w:tr>";
          }).join("") + "</w:tbl>" + parrafo({ corridas: [] });
      }
    });
    var mg = hoja.margenes.map(function (v) { return Math.round(v * 20); });
    cuerpo += '<w:sectPr><w:pgSz w:w="' + Math.round(hoja.ancho * 20) + '" w:h="' + Math.round(hoja.alto * 20) + '"' + (hoja.ancho > hoja.alto ? ' w:orient="landscape"' : "") + '/><w:pgMar w:top="' + mg[0] + '" w:right="' + mg[1] + '" w:bottom="' + mg[2] + '" w:left="' + mg[3] + '" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>';
    var estilo = function (id, nombre, tam, extra) {
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + nombre + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="' + extra + '"/></w:pPr><w:rPr><w:b/><w:sz w:val="' + tam + '"/><w:szCs w:val="' + tam + '"/></w:rPr></w:style>';
    };
    var archivos = {
      "[Content_Types].xml": XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
      "_rels/.rels": XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      "word/_rels/document.xml.rels": XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdEstilos" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + rels.join("") + "</Relationships>",
      "word/styles.xml": XML + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="es-AR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' + estilo("Titulo1", "heading 1", 32, 0) + estilo("Titulo2", "heading 2", 28, 1) + estilo("Titulo3", "heading 3", 24, 2) +
        '<w:style w:type="table" w:styleId="Tabla"><w:name w:val="Table Grid"/><w:tblPr><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>',
      "word/document.xml": XML + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + cuerpo + "</w:body></w:document>"
    };
    Object.keys(media).forEach(function (k) { archivos[k] = media[k]; });
    return zip(archivos);
  }

  /* ---------- OpenDocument de texto (.odt), con los mismos bloques que el .docx (20/11) ----------
     El primer archivo del ZIP es "mimetype", sin comprimir: así lo pide la norma para reconocerlo. */
  function odt(bloques, hoja) {
    var estilosP = [], estilosT = {}, nT = 0, fotos = {}, nImg = 0, nTab = 0, cuerpo = "", estilosAuto = "";
    var pt = function (v) { return (Math.round(v * 100) / 100) + "pt"; };
    var estiloTexto = function (c) {
      var k = [c.neg ? 1 : 0, c.cur ? 1 : 0, c.tam ? Math.round(c.tam * 2) / 2 : 0, c.letra || "", c.color || ""].join("|");
      if (!estilosT[k]) {
        estilosT[k] = "T" + (++nT);
        estilosAuto += '<style:style style:name="' + estilosT[k] + '" style:family="text"><style:text-properties' + (c.neg ? ' fo:font-weight="bold"' : "") + (c.cur ? ' fo:font-style="italic"' : "") +
          (c.tam ? ' fo:font-size="' + pt(Math.round(c.tam * 2) / 2) + '"' : "") + (c.letra ? ' style:font-name="' + esc(c.letra) + '"' : "") + (c.color ? ' fo:color="#' + c.color + '"' : "") + "/></style:style>";
      }
      return estilosT[k];
    };
    var corrida = function (c) { return '<text:span text:style-name="' + estiloTexto(c) + '">' + esc(c.t).replace(/ {2,}/g, function (m) { return ' <text:s text:c="' + (m.length - 1) + '"/>'; }) + "</text:span>"; };
    var parrafo = function (b) {
      var nombre = "P" + (estilosP.length + 1), padre = b.estilo === "Titulo1" ? "Heading_20_1" : b.estilo === "Titulo2" ? "Heading_20_2" : b.estilo === "Titulo3" ? "Heading_20_3" : "Standard";
      estilosP.push(nombre);
      estilosAuto += '<style:style style:name="' + nombre + '" style:family="paragraph" style:parent-style-name="' + padre + '"><style:paragraph-properties' +
        (b.antes != null ? ' fo:margin-top="' + pt(Math.max(0, b.antes)) + '" fo:margin-bottom="0pt"' : "") + (b.sangria ? ' fo:margin-left="' + pt(b.sangria) + '"' : "") + (b.alin ? ' fo:text-align="center"' : "") + "/></style:style>";
      var dentro = (b.corridas || []).map(corrida).join("");
      var nivel = b.estilo && /^Titulo(\d)$/.exec(b.estilo);
      return nivel ? '<text:h text:style-name="' + nombre + '" text:outline-level="' + nivel[1] + '">' + dentro + "</text:h>" : '<text:p text:style-name="' + nombre + '">' + dentro + "</text:p>";
    };
    var anchoUtil = hoja.ancho - hoja.margenes[1] - hoja.margenes[3];
    bloques.forEach(function (b) {
      if (b.tipo === "p") cuerpo += parrafo(b);
      else if (b.tipo === "salto") cuerpo += '<text:p text:style-name="Salto"/>';
      else if (b.tipo === "imagen") {
        nImg++; var nombre = "Pictures/imagen" + nImg + ".png"; fotos[nombre] = b.png;
        var e = Math.min(1, anchoUtil / b.w);
        cuerpo += '<text:p text:style-name="' + (b.alin ? "Centro" : "Standard") + '"><draw:frame draw:name="Imagen' + nImg + '" text:anchor-type="as-char" svg:width="' + pt(b.w * e) + '" svg:height="' + pt(b.h * e) + '"><draw:image xlink:href="' + nombre + '" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame></text:p>';
      } else if (b.tipo === "tabla") {
        nTab++;
        var cols = Math.max.apply(null, b.filas.map(function (f) { return f.length; })), anchos = b.anchos && b.anchos.length === cols ? b.anchos.slice() : b.filas[0].map(function () { return anchoUtil / cols; });
        while (anchos.length < cols) anchos.push(anchoUtil / cols);
        var tn = "Tabla" + nTab, total = anchos.reduce(function (s, a) { return s + Math.max(15, a); }, 0);
        estilosAuto += '<style:style style:name="' + tn + '" style:family="table"><style:table-properties style:width="' + pt(total) + '" table:align="left"/></style:style>';
        anchos.forEach(function (a, i) { estilosAuto += '<style:style style:name="' + tn + "." + i + '" style:family="table-column"><style:table-column-properties style:column-width="' + pt(Math.max(15, a)) + '"/></style:style>'; });
        cuerpo += '<table:table table:name="' + tn + '" table:style-name="' + tn + '">' + anchos.map(function (a, i) { return '<table:table-column table:style-name="' + tn + "." + i + '"/>'; }).join("") +
          b.filas.map(function (f) {
            var celdas = []; for (var i = 0; i < cols; i++) celdas.push(f[i] || "");
            return "<table:table-row>" + celdas.map(function (c) { return '<table:table-cell table:style-name="Celda" office:value-type="string">' + parrafo({ corridas: [{ t: c, tam: b.tam }] }) + "</table:table-cell>"; }).join("") + "</table:table-row>";
          }).join("") + "</table:table>";
      }
    });
    var NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" ' +
      'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" ' +
      'xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3"';
    var letras = {}; Object.keys(estilosT).forEach(function (k) { var l = k.split("|")[3]; if (l) letras[l] = 1; });
    var caras = '<office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial"/>' + Object.keys(letras).filter(function (l) { return l !== "Arial"; }).map(function (l) { return '<style:font-face style:name="' + esc(l) + '" svg:font-family="' + esc(l) + '"/>'; }).join("") + "</office:font-face-decls>";
    var mg = hoja.margenes;
    var archivos = {
      "mimetype": [enc.encode("application/vnd.oasis.opendocument.text"), { level: 0 }],
      "META-INF/manifest.xml": XML + '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/>' +
        '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>' +
        Object.keys(fotos).map(function (k) { return '<manifest:file-entry manifest:full-path="' + k + '" manifest:media-type="image/png"/>'; }).join("") + "</manifest:manifest>",
      "styles.xml": XML + "<office:document-styles " + NS + ">" + caras + '<office:styles><style:default-style style:family="paragraph"><style:text-properties style:font-name="Arial" fo:font-size="11pt"/></style:default-style>' +
        '<style:style style:name="Standard" style:family="paragraph" style:class="text"/>' +
        [1, 2, 3].map(function (n) { return '<style:style style:name="Heading_20_' + n + '" style:display-name="Heading ' + n + '" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Standard" style:default-outline-level="' + n + '" style:class="text"><style:paragraph-properties fo:margin-top="12pt" fo:margin-bottom="6pt" fo:keep-with-next="always"/><style:text-properties fo:font-size="' + [16, 14, 12][n - 1] + 'pt" fo:font-weight="bold"/></style:style>'; }).join("") +
        '</office:styles><office:automatic-styles><style:page-layout style:name="Hoja"><style:page-layout-properties fo:page-width="' + pt(hoja.ancho) + '" fo:page-height="' + pt(hoja.alto) + '" style:print-orientation="' + (hoja.ancho > hoja.alto ? "landscape" : "portrait") + '" fo:margin-top="' + pt(mg[0]) + '" fo:margin-right="' + pt(mg[1]) + '" fo:margin-bottom="' + pt(mg[2]) + '" fo:margin-left="' + pt(mg[3]) + '"/></style:page-layout></office:automatic-styles>' +
        '<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="Hoja"/></office:master-styles></office:document-styles>',
      "content.xml": XML + "<office:document-content " + NS + ">" + caras + "<office:automatic-styles>" + estilosAuto +
        '<style:style style:name="Salto" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:break-before="page"/></style:style>' +
        '<style:style style:name="Centro" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:text-align="center"/></style:style>' +
        '<style:style style:name="Celda" style:family="table-cell"><style:table-cell-properties fo:padding="2pt" fo:border="0.5pt solid #999999"/></style:style>' +
        "</office:automatic-styles><office:body><office:text>" + cuerpo + "</office:text></office:body></office:document-content>"
    };
    Object.keys(fotos).forEach(function (k) { archivos[k] = fotos[k]; });
    var m = {}; Object.keys(archivos).forEach(function (k) { var v = archivos[k]; m[k] = Array.isArray(v) ? v : typeof v === "string" ? enc.encode(v) : v; });
    return fflate.zipSync(m, { level: 6 });
  }

  /* ---------- Excel ----------
     hojas: [{ nombre, filas: [[valor]] }] (los números de texto como "1.234,56" o "1500" se guardan como números) */
  /* Cómo escribe los números el documento (22/11): "en" (1,234.56) o "es" (1.234,56). Se decide por los números que no
     dejan dudas (con miles y decimales, o con 1 o 2 decimales); si no hay ninguno, null y vale el castellano. */
  /* (15/12, Marcelo: "USD 158,74" quedaba como texto en Excel) La moneda puede ir delante o detrás del número, con o sin
     espacio: un signo ($ € £ ¥ ₹ ₽ ₩ ₺ ₪ ₫ ₱ ฿ ₴ ₦ ₡ ₲ ₵) o un código de 2 o 3 letras, con o sin "$" (USD, EUR, ARS,
     US$, R$, AR$). Devuelve { s: el número sin la moneda (con signo y %), mon } o null si no es moneda + número. */
  var SIGNOS = "$€£¥₹₽₩₺₪₫₱฿₴₦₡₲₵";
  var RE_MON_ANTES = new RegExp("^([-+]?)\\s?((?:[A-Z]{1,3}\\$|[A-Z]{3}|[" + SIGNOS.replace("$", "\\$") + "]))\\s?([-+]?[\\d.,]+%?)$");
  var RE_MON_DESPUES = new RegExp("^([-+]?[\\d.,]+%?)\\s?((?:[A-Z]{1,3}\\$|[A-Z]{3}|[" + SIGNOS.replace("$", "\\$") + "]))$");
  function separarMoneda(v) {
    var s = String(v).trim(), m = s.match(RE_MON_ANTES);
    if (m) return { s: (m[1] || "") + m[3].replace(/^\+/, ""), mon: m[2], antes: true };
    m = s.match(RE_MON_DESPUES);
    if (m) return { s: m[1], mon: m[2], antes: false };
    return { s: s, mon: "" };
  }
  function convencion(textos) {
    var en = 0, es = 0;
    textos.forEach(function (t) {
      String(t).split(/\s+/).forEach(function (w) {
        w = separarMoneda(w.replace(/^[(]+|[)]+$/g, "")).s.replace(/^[$€£+-]+|[%]+$/g, "");
        if (/^\d{1,3}(,\d{3})+\.\d+$/.test(w) || /^\d+\.\d{1,2}$/.test(w)) en++;
        else if (/^\d{1,3}(\.\d{3})+,\d+$/.test(w) || /^\d+,\d{1,2}$/.test(w)) es++;
      });
    });
    return en > es ? "en" : es > en ? "es" : null;
  }
  function aNumero(v, conv) {
    var s = separarMoneda(v).s; if (!/^[-+]?[$€£]?\s?[\d.,]+%?$/.test(s) || !/\d/.test(s)) return null;
    var limpio = s.replace(/[$€£\s%+]/g, ""), coma = limpio.lastIndexOf(","), punto = limpio.lastIndexOf(".");
    var comas = (limpio.match(/,/g) || []).length, puntos = (limpio.match(/\./g) || []).length;
    if (coma >= 0 && punto >= 0) limpio = coma > punto ? limpio.replace(/\./g, "").replace(",", ".") : limpio.replace(/,/g, ""); // 1.234,56 · 1,234.56
    else if (comas > 1) limpio = limpio.replace(/,/g, ""); // 1,234,567
    else if (puntos > 1) limpio = limpio.replace(/\./g, ""); // 1.234.567
    else if (/^\-?\d{1,3}\.\d{3}$/.test(limpio)) limpio = conv === "en" ? limpio : limpio.replace(".", ""); // "1.500": mil quinientos, salvo en un documento en inglés (1,5)
    else if (/^\-?\d{1,3},\d{3}$/.test(limpio)) limpio = conv === "en" ? limpio.replace(",", "") : limpio.replace(",", "."); // "1,500": 1500 en inglés; 1,5 en castellano
    else if (comas === 1) limpio = limpio.replace(",", "."); // 1,5
    var n = parseFloat(limpio); if (isNaN(n)) return null;
    return /%$/.test(s) ? n / 100 : n;
  }
  /* (27/11) Cómo se veía el número en el PDF, como formato de Excel: con separador de miles, con los mismos decimales, en
     porcentaje o con el signo de la moneda. Antes salía todo en "General": "100.000" quedaba 100000 en la planilla.
     Excel lo muestra con los separadores del idioma de la computadora. null: el número tal cual (General). */
  function formatoDe(v, conv) {
    var sm = separarMoneda(v), n = aNumero(v, conv); if (n === null) return null;
    var s = sm.s, mon = sm.mon || (s.match(/^[-+]?\s?([$€£])/) || [])[1] || "", pct = /%$/.test(s), t = s.replace(/[$€£\s%+-]/g, "");
    var coma = t.lastIndexOf(","), punto = t.lastIndexOf("."), dec = null;
    if (coma >= 0 && punto >= 0) dec = coma > punto ? "," : ".";
    else if (coma >= 0 || punto >= 0) {
      var sep = coma >= 0 ? "," : ".", veces = t.split(sep).length - 1, base = pct ? n * 100 : n;
      dec = veces === 1 && (Math.round(base) !== base || t.split(sep)[1].length !== 3) ? sep : null; // (15/12) "3,00": decimales, no miles
    }
    var decimales = dec ? t.length - t.lastIndexOf(dec) - 1 : 0, miles = /[.,]/.test(dec ? t.slice(0, t.lastIndexOf(dec)) : t);
    var f = (miles ? "#,##0" : "0") + (decimales ? "." + new Array(decimales + 1).join("0") : "") + (pct ? "%" : "");
    if (mon) f = sm.mon && !sm.antes ? f + ' "' + mon + '"' : '"' + mon + '" ' + f;
    return f === "0" ? null : f;
  }
  function col(i) { var s = ""; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xlsx(hojas) {
    var archivos = {}, usados = {}, todas = [];
    hojas.forEach(function (h) { h.filas.forEach(function (f) { f.forEach(function (v) { if (v != null && v !== "") todas.push(v); }); }); });
    var conv = convencion(todas);
    var nombres = hojas.map(function (h, i) {
      var n = String(h.nombre || "Hoja " + (i + 1)).replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31).trim() || "Hoja " + (i + 1), base = n, k = 2;
      while (usados[n.toLowerCase()]) n = base.slice(0, 28) + " " + k++;
      usados[n.toLowerCase()] = 1; return n;
    });
    var formatos = []; // formatos de número usados: el estilo de cada uno es su lugar + 1 (el 0 es el normal)
    hojas.forEach(function (h, i) {
      var anchos = [];
      var filas = h.filas.map(function (f, r) {
        return '<row r="' + (r + 1) + '">' + f.map(function (v, c) {
          if (v == null || v === "") return "";
          anchos[c] = Math.max(anchos[c] || 8, Math.min(60, String(v).length + 2));
          var ref = col(c) + (r + 1), n = aNumero(v, conv);
          var fmt = n !== null ? formatoDe(v, conv) : null, st = "";
          if (fmt) { var k = formatos.indexOf(fmt); if (k < 0) { formatos.push(fmt); k = formatos.length - 1; } st = ' s="' + (k + 1) + '"'; }
          return n !== null ? '<c r="' + ref + '"' + st + '><v>' + n + "</v></c>" : '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(v) + "</t></is></c>";
        }).join("") + "</row>";
      }).join("");
      var cols = anchos.length ? "<cols>" + anchos.map(function (a, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (a || 8) + '" customWidth="1"/>'; }).join("") + "</cols>" : "";
      archivos["xl/worksheets/hoja" + (i + 1) + ".xml"] = XML + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + cols + "<sheetData>" + filas + "</sheetData></worksheet>";
    });
    archivos["[Content_Types].xml"] = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/hoja' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>";
    archivos["xl/styles.xml"] = XML + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (formatos.length ? '<numFmts count="' + formatos.length + '">' + formatos.map(function (f, k) { return '<numFmt numFmtId="' + (164 + k) + '" formatCode="' + esc(f) + '"/>'; }).join("") + "</numFmts>" : "") +
      '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + (formatos.length + 1) + '"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      formatos.map(function (f, k) { return '<xf numFmtId="' + (164 + k) + '" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'; }).join("") + "</cellXfs>" +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    archivos["_rels/.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    archivos["xl/workbook.xml"] = XML + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      nombres.map(function (n, i) { return '<sheet name="' + esc(n) + '" sheetId="' + (i + 1) + '" r:id="rIdH' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>";
    archivos["xl/_rels/workbook.xml.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hojas.map(function (h, i) { return '<Relationship Id="rIdH' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/hoja' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rIdE" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    return zip(archivos);
  }


  /* ---------- PowerPoint ----------
     diapositivas: [{ ancho, alto (pt), imagenes: [{ png, x, y, w, h }], textos: [{ x, y, w, h, parrafos: [[{ t, tam, neg, cur, letra }]] }] }] */
  var NS_P = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  var GRUPO_VACIO = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  var TEMA = XML + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Foliomakk"><a:themeElements><a:clrScheme name="Foliomakk">' +
    '<a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="2A2723"/></a:dk2><a:lt2><a:srgbClr val="F2EFE8"/></a:lt2>' +
    '<a:accent1><a:srgbClr val="8A4F0C"/></a:accent1><a:accent2><a:srgbClr val="1D3A8A"/></a:accent2><a:accent3><a:srgbClr val="1A7F40"/></a:accent3><a:accent4><a:srgbClr val="B8741A"/></a:accent4><a:accent5><a:srgbClr val="6E685E"/></a:accent5><a:accent6><a:srgbClr val="BF1F1F"/></a:accent6>' +
    '<a:hlink><a:srgbClr val="1D3A8A"/></a:hlink><a:folHlink><a:srgbClr val="6E685E"/></a:folHlink></a:clrScheme>' +
    '<a:fontScheme name="Foliomakk"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
    '<a:fmtScheme name="Foliomakk"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
    '<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
    '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
    '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
  function pptx(diapositivas) {
    var archivos = {}, d0 = diapositivas[0] || { ancho: 720, alto: 405 };
    var cx = Math.round(d0.ancho * EMU), cy = Math.round(d0.alto * EMU), nImg = 0, capas;
    diapositivas.forEach(function (d, i) {
      var rels = ['<Relationship Id="rIdL" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'], formas = "", id = 2;
      var esc2 = d0.ancho / d.ancho; // todas las diapositivas del tamaño de la primera
      var caja = function (x, y, w, h) { return '<a:xfrm><a:off x="' + Math.round(x * esc2 * EMU) + '" y="' + Math.round(y * esc2 * EMU) + '"/><a:ext cx="' + Math.max(1, Math.round(w * esc2 * EMU)) + '" cy="' + Math.max(1, Math.round(h * esc2 * EMU)) + '"/></a:xfrm>'; };
      capas = []; d.imagenes.forEach(function (im) { var f0 = formas.length;
        nImg++; var rid = "rIdI" + nImg, nombre = "imagen" + nImg + ".png";
        archivos["ppt/media/" + nombre] = im.png;
        rels.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/' + nombre + '"/>');
        formas += '<p:pic><p:nvPicPr><p:cNvPr id="' + id++ + '" name="Imagen ' + nImg + '"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>' + caja(im.x, im.y, im.w, im.h) + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
      capas.push({ o: im.orden || 0, x: formas.slice(f0) }); formas = formas.slice(0, f0); });
      (d.tablas || []).forEach(function (tb) { var f0 = formas.length;
        // Tabla: una celda por dato, con borde fino; los números, a la derecha.
        var borde = '<a:solidFill><a:srgbClr val="999999"/></a:solidFill>', ln = function (k) { return "<a:" + k + ' w="6350">' + borde + "</a:" + k + ">"; };
        var altoFila = tb.h / Math.max(1, tb.filas.length);
        formas += '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id++ + '" name="Tabla ' + id + '"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' +
          '<p:xfrm><a:off x="' + Math.round(tb.x * esc2 * EMU) + '" y="' + Math.round(tb.y * esc2 * EMU) + '"/><a:ext cx="' + Math.round(tb.w * esc2 * EMU) + '" cy="' + Math.round(tb.h * esc2 * EMU) + '"/></p:xfrm>' +
          '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr/><a:tblGrid>' +
          tb.cols.map(function (w) { return '<a:gridCol w="' + Math.round(w * esc2 * EMU) + '"/>'; }).join("") + "</a:tblGrid>" +
          tb.filas.map(function (f) {
            return '<a:tr h="' + Math.round(altoFila * esc2 * EMU) + '">' + tb.cols.map(function (w, k) {
              var v = f[k] || "", der = v && aNumero(v) !== null;
              return '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>' + (der ? '<a:pPr algn="r"/>' : "") + (v ? '<a:r><a:rPr lang="es-AR" sz="' + Math.max(100, Math.round(tb.tam * esc2 * 100)) + '" dirty="0"><a:latin typeface="Arial"/></a:rPr><a:t>' + esc(v) + "</a:t></a:r>" : "") +
                '<a:endParaRPr sz="' + Math.max(100, Math.round(tb.tam * esc2 * 100)) + '"/></a:p></a:txBody><a:tcPr marL="45720" marR="45720" marT="9144" marB="9144" anchor="ctr">' + ln("lnL") + ln("lnR") + ln("lnT") + ln("lnB") + "<a:noFill/></a:tcPr></a:tc>";
            }).join("") + "</a:tr>";
          }).join("") + "</a:tbl></a:graphicData></a:graphic></p:graphicFrame>";
      capas.push({ o: tb.orden || 0, x: formas.slice(f0) }); formas = formas.slice(0, f0); });
      d.textos.forEach(function (t) { var f0 = formas.length;
        formas += '<p:sp><p:nvSpPr><p:cNvPr id="' + id++ + '" name="Texto ' + id + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>' + caja(t.x, t.y, t.w * 1.04 + 4, t.h) + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
          '<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>' +
          t.parrafos.map(function (p) {
            return "<a:p>" + (t.interlineado ? '<a:pPr><a:lnSpc><a:spcPts val="' + Math.round(t.interlineado * esc2 * 100) + '"/></a:lnSpc></a:pPr>' : "") + p.map(function (c) {
              return '<a:r><a:rPr lang="es-AR" sz="' + Math.max(100, Math.round(c.tam * esc2 * 100)) + '"' + (c.neg ? ' b="1"' : "") + (c.cur ? ' i="1"' : "") + ' dirty="0">' + (c.color ? '<a:solidFill><a:srgbClr val="' + c.color + '"/></a:solidFill>' : "") + (c.letra ? '<a:latin typeface="' + esc(c.letra) + '"/>' : "") + "</a:rPr><a:t>" + esc(c.t) + "</a:t></a:r>";
            }).join("") + "</a:p>";
          }).join("") + "</p:txBody></p:sp>";
      capas.push({ o: t.orden || 0, x: formas.slice(f0) }); formas = formas.slice(0, f0); });
      // (27/11) En el orden en que el PDF dibuja cada cosa: un texto tapado por una imagen dibujada después queda debajo.
      formas += capas.map(function (c, k) { c.k = k; return c; }).sort(function (a, b) { return a.o - b.o || a.k - b.k; }).map(function (c) { return c.x; }).join("");
      archivos["ppt/slides/slide" + (i + 1) + ".xml"] = XML + "<p:sld " + NS_P + "><p:cSld><p:spTree>" + GRUPO_VACIO + formas + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
      archivos["ppt/slides/_rels/slide" + (i + 1) + ".xml.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels.join("") + "</Relationships>";
    });
    archivos["ppt/slideLayouts/slideLayout1.xml"] = XML + "<p:sldLayout " + NS_P + ' type="blank" preserve="1"><p:cSld name="En blanco"><p:spTree>' + GRUPO_VACIO + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
    archivos["ppt/slideLayouts/_rels/slideLayout1.xml.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>';
    archivos["ppt/slideMasters/slideMaster1.xml"] = XML + "<p:sldMaster " + NS_P + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + GRUPO_VACIO + '</p:spTree></p:cSld>' +
      '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
      '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>';
    archivos["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>';
    archivos["ppt/theme/theme1.xml"] = TEMA;
    archivos["ppt/presentation.xml"] = XML + "<p:presentation " + NS_P + ' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdM"/></p:sldMasterIdLst><p:sldIdLst>' +
      diapositivas.map(function (d, i) { return '<p:sldId id="' + (256 + i) + '" r:id="rIdS' + (i + 1) + '"/>'; }).join("") + '</p:sldIdLst><p:sldSz cx="' + cx + '" cy="' + cy + '"/><p:notesSz cx="' + cy + '" cy="' + cx + '"/></p:presentation>';
    archivos["ppt/_rels/presentation.xml.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdM" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>' +
      diapositivas.map(function (d, i) { return '<Relationship Id="rIdS' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + (i + 1) + '.xml"/>'; }).join("") + "</Relationships>";
    archivos["_rels/.rels"] = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>';
    archivos["[Content_Types].xml"] = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
      diapositivas.map(function (d, i) { return '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'; }).join("") + "</Types>";
    return zip(archivos);
  }
  window.FMOoxml = { formatoDe: formatoDe, docx: docx, odt: odt, xlsx: xlsx, pptx: pptx, aNumero: aNumero, convencion: convencion };
})();
