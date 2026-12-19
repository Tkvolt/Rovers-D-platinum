/*
 * Rovers of Solar System — вкладка «Аварии»: каталог аварий (failures.html).
 *
 * Данные: data/failures.json (формат — docs/SPEC.md, раздел 9.5).
 * 1. Карточки аварий и фильтры: тело, страна, этап, десятилетие.
 * 2. «Расследовать» ведёт на страницу аварии failures/<id> (tools/build-pages.py, js/failure-page.js).
 *    Старый адрес failures.html#failure-<id> переводит туда же.
 * 3. Раскрытые аварии (ros-solved-failures) отмечены значком.
 *
 * В собранном сайте карточки уже есть в HTML; скрипт перерисовывает их только при необходимости.
 * Непроверенные записи (verified: false) показывают только название: черновые причины
 * из draft_note на сайт не выводятся. В режиме предпросмотра (?preview=1, window.ROS.preview)
 * видна и краткая причина с пометкой «Не проверено»; страница аварии появится после проверки.
 */
(function () {
  'use strict';

  var DATA_URL = 'data/failures.json';
  var SOLVED_KEY = 'ros-solved-failures';
  var PREVIEW = !!(window.ROS && window.ROS.preview);

  var form = document.getElementById('failure-filters');
  var list = document.getElementById('failure-list');
  var countOutput = document.getElementById('results-count');
  var emptyMessage = document.getElementById('no-results');
  var errorMessage = document.getElementById('failures-error');
  if (!form || !list) {
    return;
  }
  var countrySelect = form.querySelector('#country-filter');
  var phaseSelect = form.querySelector('#phase-filter');
  var decadeSelect = form.querySelector('#decade-filter');

  var failures = [];

  /* ---------- Тексты и языки ---------- */

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  // Текст из объекта { ru, kk, en }: при отсутствии перевода показывается русский.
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

  /* ---------- Раскрытые аварии ---------- */

  function readSolved() {
    try {
      var value = JSON.parse(window.localStorage.getItem(SOLVED_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  /* ---------- Что можно показать ---------- */

  function isVerified(item) {
    return item.verified === true || PREVIEW;
  }

  function decadeOf(item) {
    return typeof item.year === 'number' ? Math.floor(item.year / 10) * 10 : null;
  }

  function countryKey(item) {
    return item.country && item.country.en ? item.country.en : '';
  }

  /* ---------- Значок итога: иконка + подпись ---------- */

  var OUTCOME_ICONS = {
    crash: '<path d="M4 4l8 8M12 4l-8 8"/>',
    lost_contact: '<path d="M3 6.5a7 7 0 0 1 10 0M5 9a4 4 0 0 1 6 0"/><circle cx="8" cy="11.5" r="0.8"/><path d="M2.5 2.5l11 11"/>',
    missed: '<circle cx="10.5" cy="9.5" r="3"/><path d="M1.5 4.5h6l2-2"/>',
    partial: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11"/>',
    crew_return: '<path d="M12.5 9.5a4.5 4.5 0 1 1-1.3-3.2"/><path d="M11.5 2.5v3.8h-3.8"/>',
    objective_failed: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/><path d="M3 13L13 3"/>',
    stranded: '<circle cx="8" cy="8" r="3"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5"/>',
    aborted: '<path d="M2.5 8h7"/><path d="M7 5l3 3-3 3"/><path d="M13 3v10"/>'
  };

  function outcomeBadge(outcome) {
    var badge = element('span', 'badge badge-outcome');
    if (outcome && OUTCOME_ICONS[outcome]) {
      badge.setAttribute('data-outcome', outcome);
      badge.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + OUTCOME_ICONS[outcome] + '</svg>';
      badge.appendChild(element('span', '', t('failuresPage.outcome.' + outcome, outcome)));
    } else {
      badge.appendChild(element('span', '', t('failuresPage.outcome.unknown', 'Итог уточняется')));
    }
    return badge;
  }

  /* ---------- Карточки ---------- */

  function renderCard(item, solved) {
    var li = element('li', 'failure-item');
    li.setAttribute('data-id', item.id);

    var article = element('article', 'failure-card');
    article.id = 'failure-' + item.id;
    var titleId = 'failure-title-' + item.id;
    article.setAttribute('aria-labelledby', titleId);

    var badges = element('p', 'mission-badges');
    if (item.num) {
      var num = element('span', 'map-num', String(item.num));
      num.setAttribute('aria-hidden', 'true');
      badges.appendChild(num);
    }
    badges.appendChild(element('span', 'badge badge-' + item.body, t('failuresPage.body.' + item.body, item.body)));
    badges.appendChild(outcomeBadge(isVerified(item) ? item.outcome : null));
    if (PREVIEW && item.verified !== true) {
      badges.appendChild(element('span', 'badge badge-unverified', t('preview.unverified', 'Не проверено')));
    }
    if (solved.indexOf(item.id) !== -1) {
      var solvedBadge = element('span', 'badge badge-solved');
      solvedBadge.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3 3 7-7"/></svg>';
      solvedBadge.appendChild(element('span', '', t('failuresPage.solved', 'Раскрыто')));
      badges.appendChild(solvedBadge);
    }
    article.appendChild(badges);

    // Снимок места аварии с орбиты или фото аппарата до запуска (поле photos, js/photo.js).
    // Если фото с проверенной лицензией нет — заглушка «Фото нет».
    if (window.ROS_PHOTO && item.photos && item.photos.length) {
      article.insertBefore(window.ROS_PHOTO.figure(item.photos[0], 'failure-photo'), badges);
    } else {
      var empty = element('div', 'failure-photo failure-photo-empty');
      empty.innerHTML = '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/><path d="M3 3l18 18"/></svg>';
      empty.appendChild(element('span', '', t('failuresPage.noPhoto', 'Фото нет')));
      article.insertBefore(empty, badges);
    }

    var title = element('h3', 'failure-name', local(item.name));
    title.id = titleId;
    title.setAttribute('tabindex', '-1');
    article.appendChild(title);
    if (local(item.hook)) {
      article.appendChild(element('p', 'card-hook', local(item.hook)));
    }

    // Компактная карточка: страна и год; этап, хронология и причина — на странице аварии.
    var meta = [local(item.country), isVerified(item) && item.year ? String(item.year) : ''].filter(Boolean).join(' · ');
    if (meta) {
      article.appendChild(element('p', 'failure-meta', meta));
    }

    if (item.verified === true) {
      var open = element('a', 'btn btn-primary btn-small failure-open');
      open.href = window.ROS.url('failures.html#failure-' + item.id);
      open.appendChild(element('span', '', t('failuresPage.investigate', 'Расследовать')));
      open.appendChild(element('span', 'visually-hidden', ': ' + local(item.name)));
      article.appendChild(open);
    } else {
      if (PREVIEW && local(item.short_cause)) {
        article.appendChild(element('p', '', local(item.short_cause)));
      }
      article.appendChild(element('p', 'failure-pending', t('failuresPage.notVerified',
        'Сведения готовятся: команда проверяет причину по официальному отчёту.')));
    }

    li.appendChild(article);
    return li;
  }

  /* ---------- Фильтры ---------- */

  function fillSelect(select, values, labelOf) {
    var chosen = select.value;
    while (select.options.length > 1) {
      select.remove(1);
    }
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = String(value);
      option.textContent = labelOf(value);
      select.appendChild(option);
    });
    select.value = values.map(String).indexOf(chosen) !== -1 ? chosen : 'all';
  }

  function buildFilterOptions() {
    var countries = {};
    var decades = {};
    failures.forEach(function (item) {
      if (isVerified(item) && countryKey(item)) {
        countries[countryKey(item)] = item.country;
      }
      var decade = isVerified(item) ? decadeOf(item) : null;
      if (decade !== null) {
        decades[decade] = true;
      }
    });
    var countryKeys = Object.keys(countries).sort(function (a, b) {
      return local(countries[a]).localeCompare(local(countries[b]), lang());
    });
    fillSelect(countrySelect, countryKeys, function (key) { return local(countries[key]); });
    var decadeKeys = Object.keys(decades).map(Number).sort(function (a, b) { return a - b; });
    fillSelect(decadeSelect, decadeKeys, function (decade) {
      return t('failuresPage.filters.decadeLabel', '{decade}-е').replace('{decade}', String(decade));
    });
  }

  function selectedBody() {
    var checked = form.querySelector('input[name="body"]:checked');
    return checked ? checked.value : 'all';
  }

  function matches(item) {
    var body = selectedBody();
    var country = countrySelect.value;
    var phase = phaseSelect.value;
    var decade = decadeSelect.value;
    var verified = isVerified(item);
    return (body === 'all' || item.body === body) &&
      (country === 'all' || (verified && countryKey(item) === country)) &&
      (phase === 'all' || (verified && item.phase === phase)) &&
      (decade === 'all' || (verified && String(decadeOf(item)) === decade));
  }

  function render() {
    var solved = readSolved();
    list.innerHTML = '';
    var found = failures.filter(matches);
    found.forEach(function (item) { list.appendChild(renderCard(item, solved)); });
    showCount(found.length);
  }

  function showCount(shown) {
    emptyMessage.hidden = shown !== 0;
    countOutput.textContent = t('failuresPage.results.count', 'Показано аварий: {shown} из {total}')
      .replace('{shown}', String(shown))
      .replace('{total}', String(failures.length));
  }

  // Быстрые фильтры «Все / Луна / Марс» над каталогом (на телефоне, до 768 px включительно) —
  // те же радиокнопки формы, только кнопками.
  var quick = document.getElementById('quick-filters');

  // На телефоне форма фильтров свёрнута в «Ещё фильтры», на экранах шире 768 px всегда открыта.
  var filtersMore = document.getElementById('filters-more');
  var wide = window.matchMedia('(min-width: 48.0625em)');
  function syncFiltersMore() {
    if (wide.matches) {
      filtersMore.open = true;
    }
  }
  syncFiltersMore();
  if (wide.addEventListener) {
    wide.addEventListener('change', syncFiltersMore);
  }

  function syncQuick() {
    var checked = form.querySelector('input[name="body"]:checked');
    var value = checked ? checked.value : 'all';
    Array.prototype.forEach.call(quick.querySelectorAll('[data-body]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-body') === value));
    });
  }

  quick.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-body]');
    var radio = btn && form.querySelector('input[name="body"][value="' + btn.getAttribute('data-body') + '"]');
    if (radio) {
      radio.checked = true;
      syncQuick();
      render();
    }
  });

  form.addEventListener('change', function () {
    syncQuick();
    render();
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });
  form.addEventListener('reset', function () {
    window.setTimeout(function () {
      syncQuick();
      render();
    }, 0);
  });

  /* ---------- Смена языка и запуск ---------- */

  document.addEventListener('ros:langchange', function () {
    if (!failures.length) {
      return;
    }
    buildFilterOptions();
    render();
  });

  // Старый адрес расследования failures.html#failure-<id> ведёт на страницу аварии.
  function applyHash() {
    var match = /^#failure-([a-z0-9-]+)$/.exec(window.location.hash);
    var target = match && failures.filter(function (item) { return item.id === match[1] && item.verified === true; })[0];
    if (target) {
      window.location.replace(window.ROS.url('failures.html#failure-' + target.id));
    }
  }

  // Номера как на «Роверах»: отдельно для Луны и Марса, по дате аварии.
  // Список идёт в том же порядке: сначала Луна, затем Марс.
  function numberFailures() {
    var BODY_ORDER = { moon: 0, mars: 1 };
    failures.sort(function (a, b) {
      var bodyDiff = (BODY_ORDER[a.body] || 0) - (BODY_ORDER[b.body] || 0);
      return bodyDiff || String(a.date || a.year || '').localeCompare(String(b.date || b.year || ''));
    });
    var counters = { moon: 0, mars: 0 };
    failures.forEach(function (item) {
      counters[item.body] = (counters[item.body] || 0) + 1;
      item.num = counters[item.body];
    });
  }

  function start(data) {
    failures = data && Array.isArray(data.failures) ? data.failures : [];
    numberFailures();
    form.hidden = false;
    quick.hidden = false;
    filtersMore.hidden = false;
    buildFilterOptions();
    // Карточки уже в HTML (собранный сайт): перерисовывать их нужно, только если есть раскрытые аварии.
    if (!list.children.length || PREVIEW || readSolved().length) {
      render();
    } else {
      showCount(failures.length);
    }
    applyHash();
  }

  fetch(DATA_URL)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(start)
    .catch(function (error) {
      console.error('[failures] Не удалось загрузить ' + DATA_URL + ':', error);
      errorMessage.hidden = false;
    });

  window.addEventListener('hashchange', applyHash);
})();
