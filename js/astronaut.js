/*
 * Rovers of Solar System — аватар-космонавт (docs/account.md, раздел 5.9). Подключён на всех страницах.
 *
 * Космонавт собирается из слоёв SVG: фон, ранец, скафандр, нашивка, аксессуар, шлем, лицо, визор, питомец.
 * Каталог вещей — data/wardrobe.json, рисунки — здесь (нашивки p_… — js/game-art.js, те же, что в коллекции).
 * Всё нарисовано командой; эмблемы агентств не используются. Внешних запросов нет.
 *
 * Что надето, хранится вместе с остальной игровой системой: ключ ros-game, поле box.look.astro
 * (js/gamification.js). Значок для шапки один раз рисуется и запоминается в ros-astro, поэтому на
 * обычной странице каталог не загружается, а готовые рисунки хранятся в памяти (cache).
 *
 * window.ROS_ASTRO: load() — Promise каталога, item(id), outfit(), clean(outfit), owned(),
 *   svg(outfit) — космонавт целиком, icon(outfit) — голова для значка, iconNode(outfit) — готовый <span>,
 *   thumb(item) — рисунок вещи, describe(outfit) — описание для alt, name(value) — название на текущем языке.
 */
(function () {
  'use strict';

  var GAME_KEY = 'ros-game';
  var ICON_KEY = 'ros-astro';
  var stamp = (/[?&]v=([^&]+)/.exec((document.currentScript || {}).src || '') || [])[1] || '';
  var catalog = null;
  var byId = {};
  var loading = null;
  var cache = {};   // «вид|наряд» → готовая разметка SVG

  function t(key, map) {
    var text = (window.ROS && window.ROS.t(key)) || '';
    return text.replace(/\{(\w+)\}/g, function (m, k) { return map && map[k] !== undefined ? map[k] : m; });
  }

  function name(value) {
    return value ? value[document.documentElement.lang] || value.ru || '' : '';
  }

  /* ---------- Кирпичики SVG ---------- */

  function c(x, y, r, fill, more) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function e(x, y, rx, ry, fill, more) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function r(x, y, w, h, rx, fill, more) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function p(d, fill, more) {
    return '<path d="' + d + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function l(d, color, width, more) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" ' + (more || '') + '/>';
  }

  function at(x, y, scale, inner) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' + inner + '</g>';
  }

  function many(list, make) {
    return list.map(function (a) { return make.apply(null, a); }).join('');
  }

  // Пятиконечная звезда с центром в x, y.
  function star(x, y, size, fill) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = Math.PI / 5 * i - Math.PI / 2;
      var R = i % 2 ? size * 0.42 : size;
      d += (i ? 'L' : 'M') + (x + Math.cos(a) * R).toFixed(1) + ' ' + (y + Math.sin(a) * R).toFixed(1);
    }
    return p(d + 'z', fill);
  }

  /* ---------- Фоны (200 × 240) ---------- */

  var SKY = [[22, 30, 1.6], [48, 14, 1.1], [80, 22, 1.4], [140, 16, 1.2], [176, 34, 1.7], [14, 78, 1.2], [188, 88, 1.1], [30, 118, 1.5], [182, 140, 1.4], [16, 160, 1.1]];
  function stars(color) {
    return many(SKY, function (x, y, size) { return c(x, y, size, color || '#fff'); });
  }
  var scenes = {
    stars: function () { return stars() + star(172, 62, 6, '#ffe08a') + star(26, 52, 4, '#8fd3ff'); },
    moon: function () {
      return stars() + c(30, 56, 15, '#3f6fd1') + p('M18 52q8-8 14-2t10 2q-2 10-12 9t-12-9z', '#7bd389', 'fill-opacity="0.8"') +
        p('M0 178q100-30 200 0v62H0z', '#aab3c9') + many([[30, 198, 11], [172, 204, 13], [64, 226, 8], [140, 230, 7]], function (x, y, s) { return e(x, y, s, s * 0.45, '#8791ad'); });
    },
    mars: function () {
      return c(40, 40, 9, '#fff6e3') + p('M0 168l34-26 26 18 36-30 40 34 26-16 38 22v70H0z', '#b0643f') +
        p('M0 190q100-26 200 0v50H0z', '#8c4527') + l('M14 212q22-8 44 0M136 222q22-8 44 0M70 232q16-6 34 0', '#6d331b', 3);
    },
    orbit: function () {
      return stars() + c(100, 330, 172, '#2f6fc9') + p('M22 190q40-22 74-14t20 24-50 10-44-20zM130 182q30 2 46 22t-18 14-28-36z', '#6fbf7a') +
        l('M8 188Q100 136 192 188', '#bfe4ff', 4, 'stroke-opacity="0.8"');
    },
    station: function () {
      return r(0, 0, 200, 240, 0, '#33406f') + r(10, 12, 180, 150, 18, '#46558c') + c(44, 62, 27, '#dfe6f5') + c(44, 62, 22, '#0b1433') +
        p('M24 70q20-16 42 0a22 22 0 0 1-42 0z', '#3f8fe0') + many([[34, 50], [52, 46], [44, 57]], function (x, y) { return c(x, y, 1.2, '#fff'); }) +
        r(150, 34, 34, 50, 6, '#26315c') + many([[158, 46, '#7bd389'], [168, 46, '#ffb366'], [178, 46, '#8fd3ff']], function (x, y, f) { return c(x, y, 3, f); }) +
        l('M157 60h20M157 68h14M157 76h18', '#8fa0d6', 2.5) + r(0, 190, 200, 50, 0, '#26315c') + l('M0 190h200M50 190l-18 50M150 190l18 50M100 190v50', '#46558c', 3);
    },
    nebula: function () {
      return e(54, 70, 76, 46, '#c0438f', 'fill-opacity="0.45"') + e(150, 130, 78, 54, '#3f6fd1', 'fill-opacity="0.5"') + e(90, 196, 92, 44, '#7b4fd0', 'fill-opacity="0.55"') +
        e(150, 46, 40, 24, '#ff9a6b', 'fill-opacity="0.35"') + stars() + star(30, 30, 6, '#ffe08a') + star(176, 96, 5, '#bff3ff');
    },
    two: function () {
      return stars() + p('M0 0h100v240H0z', '#2a3766', 'fill-opacity="0.5"') + p('M0 186q50-18 100 0v54H0z', '#aab3c9') + p('M100 186q50-18 100 0v54H100z', '#b0643f') +
        e(34, 208, 11, 5, '#8791ad') + l('M134 212q22-8 44 0', '#7a3b22', 3) + c(34, 44, 14, '#dfe6f5') + c(30, 40, 3, '#b3bdd6') + c(39, 49, 2.5, '#b3bdd6') + c(168, 46, 14, '#d0683f') + l('M158 44q8-4 20 1', '#93401f', 2.5);
    }
  };

  function background(art) {
    return r(0, 0, 200, 240, 0, art.color) + scenes[art.scene]();
  }

  /* ---------- Скафандр ---------- */

  var TORSO = 'M68 140q0-14 14-14h36q14 0 14 14v38q0 12-12 12H80q-12 0-12-12z';
  var patterns = {
    stripes: function (i) { return r(68, 148, 64, 7, 0, i) + r(68, 162, 64, 7, 0, i) + r(72, 192, 24, 6, 0, i) + r(104, 192, 24, 6, 0, i); },
    dots: function (i) { return many([[78, 138], [94, 134], [78, 154], [94, 150], [110, 168], [124, 174], [80, 176], [124, 134], [84, 196], [116, 196]], function (x, y) { return c(x, y, 3.6, i); }); },
    craters: function (i) { return many([[80, 142, 5], [96, 134, 3], [122, 170, 6], [78, 174, 4], [112, 182, 3], [84, 198, 4], [116, 196, 5]], function (x, y, s) { return c(x, y, s, i) + c(x + 1, y + 1, s * 0.6, '#c3cbde'); }); },
    dunes: function (i) { return l('M72 142q10-6 20 0t20 0M74 176q10-6 20 0t20 0 14 0M76 196q8-5 16 0M108 196q8-5 16 0', i, 4); },
    stars: function (i) { return many([[80, 138, 5], [96, 148, 3], [78, 160, 3], [122, 172, 5], [84, 180, 3.5], [84, 198, 4], [116, 198, 4]], function (x, y, s) { return star(x, y, s, i); }); },
    aurora: function (i) { return l('M72 180q8-34 20-14t16-12 20-16', i, 6, 'stroke-opacity="0.9"') + l('M72 168q10-30 22-12t16-14 16-10', '#8fa8ff', 5, 'stroke-opacity="0.85"') + l('M74 186q12-22 24-8t30-14', '#e58fd6', 4, 'stroke-opacity="0.8"') + l('M76 198q8-8 16 0M108 198q8-8 16 0', i, 4); },
    checks: function (i) { return l('M80 128v60M96 127v62M112 127v62M126 130v56M69 142h62M69 158h62M69 174h62', i, 2.5) + p('M88 126h24l-12 20z', '#efe3cf') + p('M97 134h6l3 16-6 6-6-6z', '#c9452f'); },
    pockets: function (i) { return r(73, 146, 18, 14, 3, 'none', 'stroke="' + i + '" stroke-width="2.5"') + l('M73 151h18M76 128v10M124 128v8', i, 2.5) + r(74, 192, 20, 6, 2, i, 'fill-opacity="0.5"') + r(106, 192, 20, 6, 2, i, 'fill-opacity="0.5"'); },
    planets: function (i) { return c(80, 142, 6, i) + l('M70 145q10 2 20-6', '#ffc98f', 2) + c(122, 176, 5, '#ffb366') + c(80, 178, 4, '#ff9ecb') + c(84, 198, 4, i) + c(116, 198, 4, '#ffb366'); }
  };

  function suit(art) {
    var dark = '#000';
    return r(72, 178, 24, 36, 9, art.color) + r(104, 178, 24, 36, 9, art.color) + r(67, 208, 31, 15, 7, art.trim) + r(102, 208, 31, 15, 7, art.trim) +
      l('M74 142Q52 152 51 174', art.color, 21) + l('M126 142q24 2 30-16', art.color, 21) +
      p(TORSO, art.color) + (art.pattern ? patterns[art.pattern](art.ink) : '') +
      p('M118 126q14 0 14 14v38q0 12-12 12h-6q8-30 4-64z', dark, 'fill-opacity="0.12"') +
      r(68, 184, 64, 6, 2, art.trim) + r(93, 162, 16, 11, 3, '#1c2750') + c(98, 167.5, 2, '#7bd389') + c(104, 167.5, 2, '#ffb366') +
      l('M42 168l18 4M147 122l17 6', art.trim, 6) + c(50, 181, 10.5, art.trim) + c(158, 114, 10.5, art.trim);
  }

  /* ---------- Ранец ---------- */

  var flames = function (x) { return p('M' + (x - 8) + ' 190q8 34 16 0z', '#ff8a3d') + p('M' + (x - 4) + ' 190q4 20 8 0z', '#ffe08a'); };
  var packs = {
    box: function (a) { return r(42, 122, 116, 64, 18, a.color) + r(42, 144, 116, 8, 0, a.trim); },
    tanks: function (a) { return r(46, 116, 24, 72, 12, a.color) + r(130, 116, 24, 72, 12, a.color) + r(46, 136, 24, 6, 0, a.trim) + r(130, 136, 24, 6, 0, a.trim) + r(46, 164, 24, 6, 0, a.trim) + r(130, 164, 24, 6, 0, a.trim); },
    jet: function (a) { return flames(56) + flames(144) + r(42, 118, 28, 66, 12, a.color) + r(130, 118, 28, 66, 12, a.color) + p('M44 180h24l5 12H39zM132 180h24l5 12h-34z', '#59627e') + r(42, 132, 28, 7, 0, a.trim) + r(130, 132, 28, 7, 0, a.trim); },
    solar: function (a) {
      return l('M62 152H20M138 152h42', '#cfd6e6', 4) + many([[6, 136], [32, 136], [144, 136], [170, 136]], function (x, y) {
        return r(x, y, 24, 34, 3, a.color, 'stroke="' + a.trim + '" stroke-width="2"') + l('M' + (x + 12) + ' ' + y + 'v34M' + x + ' ' + (y + 11) + 'h24M' + x + ' ' + (y + 23) + 'h24', a.trim, 1.2);
      }) + r(58, 130, 84, 50, 12, '#8fa0c9');
    },
    rocket: function (a) {
      return flames(52) + flames(148) + p('M40 184l-12 14v-26l12-14zM160 184l12 14v-26l-12-14z', a.trim) + r(40, 128, 26, 60, 6, a.color) + r(134, 128, 26, 60, 6, a.color) +
        p('M40 130q2-20 13-28 11 8 13 28zM134 130q2-20 13-28 11 8 13 28z', a.trim) + c(53, 148, 5, '#8fd3ff') + c(147, 148, 5, '#8fd3ff');
    },
    battery: function (a) { return r(38, 122, 124, 64, 14, a.color) + r(46, 114, 12, 10, 3, a.trim) + r(142, 114, 12, 10, 3, a.trim) + many([[43, 170], [43, 158], [43, 146]], function (x, y) { return r(x, y, 12, 8, 2, a.trim); }) + many([[145, 170], [145, 158], [145, 146]], function (x, y) { return r(x, y, 12, 8, 2, a.trim); }); }
  };

  /* ---------- Голова: шлем, лицо, визор ---------- */

  var extras = {
    stripe: function (a) { return p('M90 29q10-2 20 0l3 20H87z', a.trim); },
    peak: function (a) { return p('M56 56q44-34 88 0l6 5q-50-22-100 0z', a.trim); },
    bolts: function (a) { return many([[56, 60], [52, 80], [58, 100], [144, 60], [148, 80], [142, 100], [78, 40], [100, 34], [122, 40]], function (x, y) { return c(x, y, 3.2, a.trim); }) + l('M100 32v14', a.trim, 3); },
    lamps: function (a) { return r(52, 36, 22, 14, 5, a.trim) + r(126, 36, 22, 14, 5, a.trim) + c(63, 43, 5, '#fff3b0') + c(137, 43, 5, '#fff3b0') + p('M58 38L40 22M68 38l-4-20M132 38l4-20M142 38l18-16', 'none', 'stroke="#fff3b0" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.7"'); },
    ring: function (a) { return l('M48 62Q36 50 54 46q46-8 94 4 18 6 4 14', a.trim, 6) + l('M48 62Q36 50 54 46q46-8 94 4 18 6 4 14', '#fff3c9', 1.8); },
    comet: function (a) { return p('M100 22Q140 8 176 34q-24-6-38 4 14 0 24 10-20-6-34 0z', a.trim) + c(100, 32, 9, '#f2fbff') + l('M62 48q8-8 18-12', a.trim, 4); },
    clock: function (a) { return c(100, 38, 12, a.trim, 'stroke="#5c3a1f" stroke-width="3"') + l('M100 31v7l5 3', '#5c3a1f', 2.5) + l('M56 60q6-14 20-22M144 60q-6-14-20-22', a.trim, 3); },
    chute: function (a) { return p('M54 58Q62 30 100 28l-12 20q-18 2-34 10zM146 58q-8-28-46-30l12 20q18 2 34 10z', a.trim) + l('M100 28v18', a.trim, 5); },
    scholar: function (a) { return p('M100 10l46 17-46 17-46-17z', a.color, 'stroke="' + a.trim + '" stroke-width="2.5" stroke-linejoin="round"') + l('M140 28v18', a.trim, 2.5) + r(136, 45, 8, 11, 2, a.trim); }
  };

  function helmetBack(art) {
    return r(70, 119, 60, 12, 6, art.trim) + c(100, 78, 50, art.color) + p('M128 37a50 50 0 0 1-28 91q50-30 28-91z', '#000', 'fill-opacity="0.12"') +
      c(51, 82, 7, art.trim) + c(149, 82, 7, art.trim);
  }

  function face(skin, mood) {
    var ink = '#1b1f33';
    var big = mood === 'wow';
    var eye = function (x) { return e(x, 82, big ? 4.6 : 3.8, big ? 5.8 : 4.8, ink) + c(x + 1.4, 80, 1.5, '#fff'); };
    return c(69, 82, 7, '#3a4675') + c(131, 82, 7, '#3a4675') + e(100, 80, 31, 25, '#e8ecf8') + e(100, 85, 26, 20, skin.color) +
      c(81, 92, 4, skin.shade, 'fill-opacity="0.7"') + c(119, 92, 4, skin.shade, 'fill-opacity="0.7"') + eye(90) +
      (mood === 'wink' ? l('M105 83q5-5 10 0', ink, 2.8) : eye(110)) +
      (big ? e(100, 96, 4, 4.8, '#7a2b2b') + l('M85 72q5-3 9-1M106 71q5-2 9 1', ink, 2) : p('M91 91q9 3 18 0-2 9-9 9t-9-9z', '#7a2b2b') + p('M93 92q7 2 14 0l-1 2.5q-6 1.5-12 0z', '#fff'));
  }

  var glints = {
    grid: function (a) { return l('M76 58v44M92 55v50M108 55v50M124 58v44M63 70h74M62 84h76M66 97h68', a.tint, 1.2, 'stroke-opacity="0.75"'); },
    glints: function () { return star(122, 66, 5, '#fff') + star(74, 96, 3.5, '#fff'); },
    bands: function () { return p('M112 55l14 2-28 48-14-1z', '#fff', 'fill-opacity="0.25"') + p('M131 60l6 10-18 33-9 2z', '#fff', 'fill-opacity="0.25"'); },
    stars: function () { return many([[72, 72, 1.5], [80, 62, 1.1], [120, 62, 1.5], [130, 76, 1.2], [70, 92, 1.1], [128, 94, 1.5]], function (x, y, s) { return c(x, y, s, '#fff'); }) + star(112, 60, 3.5, '#ffe08a'); }
  };

  function head(look) {
    var h = look.helmet.art;
    var v = look.visor.art;
    return helmetBack(h) + r(57, 49, 86, 62, 31, h.trim) + r(61, 53, 78, 54, 27, '#1c2750') + face(look.skin, look.face.id) +
      r(61, 53, 78, 54, 27, v.tint, 'fill-opacity="' + v.opacity + '"') + (v.extra ? glints[v.extra](v) : '') +
      l('M69 76q3-13 17-17', '#fff', 4.5, 'stroke-opacity="0.55"') + (h.extra ? extras[h.extra](h) : '');
  }

  /* ---------- Аксессуары: в руке, на шлеме ---------- */

  var flags = {
    kz: r(0, 0, 36, 24, 0, '#00afca') + c(19, 10, 4.2, '#fec50c') + p('M11 13q8 7 16 0-3 8-8 8t-8-8z', '#fec50c') + l('M3 2v20', '#fec50c', 1.8, 'stroke-dasharray="2 2.4"'),
    us: r(0, 0, 36, 24, 0, '#fff') + many([[0], [1], [2], [3], [4], [5], [6]], function (i) { return r(0, (i * 24 / 6.5).toFixed(2), 36, 1.85, 0, '#b22234'); }) + r(0, 0, 15, 12.9, 0, '#3c3b6e') +
      many([[3, 3], [7.5, 3], [12, 3], [5, 6.5], [10, 6.5], [3, 10], [7.5, 10], [12, 10]], function (x, y) { return c(x, y, 0.9, '#fff'); }),
    cn: r(0, 0, 36, 24, 0, '#ee1c25') + star(7, 7, 4.5, '#ffff00') + many([[14, 3], [16.5, 6], [16.5, 9.5], [14, 12.5]], function (x, y) { return star(x, y, 1.5, '#ffff00'); }),
    'in': r(0, 0, 36, 8, 0, '#ff9933') + r(0, 8, 36, 8, 0, '#fff') + r(0, 16, 36, 8, 0, '#138808') + c(18, 12, 3, 'none', 'stroke="#000080" stroke-width="0.9"') + c(18, 12, 0.8, '#000080') + l('M15 12h6M18 9v6M15.900 9.9l4.200 4.2M20.100 9.9l-4.2 4.2', '#000080', 0.35),
    jp: r(0, 0, 36, 24, 0, '#fff') + c(18, 12, 7.2, '#bc002d')
  };

  function flagArt(a) {
    var inner = a.design ? flags[a.design]
      : a.rows ? a.rows.map(function (f, i) { return r(0, i * 24 / a.rows.length, 36, 24 / a.rows.length, 0, f); }).join('')
        : a.cols.map(function (f, i) { return r(i * 36 / a.cols.length, 0, 36 / a.cols.length, 24, 0, f); }).join('');
    return l('M157 126V36', '#dfe6f5', 3.5) + c(157, 34, 3, '#ffe08a') + at(159, 38, 1.05, inner + r(0, 0, 36, 24, 0, 'none', 'stroke="#0b1020" stroke-opacity="0.35" stroke-width="0.8"'));
  }

  var held = {
    flag: flagArt,
    wrench: function () { return l('M157 124V78', '#9fb0d6', 8) + p('M147 76q-5-14 6-22v12l4 4 4-4V54q11 8 6 22-10 8-20 0z', '#9fb0d6'); },
    scope: function () { return at(157, 100, 1, '<g transform="rotate(-38)">' + r(-14, -8, 26, 16, 3, '#6a4fc0') + r(12, -10, 22, 20, 3, '#8d74de') + r(34, -12, 5, 24, 2, '#ffe08a') + r(-20, -5, 8, 10, 2, '#ffe08a') + '</g>'); },
    star: function () { return l('M157 112q-8-26 14-46', '#dfe6f5', 2) + star(174, 52, 17, '#ffd34d') + c(169, 51, 1.8, '#1b1f33') + c(179, 51, 1.8, '#1b1f33') + l('M170 57q4 3 8 0', '#1b1f33', 1.8); },
    lens: function () { return l('M157 122l5-30', '#8a5a3a', 8) + c(167, 70, 18, '#bfe4ff', 'fill-opacity="0.45" stroke="#e8c07a" stroke-width="5"') + l('M157 66q3-8 10-9', '#fff', 3); },
    clapper: function () { return r(140, 78, 50, 32, 3, '#26315c', 'stroke="#dfe6f5" stroke-width="2"') + p('M140 76l48-14 2 8-50 14z', '#dfe6f5') + p('M150 73l9-3 5 7-9 3zM168 68l9-3 5 7-9 2z', '#26315c') + l('M148 92h34M148 100h22', '#8fa0d6', 2.5); }
  };
  var worn = {   // на шлеме: видны и на маленьком значке
    antenna: function () { return l('M68 40L56 14', '#cfd6e6', 4) + c(55, 12, 6, '#ff7a5c') + l('M44 6q-5 7 0 14M66 4q5 7 1 13', '#ffe08a', 2.5); },
    phones: function () { return l('M49 76a51 51 0 0 1 102 0', '#ff8a5c', 7) + r(40, 68, 17, 30, 8, '#ff8a5c') + r(143, 68, 17, 30, 8, '#ff8a5c') + r(44, 74, 6, 18, 3, '#fff', 'fill-opacity="0.5"') + r(150, 74, 6, 18, 3, '#fff', 'fill-opacity="0.5"'); }
  };

  /* ---------- Питомцы ---------- */

  var pets = {
    stone: function () { return p('M146 224q-4-22 12-28 20-6 28 8 8 14-2 20z', '#aab3c9') + c(176, 204, 4, '#8791ad') + c(156, 216, 3, '#8791ad') + c(162, 208, 3, '#1b1f33') + c(173, 211, 3, '#1b1f33') + l('M163 216q4 4 8 1', '#1b1f33', 2); },
    rover: function (a) {
      return many([[150], [166], [182]], function (x) { return c(x, 219, 7, '#2a2f3d', 'stroke="#cfd6e6" stroke-width="2.5"'); }) + r(143, 197, 46, 14, 5, a.color) + r(143, 206, 46, 5, 2, a.trim) +
        l('M156 198v-13', '#cfd6e6', 4) + r(145, 172, 24, 14, 6, '#dfe6f5') + c(152, 179, 3.6, '#1b1f33') + c(162, 179, 3.6, '#1b1f33') + c(153, 178, 1.2, '#fff') + c(163, 178, 1.2, '#fff');
    },
    dog: function () {
      return l('M184 200q10-2 8-14', '#8fd3ff', 5) + r(152, 194, 34, 18, 8, '#9fb4e8') + r(154, 208, 7, 16, 3, '#6f86c4') + r(176, 208, 7, 16, 3, '#6f86c4') + r(140, 172, 30, 26, 9, '#dfe6f5') +
        p('M142 176l-3-13 11 6zM168 176l3-13-11 6z', '#6f86c4') + r(144, 179, 22, 11, 5, '#26315c') + c(150, 184.5, 2.4, '#7be0b0') + c(160, 184.5, 2.4, '#7be0b0') + c(155, 194, 2, '#26315c');
    },
    heli: function () {
      return e(30, 37, 26, 3.5, '#dfe6f5', 'fill-opacity="0.75"') + e(30, 44, 22, 3, '#8fd3ff', 'fill-opacity="0.6"') + l('M30 34v20', '#59627e', 3) + r(19, 52, 22, 17, 5, '#f2e6d0') + c(26, 60, 2.6, '#1b1f33') + c(35, 60, 2.6, '#1b1f33') +
        l('M21 68L11 84M39 68l10 16M26 69l-4 15M34 69l4 15', '#59627e', 2.5);
    },
    dragon: function () {
      return p('M176 196q18-14 18-28-12 2-20 14z', '#8fe3ff') + l('M172 218q18 6 22-8', '#5a63d8', 6) + e(164, 208, 17, 16, '#5a63d8') + e(164, 213, 10, 10, '#c9ceff') + c(156, 184, 16, '#5a63d8') +
        p('M148 170l-2-13 8 9zM163 169l5-12 2 14z', '#ffe08a') + c(150, 183, 4, '#fff') + c(162, 183, 4, '#fff') + c(150.5, 184, 2, '#1b1f33') + c(162.5, 184, 2, '#1b1f33') + l('M152 193q4 3 8 0', '#fff', 2) + star(186, 180, 4, '#ffe08a');
    }
  };

  // Нашивка: свой рисунок или эмблема из коллекции (js/game-art.js, если он есть на странице).
  function patch(item) {
    if (item.art) {
      return c(50, 50, 46, '#ffc94d') + c(50, 50, 40, '#26315c') + p('M56 16L28 56h18l-6 28 32-42H53z', '#ffe08a');
    }
    return window.ROS_ART && window.ROS_ART.patch(item.id) || '';
  }

  function nested(x, y, size, inner) {
    return '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 100 100">' + inner + '</svg>';
  }

  function wrap(box, inner, cls) {
    var b = box.split(' ');
    return '<svg class="' + cls + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" width="' + b[2] + '" height="' + b[3] + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /* ---------- Каталог и наряд ---------- */

  function load() {
    if (!loading) {
      loading = fetch('data/wardrobe.json').then(function (response) {
        if (!response.ok) {
          throw new Error('data/wardrobe.json: ' + response.status);
        }
        return response.json();
      }).then(function (data) {
        catalog = data;
        data.items.forEach(function (item) { byId[item.id] = item; });
        return data;
      });
      loading.catch(function (error) {
        loading = null;   // без сети — попробовать ещё раз при следующем обращении
        console.warn('[astro] каталог не загружен:', error.message || error);
      });
    }
    return loading;
  }

  function state() {
    try {
      return JSON.parse(window.localStorage.getItem(GAME_KEY)) || {};
    } catch (error) {
      return {};
    }
  }

  function find(list, id) {
    return list.filter(function (x) { return x.id === id; })[0];
  }

  // Что доступно: бесплатное, купленное (или найденное в паке) и открытое достижениями.
  function owned() {
    var s = state();
    var have = {};
    ((s.box || {}).items || []).forEach(function (id) { have[id] = 1; });
    catalog.items.forEach(function (item) {
      if (item.free || item.achievement && (s.seen || {})['achievement|' + item.achievement]) {
        have[item.id] = 1;
      }
    });
    return have;
  }

  // Наряд только из известных вещей подходящего вида; остальное — базовое. have — ещё и только из своих.
  function clean(raw, have) {
    var base = catalog['default'];
    var out = {};
    raw = raw && typeof raw === 'object' ? raw : {};
    out.skin = find(catalog.skins, raw.skin) ? raw.skin : base.skin;
    out.face = find(catalog.faces, raw.face) ? raw.face : base.face;
    catalog.slots.forEach(function (slot) {
      var item = byId[raw[slot]];
      if (item && item.slot === slot && (!have || have[item.id])) {
        out[slot] = item.id;
      } else if (base[slot]) {
        out[slot] = base[slot];
      }
    });
    return out;
  }

  function outfit() {
    return clean(((state().box || {}).look || {}).astro, owned());
  }

  function lookOf(o) {
    var look = { skin: find(catalog.skins, o.skin), face: find(catalog.faces, o.face) };
    catalog.slots.forEach(function (slot) { look[slot] = byId[o[slot]] || null; });
    return look;
  }

  function cached(kind, o, make) {
    var key = kind + '|' + JSON.stringify(o);
    if (!cache[key]) {
      cache[key] = make(lookOf(o));
    }
    return cache[key];
  }

  function svg(o) {
    return cached('full', o, function (k) {
      var a = k.acc && k.acc.art;
      return wrap('0 0 200 240', background(k.bg.art) + (k.pack ? packs[k.pack.art.kind](k.pack.art) : '') + e(100, 224, 46, 5, '#000', 'fill-opacity="0.25"') +
        (a && held[a.kind] ? held[a.kind](a) : '') + suit(k.suit.art) + (k.patch ? nested(109, 134, 20, patch(k.patch)) : '') +
        head(k) + (a && worn[a.kind] ? worn[a.kind](a) : '') + (k.pet ? pets[k.pet.art.kind](k.pet.art) : ''), 'astro');
    });
  }

  function icon(o) {
    return cached('icon', o, function (k) {
      var a = k.acc && k.acc.art;
      return wrap('40 18 120 120', r(40, 18, 120, 120, 0, k.bg.art.color) + p('M62 140q0-16 20-16h36q20 0 20 16z', k.suit.art.color) + head(k) + (a && worn[a.kind] ? worn[a.kind](a) : ''), 'astro');
    });
  }

  // Круглый значок рядом с ником. Он украшение: имя человека уже написано рядом.
  function iconNode(raw) {
    var span = document.createElement('span');
    span.className = 'astro-icon';
    span.setAttribute('aria-hidden', 'true');
    load().then(function () { span.innerHTML = icon(clean(raw)); }, function () { span.remove(); });
    return span;
  }

  var BOXES = {
    suit: '34 100 138 128', helmet: '34 0 132 134', visor: '54 46 92 68', pack: '0 92 200 130', bg: '0 0 200 240',
    flag: '148 28 54 100', worn: '34 0 132 134', held: '132 34 66 94', pet: '132 154 66 74', heli: '0 28 60 62'
  };

  // Рисунок одной вещи для карточки гардероба.
  function thumb(item) {
    var base = lookOf(catalog['default']);
    var art = item.art;
    base[item.slot] = item;
    if (item.slot === 'patch') {
      return wrap('0 0 100 100', patch(item), 'astro');
    }
    var kind = item.slot === 'acc' ? (worn[art.kind] ? 'worn' : art.kind === 'flag' ? 'flag' : 'held') : item.slot === 'pet' && art.kind === 'heli' ? 'heli' : item.slot;
    var draw = {
      suit: function () { return suit(art); },
      helmet: function () { return head(base); },
      visor: function () { return head(base); },
      pack: function () { return packs[art.kind](art); },
      acc: function () { return worn[art.kind] ? head(base) + worn[art.kind](art) : held[art.kind](art); },
      pet: function () { return pets[art.kind](art); },
      bg: function () { return background(art); }
    };
    return wrap(BOXES[kind], draw[item.slot](), 'astro');
  }

  // «Твой космонавт: оранжевый скафандр, белый шлем, …» — текст для alt.
  function describe(o) {
    var look = lookOf(o);
    var parts = catalog.slots.map(function (slot) { return look[slot] && name(look[slot].name); }).filter(Boolean).map(function (text) {
      return text.charAt(0).toLowerCase() + text.slice(1);
    });
    return t('wardrobe.alt', { list: parts.concat(t('wardrobe.altFace', { name: name(look.face.name).toLowerCase() })).join(', ') });
  }

  /* ---------- Значок в шапке и на панели приложения ---------- */

  function places() {
    return document.querySelectorAll('.app-profile, .header-auth a[data-auth="user"], .app-tab-profile');
  }

  function putIcon(markup) {
    Array.prototype.forEach.call(places(), function (link) {
      var old = link.querySelector('.astro-icon');
      if (!old) {
        old = document.createElement('span');
        old.className = 'astro-icon';
        old.setAttribute('aria-hidden', 'true');
        var svgIcon = link.querySelector('svg');
        if (svgIcon) {
          svgIcon.replaceWith(old);
        } else {
          // Подпись кнопки меняет js/main.js через textContent, поэтому значок стоит перед текстом отдельно.
          var label = document.createElement('span');
          label.textContent = link.textContent;
          label.setAttribute('data-i18n', link.getAttribute('data-i18n'));
          link.removeAttribute('data-i18n');
          link.textContent = '';
          link.append(old, label);
        }
      }
      old.innerHTML = markup;
    });
  }

  function drawIcon() {
    var key = stamp + '|' + JSON.stringify(((state().box || {}).look || {}).astro || null);
    try {
      var saved = JSON.parse(window.localStorage.getItem(ICON_KEY));
      if (saved && saved.key === key) {
        putIcon(saved.svg);
        return;
      }
    } catch (error) {
      /* нет сохранённого значка — нарисуем */
    }
    load().then(function () {
      var markup = icon(outfit());
      putIcon(markup);
      try {
        window.localStorage.setItem(ICON_KEY, JSON.stringify({ key: key, svg: markup }));
      } catch (error) {
        /* хранилище недоступно — значок нарисуется снова на следующей странице */
      }
    }, function () { /* без каталога остаётся обычный значок профиля */ });
  }

  drawIcon();
  document.addEventListener('ros:game-change', drawIcon);
  document.addEventListener('ros:progress-reset', drawIcon);
  window.addEventListener('storage', function (event) {
    if (event.key === GAME_KEY || event.key === null) {
      drawIcon();
    }
  });

  window.ROS_ASTRO = {
    load: load, item: function (id) { return byId[id]; }, outfit: outfit, clean: clean, owned: owned,
    svg: svg, icon: icon, iconNode: iconNode, thumb: thumb, describe: describe, name: name
  };
})();
