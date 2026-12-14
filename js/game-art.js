/*
 * Rovers of Solar System — рисунки украшений: рамки, аватары, эмблемы, значки, раскраски, вымышленные планеты и паки.
 * Всё нарисовано командой проекта. Аватары — выдуманные персонажи, не настоящие люди. Эмблемы сделаны
 * «по мотивам» миссий: официальные знаки миссий и агентств не используются.
 *
 * window.ROS_ART: svg(item) — рисунок предмета; pack(id) — рисунок пака; portrait(look, level) — аватар
 * с рамкой для профиля; patch(id) — эмблема без обёртки, для нашивки космонавта. Возвращают разметку SVG; текст рисунка дают страницы (рисунки aria-hidden).
 */
(function () {
  'use strict';

  function wrap(inner, cls) {
    return '<svg class="art ' + (cls || '') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  function c(x, y, r, fill, more) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function p(d, fill, more) {
    return '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + (more || '') + '/>';
  }

  function r(x, y, w, h, fill, more) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" ' + (more || '') + '/>';
  }

  function line(color, width) {
    return 'stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"';
  }

  // Кольцо точек: n штук на радиусе R.
  function ring(n, R, make) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 - Math.PI / 2;
      out += make((50 + Math.cos(a) * R).toFixed(1), (50 + Math.sin(a) * R).toFixed(1), i, a * 180 / Math.PI);
    }
    return out;
  }

  function eyes(x1, x2, y, size) {
    return c(x1, y, size, '#fff') + c(x2, y, size, '#fff') + c(x1 + 1, y + 1, size * 0.5, '#111833') + c(x2 + 1, y + 1, size * 0.5, '#111833');
  }

  var STAR = 'M50 20l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z';
  var helmet = c(50, 50, 33, '#dfe8fb', 'fill-opacity="0.18" ' + line('#dfe8fb', 4)) + p('M27 38q6-13 18-16', '', line('#fff', 3));

  /* ---------- Рамки: кольцо вокруг аватара ---------- */
  var frames = {
    f_orbit: c(50, 50, 45, 'none', line('#8fd3ff', 4)) + c(82, 18, 6, '#ffb366'),
    f_dots: ring(12, 45, function (x, y, i) { return c(x, y, i % 3 ? 2.2 : 4, '#ffe08a'); }) + c(50, 50, 45, 'none', line('#5d6fb0', 1)),
    f_dust: c(50, 50, 45, 'none', line('#c8643a', 7)) + ring(16, 45, function (x, y, i) { return c(x, y, i % 2 ? 1.4 : 2.4, '#ffc98f'); }),
    f_crater: c(50, 50, 45, 'none', line('#9aa3bd', 8)) + ring(9, 45, function (x, y, i) { return c(x, y, 2.5 + i % 3, '#5f6885', line('#cdd4e8', 1)); }),
    f_radar: c(50, 50, 46, 'none', line('#7bd389', 2)) + c(50, 50, 41, 'none', 'stroke="#7bd389" stroke-width="3" stroke-dasharray="3 6"') + p('M50 4a46 46 0 0 1 46 46', '', line('#c9ffd5', 5)),
    f_solar: c(50, 50, 44, 'none', line('#2c3f7a', 3)) + ring(12, 44, function (x, y, i, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + r(-4.5, -7, 9, 14, '#4f7bd9', line('#cfe0ff', 1)) + p('M-4.5 0h9M0-7v14', '', line('#cfe0ff', 0.8)) + '</g>'; }),
    f_comet: c(50, 50, 45, 'none', line('#26315c', 5)) + p('M88 74a45 45 0 1 1 5-38', '', line('#6ee0e8', 5)) + p('M84 79a45 45 0 0 1-42 15', '', line('#b6f4ff', 2)) + c(93, 36, 6, '#f2fbff'),
    f_eclipse: ring(24, 44, function (x, y, i, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (a + 90) + ')">' + p('M-3 4L0-' + (i % 2 ? 6 : 4) + 'L3 4z', '#ffc94d') + '</g>'; }) + c(50, 50, 42, 'none', line('#ff8a3d', 4)) + c(50, 50, 45, 'none', line('#ffe08a', 1.5))
  };

  /* ---------- Аватары ---------- */
  var avatars = {
    a_robot: r(26, 34, 48, 38, '#9fb4e8', 'rx="9"') + p('M50 34V22', '', line('#9fb4e8', 4)) + c(50, 19, 5, '#ffb366') + eyes(39, 61, 50, 8) + p('M40 64h20', '', line('#26315c', 4)) + r(19, 45, 7, 14, '#6f86c4', 'rx="3"') + r(74, 45, 7, 14, '#6f86c4', 'rx="3"'),
    a_rover: r(24, 48, 52, 18, '#f2e6d0', 'rx="5"') + p('M50 48V34', '', line('#cfd6e6', 5)) + r(32, 18, 36, 18, '#dfe6f5', 'rx="8"') + eyes(42, 58, 27, 6.5) + c(30, 72, 8, '#2a2f3d', line('#cfd6e6', 3)) + c(50, 72, 8, '#2a2f3d', line('#cfd6e6', 3)) + c(70, 72, 8, '#2a2f3d', line('#cfd6e6', 3)),
    a_alien: p('M38 28L30 14M62 28l8-14', '', line('#6fcf7f', 4)) + c(30, 13, 4, '#ffe08a') + c(70, 13, 4, '#ffe08a') + p('M50 24c20 0 27 14 25 28-2 16-14 30-25 30S27 68 25 52c-2-14 5-28 25-28z', '#6fcf7f') + eyes(39, 61, 48, 9) + p('M42 67q8 6 16 0', '', line('#1d5b2e', 3)),
    a_cat: p('M30 42l1-18 14 9zM70 42l-1-18-14 9z', '#f0a04b') + c(50, 52, 23, '#f0a04b') + eyes(41, 59, 49, 5.5) + p('M47 57h6l-3 4z', '#8a3b2a') + p('M50 61q-5 5-9 1M50 61q5 5 9 1M28 55l10 2M28 62l10-1M72 55l-10 2M72 62l-10-1', '', line('#7a4415', 1.8)) + helmet,
    a_owl: p('M28 34l8-14 10 10h8l10-10 8 14c5 22-6 46-22 46S23 56 28 34z', '#8d6bd1') + p('M38 60c3 12 21 12 24 0l-12-6z', '#c9b4f5') + c(40, 43, 10, '#ffe9b8') + c(60, 43, 10, '#ffe9b8') + c(40, 43, 4.5, '#111833') + c(60, 43, 4.5, '#111833') + p('M46 51h8l-4 8z', '#ffb366'),
    a_fox: p('M24 22l20 12h12l20-12-3 32-23 28-23-28z', '#e8743b') + p('M50 82L32 60q9-8 18 4 9-12 18-4z', '#fff4e6') + c(50, 79, 4, '#2a1a14') + eyes(38, 62, 49, 5) + r(26, 30, 48, 8, '#26315c', 'rx="4"') + c(38, 33, 7, '#8fd3ff', line('#dfe8fb', 2.5)) + c(62, 33, 7, '#8fd3ff', line('#dfe8fb', 2.5)),
    a_octo: p('M28 64c-8 4-10 12-5 17M40 70c-5 5-6 12-2 16M60 70c5 5 6 12 2 16M72 64c8 4 10 12 5 17', '', line('#e0568e', 7)) + p('M50 18c18 0 26 13 26 28 0 18-10 28-26 28S24 64 24 46c0-15 8-28 26-28z', '#f06a9f') + eyes(40, 60, 46, 8) + p('M42 61q8 5 16 0', '', line('#7c1f48', 3)) + p('M26 34h48', '', line('#ffd24d', 7)) + p('M34 33a16 16 0 0 1 32 0z', '#ffd24d'),
    a_star: p('M22 40Q8 24 12 14q14 2 22 16M78 40q14-16 10-26-14 2-22 16', '#7ad1f5') + p('M50 22c16 0 25 12 23 26-2 18-12 32-23 32S29 66 27 48c-2-14 7-26 23-26z', '#5a63d8') + p('M38 24l3-14 7 11M62 24l-3-14-7 11', '#ffe08a') + eyes(40, 60, 45, 7) + p('M50 56l3 6 6 .6-4.500 4 1.500 6-6-3-6 3 1.500-6-4.500-4 6-.6z', '#ffe08a') + c(34, 60, 1.6, '#fff') + c(66, 62, 1.6, '#fff')
  };

  /* ---------- Эмблемы: круглая нашивка с сюжетом ---------- */
  function patch(sky, rim, inner) {
    return c(50, 50, 46, rim) + c(50, 50, 40, sky) + c(50, 50, 43, 'none', 'stroke="#fff" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="3 3"') +
      '<g style="clip-path: circle(40px at 50px 50px) view-box">' + inner + '</g>';
  }
  var stars = c(28, 30, 1.3, '#fff') + c(70, 26, 1.6, '#fff') + c(60, 38, 1, '#fff') + c(38, 22, 1, '#fff');
  var moon = p('M0 70q50-14 100 0v30H0z', '#aab3c9') + c(30, 78, 4, '#8d97b1') + c(68, 80, 5, '#8d97b1');
  var mars = p('M0 70q50-12 100 0v30H0z', '#b5603a') + p('M14 80q12-5 24 0M60 83q12-5 22 0', '', line('#8c4527', 2));
  var patches = {
    p_ball: patch('#111b3f', '#c94f4f', stars + moon + c(50, 60, 11, '#e6ebf7') + p('M50 49v22M39 60h22', '', line('#8d97b1', 1.5)) + p('M42 69q-8 2-9 8M58 69q8 2 9 8M50 49V34M44 40l-5-8M56 40l5-8', '', line('#e6ebf7', 2.5))),
    p_dish: patch('#e0a274', '#7a3b22', mars + p('M36 68l6-12h16l6 12', '#dfe6f5') + p('M50 56V44', '', line('#dfe6f5', 3)) + p('M38 34q2 14 22 12z', '#fff', line('#9aa3bd', 1.5)) + p('M40 68l-6 8M60 68l6 8', '', line('#dfe6f5', 3))),
    p_prints: patch('#0f1836', '#ffc94d', stars + moon + ['42 60', '56 66', '42 74'].map(function (t) { return '<g transform="translate(' + t + ')"><rect x="-3.500" y="-6" width="7" height="12" rx="3.500" fill="#59627e"/><path d="M-3 -2h6M-3 1h6" stroke="#aab3c9" stroke-width="1"/></g>'; }).join('') + c(66, 36, 8, '#4f9ad9') + p('M61 33q5-3 8 1t5 0', '', line('#8fe0a0', 2.5))),
    p_tub: patch('#1b2450', '#8fd3ff', stars + moon + p('M26 50h48l-6 14H32z', '#dfe6f5') + p('M28 50q22-12 44 0', '#9fb4e8') + [32, 44, 56, 68].map(function (x) { return c(x, 68, 5, '#2a2f3d', line('#cfd6e6', 2)); }).join('') + p('M62 46V34', '', line('#dfe6f5', 2.5)) + c(62, 33, 3, '#ffb366')),
    p_rabbit: patch('#28356e', '#ffe08a', c(50, 50, 30, '#fff3c9') + p('M42 46q-6-20 1-22 6 2 5 21M54 45q2-20 8-19 5 4-2 22', '#8f9cc9') + c(51, 53, 12, '#8f9cc9') + p('M36 80q-2-18 15-18t16 18z', '#8f9cc9') + c(47, 51, 1.8, '#111833') + c(56, 51, 1.8, '#111833') + p('M49 57h5', '', line('#111833', 1.6))),
    p_airbag: patch('#d98b5f', '#4f7bd9', mars + [[43, 46], [57, 46], [43, 59], [57, 59], [50, 52]].map(function (a) { return c(a[0], a[1], 10, '#f5efe2', line('#b8ab94', 1.5)); }).join('') + p('M20 66q4-12 10-14M80 40q-5-8-12-8', '', 'stroke="#fff" stroke-width="2" stroke-dasharray="3 4"')),
    p_twins: patch('#3a1d16', '#ff8a5c', mars + p('M34 100q2-26 12-34M46 100q0-24 6-34M58 100q0-22 6-34M70 100q2-18 8-30', '', 'stroke="#5c2a17" stroke-width="3.500" stroke-dasharray="4 3"') + [[38, 46], [64, 50]].map(function (a) { return r(a[0] - 9, a[1], 18, 7, '#dfe6f5', 'rx="2"') + p('M' + (a[0] + 4) + ' ' + a[1] + 'v-9', '', line('#dfe6f5', 2)) + [-7, 0, 7].map(function (dx) { return c(a[0] + dx, a[1] + 10, 3, '#2a2f3d', line('#cfd6e6', 1.2)); }).join(''); }).join('') + stars),
    p_crane: patch('#c77b50', '#26315c', mars + r(34, 28, 32, 8, '#dfe6f5', 'rx="2"') + p('M38 36l-7 12M62 36l7 12', '', line('#ffd27a', 4)) + p('M44 36v20M56 36v20', '', line('#fff', 1.2)) + r(40, 56, 20, 7, '#f4f4f4', 'rx="2"') + c(42, 67, 3.500, '#2a2f3d', line('#cfd6e6', 1.2)) + c(50, 67, 3.500, '#2a2f3d', line('#cfd6e6', 1.2)) + c(58, 67, 3.500, '#2a2f3d', line('#cfd6e6', 1.2))),
    p_heli: patch('#e6b08a', '#2b8a62', mars + p('M20 38h60M24 44h52', '', line('#26315c', 3.500)) + p('M50 34v16', '', line('#26315c', 3)) + r(42, 50, 16, 12, '#dfe6f5', 'rx="3"') + p('M44 62l-9 14M56 62l9 14M47 62l-3 14M53 62l3 14', '', line('#26315c', 2)) + r(40, 29, 20, 4, '#4f7bd9')),
    p_south: patch('#0a1030', '#f5c542', stars + p('M0 64l22-10 20 6 22-9 36 11v40H0z', '#7f89a6') + p('M0 64l22-10 20 6-14 8zM64 51l36 11-24 4z', '#59627e') + p('M50 14l3 10 10 3-10 3-3 10-3-10-10-3 10-3z', '#ffe08a') + r(40, 64, 20, 8, '#f5c542', 'rx="2"') + p('M44 64l4-10h14z', '#4f7bd9') + [43, 50, 57].map(function (x) { return c(x, 75, 3.2, '#2a2f3d', line('#fff', 1.2)); }).join(''))
  };

  /* ---------- Значки: шестиугольник с символом ---------- */
  function badge(color, inner) {
    return p('M50 5l39 22.500v45L50 95 11 72.500v-45z', color, line('#fff', 2.5)) + p('M50 13l32 18.500v37L50 87 18 68.500v-37z', '#111833', 'fill-opacity="0.55"') + inner;
  }
  var w = line('#fff', 4);
  var badges = {
    b_rocket: badge('#d95f43', p('M50 24c9 8 11 18 9 34H41c-2-16 0-26 9-34z', '#fff') + c(50, 42, 4.5, '#4f7bd9') + p('M41 50l-8 12 9-2M59 50l8 12-9-2', '#ffb366') + p('M45 60l5 16 5-16z', '#ffd27a')),
    b_compass: badge('#2f7fb8', c(50, 50, 22, 'none', w) + p('M50 34l6 16H44z', '#ff7a5c') + p('M50 66l6-16H44z', '#fff')),
    b_lens: badge('#6a4fc0', c(45, 45, 14, 'none', w) + p('M56 56l13 13', '', line('#ffe08a', 6)) + p('M39 45l4 4 8-8', '', line('#7bd389', 3.500))),
    b_antenna: badge('#2b8a62', p('M32 42q2 22 26 20z', '#fff') + p('M46 60l-4 14h14', '', w) + p('M58 34a12 12 0 0 1 8 8M60 25a21 21 0 0 1 15 15', '', line('#ffe08a', 3.500))),
    b_wheel: badge('#8a5a3a', c(50, 50, 22, '#2a2f3d', w) + c(50, 50, 6, '#fff') + ring(8, 14, function (x, y) { return p('M50 50L' + x + ' ' + y, '', line('#cfd6e6', 2)); })),
    b_chute: badge('#c9452f', p('M26 46a24 22 0 0 1 48 0z', '#fff') + p('M42 46a8 22 0 0 1 16 0z', '#ff8a5c') + p('M27 47l20 20M73 47L53 67M50 46v20', '', line('#fff', 2)) + r(44, 66, 12, 9, '#ffe08a', 'rx="2"')),
    b_box: badge('#d9822b', r(30, 36, 40, 28, '#ff9a3d', 'rx="4" ' + line('#fff', 3)) + p('M36 52h6l4-8 6 14 4-9 3 3h5', '', line('#111833', 3))),
    b_scope: badge('#b8860b', p('M28 52l34-18 6 12-34 18z', '#fff') + p('M62 32l8-4 8 15-8 4z', '#ffe08a') + p('M46 58L36 78M48 58l10 20', '', w) + p('M28 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', '#ffe08a'))
  };

  // Раскраска аппарата: корпус, щит и парашют в трёх цветах предмета (те же классы красит игра).
  function skin(colors) {
    return c(50, 50, 46, '#111b3f') + p('M22 40q28-34 56 0z', colors[2], line(colors[1], 3)) + p('M26 40l17 20M74 40L57 60M50 40v20', '', line('#cfd6e6', 1.500)) +
      p('M34 74l7-16h18l7 16z', colors[0]) + p('M30 74q20 14 40 0z', colors[1]);
  }

  var packColors = {
    basic: ['#4f7bd9', '#8fd3ff'], advanced: ['#2b8a62', '#7be0b0'], legendary: ['#b8860b', '#ffe08a'], mission: ['#c9452f', '#ffb366'],
    rover: ['#8a5a3a', '#ffc98f'], discovery: ['#6a4fc0', '#c7a2f2'], event: ['#c43d7a', '#ff9ecb'], mystery: ['#2a2f52', '#9fb4e8']
  };
  var packSigns = {
    basic: p(STAR, '#fff', 'transform="translate(15 19) scale(.7)"'),
    advanced: p(STAR, '#fff', 'transform="translate(7 22) scale(.5)"') + p(STAR, '#fff', 'transform="translate(43 22) scale(.5)"') + p(STAR, '#fff', 'transform="translate(25 40) scale(.5)"'),
    legendary: p('M28 62l-4-26 14 11 12-18 12 18 14-11-4 26z', '#fff'),
    mission: p('M50 28c9 8 11 18 9 30H41c-2-12 0-22 9-30z', '#fff') + p('M41 50l-7 12 9-2M59 50l7 12-9-2', '#ffe08a'),
    rover: r(30, 40, 40, 12, '#fff', 'rx="3"') + p('M58 40V30', '', line('#fff', 4)) + c(35, 58, 5, '#fff') + c(50, 58, 5, '#fff') + c(65, 58, 5, '#fff'),
    discovery: c(46, 43, 12, 'none', line('#fff', 5)) + p('M55 52l12 12', '', line('#fff', 6)),
    event: p('M30 36h40v28H30z', '', line('#fff', 4)) + p('M30 45h40M40 30v9M60 30v9', '', line('#fff', 4)),
    mystery: p('M41 39a9 9 0 1 1 13 8q-4 3-4 8', '', line('#fff', 6)) + c(50, 65, 3.500, '#fff')
  };

  function pack(id) {
    var col = packColors[id] || packColors.basic;
    return wrap(p('M18 14l6 5 6-5 7 5 6-5 7 5 7-5 6 5 7-5 6 5 6-5v72l-6-5-6 5-7-5-6 5-7-5-7 5-6-5-7 5-6-5-6 5z', col[0], line(col[1], 2)) +
      p('M18 24h64M18 76h64', '', 'stroke="' + col[1] + '" stroke-width="2" stroke-dasharray="4 3"') + (packSigns[id] || ''), 'art-pack');
  }

  // Вымышленная планета: два цвета из data/alien-planets.json, полосы и кольцо одинаковы по форме.
  function planet(colors) {
    return c(50, 50, 34, colors[0]) + p('M18 60q32-14 64 0-6 24-32 24T18 60z', colors[1], 'fill-opacity="0.75"') +
      p('M20 40q30 12 60-2', '', 'stroke="' + colors[1] + '" stroke-width="5" stroke-opacity="0.6"') + c(38, 34, 5, '#fff', 'fill-opacity="0.35"') +
      '<ellipse cx="50" cy="52" rx="47" ry="9" fill="none" stroke="' + colors[0] + '" stroke-width="2.500" stroke-opacity="0.7" transform="rotate(-14 50 50)"/>';
  }

  function svg(item) {
    if (item.planet) {
      return wrap(planet(item.planet.colors));
    }
    var set = { frame: frames, avatar: avatars, patch: patches, badge: badges }[item.type];
    if (item.type === 'skin') {
      return wrap(skin(item.colors));
    }
    if (item.type === 'avatar') {
      return wrap(c(50, 50, 46, '#26315c') + avatars[item.id]);
    }
    return wrap(set && set[item.id] || '', 'art-' + item.type);
  }

  // Аватар с рамкой. Пока аватар не выбран — номер уровня.
  function portrait(look, level) {
    var inner = look.avatar ? avatars[look.avatar.id]
      : '<text x="50" y="62" text-anchor="middle" font-size="36" font-weight="800" fill="#ffc98f">' + level + '</text>';
    return wrap(c(50, 50, 42, '#26315c') + '<g transform="translate(10 10) scale(.8)">' + inner + '</g>' + (look.frame ? frames[look.frame.id] : c(50, 50, 44, 'none', line('#2a3766', 3))), 'art-portrait');
  }

  window.ROS_ART = { svg: svg, pack: pack, portrait: portrait, patch: function (id) { return patches[id]; } };
})();
