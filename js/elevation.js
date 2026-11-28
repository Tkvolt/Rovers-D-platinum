/*
 * Rovers of Solar System — карты высот для конструктора миссий.
 *
 * Данные (раздел 2.6 AGENTS.md — подписываются как данные NASA PDS, не NSSDCA):
 *  - Марс: MGS MOLA MEGDR, 4 пикселя на градус, megt90n000cb.img
 *    (DATA_SET_ID MGS-M-MOLA-5-MEGDR-L3-V1.0), NASA PDS Geosciences Node.
 *    720 × 1440, 16-битные целые со знаком, старший байт первым (MSB), метры
 *    относительно ареоида; строки с севера (+90°) на юг, долгота 0–360° в. д.
 *  - Луна: LRO LOLA LDEM_4 (DATA_SET_ID LRO-L-LOLA-4-GDR-V1.0), NASA PDS Geosciences Node.
 *    720 × 1440, 16-битные целые со знаком, младший байт первым (LSB),
 *    высота = значение × 0,5 м относительно сферы радиусом 1737,4 км.
 * Файлы лежат в data/elevation/ без изменений. Если файла нет, load() возвращает null,
 * и конструктор работает без высоты и уклона.
 *
 * window.ROS_ELEVATION.load(body) → Promise<grid | null>
 *   grid.heightAt(lat, lon) — высота, м;  grid.slopeAt(lat, lon) — средний уклон, градусы
 *   (на масштабе одного пикселя карты, ~15 км на Марсе и ~7,6 км на Луне);
 *   grid.toCanvas() — цветная карта высот для слоя на глобусе.
 */
(function () {
  'use strict';

  var SOURCES = {
    mars: { url: 'data/elevation/mars-mola-megdr-4ppd.img', littleEndian: false, scale: 1, pixelKm: 14.818 },
    moon: { url: 'data/elevation/moon-lola-ldem-4ppd.img', littleEndian: true, scale: 0.5, pixelKm: 7.58084 }
  };
  var W = 1440;
  var H = 720;
  var PPD = 4;
  var cache = {};

  function makeGrid(body, buffer) {
    var src = SOURCES[body];
    if (buffer.byteLength !== W * H * 2) {
      throw new Error('Неожиданный размер файла высот ' + src.url + ': ' + buffer.byteLength);
    }
    var view = new DataView(buffer);
    var heights = new Float32Array(W * H);
    var min = Infinity;
    var max = -Infinity;
    for (var i = 0; i < W * H; i += 1) {
      var h = view.getInt16(i * 2, src.littleEndian) * src.scale;
      heights[i] = h;
      if (h < min) { min = h; }
      if (h > max) { max = h; }
    }

    function index(lat, lon) {
      var row = Math.min(H - 1, Math.max(0, Math.floor((90 - lat) * PPD)));
      var east = ((lon % 360) + 360) % 360;
      var col = Math.min(W - 1, Math.floor(east * PPD));
      return { row: row, col: col };
    }

    function at(row, col) {
      var r = Math.min(H - 1, Math.max(0, row));
      var c = ((col % W) + W) % W;
      return heights[r * W + c];
    }

    function heightAt(lat, lon) {
      var p = index(lat, lon);
      return at(p.row, p.col);
    }

    function slopeAt(lat, lon) {
      var p = index(lat, lon);
      var dyKm = src.pixelKm * 2;
      var dxKm = Math.max(0.1, src.pixelKm * 2 * Math.cos(lat * Math.PI / 180));
      var dzdx = (at(p.row, p.col + 1) - at(p.row, p.col - 1)) / (dxKm * 1000);
      var dzdy = (at(p.row - 1, p.col) - at(p.row + 1, p.col)) / (dyKm * 1000);
      return Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy)) * 180 / Math.PI;
    }

    // Цветная шкала: низины синие, середина зелёно-жёлтая, вершины белые.
    function colorFor(t) {
      var stops = [[0, [32, 40, 140]], [0.3, [40, 150, 200]], [0.5, [90, 180, 90]], [0.7, [220, 190, 80]], [0.85, [180, 100, 60]], [1, [250, 250, 250]]];
      for (var k = 1; k < stops.length; k += 1) {
        if (t <= stops[k][0]) {
          var a = stops[k - 1];
          var b = stops[k];
          var f = (t - a[0]) / (b[0] - a[0]);
          return [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * f); });
        }
      }
      return stops[stops.length - 1][1];
    }

    // Текстура глобуса начинается с долготы −180°, а файл — с 0°: сдвигаем на половину ширины.
    function toCanvas() {
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');
      var image = ctx.createImageData(W, H);
      // Шкала по 2-му и 98-му перцентилям, чтобы редкие вершины не «съели» контраст.
      var sorted = Array.prototype.slice.call(heights.filter(function (_, n) { return n % 97 === 0; })).sort(function (a, b) { return a - b; });
      var lo = sorted[Math.floor(sorted.length * 0.02)];
      var hi = sorted[Math.floor(sorted.length * 0.98)];
      for (var y = 0; y < H; y += 1) {
        for (var x = 0; x < W; x += 1) {
          var h = heights[y * W + ((x + W / 2) % W)];
          var c = colorFor(Math.max(0, Math.min(1, (h - lo) / (hi - lo))));
          var o = (y * W + x) * 4;
          image.data[o] = c[0];
          image.data[o + 1] = c[1];
          image.data[o + 2] = c[2];
          image.data[o + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      return { canvas: canvas, low: lo, high: hi };
    }

    return { body: body, min: min, max: max, heightAt: heightAt, slopeAt: slopeAt, toCanvas: toCanvas };
  }

  function load(body) {
    if (!SOURCES[body]) {
      return Promise.resolve(null);
    }
    if (!cache[body]) {
      cache[body] = fetch(SOURCES[body].url)
        .then(function (response) {
          return response.ok ? response.arrayBuffer() : null;
        })
        .then(function (buffer) {
          return buffer ? makeGrid(body, buffer) : null;
        })
        .catch(function (error) {
          console.warn('[elevation] Карта высот недоступна:', error.message);
          return null;
        });
    }
    return cache[body];
  }

  // Слой освещённости: доля мощности солнечной панели в полдень = cos(широты) (модель).
  function illuminationCanvas() {
    var canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 180;
    var ctx = canvas.getContext('2d');
    for (var y = 0; y < 180; y += 1) {
      var lat = 90 - y - 0.5;
      var k = Math.max(0, Math.cos(lat * Math.PI / 180));
      ctx.fillStyle = 'rgb(' + Math.round(40 + 215 * k) + ',' + Math.round(30 + 170 * k) + ',' + Math.round(80 * (1 - k) + 20) + ')';
      ctx.fillRect(0, y, 8, 1);
    }
    return canvas;
  }

  window.ROS_ELEVATION = { load: load, illuminationCanvas: illuminationCanvas, SOURCES: SOURCES };
})();
