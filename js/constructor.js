/*
 * Rovers of Solar System — конструктор миссий (constructor.html).
 *
 * Шаги: цель → Луна или Марс → сборка аппарата → название → место посадки → результат.
 * Расчёт — упрощённая модель js/physics.js (window.ROS_PHYSICS); детали — data/components.json
 * (условные значения модели); сравнение — data/vehicles.json. Правила — constructor.md.
 */
(function () {
  'use strict';

  var P = window.ROS_PHYSICS;
  var F = window.ROS_NAME_FILTER;
  var app = document.getElementById('ctor-app');
  var stepsNav = document.querySelector('.ctor-steps');
  var stepList = document.getElementById('ctor-step-list');
  var errorEl = document.getElementById('ctor-error');
  if (!app || !P || !F) {
    return;
  }

  var STEPS = ['goal', 'body', 'build', 'name', 'site', 'result'];
  var catalog = null;          // components.json
  var vehicles = [];
  var blocked = [];
  var step = 0;
  var reached = 0;
  var state = { goal: null, body: null, type: null, power: null, wheels: null, instruments: [], comms: null, heater: null, name: '', lat: null, lon: null };

  /* ---------- Тексты ---------- */

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function fill(template, map) {
    return String(template).replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(map, name) ? map[name] : match;
    });
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function local(value) {
    if (!value) {
      return '';
    }
    return typeof value === 'string' ? value : (value[lang()] || value.ru || '');
  }

  function num(value, digits) {
    var locale = lang() === 'kk' ? 'kk-KZ' : lang() === 'en' ? 'en-GB' : 'ru-RU';
    return Number(value).toLocaleString(locale, { maximumFractionDigits: digits === undefined ? 1 : digits });
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    return node;
  }

  /* ---------- Каталог деталей ---------- */

  function group(id) {
    return catalog.groups.filter(function (g) { return g.id === id; })[0];
  }

  function item(groupId, itemId) {
    var g = group(groupId);
    return g ? g.items.filter(function (i) { return i.id === itemId; })[0] : null;
  }

  function vehicleName(id) {
    var v = vehicles.filter(function (x) { return x.id === id; })[0];
    return v ? local(v.name) : id;
  }

  function selectedParts() {
    var parts = [];
    ['type', 'power', 'comms', 'heater'].forEach(function (g) {
      if (state[g]) {
        parts.push(item(g, state[g]));
      }
    });
    if (state.type === 'rover' && state.wheels) {
      parts.push(item('wheels', state.wheels));
    }
    state.instruments.forEach(function (id) {
      parts.push(item('instruments', id));
    });
    return parts.filter(Boolean);
  }

  function totalMass() {
    return selectedParts().reduce(function (sum, part) { return sum + (part.mass_kg || 0); }, 0);
  }

  function consumption() {
    return selectedParts().reduce(function (sum, part) {
      return sum + (part.kind ? 0 : (part.power_w || 0)); // источники энергии не потребляют
    }, 0);
  }

  function budget() {
    return catalog.mass_budget_kg[state.body] || 0;
  }

  /* ---------- Шаги ---------- */

  function stepTitle(i) {
    return t('constructorPage.steps.' + STEPS[i], STEPS[i]);
  }

  function renderStepList() {
    stepsNav.hidden = false;
    stepList.innerHTML = '';
    STEPS.forEach(function (name, i) {
      var li = element('li');
      if (i <= reached && i !== step) {
        var button = element('button', 'ctor-step-btn', (i + 1) + '. ' + stepTitle(i));
        button.type = 'button';
        button.addEventListener('click', function () { go(i); });
        li.appendChild(button);
      } else {
        var span = element('span', 'ctor-step-label', (i + 1) + '. ' + stepTitle(i));
        if (i === step) {
          span.setAttribute('aria-current', 'step');
        }
        li.appendChild(span);
      }
      stepList.appendChild(li);
    });
  }

  function shell(titleKey, titleFallback, hintKey, hintFallback) {
    var section = element('section', 'ctor-step');
    section.setAttribute('aria-labelledby', 'ctor-step-title');
    section.appendChild(element('p', 'ctor-step-of', fill(t('constructorPage.stepOf', 'Шаг {n} из {total}'), { n: step + 1, total: STEPS.length })));
    var h = element('h2', 'ctor-step-title', t(titleKey, titleFallback));
    h.id = 'ctor-step-title';
    h.tabIndex = -1;
    section.appendChild(h);
    if (hintKey) {
      section.appendChild(element('p', 'hint ctor-hint', t(hintKey, hintFallback)));
    }
    return section;
  }

  function errorBox() {
    var p = element('p', 'ctor-error');
    p.setAttribute('role', 'alert');
    return p;
  }

  function actions(onNext, nextLabel) {
    var div = element('div', 'ctor-actions');
    if (step > 0) {
      var back = element('button', 'btn btn-ghost', t('constructorPage.nav.back', 'Назад'));
      back.type = 'button';
      back.addEventListener('click', function () { go(step - 1); });
      div.appendChild(back);
    }
    var next = element('button', 'btn btn-primary', nextLabel || t('constructorPage.nav.next', 'Далее'));
    next.type = 'button';
    next.addEventListener('click', onNext);
    div.appendChild(next);
    return div;
  }

  function choiceFieldset(legendText, name, options, selected, multiple, onChange) {
    var fieldset = element('fieldset', 'ctor-choices');
    fieldset.appendChild(element('legend', '', legendText));
    options.forEach(function (option) {
      var id = 'ctor-' + name + '-' + option.id;
      var label = element('label', 'ctor-choice');
      label.setAttribute('for', id);
      var input = element('input');
      input.type = multiple ? 'checkbox' : 'radio';
      input.name = name;
      input.id = id;
      input.value = option.id;
      input.checked = multiple ? selected.indexOf(option.id) !== -1 : selected === option.id;
      input.addEventListener('change', function () { onChange(option.id, input.checked); });
      label.appendChild(input);
      var body = element('span', 'ctor-choice-body');
      body.appendChild(element('span', 'ctor-choice-title', option.title));
      (option.lines || []).forEach(function (line) {
        if (line) {
          body.appendChild(element('span', 'ctor-choice-line', line));
        }
      });
      label.appendChild(body);
      fieldset.appendChild(label);
    });
    return fieldset;
  }

  function partLines(part) {
    var lines = [];
    var meta = [fill(t('constructorPage.build.massLabel', '{m} кг'), { m: num(part.mass_kg, 0) })];
    if (part.rated_w_at_earth) {
      meta.push(fill(t('constructorPage.build.ratedLabel', '{w} Вт у Земли'), { w: num(part.rated_w_at_earth, 0) }));
    } else if (part.kind === 'rtg') {
      meta.push(fill(t('constructorPage.build.rtgLabel', 'даёт {w} Вт'), { w: num(part.power_w, 0) }));
    } else if (typeof part.power_w === 'number') {
      meta.push(fill(t('constructorPage.build.powerLabel', 'потребляет {w} Вт'), { w: num(part.power_w, 0) }));
    }
    lines.push(meta.join(' · '));
    lines.push(local(part.gives));
    if (state.goal && part.relevance) {
      lines.push(fill(t('constructorPage.build.relevance', 'Польза для цели: {n} из 3'), { n: part.relevance[state.goal] || 0 }));
    }
    if (part.example && part.example.length) {
      lines.push(fill(t('constructorPage.build.example', 'Есть у реального аппарата: {names}'), { names: part.example.map(vehicleName).join(', ') }));
    }
    return lines;
  }

  /* 1. Цель */
  function renderGoal() {
    var section = shell('constructorPage.goal.title', 'Какая цель у миссии?', 'constructorPage.goal.hint', '');
    var err = errorBox();
    section.appendChild(choiceFieldset(t('constructorPage.goal.legend', 'Цель миссии'), 'goal',
      catalog.goals.map(function (g) { return { id: g.id, title: local(g.label) }; }),
      state.goal, false, function (id) { state.goal = id; err.textContent = ''; }));
    section.appendChild(err);
    section.appendChild(actions(function () {
      if (!state.goal) {
        err.textContent = t('constructorPage.errors.goal', 'Выбери цель миссии.');
        return;
      }
      go(step + 1);
    }));
    return section;
  }

  /* 2. Тело */
  function conditionsText(bodyName) {
    var b = P.BODIES[bodyName];
    var delay = P.commDelaySeconds(bodyName);
    var lines = [
      fill(t('constructorPage.body.gravity', 'Ускорение свободного падения: {g} м/с²'), { g: num(b.gravity, 2) }),
      bodyName === 'mars'
        ? fill(t('constructorPage.body.pressureMars', 'Давление у поверхности: {p} мбар — тонкая атмосфера'), { p: num(b.pressureMbar, 2) })
        : t('constructorPage.body.pressureMoon', 'Давление у поверхности: почти вакуум (3·10⁻¹⁵ бар ночью)'),
      bodyName === 'mars'
        ? fill(t('constructorPage.body.dayMars', 'Сутки (сол): {h} ч'), { h: num(b.dayHours, 2) })
        : fill(t('constructorPage.body.dayMoon', 'Сутки: {d} земных суток, из них около половины — ночь'), { d: num(b.dayHours / 24, 2) }),
      fill(t('constructorPage.body.sun', 'Солнечный свет: {pct} % от земного'), { pct: num(P.irradianceRatio(bodyName) * 100, 0) }),
      bodyName === 'mars'
        ? fill(t('constructorPage.body.delayMars', 'Задержка связи с Землёй: от {min} до {max} мин'), { min: num(delay.min / 60, 1), max: num(delay.max / 60, 0) })
        : fill(t('constructorPage.body.delayMoon', 'Задержка связи с Землёй: около {s} с'), { s: num(delay.min, 1) }),
      fill(t('constructorPage.body.budget', 'Бюджет массы аппарата (модель): {kg} кг'), { kg: num(catalog.mass_budget_kg[bodyName], 0) })
    ];
    return lines;
  }

  function renderBody() {
    var section = shell('constructorPage.body.title', 'Куда летим?', 'constructorPage.body.hint', '');
    var err = errorBox();
    section.appendChild(choiceFieldset(t('constructorPage.body.legend', 'Небесное тело'), 'body',
      ['moon', 'mars'].map(function (b) {
        return { id: b, title: t('constructorPage.bodyName.' + b, b), lines: conditionsText(b) };
      }), state.body, false, function (id) {
        if (state.body !== id) {
          state.lat = null;
          state.lon = null;
        }
        state.body = id;
        err.textContent = '';
        // Карта высот весит около 2 МБ: начинаем загрузку заранее, пока собирается аппарат.
        loadGrid(id);
      }));
    section.appendChild(element('p', 'ctor-source', t('constructorPage.body.source', 'Источник констант: справочные страницы NASA NSSDCA (Mars Fact Sheet, Moon Fact Sheet). Бюджет массы — условное значение модели.')));
    section.appendChild(err);
    section.appendChild(actions(function () {
      if (!state.body) {
        err.textContent = t('constructorPage.errors.body', 'Выбери Луну или Марс.');
        return;
      }
      go(step + 1);
    }));
    return section;
  }

  /* 3. Сборка */
  function renderBuild() {
    var section = shell('constructorPage.build.title', 'Собери аппарат', 'constructorPage.build.hint', '');
    var err = errorBox();

    var meter = element('div', 'ctor-mass');
    var meterLabel = element('p', 'ctor-mass-label');
    meterLabel.id = 'ctor-mass-label';
    var bar = element('progress', 'ctor-mass-bar');
    bar.setAttribute('aria-labelledby', 'ctor-mass-label');
    var powerLine = element('p', 'ctor-power-line');
    meter.appendChild(meterLabel);
    meter.appendChild(bar);
    meter.appendChild(powerLine);

    var groupsBox = element('div', 'ctor-groups');

    function refresh() {
      var mass = totalMass();
      var limit = budget();
      bar.max = limit;
      bar.value = Math.min(mass, limit);
      meterLabel.textContent = fill(t('constructorPage.build.mass', 'Масса: {used} из {budget} кг'), { used: num(mass, 0), budget: num(limit, 0) });
      meter.classList.toggle('is-over', mass > limit);
      if (mass > limit) {
        meterLabel.textContent += ' — ' + fill(t('constructorPage.build.over', 'перебор на {over} кг'), { over: num(mass - limit, 0) });
      }
      powerLine.textContent = fill(t('constructorPage.build.consumption', 'Потребление энергии: {w} Вт в среднем'), { w: num(consumption(), 0) });
    }

    function renderGroups() {
      groupsBox.innerHTML = '';
      catalog.groups.forEach(function (g) {
        if (g.rover_only && state.type !== 'rover') {
          return;
        }
        var multiple = g.choice === 'many';
        var selected = multiple ? state.instruments : state[g.id];
        groupsBox.appendChild(choiceFieldset(local(g.label), g.id, g.items.map(function (part) {
          return { id: part.id, title: local(part.label), lines: partLines(part) };
        }), selected, multiple, function (id, checked) {
          if (multiple) {
            state.instruments = state.instruments.filter(function (x) { return x !== id; });
            if (checked) {
              state.instruments.push(id);
            }
          } else {
            state[g.id] = id;
          }
          if (g.id === 'type') {
            if (id !== 'rover') {
              state.wheels = null;
            }
            renderGroups();
          }
          err.textContent = '';
          refresh();
        }));
      });
    }

    section.appendChild(meter);
    section.appendChild(groupsBox);
    renderGroups();
    refresh();
    section.appendChild(err);
    section.appendChild(actions(function () {
      var missing = ['type', 'power', 'comms', 'heater'].filter(function (g) { return !state[g]; });
      if (state.type === 'rover' && !state.wheels) {
        missing.push('wheels');
      }
      if (missing.length) {
        err.textContent = fill(t('constructorPage.errors.chooseOne', 'Выбери вариант в группе «{group}».'), { group: local(group(missing[0]).label) });
        return;
      }
      if (!state.instruments.length) {
        err.textContent = t('constructorPage.errors.instruments', 'Выбери хотя бы один научный прибор.');
        return;
      }
      if (totalMass() > budget()) {
        err.textContent = fill(t('constructorPage.errors.mass', 'Аппарат тяжелее бюджета на {over} кг: убери часть деталей.'), { over: num(totalMass() - budget(), 0) });
        return;
      }
      go(step + 1);
    }));
    return section;
  }

  /* 4. Название */
  function renderName() {
    var section = shell('constructorPage.name.title', 'Назови миссию', null, null);
    var err = errorBox();
    var field = element('div', 'ctor-field');
    var label = element('label', '', t('constructorPage.name.label', 'Название миссии'));
    label.setAttribute('for', 'ctor-name');
    var input = element('input');
    input.type = 'text';
    input.id = 'ctor-name';
    input.maxLength = F.MAX_LENGTH;
    input.autocomplete = 'off';
    input.value = state.name;
    input.setAttribute('aria-describedby', 'ctor-name-hint');
    var hint = element('p', 'hint', fill(t('constructorPage.name.hint', 'От {min} до {max} символов: буквы, цифры, пробел и дефис.'), { min: F.MIN_LENGTH, max: F.MAX_LENGTH }));
    hint.id = 'ctor-name-hint';
    field.appendChild(label);
    field.appendChild(input);
    field.appendChild(hint);
    section.appendChild(field);
    section.appendChild(err);

    function submit() {
      var result = F.check(input.value, blocked);
      if (!result.ok) {
        err.textContent = t('constructorPage.errors.name.' + result.reason, 'Это название не подходит.');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      state.name = result.value;
      go(step + 1);
    }
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
    section.appendChild(actions(submit));
    return section;
  }

  /* 5. Место посадки */
  function nearestVehicle(lat, lon) {
    var best = null;
    vehicles.forEach(function (v) {
      if (v.body !== state.body || typeof v.lat !== 'number' || typeof v.lon !== 'number') {
        return;
      }
      var d = P.surfaceDistanceKm(state.body, lat, lon, v.lat, v.lon);
      if (!best || d < best.d) {
        best = { v: v, d: d };
      }
    });
    return best;
  }

  function validCoords(lat, lon) {
    return typeof lat === 'number' && !isNaN(lat) && lat >= -90 && lat <= 90 &&
      typeof lon === 'number' && !isNaN(lon) && lon >= -180 && lon <= 180;
  }

  /* Глобусы и карты высот: создаются один раз на тело, чтобы не плодить WebGL-контексты. */
  var siteGlobes = {};
  var grids = {};
  var overlays = {};

  // Состояние карты высот по телам: 'loading', 'ready' или 'failed'.
  var gridState = {};
  var GRID_TIMEOUT_MS = 20000;

  function loadGrid(bodyName) {
    if (!window.ROS_ELEVATION) {
      gridState[bodyName] = 'failed';
      return Promise.resolve(null);
    }
    if (!gridState[bodyName]) {
      gridState[bodyName] = 'loading';
    }
    var request = window.ROS_ELEVATION.load(bodyName).then(function (grid) {
      grids[bodyName] = grid;
      gridState[bodyName] = grid ? 'ready' : 'failed';
      return grid;
    });
    // На медленной сети не задерживаем расчёт дольше 20 с: он пойдёт без высоты и уклона.
    var timeout = new Promise(function (resolve) {
      setTimeout(function () { resolve(grids[bodyName] || null); }, GRID_TIMEOUT_MS);
    });
    return Promise.race([request, timeout]);
  }

  function siteGlobe(bodyName, onPick) {
    if (!siteGlobes[bodyName] && window.ROS_BodyGlobe) {
      var holder = element('div', 'ctor-globe-view');
      siteGlobes[bodyName] = {
        holder: holder,
        pickHandler: onPick,
        globe: window.ROS_BodyGlobe.create(holder, {
          body: bodyName,
          label: t('constructorPage.site.globeLabel', ''),
          fallbackText: t('constructorPage.site.noWebgl', '3D-глобус недоступен: введи координаты числами.'),
          onPick: function (lat, lon) { siteGlobes[bodyName].pickHandler(lat, lon); }
        })
      };
    }
    if (siteGlobes[bodyName]) {
      siteGlobes[bodyName].pickHandler = onPick;
    }
    return siteGlobes[bodyName];
  }

  function siteMarkers(bodyName, pick) {
    var list = [];
    vehicles.forEach(function (v) {
      if (v.body === bodyName && typeof v.lat === 'number' && typeof v.lon === 'number') {
        var label = fill(t('constructorPage.site.markerVehicle', '{name} — реальный аппарат'), { name: local(v.name) }) +
          (v.coords_approximate ? ' (' + t('timeMachine.approx', 'место приблизительное') + ')' : '');
        list.push({ id: 'v:' + v.id, lat: v.lat, lon: v.lon, kind: 'vehicle', label: label, onClick: function (id) {
          siteGlobes[bodyName].globe.showLabel(id, local(v.name), 2000);
        } });
      }
    });
    readSaved().forEach(function (m) {
      if (m.body === bodyName) {
        var label = fill(t('constructorPage.site.markerMine', '{name} — твоя миссия'), { name: m.name });
        list.push({ id: 'm:' + m.id, lat: m.lat, lon: m.lon, kind: 'mine', label: label, onClick: function () { openSaved(m.id); } });
      }
    });
    if (pick) {
      list.push({ id: 'pick', lat: pick.lat, lon: pick.lon, kind: 'pick', label: t('constructorPage.site.markerPick', 'Выбранная точка'), onClick: function () {} });
    }
    return list;
  }

  function renderSite() {
    var section = shell('constructorPage.site.title', 'Выбери место посадки', 'constructorPage.site.hint', '');
    var err = errorBox();
    var layout = element('div', 'ctor-site');
    var globeCol = element('div', 'ctor-site-globe');
    var formCol = element('div', 'ctor-site-form');
    layout.appendChild(globeCol);
    layout.appendChild(formCol);
    section.appendChild(layout);

    var row = element('div', 'ctor-coords');
    function numberField(id, labelKey, labelFallback, min, max, value) {
      var wrap = element('div', 'ctor-field');
      var label = element('label', '', t(labelKey, labelFallback));
      label.setAttribute('for', id);
      var input = element('input');
      input.type = 'number';
      input.id = id;
      input.min = String(min);
      input.max = String(max);
      input.step = '0.1';
      input.inputMode = 'decimal';
      if (typeof value === 'number') {
        input.value = String(Math.round(value * 10) / 10);
      }
      wrap.appendChild(label);
      wrap.appendChild(input);
      row.appendChild(wrap);
      return input;
    }
    var latInput = numberField('ctor-lat', 'constructorPage.site.lat', 'Широта, ° (−90…90)', -90, 90, state.lat);
    var lonInput = numberField('ctor-lon', 'constructorPage.site.lon', 'Долгота, ° (−180…180)', -180, 180, state.lon);
    formCol.appendChild(row);

    var info = element('div', 'ctor-site-info');
    info.setAttribute('aria-live', 'polite');
    formCol.appendChild(info);

    // Слои на глобусе: обычная поверхность, высота (если есть карта), освещённость.
    var layerBox = element('fieldset', 'ctor-layers');
    layerBox.appendChild(element('legend', '', t('constructorPage.site.layers', 'Слой на глобусе')));
    var legend = element('p', 'hint ctor-layer-legend');
    var mapNote = element('p', 'hint');
    formCol.appendChild(layerBox);
    formCol.appendChild(legend);
    formCol.appendChild(mapNote);

    function read() {
      return { lat: parseFloat(latInput.value), lon: parseFloat(lonInput.value) };
    }

    var entry = siteGlobe(state.body, function (lat, lon) {
      latInput.value = String(Math.round(lat * 10) / 10);
      lonInput.value = String(Math.round(lon * 10) / 10);
      update();
    });
    if (entry) {
      globeCol.appendChild(entry.holder);
      globeCol.appendChild(element('p', 'hint', t('constructorPage.site.globeHint', 'Щёлкни по глобусу, чтобы выбрать точку, или введи координаты. Звёздочки — твои сохранённые миссии.')));
    }

    function update() {
      var c = read();
      info.innerHTML = '';
      var valid = validCoords(c.lat, c.lon);
      if (entry) {
        entry.globe.setMarkers(siteMarkers(state.body, valid ? c : null));
      }
      if (!valid) {
        return;
      }
      var grid = grids[state.body];
      if (grid) {
        info.appendChild(element('p', '', fill(t('constructorPage.site.elevation', 'Высота: {m} м относительно {ref}.'), {
          m: num(grid.heightAt(c.lat, c.lon), 0),
          ref: t('constructorPage.site.ref.' + state.body, '')
        })));
        info.appendChild(element('p', '', fill(t('constructorPage.site.slope', 'Средний уклон (на масштабе ~{km} км): {deg}°.'), {
          km: num(window.ROS_ELEVATION.SOURCES[state.body].pixelKm, 0), deg: num(grid.slopeAt(c.lat, c.lon), 1)
        })));
      }
      if (state.power && item('power', state.power).kind === 'solar') {
        info.appendChild(element('p', '', fill(t('constructorPage.site.latEffect', ''), {
          lat: num(c.lat, 1), pct: num(Math.max(0, Math.cos(c.lat * Math.PI / 180)) * 100, 0)
        })));
      }
      var near = nearestVehicle(c.lat, c.lon);
      info.appendChild(element('p', '', near
        ? fill(t('constructorPage.site.nearest', ''), { name: local(near.v.name), km: num(near.d, 0) })
        : t('constructorPage.site.nearestNone', '')));
    }

    function renderLayers() {
      layerBox.querySelectorAll('label').forEach(function (n) { n.remove(); });
      var grid = grids[state.body];
      var options = ['surface', 'light'];
      if (grid) {
        options.splice(1, 0, 'height');
      }
      var current = overlays[state.body] || 'surface';
      if (options.indexOf(current) === -1) {
        current = 'surface';
      }
      options.forEach(function (id) {
        var label = element('label', 'ctor-layer');
        var input = element('input');
        input.type = 'radio';
        input.name = 'ctor-layer';
        input.value = id;
        input.checked = id === current;
        input.addEventListener('change', function () { applyLayer(id); });
        label.appendChild(input);
        label.appendChild(element('span', '', t('constructorPage.site.layer.' + id, id)));
        layerBox.appendChild(label);
      });
      applyLayer(current);
      mapNote.textContent = grid
        ? fill(t('constructorPage.site.mapSource', 'Карта высот: {name}, NASA PDS Geosciences Node.'), { name: t('constructorPage.site.mapName.' + state.body, '') })
        : t(gridState[state.body] === 'failed' ? 'constructorPage.site.elevationFailed' : 'constructorPage.site.elevationPending', '');
    }

    function applyLayer(id) {
      overlays[state.body] = id;
      var grid = grids[state.body];
      legend.textContent = '';
      if (!entry) {
        return;
      }
      if (id === 'height' && grid) {
        var map = grid.toCanvas();
        entry.globe.setOverlay(map.canvas);
        legend.textContent = fill(t('constructorPage.site.heightLegend', 'Слой высоты: синий — низины, белый — вершины (от {lo} до {hi} м).'), { lo: num(map.low, 0), hi: num(map.high, 0) });
      } else if (id === 'light' && window.ROS_ELEVATION) {
        entry.globe.setOverlay(window.ROS_ELEVATION.illuminationCanvas());
        legend.textContent = t('constructorPage.site.lightLegend', 'Слой освещённости: чем светлее, тем больше мощность панели в полдень (модель: cos широты).');
      } else {
        entry.globe.setOverlay(null);
      }
    }

    latInput.addEventListener('input', update);
    lonInput.addEventListener('input', update);
    renderLayers();
    update();
    loadGrid(state.body).then(function () {
      if (section.isConnected) {
        renderLayers();
        update();
      }
    });
    if (entry && validCoords(state.lat, state.lon)) {
      entry.globe.rotateTo(state.lat, state.lon);
    }

    formCol.appendChild(err);
    section.appendChild(actions(function (event) {
      var c = read();
      if (!validCoords(c.lat, c.lon)) {
        err.textContent = t('constructorPage.errors.coords', 'Введи широту от −90 до 90 и долготу от −180 до 180.');
        return;
      }
      state.lat = c.lat;
      state.lon = c.lon;
      var button = event.currentTarget;
      if (gridState[state.body] === 'loading') {
        // Видно, что расчёт ждёт карту высот, а не завис.
        button.disabled = true;
        button.textContent = t('constructorPage.site.loadingMap', 'Загружаю карту высот…');
      }
      loadGrid(state.body).then(function () { go(step + 1); });
    }, t('constructorPage.nav.calculate', 'Рассчитать')));
    return section;
  }

  /* 6. Результат */
  function compute() {
    var power = item('power', state.power);
    var use = consumption();
    var mass = totalMass();
    var avgGen = power.kind === 'solar'
      ? P.solarAveragePower(power.rated_w_at_earth, state.body, state.lat, 0)
      : power.power_w;
    // Высота и уклон — по карте высот, если она подключена (data/elevation/); иначе не учитываются.
    var grid = grids[state.body] || null;
    var elevationKm = grid ? grid.heightAt(state.lat, state.lon) / 1000 : null;
    var slopeDeg = grid ? grid.slopeAt(state.lat, state.lon) : 0;
    var chance = P.landingChance({ body: state.body, massKg: mass, slopeDeg: slopeDeg, elevationKm: elevationKm });
    // Исход зависит только от параметров миссии (не от названия): одна ссылка — один результат.
    var key = [state.goal, state.body, state.type, state.power, state.wheels, state.instruments.slice().sort().join('+'),
      state.comms, state.heater, state.lat.toFixed(1), state.lon.toFixed(1)].join('|');
    var landed = P.seededRandom(key) < chance;
    var life = landed ? P.missionLifetime({
      body: state.body,
      power: power.kind,
      solarRatedWatts: power.rated_w_at_earth || 0,
      rtgWatts: power.power_w || 0,
      consumptionWatts: use,
      latitudeDeg: state.lat,
      heater: state.heater,
      hasBattery: state.heater !== 'none'
    }) : null;
    var relevance = {};
    var best = null;
    state.instruments.forEach(function (id) {
      var part = item('instruments', id);
      relevance[id] = part.relevance[state.goal] || 0;
      if (!best || relevance[id] > relevance[best]) {
        best = id;
      }
    });
    var points = landed ? P.sciencePoints(state.instruments, relevance, life.days, 365) : 0;
    // Модель: если уклон круче, чем проходит шасси, ровер почти не двигается — очки вдвое меньше.
    var wheels = state.type === 'rover' && state.wheels ? item('wheels', state.wheels) : null;
    var tooSteep = !!(wheels && slopeDeg > wheels.slope_tolerance_deg);
    if (tooSteep) {
      points = Math.round(points / 2);
    }
    return {
      power: power, use: use, mass: mass, avgGen: avgGen, chance: chance, landed: landed, life: life, points: points, best: best,
      elevationKm: elevationKm, slopeDeg: slopeDeg, hasGrid: !!grid, tooSteep: tooSteep, wheels: wheels
    };
  }

  function why(summaryText, paragraphs) {
    var details = element('details', 'ctor-why');
    details.appendChild(element('summary', '', summaryText || t('constructorPage.result.why', 'Почему?')));
    paragraphs.forEach(function (text) {
      if (text) {
        details.appendChild(element('p', '', text));
      }
    });
    return details;
  }

  function resultCard(titleText, valueText, explanation) {
    var card = element('article', 'ctor-result-card');
    card.appendChild(element('h3', '', titleText));
    card.appendChild(element('p', 'ctor-result-value', valueText));
    if (explanation) {
      card.appendChild(explanation);
    }
    return card;
  }

  function lifetimeWhy(r) {
    var map = { gen: num(r.avgGen, 1), use: num(r.use, 0) };
    var reason = r.life.reason;
    if (reason === 'energy' && r.power.kind === 'rtg') {
      reason = 'rtg';
    }
    return [
      fill(t('constructorPage.why.lifetime.' + reason, ''), map),
      reason === 'dust' || reason === 'energy' ? t('constructorPage.why.solarExample', '') : '',
      reason === 'night' || reason === 'rtg' ? t('constructorPage.why.rtgExample', '') : ''
    ];
  }

  function realDuration(v) {
    var kinds = ['last_contact', 'contact_lost', 'shutdown', 'mission_end', 'last_flight'];
    var dates = (v.key_dates || []).filter(function (d) { return kinds.indexOf(d.kind) !== -1; }).map(function (d) { return d.date; }).sort();
    if (!v.landing_date || !dates.length) {
      return null;
    }
    return (new Date(dates[dates.length - 1]) - new Date(v.landing_date)) / 86400000;
  }

  function comparison(r) {
    var wrap = element('section', 'ctor-compare');
    wrap.setAttribute('aria-labelledby', 'ctor-compare-title');
    var h = element('h3', '', t('constructorPage.result.compareTitle', 'Сравнение с реальными аппаратами'));
    h.id = 'ctor-compare-title';
    wrap.appendChild(h);
    wrap.appendChild(element('p', 'hint', t('constructorPage.result.compareNote', '')));
    var table = element('table', 'ctor-compare-table');
    var head = element('tr');
    ['name', 'type', 'power', 'mass', 'worked'].forEach(function (k) {
      var th = element('th', '', t('constructorPage.result.col.' + k, k));
      th.scope = 'col';
      head.appendChild(th);
    });
    var thead = element('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    var tbody = element('tbody');

    function row(cells, mine) {
      var tr = element('tr', mine ? 'is-mine' : '');
      cells.forEach(function (text, i) {
        var cell = element(i === 0 ? 'th' : 'td', '', text);
        if (i === 0) {
          cell.scope = 'row';
        }
        tr.appendChild(cell);
      });
      tbody.appendChild(tr);
    }

    var dash = '—';
    row([
      fill(t('constructorPage.result.yourMission', '«{name}» (модель)'), { name: state.name }),
      t('constructorPage.vtype.' + state.type, state.type),
      t('constructorPage.powerKind.' + r.power.kind, r.power.kind),
      num(r.mass, 0) + ' ' + t('constructorPage.units.kg', 'кг'),
      r.landed ? num(r.life.days, 0) + ' ' + t('constructorPage.units.days', 'сут') : t('constructorPage.result.crashedShort', 'посадка не удалась')
    ], true);

    vehicles.filter(function (v) { return v.body === state.body && v.landing_date; }).forEach(function (v) {
      var d = realDuration(v);
      row([
        local(v.name),
        t('constructorPage.vtype.' + v.type, v.type),
        v.power ? t('constructorPage.powerKind.' + v.power, v.power) : dash,
        typeof v.mass_kg === 'number' ? num(v.mass_kg, 1) + ' ' + t('constructorPage.units.kg', 'кг') : dash,
        d !== null ? num(d, 0) + ' ' + t('constructorPage.units.days', 'сут') : dash
      ], false);
    });
    table.appendChild(tbody);
    var scroll = element('div', 'ctor-table-wrap');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-labelledby', 'ctor-compare-title');
    scroll.appendChild(table);
    wrap.appendChild(scroll);
    return wrap;
  }

  function renderResult() {
    var r = compute();
    var section = shell('constructorPage.result.title', 'Результат', null, null);
    section.querySelector('.ctor-step-title').textContent = fill(t('constructorPage.result.titleNamed', 'Результат миссии «{name}»'), { name: state.name });
    var notice = element('p', 'notice ctor-model-notice', t('constructorPage.result.modelNotice', 'Это упрощённая модель, а не точный расчёт NASA.'));
    section.appendChild(notice);

    var grid = element('div', 'ctor-results');
    var basePct = num(P.MODEL.landingBase[state.body] * 100, 0);
    var landingWhy = why(null, [
      fill(t('constructorPage.why.landing', ''), { pct: num(r.chance * 100, 0), base: basePct, mass: num(r.mass, 0), ref: num(P.MODEL.massReferenceKg, 0), perHundred: num(P.MODEL.massPenaltyPerKg * 10000, 0) }),
      r.hasGrid && state.body === 'mars'
        ? fill(t('constructorPage.why.elevation', ''), { km: num(r.elevationKm, 1) })
        : '',
      r.hasGrid
        ? fill(t('constructorPage.why.slope', ''), { deg: num(r.slopeDeg, 1) })
        : t('constructorPage.why.noGrid', ''),
      r.landed ? '' : t('constructorPage.why.landingFail', '')
    ]);
    if (!r.landed) {
      var link = element('a', '', t('constructorPage.why.failuresLink', 'Посмотреть разбор настоящих аварий'));
      link.href = 'failures.html';
      var p = element('p');
      p.appendChild(link);
      landingWhy.appendChild(p);
    }
    grid.appendChild(resultCard(
      t('constructorPage.result.landing', 'Посадка'),
      (r.landed ? t('constructorPage.result.landed', 'Удалась') : t('constructorPage.result.crashed', 'Не удалась')) +
        ' · ' + fill(t('constructorPage.result.chance', 'шанс по модели {pct} %'), { pct: num(r.chance * 100, 0) }),
      landingWhy));

    if (r.landed) {
      var unit = state.body === 'mars' ? t('constructorPage.units.sols', 'солов') : t('constructorPage.units.lunarDays', 'лунных суток');
      grid.appendChild(resultCard(
        t('constructorPage.result.lifetime', 'Срок работы'),
        fill(t('constructorPage.result.lifetimeValue', '{local} {unit} (≈ {days} земных суток)'), {
          local: num(r.life.localDays, r.life.localDays < 10 ? 1 : 0), unit: unit, days: num(r.life.days, 0)
        }),
        why(null, lifetimeWhy(r))));
      grid.appendChild(resultCard(
        t('constructorPage.result.endReason', 'Почему миссия закончилась'),
        t('constructorPage.reason.' + (r.life.reason === 'energy' && r.power.kind === 'rtg' ? 'rtg' : r.life.reason), r.life.reason),
        null));
      var goal = catalog.goals.filter(function (g) { return g.id === state.goal; })[0];
      grid.appendChild(resultCard(
        t('constructorPage.result.science', 'Научные очки'),
        num(r.points, 0),
        why(null, [
          fill(t('constructorPage.why.science', ''), { goal: local(goal.label), best: local(item('instruments', r.best).label) }),
          r.tooSteep ? fill(t('constructorPage.why.tooSteep', ''), { deg: num(r.slopeDeg, 1), max: num(r.wheels.slope_tolerance_deg, 0) }) : ''
        ])));
    }

    var delay = P.commDelaySeconds(state.body);
    grid.appendChild(resultCard(
      t('constructorPage.result.delay', 'Задержка связи'),
      state.body === 'mars'
        ? fill(t('constructorPage.body.delayMarsShort', '{min}–{max} мин'), { min: num(delay.min / 60, 1), max: num(delay.max / 60, 0) })
        : fill(t('constructorPage.body.delayMoonShort', '≈ {s} с'), { s: num(delay.min, 1) }),
      why(null, [t('constructorPage.why.delay', '')])));
    section.appendChild(grid);

    // Сохранение и «Поделиться»
    var shareBox = element('div', 'ctor-share');
    var status = element('p', 'ctor-share-status');
    status.setAttribute('role', 'status');
    var saveBtn = element('button', 'btn btn-primary', t('constructorPage.result.save', 'Сохранить миссию'));
    saveBtn.type = 'button';
    var already = findSavedByKey(missionKey());
    if (already) {
      saveBtn.disabled = true;
      status.textContent = t('constructorPage.result.alreadySaved', 'Эта миссия уже сохранена.');
    }
    saveBtn.addEventListener('click', function () {
      saveMission(r);
      saveBtn.disabled = true;
      status.textContent = t('constructorPage.result.saved', 'Миссия сохранена: она видна на глобусе на шаге «Место посадки» и в списке «Мои миссии».');
      renderSavedList();
    });
    var shareBtn = element('button', 'btn btn-ghost', t('constructorPage.result.share', 'Поделиться'));
    shareBtn.type = 'button';
    var linkField = element('div', 'ctor-field ctor-share-link');
    linkField.hidden = true;
    var linkLabel = element('label', '', t('constructorPage.result.shareLabel', 'Ссылка на миссию'));
    linkLabel.setAttribute('for', 'ctor-share-url');
    var linkInput = element('input');
    linkInput.id = 'ctor-share-url';
    linkInput.type = 'url';
    linkInput.readOnly = true;
    linkField.appendChild(linkLabel);
    linkField.appendChild(linkInput);
    shareBtn.addEventListener('click', function () {
      var url = shareUrl();
      linkInput.value = url;
      linkField.hidden = false;
      linkInput.select();
      var copied = navigator.clipboard && typeof navigator.clipboard.writeText === 'function'
        ? navigator.clipboard.writeText(url) : Promise.reject(new Error('no clipboard'));
      copied.then(function () {
        status.textContent = t('constructorPage.result.shareCopied', 'Ссылка скопирована. По ней откроется этот же расчёт.');
      }, function () {
        status.textContent = t('constructorPage.result.shareManual', 'Скопируй ссылку из поля ниже.');
      });
    });
    var shareActions = element('div', 'ctor-actions');
    shareActions.appendChild(saveBtn);
    shareActions.appendChild(shareBtn);
    shareBox.appendChild(shareActions);
    shareBox.appendChild(status);
    shareBox.appendChild(linkField);
    section.appendChild(shareBox);

    section.appendChild(comparison(r));

    var div = element('div', 'ctor-actions');
    var edit = element('button', 'btn btn-ghost', t('constructorPage.nav.edit', 'Изменить параметры'));
    edit.type = 'button';
    edit.addEventListener('click', function () { go(2); });
    var restart = element('button', 'btn btn-primary', t('constructorPage.nav.restart', 'Собрать новую миссию'));
    restart.type = 'button';
    restart.addEventListener('click', function () {
      state = emptyState();
      reached = 0;
      go(0);
    });
    div.appendChild(edit);
    div.appendChild(restart);
    section.appendChild(div);
    return section;
  }

  /* ---------- Мои миссии (localStorage) и «Поделиться» ---------- */

  var SAVED_KEY = 'ros-missions';
  var savedSection = document.getElementById('ctor-saved');

  function emptyState() {
    return { goal: null, body: null, type: null, power: null, wheels: null, instruments: [], comms: null, heater: null, name: '', lat: null, lon: null };
  }

  function compact() {
    return {
      v: 1, g: state.goal, b: state.body, t: state.type, p: state.power, w: state.wheels,
      i: state.instruments.slice().sort(), c: state.comms, h: state.heater, n: state.name,
      la: Math.round(state.lat * 10) / 10, lo: Math.round(state.lon * 10) / 10
    };
  }

  function missionKey() {
    return JSON.stringify(compact());
  }

  // Проверяем всё, что пришло из ссылки или хранилища: только известные детали и допустимые значения.
  function fromCompact(data) {
    if (!data || data.v !== 1) {
      return null;
    }
    var s = emptyState();
    var ok = catalog.goals.some(function (g) { return g.id === data.g; }) &&
      (data.b === 'moon' || data.b === 'mars') &&
      !!item('type', data.t) && !!item('power', data.p) && !!item('comms', data.c) && !!item('heater', data.h) &&
      (data.t !== 'rover' || !!item('wheels', data.w)) &&
      Array.isArray(data.i) && data.i.length > 0 && data.i.every(function (id) { return !!item('instruments', id); }) &&
      validCoords(data.la, data.lo) && F.check(data.n, blocked).ok;
    if (!ok) {
      return null;
    }
    s.goal = data.g;
    s.body = data.b;
    s.type = data.t;
    s.power = data.p;
    s.wheels = data.t === 'rover' ? data.w : null;
    s.instruments = data.i.filter(function (id, n) { return data.i.indexOf(id) === n; });
    s.comms = data.c;
    s.heater = data.h;
    s.name = F.check(data.n, blocked).value;
    s.lat = data.la;
    s.lon = data.lo;
    var previous = state;
    state = s;
    var withinBudget = totalMass() <= budget();
    state = previous;
    return withinBudget ? s : null;
  }

  function shareUrl() {
    var url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('mission', window.ROS_PROGRESS.encodeMission(compact()));
    return url.toString();
  }

  function readSaved() {
    try {
      var list = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function writeSaved(list) {
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(list));
    } catch (error) {
      /* Хранилище недоступно — миссия не запомнится. */
    }
    document.dispatchEvent(new CustomEvent('ros:missions-change', { detail: { count: list.length } }));
  }

  function findSavedByKey(key) {
    return readSaved().filter(function (m) { return JSON.stringify(m.params) === key; })[0] || null;
  }

  // Формат записи совпадает с таблицей missions из задачи 9: name, body, params, result, lat, lon.
  function saveMission(r) {
    var list = readSaved();
    list.push({
      id: 'm' + Date.now().toString(36),
      name: state.name,
      body: state.body,
      params: compact(),
      result: {
        landed: r.landed,
        chance: Math.round(r.chance * 1000) / 1000,
        days: r.landed ? Math.round(r.life.days) : 0,
        localDays: r.landed ? Math.round(r.life.localDays * 10) / 10 : 0,
        reason: r.landed ? r.life.reason : 'crash',
        points: r.points,
        model: true
      },
      lat: state.lat,
      lon: state.lon,
      created: new Date().toISOString()
    });
    writeSaved(list);
  }

  function openSaved(id) {
    var mission = readSaved().filter(function (m) { return m.id === id; })[0];
    var s = mission && fromCompact(mission.params);
    if (!s) {
      return;
    }
    state = s;
    reached = STEPS.length - 1;
    loadGrid(state.body).then(function () { go(STEPS.length - 1); });
  }

  function renderSavedList() {
    var list = readSaved();
    savedSection.innerHTML = '';
    savedSection.hidden = !list.length;
    if (!list.length) {
      return;
    }
    var h = element('h2', '', t('constructorPage.saved.title', 'Мои миссии'));
    h.id = 'ctor-saved-title';
    savedSection.appendChild(h);
    savedSection.appendChild(element('p', 'hint', t('constructorPage.saved.hint', 'Миссии хранятся только в этом браузере.')));
    var ul = element('ul', 'ctor-saved-list');
    list.slice().reverse().forEach(function (m) {
      var li = element('li');
      li.appendChild(element('p', 'ctor-saved-name', m.name));
      var outcome = m.result && m.result.landed
        ? fill(t('constructorPage.saved.landed', 'посадка удалась, {days} земных суток работы, очки: {points}'), { days: num(m.result.days, 0), points: num(m.result.points, 0) })
        : t('constructorPage.result.crashedShort', 'посадка не удалась');
      li.appendChild(element('p', 'hint', t('constructorPage.bodyName.' + m.body, m.body) + ' · ' + outcome));
      var actionsRow = element('div', 'ctor-saved-actions');
      var open = element('button', 'btn btn-ghost btn-small', t('constructorPage.saved.open', 'Открыть'));
      open.type = 'button';
      open.addEventListener('click', function () { openSaved(m.id); });
      var del = element('button', 'btn btn-ghost btn-small', t('constructorPage.saved.delete', 'Удалить'));
      del.type = 'button';
      del.addEventListener('click', function () {
        window.ROS.confirm(fill(t('constructorPage.saved.confirmDelete', 'Удалить миссию «{name}»?'), { name: m.name })).then(function (yes) {
          if (!yes) {
            return;
          }
          writeSaved(readSaved().filter(function (x) { return x.id !== m.id; }));
          renderSavedList();
          if (step === STEPS.length - 1) {
            render(false);
          }
        });
      });
      actionsRow.appendChild(open);
      actionsRow.appendChild(del);
      li.appendChild(actionsRow);
      ul.appendChild(li);
    });
    savedSection.appendChild(ul);
  }

  /* ---------- Навигация ---------- */

  var RENDER = [renderGoal, renderBody, renderBuild, renderName, renderSite, renderResult];

  function render(focus) {
    app.innerHTML = '';
    renderStepList();
    app.appendChild(RENDER[step]());
    if (focus) {
      var title = app.querySelector('.ctor-step-title');
      if (title) {
        title.focus();
      }
    }
  }

  function go(next) {
    step = Math.max(0, Math.min(STEPS.length - 1, next));
    reached = Math.max(reached, step);
    render(true);
  }

  document.addEventListener('ros:langchange', function () {
    if (catalog) {
      render(false);
    }
  });

  function fetchJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': HTTP ' + response.status);
      }
      return response.json();
    });
  }

  Promise.all([fetchJson('data/components.json'), fetchJson('data/vehicles.json'), fetchJson('data/blocked-words.json')])
    .then(function (results) {
      catalog = results[0];
      // Непроверенные записи (verified: false) в сравнение и на глобус не попадают.
      vehicles = (Array.isArray(results[1].vehicles) ? results[1].vehicles : []).filter(function (v) { return v.verified !== false; });
      blocked = Array.isArray(results[2].words) ? results[2].words : [];
      renderSavedList();
      // Открытие по ссылке «Поделиться»: constructor.html?mission=…
      var shared = new URLSearchParams(window.location.search).get('mission');
      if (shared) {
        var s = fromCompact(window.ROS_PROGRESS.decodeMission(shared));
        if (s) {
          state = s;
          reached = STEPS.length - 1;
          step = STEPS.length - 1;
          loadGrid(state.body).then(function () { render(false); });
          return;
        }
        render(false);
        var bad = element('p', 'notice ctor-bad-link', t('constructorPage.result.badLink', 'Ссылка на миссию повреждена или устарела — собери миссию заново.'));
        bad.setAttribute('role', 'alert');
        app.insertBefore(bad, app.firstChild);
        return;
      }
      render(false);
    })
    .catch(function (error) {
      console.error('[constructor] Не удалось загрузить данные:', error);
      errorEl.hidden = false;
    });
})();
