/*
 * Rovers of Solar System — машина времени аварий (failures.html).
 *
 * Ползунок от 1959 года до текущего, общая 3D-сцена Земли, Луны и Марса, коллекция «Раскрыто N из 24»,
 * «Воспроизвести / Пауза / В начало», эпохи из data/eras.json. Правила — docs/SPEC.md, раздел 4.6;
 * docs/failures.md. На «Роверах» машина времени встроена в верхнюю 3D-сцену (js/globe.js).
 *
 * Подключение: на странице есть блок <div data-time-machine data-source="failures">, внутри
 * которого лежит разметка 3D-сцены #globe-stage с data-markers="external" — та же сцена,
 * что на «Роверах» (js/globe.js): общий вид, кнопки Земля / Луна / Марс, вращение, масштаб
 * и панель сведений. Ползунок встаёт над сценой, коллекция и пояснения — под ней.
 * Засечки шкалы — годы аварий; место аварии появляется на сцене в её год. Раскрытые
 * в расследовании аварии (ros-solved-failures) показаны с названием, остальные — серые
 * силуэты; клик по отметке открывает панель, из неё — карточку расследования. Место
 * отмечается на теле coords_body (если задано, например Земля для Марса-96 и Фобос-Грунта),
 * иначе — на теле body. Аварии без точки на поверхности, но с space_marker, стоят условной
 * отметкой на пунктирном «кольце космоса» у своего тела. Если отметка стоит не на самом
 * аппарате (Apollo 13 — место удара ступени S-IVB), подпись берётся из coords_object.
 *
 * Непроверенные записи (verified не true) на шкалу и глобусы не попадают и показаны
 * силуэтом «ждёт проверки»; в режиме предпросмотра (?preview=1) видны везде.
 *
 * Производительность: вне экрана сцена не перерисовывается (js/globe.js).
 * Без WebGL сцена скрыта: ползунок, счётчик и коллекция работают, вместо сцены — пояснение.
 *
 * Значок «Историк»: ros-badge-historian = '1', когда пользователь сам довёл ползунок
 * до текущего года (здесь или на 3D-сцене «Роверов»).
 */
