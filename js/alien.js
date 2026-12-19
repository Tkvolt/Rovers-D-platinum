/*
 * Rovers of Solar System — Alien Planet Challenge (alien.html): посадка на вымышленные планеты.
 * Планеты и детали аппарата — data/alien-planets.json (придуманы командой), расчёт — js/physics.js, те же
 * функции, что в конструкторе миссий. Итог зависит только от выбранных деталей, случайности нет.
 * Пометка «Вымышленная планета» видна на каждом шаге. Удачная посадка — событие ros:alien-landed
 * (js/gamification.js: XP, задания, карточка планеты).
 */
(function () {
  'use strict';

  var P = window.ROS_PHYSICS;
  var ART = window.ROS_ART;
  var app = document.getElementById('alien-app');
  var loading = document.getElementById('alien-loading');
  var errorBox = document.getElementById('alien-error');
  if (!P || !ART || !app) {
    return;   // js/main.js покажет #alien-error: у #alien-loading нет отметки data-app-ready
  }
  loading.setAttribute('data-app-ready', '');

  var PARTS = ['chute', 'engine', 'power', 'battery', 'thermal'];
  // Настоящие миры для сравнения — NASA NSSDCA (ссылки на странице). Тяжесть, давление, сутки и свет Марса
  // и Луны берутся из js/physics.js; здесь то, чего там нет. Земля: Earth Fact Sheet, 15 November 2024.
  var M = P.BODIES.mars;
  var MOON = P.BODIES.moon;
  var REAL = {
    earth: { gravity: 9.82, pressureMbar: 1014, dayHours: 24, irradiance: P.EARTH.irradiance, molarMass: 0.02897, temperatureC: 15, nightC: 10, dayC: 20 },
    mars: { gravity: M.gravity, pressureMbar: M.pressureMbar, dayHours: M.dayHours, irradiance: M.irradiance, molarMass: 0.04349, temperatureC: -59, nightC: -89, dayC: -31, dusty: true },
    moon: { gravity: MOON.gravity, pressureMbar: 0, dayHours: MOON.dayHours, irradiance: MOON.irradiance, molarMass: 0.029, temperatureC: 0, nightC: -178, dayC: 117 }
  };
  var WORLDS = ['earth', 'mars', 'moon'];

  var data = null;
  var planet = null;
  var choice = { chute: 'none', engine: 'none', power: 'solar', battery: 'none', thermal: 'none' };
  var result = null;

  function t(key, map) {
    var text = (window.ROS && window.ROS.t(key)) || '';
    return text.replace(/\{(\w+)\}/g, function (m, k) { return map && map[k] !== undefined ? map[k] : m; });
  }

  function local(value) {
    return value[document.documentElement.lang] || value.ru;
  }

  function num(value, digits) {
    var lang = document.documentElement.lang;
    return Number(value).toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU', { maximumFractionDigits: digits || 0 });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) {
      n.className = cls;
    }
    if (text !== undefined && text !== null) {
      n.textContent = text;
    }
    return n;
  }

  function mark() {
    return el('span', 'fiction-mark', t('alien.mark'));
  }

  // Заголовок шага с пометкой о вымысле.
  function step(id, text) {
    var box = el('div', 'alien-step');
    var h = el('h2', '', text);
    h.id = id;
    h.tabIndex = -1;
    box.appendChild(h);
    box.appendChild(mark());
    return box;
  }

  function part(kind) {
    return data.parts[kind].filter(function (x) { return x.id === choice[kind]; })[0];
  }

  function mass() {
    return PARTS.reduce(function (sum, kind) { return sum + part(kind).kg; }, data.parts.baseKg);
  }

  function craft() {
    return { massKg: mass(), chuteM2: part('chute').areaM2, thrustN: part('engine').thrustN, deltaV: part('engine').deltaV };
  }

  function landedOn(id) {
    var G = window.ROS_GAME;
    return !!(G && G.state().seen['alien_planet|' + id]);
  }

  /* ---------- 1. Планеты ---------- */

  function drawPlanets() {
    var box = document.getElementById('alien-planets');
    box.innerHTML = '';
    box.appendChild(step('alien-pick', t('alien.pickTitle')));
    var ul = el('ul', 'alien-list');
    data.planets.forEach(function (p) {
      var li = el('li');
      var button = el('button', 'alien-planet');
      button.type = 'button';
      button.dataset.planet = p.id;
      button.setAttribute('aria-pressed', String(p === planet));
      var pic = el('span', 'alien-pic');
      pic.innerHTML = ART.svg({ planet: p });
      button.appendChild(pic);
      var body = el('span', 'alien-planet-body');
      body.appendChild(el('strong', '', local(p.name)));
      body.appendChild(el('span', 'alien-hint', local(p.hint)));
      if (landedOn(p.id)) {
        body.appendChild(el('span', 'alien-done', '✓ ' + t('alien.done')));
      }
      button.appendChild(body);
      button.addEventListener('click', function () {
        choose(p);
        document.getElementById('alien-data-title').focus();
      });
      li.appendChild(button);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  function choose(p) {
    planet = p;
    result = null;
    window.history.replaceState(null, '', window.location.pathname + window.location.search + '#' + p.id);
    draw();
  }

  /* ---------- 2. Условия ---------- */

  var ROWS = [
    ['gravity', function (w) { return num(w.gravity, 2); }],
    ['pressure', function (w) { return w.pressureMbar ? num(w.pressureMbar, 1) : t('alien.none0'); }],
    ['day', function (w) { return num(w.dayHours, 1); }],
    ['sun', function (w) { return num(w.irradiance / P.EARTH.irradiance * 100); }],
    ['temp', function (w) { return minus(num(w.nightC)) + '\u00a0…\u00a0' + minus(num(w.dayC)); }],
    ['dust', function (w) { return t(w.dusty ? 'alien.yes' : 'alien.no'); }]
  ];

  function minus(text) {
    return text.replace('-', '−');
  }

  function table(caption, heads, rows) {
    var wrap = el('div', 'table-scroll');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', caption);
    var tb = el('table', 'alien-table');
    tb.appendChild(el('caption', 'visually-hidden', caption));
    var tr = el('tr');
    heads.forEach(function (text) {
      var th = el('th', '', text);
      th.scope = 'col';
      tr.appendChild(th);
    });
    tb.appendChild(el('thead')).appendChild(tr);
    var body = tb.appendChild(el('tbody'));
    rows.forEach(function (cells) {
      var row = el('tr');
      cells.forEach(function (text, i) {
        var cell = el(i ? 'td' : 'th', '', text);
        if (!i) {
          cell.scope = 'row';
        }
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
    wrap.appendChild(tb);
    return wrap;
  }

  function drawData() {
    var box = document.getElementById('alien-data');
    box.innerHTML = '';
    box.appendChild(step('alien-data-title', t('alien.dataTitle', { name: local(planet.name) })));
    box.appendChild(el('p', '', local(planet.hint)));
    box.appendChild(table(t('alien.tableCaption'),
      [t('alien.col.what'), local(planet.name)].concat(WORLDS.map(function (w) { return t('alien.col.' + w); })),
      ROWS.map(function (row) {
        return [t('alien.row.' + row[0]), row[1](planet)].concat(WORLDS.map(function (w) { return row[1](REAL[w]); }));
      })));
  }

  /* ---------- 3. Аппарат ---------- */

  function drawBuild() {
    var box = document.getElementById('alien-build');
    box.innerHTML = '';
    box.appendChild(step('alien-build-title', t('alien.buildTitle')));
    var form = el('form', 'alien-form');
    PARTS.forEach(function (kind) {
      var set = el('fieldset');
      set.appendChild(el('legend', '', t('alien.part.' + kind)));
      data.parts[kind].forEach(function (x) {
        var label = el('label', 'alien-option');
        var input = el('input');
        input.type = 'radio';
        input.name = kind;
        input.value = x.id;
        input.checked = choice[kind] === x.id;
        input.addEventListener('change', function () {
          choice[kind] = x.id;
          drawMass();
        });
        label.appendChild(input);
        label.appendChild(el('span', '', t('alien.opt.' + kind + '.' + x.id) + (x.kg ? ' · ' + t('alien.kg', { n: x.kg }) : '')));
        set.appendChild(label);
      });
      form.appendChild(set);
    });
    var info = el('p', 'alien-mass');
    info.id = 'alien-mass';
    info.setAttribute('role', 'status');
    form.appendChild(info);
    var go = el('button', 'btn btn-primary', t('alien.go'));
    go.type = 'submit';
    go.id = 'alien-go';
    form.appendChild(go);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      launch();
    });
    box.appendChild(form);
    drawMass();
  }

  function drawMass() {
    var n = mass();
    var over = n - planet.massLimitKg;
    var info = document.getElementById('alien-mass');
    info.textContent = t('alien.mass', { n: num(n), max: num(planet.massLimitKg) }) + (over > 0 ? ' ' + t('alien.over', { n: num(over) }) : '');
    info.classList.toggle('is-over', over > 0);
    document.getElementById('alien-go').disabled = over > 0;
  }

  /* ---------- 4. Итог ---------- */

  function launch() {
    var thermal = part('thermal');
    var down = P.finalDescent(planet, craft());
    var life = P.missionLifetime({
      body: planet, power: choice.power, solarRatedWatts: part('power').watts, rtgWatts: part('power').watts,
      consumptionWatts: data.parts.baseWatts + thermal.watts, latitudeDeg: 0,
      heater: thermal.id === 'heater' ? 'electric' : thermal.id, hasBattery: choice.battery === 'yes'
    });
    result = {
      down: down, life: life, craft: craft(), engine: choice.engine, chute: choice.chute,
      soft: down.touchdown <= data.goal.touchdownMs, gain: null
    };
    result.win = result.soft && life.days >= data.goal.days;
    if (result.win) {
      document.dispatchEvent(new CustomEvent('ros:alien-landed', { detail: { id: planet.id } }));
      result.gain = window.ROS_GAME ? window.ROS_GAME.gainNode() : null;
    }
    drawPlanets();
    drawResult();
    document.getElementById('alien-result-title').focus();
  }

  function landingText() {
    var d = result.down;
    var v = { v: num(d.before, 1) };
    var air = !planet.pressureMbar ? (result.chute === 'none' ? 'body' : 'none')
      : result.chute === 'none' ? 'body' : d.before > 40 ? 'thin' : 'chute';
    var engine = d.before <= data.goal.touchdownMs ? 'notNeeded' : result.engine === 'none' ? 'none' : d.lift <= 1 ? 'weak' : 'ok';
    return t('alien.air.' + air, v) + ' ' + t('alien.eng.' + engine, { v: num(d.touchdown, 1), lift: num(d.lift, 1) }) + ' ' +
      t(result.soft ? 'alien.touch.ok' : 'alien.touch.bad', { v: num(d.touchdown, 1), max: data.goal.touchdownMs });
  }

  function verdict(ok, title, text) {
    var li = el('li', ok ? 'is-ok' : 'is-bad');
    li.appendChild(el('strong', '', (ok ? '✓ ' : '✗ ') + title + '. '));
    li.appendChild(document.createTextNode(text));
    return li;
  }

  function drawResult() {
    var box = document.getElementById('alien-result');
    box.innerHTML = '';
    if (!result) {
      return;
    }
    box.appendChild(step('alien-result-title', t('alien.resultTitle')));
    box.appendChild(el('p', 'alien-verdict ' + (result.win ? 'is-ok' : 'is-bad'), t(result.win ? 'alien.win' : 'alien.fail')));
    if (result.gain) {
      box.appendChild(result.gain);
    }
    if (result.win && window.ROS_GAME && !landedOn(planet.id)) {
      box.appendChild(el('p', 'notice', t('alien.limit', { n: window.ROS_GAME.config().events.alien_planet.per_day })));
    }
    var list = el('ul', 'alien-steps');
    list.appendChild(verdict(result.soft, t('alien.landing'), landingText()));
    var days = num(result.life.days);
    var why = t('alien.why.' + result.life.reason);
    list.appendChild(result.soft
      ? verdict(result.life.days >= data.goal.days, t('alien.work'), t('alien.days', { days: days, goal: data.goal.days }) + ' ' + why)
      : verdict(false, t('alien.work'), t('alien.notRun', { days: days }) + ' ' + why));
    box.appendChild(list);

    box.appendChild(el('h3', '', t('alien.sameTitle')));
    box.appendChild(el('p', '', t('alien.sameLead')));
    box.appendChild(table(t('alien.sameCaption'), [t('alien.sameWhere'), t('alien.sameBefore'), t('alien.sameTouch')],
      [[local(planet.name), planet]].concat(WORLDS.map(function (w) { return [t('alien.col.' + w), REAL[w]]; })).map(function (row) {
        var d = P.finalDescent(row[1], result.craft);
        return [row[0], num(d.before, 1), num(d.touchdown, 1)];
      })));
  }

  function draw() {
    document.getElementById('alien-lead').textContent = t('alien.lead', { days: data.goal.days });
    drawPlanets();
    drawData();
    drawBuild();
    drawResult();
  }

  function fromHash() {
    var id = window.location.hash.slice(1);
    return data.planets.filter(function (p) { return p.id === id; })[0];
  }

  fetch('data/alien-planets.json').then(function (response) {
    if (!response.ok) {
      throw new Error('data/alien-planets.json: ' + response.status);
    }
    return response.json();
  }).then(function (json) {
    data = json;
    planet = fromHash() || data.planets[0];
    loading.hidden = true;
    app.hidden = false;
    draw();
    document.addEventListener('ros:langchange', draw);
    document.addEventListener('ros:game-change', drawPlanets);
    window.addEventListener('hashchange', function () {
      var next = fromHash();
      if (next && next !== planet) {
        choose(next);
      }
    });
  }).catch(function (error) {
    console.warn('[alien]', error.message || error);
    loading.hidden = true;
    errorBox.hidden = false;
  });
})();
