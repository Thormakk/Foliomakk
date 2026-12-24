/* Foliomakk — trabajo con imágenes fuera de la página (26/11, de Imagomakk). Decodificar una foto de 12 MP, girar una
   página a 300 ppp o medir cuánto está torcida trababan la página; acá corren aparte. Tres pedidos:
   · abrir (sin op): la imagen como ImageBitmap; con "lado", ya achicada (lado mayor = lado), con su medida original.
   · girar: una imagen (ImageBitmap) girada "ang" grados sobre fondo blanco, como PNG; con "jpg", además una copia en
     JPEG achicada a esa escala.
   · inclinacion: cuánto está torcido el texto de una página (los píxeles de una vista de ~700 px).
   Los resultados vuelven sin copiarse. */
function inclinacion(d, w, h) {
  var pts = [];
  for (var y = 0; y < h; y += 2) for (var k = 0; k < w; k += 2) { var i = (y * w + k) * 4; if (d[i] + d[i + 1] + d[i + 2] < 300) pts.push(k - w / 2, y - h / 2); }
  if (pts.length < 200) return 0;
  if (pts.length > 120000) { var paso = Math.ceil(pts.length / 120000) * 2, r = []; for (var q = 0; q < pts.length; q += paso) r.push(pts[q], pts[q + 1]); pts = r; }
  var mejor = 0, mejorV = -1, bins = new Float64Array(h * 2 + 8);
  var probar = function (ang) {
    var t = ang * Math.PI / 180, s = Math.sin(t), co = Math.cos(t); bins.fill(0);
    for (var j = 0; j < pts.length; j += 2) { var yy = Math.round((pts[j + 1] * co - pts[j] * s + h) / 2); if (yy >= 0 && yy < bins.length) bins[yy]++; }
    var v = 0; for (var b = 1; b < bins.length; b++) { var df = bins[b] - bins[b - 1]; v += df * df; } return v;
  };
  for (var a = -8; a <= 8; a += 0.25) { var v = probar(a); if (v > mejorV) { mejorV = v; mejor = a; } }
  for (var a2 = mejor - 0.25; a2 <= mejor + 0.25; a2 += 0.05) { var v2 = probar(a2); if (v2 > mejorV) { mejorV = v2; mejor = a2; } }
  return Math.round(mejor * 100) / 100;
}
self.onmessage = function (e) {
  var d = e.data;
  if (d.op === "inclinacion") { self.postMessage({ id: d.id, ang: inclinacion(d.datos, d.w, d.h) }); return; }
  if (d.op === "recortar") { // Documento de identidad: la foto enderezada, recortada, en grises si se pide, como JPEG
    var im = d.bm, t = d.ang * Math.PI / 180, W = im.width * Math.abs(Math.cos(t)) + im.height * Math.abs(Math.sin(t)), H = im.width * Math.abs(Math.sin(t)) + im.height * Math.abs(Math.cos(t));
    var e = Math.min(1, (d.maxLado || 1e9) / Math.max(W, H)), c0 = new OffscreenCanvas(Math.round(W * e), Math.round(H * e)), x0 = c0.getContext("2d");
    x0.fillStyle = "#fff"; x0.fillRect(0, 0, c0.width, c0.height); x0.translate(c0.width / 2, c0.height / 2); x0.rotate(t); x0.scale(e, e); x0.drawImage(im, -im.width / 2, -im.height / 2); im.close();
    var r = d.rect, o = new OffscreenCanvas(Math.max(1, Math.round(c0.width * r[2])), Math.max(1, Math.round(c0.height * r[3]))), xo = o.getContext("2d");
    xo.drawImage(c0, c0.width * r[0], c0.height * r[1], o.width, o.height, 0, 0, o.width, o.height);
    if (d.gris) { var id = xo.getImageData(0, 0, o.width, o.height), px = id.data; for (var i = 0; i < px.length; i += 4) { var g = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114; px[i] = px[i + 1] = px[i + 2] = g; } xo.putImageData(id, 0, 0); }
    o.convertToBlob({ type: "image/jpeg", quality: 0.9 }).then(function (b) { self.postMessage({ id: d.id, blob: b }); }, function () { self.postMessage({ id: d.id, error: true }); });
    return;
  }
  if (d.op === "girar") {
    var bm = d.bm, c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    if (d.ang) { x.translate(c.width / 2, c.height / 2); x.rotate(-d.ang * Math.PI / 180); x.translate(-c.width / 2, -c.height / 2); }
    x.drawImage(bm, 0, 0); bm.close();
    var jpg = null;
    if (d.jpg) { var c2 = new OffscreenCanvas(Math.max(1, Math.round(c.width * d.jpg)), Math.max(1, Math.round(c.height * d.jpg))); c2.getContext("2d").drawImage(c, 0, 0, c2.width, c2.height); jpg = c2.convertToBlob({ type: "image/jpeg", quality: 0.85 }).then(function (b) { return { b: b, w: c2.width }; }); }
    Promise.all([c.convertToBlob({ type: "image/png" }), jpg]).then(function (r) {
      self.postMessage({ id: d.id, png: r[0], w: c.width, h: c.height, jpg: r[1] && r[1].b, jw: r[1] && r[1].w });
    }, function () { self.postMessage({ id: d.id, error: true }); });
    return;
  }
  createImageBitmap(d.f, { imageOrientation: "from-image" }).then(function (b) {
    var w = b.width, h = b.height, k = d.lado ? Math.min(1, d.lado / Math.max(w, h)) : 1;
    if (k >= 1) return { b: b, w: w, h: h };
    return createImageBitmap(b, { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: "high" })
      .then(function (c) { b.close(); return { b: c, w: w, h: h }; });
  }).then(function (r) { self.postMessage({ id: d.id, b: r.b, w: r.w, h: r.h }, [r.b]); }, function () { self.postMessage({ id: d.id, error: true }); });
};