(function () {
  'use strict';

  var MIN_YEAR = 1959;
  var MAX_YEAR = new Date().getFullYear();
  var STEP_MS = 1000;
  var LABEL_MS = 2000;
  var HISTORIAN_KEY = 'ros-badge-historian';
  var SOLVED_KEY = 'ros-solved-failures';

  /* ---------- Общие помощники ---------- */

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function local(value) {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return value[lang()] || value.ru || '';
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

  // Подпись с ключом перевода: main.js обновит её при смене языка.
  function i18n(tag, className, key, fallback) {
    var node = element(tag, className, t(key, fallback));
    node.setAttribute('data-i18n', key);
    return node;
  }

  function yearOf(date) {
    var match = /^(\d{4})/.exec(date || '');
    return match ? parseInt(match[1], 10) : null;
  }

  var BODIES = ['moon', 'mars', 'earth'];

  function hasCoords(item) {
    return typeof item.lat === 'number' && typeof item.lon === 'number';
  }

  // Глобус, на котором стоит отметка: место на поверхности (coords_body или body)
  // или условная отметка на кольце космоса (space_marker.body).
  function placeBody(item) {
    if (hasCoords(item)) {
      return item.coords_body || item.body;
    }
    return item.space_marker && item.space_marker.body ? item.space_marker.body : null;
  }

  function onRing(item) {
    return !hasCoords(item) && !!placeBody(item);
  }

  // Если отметка стоит не на самом аппарате (например, ступень ракеты Apollo 13), — coords_object.
  function objectText(item) {
    return item.coords_object ? local(item.coords_object) : '';
  }

  function isPreview() {
    return !!(window.ROS && window.ROS.preview);
  }

  // Подпись для приблизительных координат (coords_approximate в data/*.json).
  function approxText(item) {
    if (!item.coords_approximate) {
      return '';
    }
    var km = item.coords_accuracy_km;
    return km
      ? t('timeMachine.approxKm', 'место приблизительное, ошибка может быть {km} км и больше').replace('{km}', String(km))
      : t('timeMachine.approx', 'место приблизительное');
  }

  function fetchJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': HTTP ' + response.status);
      }
      return response.json();
    });
  }

  /* ---------- Источники данных ---------- */

  // Аварии (data/failures.json): год — год аварии; показываются только verified: true.
  function failureSource() {
    function solvedList() {
      if (window.ROS_FAILURES && typeof window.ROS_FAILURES.solved === 'function') {
        return window.ROS_FAILURES.solved();
      }
      try {
        var value = JSON.parse(window.localStorage.getItem(SOLVED_KEY) || '[]');
        return Array.isArray(value) ? value : [];
      } catch (error) {
        return [];
      }
    }
    function isSolved(item) {
      return solvedList().indexOf(item.id) !== -1;
    }
    function openInvestigation(item) {
      if (window.ROS_FAILURES && window.ROS_FAILURES.canOpen(item.id)) {
        window.ROS_FAILURES.open(item.id);
      } else {
        window.location.hash = 'failure-' + item.id;
      }
    }
    return {
      url: 'data/failures.json',
      listKey: 'failures',
      markerKind: 'failure',
      collectionTitle: ['timeMachine.collectionTitleFailures', 'Коллекция аварий'],
      collectionHint: 'timeMachine.collectionHintFailures',
      notes: ['dataNoteFailures', 'markerNoteFailures', 'erasNote', 'disclaimer'],
      isSolved: isSolved,
      solvedCount: function (items) {
        var solved = solvedList();
        return items.filter(function (item) { return solved.indexOf(item.id) !== -1; }).length;
      },
      itemYear: function (item) {
        if (item.verified !== true && !isPreview()) {
          return null;
        }
        return typeof item.year === 'number' ? item.year : yearOf(item.date);
      },
      sortKey: function (item) { return item.date || String(item.year || ''); },
      markerId: function (item) { return 'failure:' + item.id; },
      // Название нераскрытой аварии не показывается, чтобы не подсказывать ответ.
      name: function (item) {
        return isSolved(item) ? local(item.name) : t('timeMachine.failureUnsolved', 'Нераскрытая авария');
      },
      markerAction: function () {
        return t('timeMachine.openInvestigation', 'открыть карточку расследования');
      },
      onMarker: openInvestigation,
      onCard: openInvestigation
    };
  }

  /* ---------- Компонент ---------- */

  function mount(root) {
    var src = failureSource();

    var items = [];
    var eras = [];
    // Общая 3D-сцена (js/globe.js в режиме внешних отметок); без WebGL её нет.
    var stage = root.querySelector('.globe-stage');
    var scene = window.ROS_GLOBE && window.ROS_GLOBE.ready && typeof window.ROS_GLOBE.setMarkers === 'function'
      ? window.ROS_GLOBE : null;
    var year = MIN_YEAR;
    var shown = {};
    var labelTimers = [];
    var playTimer = null;
    var movedBack = false; // год уже был меньше текущего: значит, до конца шкалы дошли сами
    var use3D = !!(stage && scene);

    /* Разметка */
    root.classList.add('tm');
    var controls = element('div', 'tm-controls');
    controls.hidden = true;
    var bigYear = element('span', '', String(MIN_YEAR));
    var bigWrap = element('p', 'tm-year');
    bigWrap.setAttribute('aria-hidden', 'true');
    bigWrap.appendChild(bigYear);
    controls.appendChild(bigWrap);

    var scale = element('div', 'tm-scale');
    var sliderLabel = i18n('label', 'tm-year-label', 'timeMachine.yearLabel', 'Год');
    sliderLabel.setAttribute('for', 'tm-year');
    var slider = element('input');
    slider.type = 'range';
    slider.id = 'tm-year';
    slider.min = String(MIN_YEAR);
    slider.max = String(MAX_YEAR);
    slider.step = '1';
    slider.value = String(MIN_YEAR);
    var ticksEl = element('div', 'tm-ticks');
    ticksEl.setAttribute('aria-hidden', 'true');
    var erasEl = element('ol', 'tm-eras');
    erasEl.setAttribute('aria-label', t('timeMachine.erasLabel', 'Эпохи'));
    erasEl.setAttribute('data-i18n-attr', 'aria-label:timeMachine.erasLabel');
    scale.appendChild(sliderLabel);
    scale.appendChild(slider);
    scale.appendChild(ticksEl);
    scale.appendChild(erasEl);
    controls.appendChild(scale);

    var actions = element('div', 'tm-actions');
    var playBtn = i18n('button', 'btn btn-primary btn-small', 'timeMachine.play', 'Воспроизвести');
    var pauseBtn = i18n('button', 'btn btn-ghost btn-small', 'timeMachine.pause', 'Пауза');
    var startBtn = i18n('button', 'btn btn-ghost btn-small', 'timeMachine.toStart', 'В начало');
    [playBtn, pauseBtn, startBtn].forEach(function (b) { b.type = 'button'; actions.appendChild(b); });
    pauseBtn.disabled = true;
    controls.appendChild(actions);
    var counter = element('p', 'tm-counter');
    controls.appendChild(counter);
    // Ползунок — первым, над подсказкой и сценой; всё остальное — под сценой.
    root.insertBefore(controls, root.firstChild);
    if (stage && !use3D) {
      stage.hidden = true;
    }
    // Легенда значков: раскрытые аварии видны на сцене отдельно от нераскрытых.
    if (src.markerKind === 'failure' && window.ROS_BodyGlobe && window.ROS_BodyGlobe.failureIcon) {
      var legend = element('ul', 'tm-legend');
      legend.setAttribute('aria-label', t('timeMachine.legendLabel', 'Значки на глобусах'));
      legend.setAttribute('data-i18n-attr', 'aria-label:timeMachine.legendLabel');
      [['failure-solved', 'timeMachine.legendSolved', 'Раскрытая авария: ты выяснил причину в расследовании'],
        ['failure-unsolved', 'timeMachine.legendUnsolved', 'Нераскрытая авария: причина ещё не найдена']].forEach(function (row) {
        var li = element('li', 'tm-legend-item');
        li.innerHTML = window.ROS_BodyGlobe.failureIcon(row[0]);
        li.appendChild(i18n('span', '', row[1], row[2]));
        legend.appendChild(li);
      });
      root.appendChild(legend);
      legend.hidden = !use3D;
    }
    var ringNote = i18n('p', 'hint tm-ring-note', 'timeMachine.ringNote', '');
    ringNote.hidden = !use3D;
    root.appendChild(ringNote);
    var no3D = i18n('p', 'notice tm-no3d', 'timeMachine.no3d', '');
    no3D.hidden = use3D;
    root.appendChild(no3D);

    var errorEl = i18n('p', 'notice notice-empty', 'timeMachine.loadError', 'Не удалось загрузить данные машины времени.');
    errorEl.setAttribute('role', 'alert');
    errorEl.hidden = true;
    root.appendChild(errorEl);

    var collectionTitle = i18n('h3', 'tm-collection-title', src.collectionTitle[0], src.collectionTitle[1]);
    collectionTitle.id = 'tm-collection-title';
    root.appendChild(collectionTitle);
    root.appendChild(i18n('p', 'hint', src.collectionHint, ''));
    var collection = element('ol', 'tm-collection');
    collection.setAttribute('aria-labelledby', 'tm-collection-title');
    root.appendChild(collection);
    var pendingNote = element('p', 'hint tm-pending');
    root.appendChild(pendingNote);

    // Пояснения к шкале и глобусам свёрнуты под компонентом: «Как это устроено и откуда данные».
    var notes = element('details', 'more-info globe-notes tm-notes');
    notes.appendChild(i18n('summary', '', 'common.moreInfo', 'Как это устроено и откуда данные'));
    src.notes.forEach(function (k) {
      notes.appendChild(i18n('p', '', 'timeMachine.' + k, ''));
    });
    var creditsTitle = element('p', 'globe-credits-title');
    creditsTitle.appendChild(i18n('span', '', 'roversPage.scene.credits', 'Текстуры:'));
    notes.appendChild(creditsTitle);
    var credits = element('ul', 'globe-credits');
    [
      ['moon', 'https://svs.gsfc.nasa.gov/4720', 'NASA\'s Scientific Visualization Studio, CGI Moon Kit (LRO LROC WAC, LOLA)'],
      ['mars', 'https://science.nasa.gov/3d-resources/mars/', 'NASA/Jet Propulsion Laboratory & Caltech (Viking images processed by USGS)'],
      ['earth', 'https://svs.gsfc.nasa.gov/2915', 'NASA/Goddard Space Flight Center Scientific Visualization Studio; Blue Marble Next Generation: Reto Stöckli (NASA/GSFC), NASA Earth Observatory']
    ].forEach(function (c) {
      var li = element('li');
      li.appendChild(i18n('span', '', 'timeMachine.' + c[0], c[0]));
      li.appendChild(document.createTextNode(': '));
      var a = element('a', 'ext-link');
      a.href = c[1];
      a.target = '_blank';
      a.rel = 'noopener';
      var name = element('span', '', c[2]);
      name.lang = 'en';
      a.appendChild(name);
      a.appendChild(i18n('span', 'visually-hidden', 'common.newTab', ' (откроется в новой вкладке)'));
      li.appendChild(a);
      credits.appendChild(li);
    });
    notes.appendChild(credits);
    root.appendChild(notes);

    /* Данные и правила */

    function isOpen(item) {
      var y = src.itemYear(item);
      return y !== null && y <= year;
    }

    function dated() {
      return items.filter(function (item) { return src.itemYear(item) !== null; });
    }

    function sortByYear(list) {
      return list.slice().sort(function (a, b) {
        var ya = src.itemYear(a);
        var yb = src.itemYear(b);
        if (ya !== yb) {
          return ya - yb;
        }
        return src.sortKey(a).localeCompare(src.sortKey(b));
      });
    }

    // Подпись на глобусе: название, год и пометки о месте (что именно отмечено, приблизительно ли).
    function labelText(item) {
      var notes = onRing(item)
        ? [ringText(item)]
        : [objectText(item), item.coords_approximate ? approxText(item) : ''].filter(Boolean);
      return src.name(item) + ', ' + src.itemYear(item) + (notes.length ? ' (' + notes.join('; ') + ')' : '');
    }

    function position(y) {
      return (y - MIN_YEAR) / (MAX_YEAR - MIN_YEAR);
    }

    function renderTicks() {
      ticksEl.innerHTML = '';
      var byYear = {};
      dated().forEach(function (item) {
        var y = src.itemYear(item);
        if (y >= MIN_YEAR && y <= MAX_YEAR) {
          (byYear[y] = byYear[y] || []).push(src.name(item));
        }
      });
      Object.keys(byYear).forEach(function (key) {
        var tick = element('span', 'tm-tick');
        // Засечка совпадает с центром бегунка: поправка на половину его ширины (1.25rem).
        tick.style.left = 'calc(0.625rem + (100% - 1.25rem) * ' + position(parseInt(key, 10)).toFixed(4) + ')';
        tick.setAttribute('data-tip', key + ': ' + byYear[key].join(', '));
        ticksEl.appendChild(tick);
      });
    }

    function renderEras() {
      erasEl.innerHTML = '';
      var total = MAX_YEAR - MIN_YEAR + 1;
      eras.forEach(function (era, index) {
        var from = Math.max(MIN_YEAR, era.from);
        var to = era.to === null ? MAX_YEAR : Math.min(MAX_YEAR, era.to);
        if (to < from) {
          return;
        }
        var li = element('li', 'tm-era tm-era-' + (index % 4));
        li.style.flexGrow = String(to - from + 1);
        li.style.flexBasis = ((to - from + 1) / total * 100).toFixed(2) + '%';
        li.appendChild(element('span', 'tm-era-label', local(era.label)));
        li.appendChild(element('span', 'tm-era-years', from + '–' + (era.to === null ? t('timeMachine.now', 'сейчас') : to)));
        erasEl.appendChild(li);
      });
    }

    /* Коллекция */

    // Условная отметка на кольце: «условная отметка у Марса: связь потеряна…».
    function ringText(item) {
      return t('timeMachine.ringMarker.' + item.space_marker.body, 'условная отметка, точного места нет') + ': ' + local(item.space_marker.text);
    }

    function placeNote(item) {
      if (onRing(item)) {
        return ringText(item);
      }
      if (!hasCoords(item)) {
        return t('timeMachine.placeUnknown', 'место неизвестно');
      }
      var where = item.coords_body && item.coords_body !== item.body
        ? t('timeMachine.onBody.' + item.coords_body, '') : '';
      return [where, objectText(item), approxText(item)].filter(Boolean).join('; ');
    }

    // Аварии: раскрытые — карточка с названием; нераскрытые — серый силуэт;
    // непроверенные — силуэт «ждёт проверки» без кнопки.
    function failureCard(item) {
      var y = src.itemYear(item);
      var li = element('li', 'tm-card');
      li.setAttribute('data-body', item.body);
      var bodyName = t('timeMachine.' + item.body, item.body);
      if (y === null) {
        li.classList.add('is-locked', 'is-pending');
        var pq = element('span', 'tm-card-q', '?');
        pq.setAttribute('aria-hidden', 'true');
        li.appendChild(pq);
        li.appendChild(element('span', 'tm-card-meta', bodyName));
        li.appendChild(element('span', 'tm-card-note', t('timeMachine.awaitingReview', 'ждёт проверки')));
        return li;
      }
      var meta = bodyName + ' · ' + y + (item.phase ? ' · ' + t('failuresPage.phase.' + item.phase, item.phase) : '');
      var note = placeNote(item);
      var button = element('button', 'tm-card-btn');
      button.type = 'button';
      button.setAttribute('data-id', item.id);
      if (src.isSolved(item)) {
        li.classList.add('is-open');
        button.appendChild(element('span', 'tm-card-name', local(item.name)));
        if (local(item.country)) {
          button.appendChild(element('span', 'tm-card-country', local(item.country)));
        }
      } else {
        li.classList.add('is-silhouette');
        var q = element('span', 'tm-card-q', '?');
        q.setAttribute('aria-hidden', 'true');
        button.appendChild(q);
        button.appendChild(element('span', 'visually-hidden', t('timeMachine.failureUnsolved', 'Нераскрытая авария') + ':'));
      }
      button.appendChild(element('span', 'tm-card-meta', meta));
      if (note) {
        button.appendChild(element('span', 'tm-card-note', note));
      }
      button.appendChild(element('span', 'visually-hidden', ' — ' + src.markerAction()));
      button.addEventListener('click', function () { src.onCard(item); });
      li.appendChild(button);
      return li;
    }

    function renderCollection() {
      collection.innerHTML = '';
      var list = sortByYear(dated()).concat(items.filter(function (item) { return src.itemYear(item) === null; }));
      list.forEach(function (item) {
        collection.appendChild(failureCard(item));
      });
      var waiting = items.length - dated().length;
      pendingNote.hidden = waiting === 0;
      pendingNote.textContent = t('timeMachine.pendingFailures', 'Для команды: {n} из {total} аварий ждут проверки (verified в data/failures.json) — до этого их нет на шкале и глобусах.')
        .replace('{n}', String(waiting)).replace('{total}', String(items.length));
    }

    /* Отметки на 3D-сцене */

    // Раскрытые в расследовании аварии отмечены на глобусе отдельным значком (js/body-globe.js).
    function markerKindOf(item) {
      if (src.markerKind !== 'failure') {
        return src.markerKind;
      }
      return src.isSolved(item) ? 'failure-solved' : 'failure-unsolved';
    }

    // Углы отметок на кольце: по порядку дат, сверху справа против часовой стрелки.
    function ringAngles(body) {
      var angles = {};
      sortByYear(items.filter(function (item) { return onRing(item) && placeBody(item) === body; }))
        .forEach(function (item, index) { angles[item.id] = 40 + index * 30; });
      return angles;
    }

    // Панель сведений об отметке (как у аппаратов на «Роверах»): название, год, место и кнопка.
    function markerInfo(item) {
      var y = src.itemYear(item);
      return {
        kicker: src.isSolved(item) ? t('timeMachine.solvedFailure', 'Раскрытая авария') : t('timeMachine.failureUnsolved', 'Нераскрытая авария'),
        title: src.isSolved(item) ? local(item.name) : t('timeMachine.unsolvedTitle', 'Что здесь случилось?'),
        meta: t('timeMachine.' + item.body, item.body) + ' · ' + y + (item.phase ? ' · ' + t('failuresPage.phase.' + item.phase, item.phase) : ''),
        site: placeNote(item),
        action: { text: t('timeMachine.openCard', 'Открыть расследование'), onClick: function () { src.onMarker(item); } }
      };
    }

    function markerList() {
      var list = [];
      var angles = {};
      BODIES.forEach(function (body) {
        var byBody = ringAngles(body);
        Object.keys(byBody).forEach(function (id) { angles[id] = byBody[id]; });
      });
      items.forEach(function (item) {
        var body = placeBody(item);
        if (body && isOpen(item)) {
          var marker = {
            id: src.markerId(item), body: body, kind: markerKindOf(item),
            label: t('timeMachine.failureMarker', 'Авария') + ': ' + labelText(item),
            info: markerInfo(item)
          };
          if (hasCoords(item)) {
            marker.lat = item.lat;
            marker.lon = item.lon;
          } else {
            marker.space = true;
            marker.angle = angles[item.id];
          }
          list.push(marker);
        }
      });
      return list;
    }

    function refreshMarkers() {
      if (scene) {
        scene.setMarkers(markerList());
      }
    }

    function clearLabelQueue() {
      labelTimers.forEach(window.clearTimeout);
      labelTimers = [];
    }

    // Новые отметки: значок мигает, подписи появляются по очереди на своём глобусе.
    function announceNew(newOnes) {
      clearLabelQueue();
      var queues = { moon: [], mars: [], earth: [] };
      sortByYear(newOnes).forEach(function (item) {
        if (queues[placeBody(item)]) {
          queues[placeBody(item)].push(item);
        }
      });
      Object.keys(queues).forEach(function (body) {
        queues[body].forEach(function (item, index) {
          labelTimers.push(window.setTimeout(function () {
            var id = src.markerId(item);
            if (scene && shown[id]) {
              scene.flash(id);
              scene.showLabel(id, labelText(item), LABEL_MS);
            }
          }, index * LABEL_MS));
        });
      });
    }

    /* Обновление */

    function updateCounter() {
      var text = t('timeMachine.counterSolved', 'Раскрыто {n} из {total}')
        .replace('{n}', String(src.solvedCount(items)))
        .replace('{total}', String(items.length));
      counter.textContent = text;
      slider.setAttribute('aria-valuetext', year + ' — ' + text);
    }

    function updateUrl() {
      if (!window.history || typeof window.history.replaceState !== 'function') {
        return;
      }
      var url = new URL(window.location.href);
      url.searchParams.set('year', String(year));
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    // В режиме предпросмотра значок не выдаётся: прогресс не меняется.
    function markHistorian() {
      if (isPreview()) {
        return;
      }
      try {
        if (window.localStorage.getItem(HISTORIAN_KEY) !== '1') {
          window.localStorage.setItem(HISTORIAN_KEY, '1');
          document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'historian' } }));
        }
      } catch (error) {
        /* Хранилище недоступно — значок просто не запомнится. */
      }
    }

    function update(options) {
      options = options || {};
      bigYear.textContent = String(year);
      var nextShown = {};
      var newOnes = [];
      items.forEach(function (item) {
        if (!isOpen(item)) {
          return;
        }
        if (placeBody(item)) {
          var id = src.markerId(item);
          nextShown[id] = true;
          if (!shown[id]) {
            newOnes.push(item);
          }
        }
      });
      shown = nextShown;
      refreshMarkers();
      if (newOnes.length && !options.silent) {
        announceNew(newOnes);
      }
      renderCollection();
      updateCounter();
      if (!options.keepUrl) {
        updateUrl();
      }
      // «Историк» — только когда пользователь сам довёл ползунок или воспроизведение до конца
      // (страница открывается на текущем году, поэтому сначала нужно уйти назад).
      if (year < MAX_YEAR) {
        movedBack = true;
      }
      if (year === MAX_YEAR && movedBack && !options.noBadge) {
        markHistorian();
      }
    }

    function setYear(value, options) {
      year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, value));
      slider.value = String(year);
      update(options);
    }

    /* Воспроизведение */

    function eventsIn(y) {
      return items.filter(function (item) { return src.itemYear(item) === y && placeBody(item); }).length;
    }

    function stop() {
      if (playTimer) {
        window.clearTimeout(playTimer);
        playTimer = null;
      }
      playBtn.disabled = false;
      pauseBtn.disabled = true;
    }

    function tick() {
      if (year >= MAX_YEAR) {
        stop();
        return;
      }
      setYear(year + 1);
      // На годах с событиями задерживаемся, чтобы успеть прочитать подписи.
      var count = eventsIn(year);
      playTimer = window.setTimeout(tick, count ? Math.max(STEP_MS, count * LABEL_MS + 400) : STEP_MS);
    }

    playBtn.addEventListener('click', function () {
      if (playTimer) {
        return;
      }
      if (year >= MAX_YEAR) {
        setYear(MIN_YEAR);
      }
      playBtn.disabled = true;
      pauseBtn.disabled = false;
      playTimer = window.setTimeout(tick, STEP_MS);
      pauseBtn.focus();
    });
    pauseBtn.addEventListener('click', function () {
      stop();
      playBtn.focus();
    });
    startBtn.addEventListener('click', function () {
      stop();
      setYear(MIN_YEAR);
    });
    slider.addEventListener('input', function () {
      stop();
      setYear(parseInt(slider.value, 10));
    });

    function refreshAll() {
      if (!items.length) {
        return;
      }
      renderTicks();
      renderEras();
      erasEl.setAttribute('aria-label', t('timeMachine.erasLabel', 'Эпохи'));
      update({ silent: true, keepUrl: true, noBadge: true });
    }

    document.addEventListener('ros:langchange', refreshAll);
    // Авария раскрыта в каталоге (или в предпросмотре — только на время сеанса).
    document.addEventListener('ros:failure-solved', refreshAll);
    document.addEventListener('ros:preview-solved', refreshAll);

    /* Запуск */

    function initialYear() {
      var value = parseInt(new URLSearchParams(window.location.search).get('year'), 10);
      // Без ?year= — текущий год: сразу видны все аварии; «Воспроизвести» начнёт с 1959 года.
      return isNaN(value) ? MAX_YEAR : value;
    }

    Promise.all([fetchJson(src.url), fetchJson('data/eras.json')])
      .then(function (results) {
        items = Array.isArray(results[0][src.listKey]) ? results[0][src.listKey] : [];
        eras = Array.isArray(results[1].eras) ? results[1].eras : [];
        controls.hidden = false;
        renderTicks();
        renderEras();
        year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, initialYear()));
        slider.value = String(year);
        // Открытие по ссылке с годом: отметки уже на месте, без мигания и без значка.
        update({ silent: true, noBadge: true, keepUrl: !/[?&]year=/.test(window.location.search) });
      })
      .catch(function (error) {
        console.error('[time-machine] Не удалось загрузить данные:', error);
        errorEl.hidden = false;
      });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-time-machine]'), mount);
})();
