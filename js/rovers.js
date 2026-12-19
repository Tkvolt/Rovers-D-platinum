/*
 * Rovers of Solar System — страница rovers.html (без 3D-части; её рисует js/globe.js).
 * 1. Выбор небесного тела (кнопки сцены) и синхронизация со списком аппаратов.
 * 2. Поиск и фильтр по типу аппарата.
 * 3. «Подробнее» ведёт на страницу аппарата rovers/<id> (tools/build-pages.py, js/vehicle-page.js).
 *    Старый адрес rovers.html#vehicle-<id> переводит туда же.
 * 4. Сравнение двух аппаратов.
 * Без JavaScript показываются обе части каталога целиком.
 */
(function () {
  'use strict';

  var SPEC_ORDER = ['mass', 'power', 'mobility', 'size', 'engines', 'speed', 'distance', 'flights', 'control'];
  var MAX_COMPARE = 2;
  var BODIES = ['overview', 'earth', 'moon', 'mars'];

  var scene = document.getElementById('globe-scene');
  var stage = document.getElementById('globe-stage');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.body-panel'));
  var bodyButtons = Array.prototype.slice.call(document.querySelectorAll('.globe-body-btn'));
  var form = document.getElementById('vehicle-filters');
  var searchInput = document.getElementById('vehicle-search');
  var typeSelect = document.getElementById('vehicle-type');
  var countOutput = document.getElementById('vehicle-count');
  var emptyMessage = document.getElementById('vehicle-empty');
  var comparePanel = document.getElementById('compare');
  var compareStatus = document.getElementById('compare-status');
  var compareTable = document.getElementById('compare-table');
  var compareClear = document.getElementById('compare-clear');

  if (!scene || !panels.length || !form) {
    return;
  }

  var currentBody = 'overview';
  var limitWarning = false;

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function currentLang() {
    return document.documentElement.lang || 'ru';
  }

  function itemsOf(body) {
    var panel = document.getElementById('body-' + body);
    return panel ? Array.prototype.slice.call(panel.querySelectorAll('.vehicle-item')) : [];
  }

  function itemById(id) {
    return document.querySelector('.vehicle-item[data-id="' + id + '"]');
  }

  /* ---------- Выбор небесного тела ---------- */

  function selectBody(body, options) {
    options = options || {};
    if (BODIES.indexOf(body) === -1) {
      return;
    }
    currentBody = body;
    var hasList = body === 'moon' || body === 'mars';

    // catalogOnly: меняется только каталог, 3D-сцена остаётся в общем виде (старт на телефоне).
    bodyButtons.forEach(function (button) {
      if (options.catalogOnly && !button.classList.contains('catalog-switch-btn')) {
        return;
      }
      button.setAttribute('aria-pressed', String(button.getAttribute('data-body') === body));
    });
    if (!options.catalogOnly) {
      stage.setAttribute('data-focus', body);
      document.querySelectorAll('.globe-legend-body, .globe-legend-note').forEach(function (block) {
        block.hidden = block.getAttribute('data-body') !== body;
      });
    }

    // Без выбранного тела показываем оба списка, как при отключённом JavaScript.
    panels.forEach(function (panel) {
      panel.hidden = hasList ? panel.getAttribute('data-body') !== body : false;
    });
    form.hidden = !hasList;
    countOutput.hidden = !hasList;
    if (!hasList) {
      emptyMessage.hidden = true;
      allItems().forEach(function (item) { item.hidden = false; });
    }
    applyFilters();

    if (!options.fromGlobe && !options.catalogOnly) {
      document.dispatchEvent(new CustomEvent('ros:body-select', { detail: { body: body } }));
    }
  }

  bodyButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      selectBody(button.getAttribute('data-body'));
    });
  });

  function allItems() {
    return Array.prototype.slice.call(document.querySelectorAll('.vehicle-item'));
  }

  /* ---------- Поиск и фильтры ---------- */

  function applyFilters() {
    if (currentBody !== 'moon' && currentBody !== 'mars') {
      return;
    }
    var query = searchInput.value.trim().toLowerCase();
    var type = typeSelect.value;
    var items = itemsOf(currentBody);
    var shown = 0;

    items.forEach(function (item) {
      var visible = (type === 'all' || item.getAttribute('data-type') === type) &&
        (!query || item.getAttribute('data-names').indexOf(query) !== -1);
      item.hidden = !visible;
      if (visible) {
        shown += 1;
      }
    });

    var panel = document.getElementById('body-' + currentBody);
    panel.querySelectorAll('.map-site').forEach(function (site) {
      var nums = site.getAttribute('data-site').split('-');
      var anyVisible = nums.some(function (num) {
        var item = items[parseInt(num, 10) - 1];
        return item && !item.hidden;
      });
      site.classList.toggle('is-dim', !anyVisible);
    });

    emptyMessage.hidden = shown !== 0;
    countOutput.textContent = t('roversPage.results.count', 'Показано аппаратов: {shown} из {total}')
      .replace('{shown}', String(shown))
      .replace('{total}', String(items.length));
    document.dispatchEvent(new CustomEvent('ros:filter-change', {
      detail: { visible: items.filter(function (item) { return !item.hidden; }).map(function (item) { return item.getAttribute('data-id'); }) }
    }));
  }

  form.addEventListener('input', applyFilters);
  form.addEventListener('change', applyFilters);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });
  form.addEventListener('reset', function () {
    window.setTimeout(applyFilters, 0);
  });

  /* ---------- Подсветка и переход к карточке ---------- */

  function highlight(id) {
    document.querySelectorAll('.vehicle-card.is-highlighted').forEach(function (card) {
      card.classList.remove('is-highlighted');
    });
    document.querySelectorAll('.legend-btn[aria-current]').forEach(function (button) {
      button.removeAttribute('aria-current');
    });
    if (!id) {
      return;
    }
    var card = document.getElementById('vehicle-' + id);
    if (card) {
      card.classList.add('is-highlighted');
    }
    var legendButton = document.querySelector('.legend-btn[data-id="' + id + '"]');
    if (legendButton) {
      legendButton.setAttribute('aria-current', 'true');
    }
  }

  function showInList(id) {
    var item = itemById(id);
    if (!item) {
      return;
    }
    var body = item.getAttribute('data-body');
    if (currentBody !== body) {
      selectBody(body);
    }
    // Если аппарат скрыт фильтрами, сбрасываем их, чтобы карточку было видно.
    if (item.hidden) {
      form.reset();
      searchInput.value = '';
      typeSelect.value = 'all';
      applyFilters();
    }
    highlight(id);
    var heading = document.getElementById('vehicle-title-' + id);
    heading.scrollIntoView({ block: 'center' });
    heading.focus({ preventScroll: true });
  }

  // «Сравнить» работает только со скриптом; подробности карточек — на страницах аппаратов.
  document.querySelectorAll('.compare-toggle').forEach(function (label) {
    label.hidden = false;
  });
  document.querySelectorAll('.vehicle-details').forEach(function (details) {
    details.hidden = true;
  });

  /* ---------- Легенда сцены ---------- */

  document.addEventListener('click', function (event) {
    var button = event.target.closest('.legend-btn');
    if (!button) {
      return;
    }
    var id = button.getAttribute('data-id');
    var globe = window.ROS_GLOBE;
    Promise.resolve(globe && globe.start && globe.start()).then(function () {
      if (window.ROS_GLOBE && window.ROS_GLOBE.ready) {
        window.ROS_GLOBE.focusVehicle(id);
      } else {
        showInList(id);
      }
    });
  });

  /* ---------- Сравнение ---------- */

  function checkedBoxes() {
    return Array.prototype.slice.call(document.querySelectorAll('.compare-check:checked'));
  }

  function cardData(id) {
    var card = document.getElementById('vehicle-' + id);
    var panel = card.closest('.body-panel');
    var specs = {};
    card.querySelectorAll('.spec-list [data-spec]').forEach(function (row) {
      specs[row.getAttribute('data-spec')] = {
        label: row.querySelector('dt').textContent,
        value: row.querySelector('dd').textContent
      };
    });
    return {
      name: card.querySelector('.vehicle-name').textContent,
      body: panel.querySelector('.body-title').textContent,
      type: card.querySelector('.badge-type').textContent,
      mission: card.querySelector('.vehicle-mission-name').textContent,
      specs: specs
    };
  }

  function cell(tag, text, attrs) {
    var element = document.createElement(tag);
    element.textContent = text;
    if (attrs) {
      Object.keys(attrs).forEach(function (name) {
        element.setAttribute(name, attrs[name]);
      });
    }
    return element;
  }

  function renderCompare() {
    var boxes = checkedBoxes();
    var count = boxes.length;
    var status = t('roversPage.compare.selected', 'Выбрано для сравнения: {n} из 2').replace('{n}', String(count));
    if (limitWarning) {
      status += ' ' + t('roversPage.compare.limit', '');
    }
    compareStatus.textContent = status;
    compareClear.hidden = count === 0;
    compareTable.innerHTML = '';

    document.querySelectorAll('.compare-check').forEach(function (box) {
      box.closest('.vehicle-card').classList.toggle('is-compared', box.checked);
    });

    if (count < MAX_COMPARE) {
      return;
    }

    var a = cardData(boxes[0].value);
    var b = cardData(boxes[1].value);
    var noData = t('roversPage.compare.noData', 'Не указано в использованных записях NSSDCA');

    var table = document.createElement('table');
    table.className = 'compare-table';
    table.appendChild(cell('caption', t('roversPage.compare.caption', '')));

    var head = document.createElement('thead');
    var headRow = document.createElement('tr');
    headRow.appendChild(cell('th', t('roversPage.compare.param', ''), { scope: 'col' }));
    headRow.appendChild(cell('th', a.name, { scope: 'col', lang: 'en' }));
    headRow.appendChild(cell('th', b.name, { scope: 'col', lang: 'en' }));
    head.appendChild(headRow);
    table.appendChild(head);

    var tbody = document.createElement('tbody');
    function addRow(label, first, second, lang) {
      var row = document.createElement('tr');
      row.appendChild(cell('th', label, { scope: 'row' }));
      var c1 = cell('td', first.text, lang ? { lang: lang } : null);
      var c2 = cell('td', second.text, lang ? { lang: lang } : null);
      if (first.missing) { c1.className = 'is-missing'; }
      if (second.missing) { c2.className = 'is-missing'; }
      row.appendChild(c1);
      row.appendChild(c2);
      tbody.appendChild(row);
    }

    addRow(t('roversPage.compare.body', ''), { text: a.body }, { text: b.body });
    addRow(t('roversPage.compare.type', ''), { text: a.type }, { text: b.type });
    addRow(t('roversPage.compare.mission', ''), { text: a.mission }, { text: b.mission }, 'en');

    SPEC_ORDER.forEach(function (key) {
      var first = a.specs[key];
      var second = b.specs[key];
      if (!first && !second) {
        return;
      }
      addRow((first || second).label,
        first ? { text: first.value } : { text: noData, missing: true },
        second ? { text: second.value } : { text: noData, missing: true });
    });

    table.appendChild(tbody);
    compareTable.appendChild(table);
  }

  document.addEventListener('change', function (event) {
    var box = event.target.closest && event.target.closest('.compare-check');
    if (!box) {
      return;
    }
    limitWarning = false;
    if (box.checked && checkedBoxes().length > MAX_COMPARE) {
      box.checked = false;
      limitWarning = true;
    }
    renderCompare();
  });

  compareClear.addEventListener('click', function () {
    document.querySelectorAll('.compare-check').forEach(function (box) {
      box.checked = false;
    });
    limitWarning = false;
    renderCompare();
  });

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  /* ---------- Смена языка ---------- */

  // Тексты с data-i18n переводит main.js; здесь обновляются счётчик и сравнение.
  document.addEventListener('ros:langchange', function () {
    applyFilters();
    renderCompare();
  });

  /* ---------- Публичный интерфейс для 3D-сцены ---------- */

  window.ROS_ROVERS = {
    selectBody: selectBody,
    showInList: showInList,
    highlight: highlight,
    currentBody: function () { return currentBody; }
  };

  /* ---------- Запуск ---------- */

  scene.hidden = false;
  comparePanel.hidden = false;
  compareTable.setAttribute('tabindex', '0');
  compareTable.setAttribute('role', 'region');
  compareTable.setAttribute('aria-labelledby', 'compare-title');
  renderCompare();

  // Адреса: rovers.html#moon / #mars выбирают тело, старый rovers.html#vehicle-<id> ведёт на страницу аппарата.
  function applyHash() {
    var value = window.location.hash.replace('#', '');
    if (BODIES.indexOf(value) !== -1) {
      selectBody(value);
      return true;
    }
    var match = /^vehicle-([\w-]+)$/.exec(value);
    // id в адресе — карточки (#vehicle-eagle) или записи data/vehicles.json (#vehicle-apollo-11).
    var item = match && itemById(match[1]);
    var open = item ? item.querySelector('.vehicle-open')
      : match && document.querySelector('.vehicle-open[href$="/' + match[1] + '"]');
    if (open) {
      window.location.replace(open.href);
      return true;
    }
    return false;
  }
  // На телефоне (до 768 px) каталог открывается на Луне, Марс — по переключателю: так список
  // вдвое короче; 3D-сцена при этом остаётся в общем виде.
  var NARROW = window.matchMedia && window.matchMedia('(max-width: 48em)').matches;
  if (!applyHash()) {
    selectBody('overview');
    if (NARROW) {
      selectBody('moon', { catalogOnly: true });
    }
  }
  window.addEventListener('hashchange', applyHash);

  // Навигация по разделам: если раздел скрыт (например, 3D-сцена не запустилась),
  // ссылка ведёт к соседнему разделу из data-fallback.
  document.querySelectorAll('.page-anchors a[data-fallback]').forEach(function (anchor) {
    anchor.addEventListener('click', function (event) {
      var target = document.getElementById(anchor.hash.slice(1));
      if (target && target.getClientRects().length) {
        return;
      }
      event.preventDefault();
      var fallback = document.getElementById(anchor.getAttribute('data-fallback'));
      if (fallback) {
        fallback.scrollIntoView();
      }
    });
  });

  /* ---------- Карточки аппаратов из data/vehicles.json ---------- */

  // Из 24 аппаратов data/vehicles.json полные карточки в HTML есть у 12 (поле site_card).
  // Для остальных карточка строится из записи в том же виде: изображение (поле image),
  // номер, тип, миссия, короткое описание и масса; остальное — на странице аппарата.
  // В собранном сайте эти карточки уже есть в HTML (tools/build-pages.py).
  // Запись с verified: false получает пометку «Не проверено» и видна только
  // в режиме предпросмотра (?preview=1).
  var PREVIEW = !!(window.ROS && window.ROS.preview);
  var dataVehicles = [];
  var TYPE_FILTER = { rover: 'rover', lander: 'lander', helicopter: 'helicopter', crewed: 'crewedLander', sample_return: 'lander' };

  function yearOf(date) {
    var match = /^(\d{4})/.exec(date || '');
    return match ? match[1] : '';
  }

  // Номера продолжают нумерацию карточек из HTML (data-num) отдельно для Луны и Марса,
  // по дате посадки: так номер на карточке совпадает с номером отметки на 3D-сцене.
  function numberDataVehicles() {
    ['moon', 'mars'].forEach(function (body) {
      var last = 0;
      document.querySelectorAll('#body-' + body + ' .vehicle-item:not(.is-data)').forEach(function (item) {
        last = Math.max(last, parseInt(item.getAttribute('data-num'), 10) || 0);
      });
      dataVehicles
        .filter(function (v) { return v.body === body; })
        .sort(function (a, b) { return String(a.landing_date || '').localeCompare(String(b.landing_date || '')); })
        .forEach(function (v) { last += 1; v.num = last; });
    });
  }

  // Пункты легенды сцены для карточек из данных (после пунктов из HTML).
  function renderLegend() {
    document.querySelectorAll('.legend-btn[data-data]').forEach(function (btn) { btn.parentNode.remove(); });
    dataVehicles.slice().sort(function (a, b) { return a.num - b.num; }).forEach(function (v) {
      var list = document.querySelector('.globe-legend-body[data-body="' + v.body + '"] .legend-list');
      if (!list) {
        return;
      }
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'legend-btn';
      btn.setAttribute('data-id', v.id);
      btn.setAttribute('data-data', 'true');
      if (typeof v.lat !== 'number') {
        btn.setAttribute('data-nocoords', 'true');
      }
      var num = document.createElement('span');
      num.className = 'map-num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = String(v.num);
      btn.appendChild(num);
      btn.appendChild(document.createTextNode(' '));
      var name = document.createElement('span');
      name.textContent = localName(v.name);
      btn.appendChild(name);
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function localName(value) {
    if (!value) {
      return '';
    }
    return value[currentLang()] || value.ru || '';
  }

  function formatNumber(value) {
    return Number(value).toLocaleString(currentLang(), { maximumFractionDigits: 3 });
  }

  // Строка массы: «99,8 кг при посадке», «около 1050 кг» или «756 кг».
  function massText(vehicle) {
    if (typeof vehicle.mass_kg !== 'number') {
      return '';
    }
    var key = { landing: 'massLanding', approximate: 'massApprox' }[vehicle.mass_kind] || 'kg';
    return t('roversPage.dataCard.' + key, '{n} кг').replace('{n}', formatNumber(vehicle.mass_kg));
  }

  // Характеристики с data-spec — их же читает таблица сравнения (cardData).
  function specRows(vehicle) {
    return [
      { key: 'mass', value: massText(vehicle) },
      { key: 'power', value: vehicle.power ? t('constructorPage.powerKind.' + vehicle.power, vehicle.power) : '' },
      { key: 'distance', value: typeof vehicle.distance_km === 'number'
        ? t('roversPage.dataCard.km', '{n} км').replace('{n}', formatNumber(vehicle.distance_km)) : '' }
    ].map(function (row) {
      row.label = t('roversPage.spec.' + row.key, row.key);
      return row;
    });
  }

  function definitionList(className, rows) {
    var list = element('dl', className);
    rows.forEach(function (row) {
      if (!row.value) {
        return;
      }
      var div = document.createElement('div');
      if (row.key) {
        div.setAttribute('data-spec', row.key);
      }
      div.appendChild(element('dt', '', row.label));
      div.appendChild(element('dd', '', row.value));
      list.appendChild(div);
    });
    return list;
  }

  // Изображение с подписью: вид (фотография, музейный экспонат, иллюстрация), что показано и источник.
  function dataFigure(vehicle, className) {
    var image = vehicle.image;
    var figure = element('figure', 'vehicle-figure ' + className);
    var img = document.createElement('img');
    img.src = image.src;
    img.width = image.width;
    img.height = image.height;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = localName(image.alt);
    figure.appendChild(img);
    var holder = image.credit && typeof image.credit === 'object' ? image.credit.author : '';
    figure.appendChild(window.ROS_PHOTO.caption(t('roversPage.image.' + image.kind, image.kind), holder,
      localName(image.caption), imageCredit(image.credit)));
    return figure;
  }

  function externalLink(text, url) {
    var a = element('a', 'ext-link');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(document.createTextNode(text));
    a.appendChild(element('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
    return a;
  }

  // Подпись источника: автор, первоисточник, лицензия и страница файла (поле image.credit).
  function imageCredit(credit) {
    var span = element('span', 'image-credit', t('roversPage.image.credit', 'Источник:') + ' ');
    if (!credit || typeof credit !== 'object') {
      span.appendChild(document.createTextNode(t('roversPage.image.creditTeam', 'файл предоставлен командой проекта; авторство уточняется')));
      return span;
    }
    span.appendChild(document.createTextNode(credit.author + ', '));
    span.appendChild(externalLink(credit.source.title, credit.source.url));
    span.appendChild(document.createTextNode('. ' + t('roversPage.image.license', 'Лицензия:') + ' '));
    var license = typeof credit.license === 'string' ? credit.license : localName(credit.license);
    span.appendChild(credit.license_url ? externalLink(license, credit.license_url) : document.createTextNode(license));
    if (credit.file_page && credit.file_page !== credit.source.url) {
      span.appendChild(document.createTextNode('; '));
      span.appendChild(externalLink(t('roversPage.image.filePage', 'файл на Wikimedia Commons'), credit.file_page));
    }
    span.appendChild(document.createTextNode('.'));
    if (credit.note) {
      span.appendChild(document.createTextNode(' ' + localName(credit.note)));
    }
    return span;
  }

  function photoFigure(photo, className) {
    return window.ROS_PHOTO.figure(photo, 'vehicle-figure ' + className + ' is-photo');
  }

  function hasPhotos(vehicle) {
    return Boolean(window.ROS_PHOTO && vehicle.photos && vehicle.photos.length);
  }

  // Карточка в том же виде, что и карточки из HTML: изображение, номер и тип,
  // название, миссия и год, короткое описание, масса, «Подробнее» и «Сравнить».
  function dataCard(vehicle) {
    var name = localName(vehicle.name);
    var li = element('li', 'vehicle-item is-data');
    li.setAttribute('data-body', vehicle.body);
    li.setAttribute('data-type', TYPE_FILTER[vehicle.type] || vehicle.type);
    li.setAttribute('data-id', vehicle.id);
    li.setAttribute('data-names', [vehicle.name.ru, vehicle.name.kk, vehicle.name.en, vehicle.mission && vehicle.mission.ru, vehicle.mission && vehicle.mission.en]
      .filter(Boolean).join(' ').toLowerCase());
    li.setAttribute('data-num', String(vehicle.num));
    var year = yearOf(vehicle.landing_date);
    if (year) {
      li.setAttribute('data-year', year);
    }
    if (typeof vehicle.lat === 'number' && typeof vehicle.lon === 'number') {
      li.setAttribute('data-lat', String(vehicle.lat));
      li.setAttribute('data-lon', String(vehicle.lon));
    }

    var article = element('article', 'vehicle-card');
    article.id = 'vehicle-' + vehicle.id;
    article.setAttribute('aria-labelledby', 'vehicle-title-' + vehicle.id);
    if (hasPhotos(vehicle)) {
      article.appendChild(photoFigure(window.ROS_PHOTO.main(vehicle), 'vehicle-thumb'));
    } else if (vehicle.image) {
      article.appendChild(dataFigure(vehicle, 'vehicle-thumb'));
    }
    var body = element('div', 'vehicle-body');

    var badges = element('p', 'vehicle-badges');
    var num = element('span', 'map-num', String(vehicle.num));
    num.setAttribute('aria-hidden', 'true');
    badges.appendChild(num);
    var typeKey = TYPE_FILTER[vehicle.type] || vehicle.type;
    badges.appendChild(element('span', 'badge badge-type', t('missionsPage.type.' + typeKey, typeKey)));
    if (vehicle.verified === false) {
      badges.appendChild(element('span', 'badge badge-unverified', t('preview.unverified', 'Не проверено')));
    }
    body.appendChild(badges);

    var title = element('h3', 'vehicle-name', name);
    title.id = 'vehicle-title-' + vehicle.id;
    title.tabIndex = -1;
    body.appendChild(title);
    if (localName(vehicle.hook)) {
      body.appendChild(element('p', 'card-hook', localName(vehicle.hook)));
    }

    var mission = element('p', 'vehicle-mission', t('roversPage.card.mission', 'Миссия:') + ' ');
    mission.appendChild(element('span', 'vehicle-mission-name', localName(vehicle.mission)));
    if (year) {
      mission.appendChild(document.createTextNode(' · '));
      mission.appendChild(element('span', 'vehicle-year', year));
    }
    body.appendChild(mission);

    // Короткое описание (vehicle-short) показывает и панель отметки на 3D-сцене.
    var shortText = localName(vehicle.summary) || localName(vehicle.mission_summary);
    if (shortText) {
      body.appendChild(element('p', 'vehicle-short', shortText));
    }
    var mass = massText(vehicle);
    if (mass) {
      body.appendChild(element('p', 'vehicle-mass', t('roversPage.spec.mass', 'Масса') + ': ' + mass));
    }

    var actions = element('div', 'vehicle-actions');
    if (vehicle.verified !== false) {
      var open = element('a', 'btn btn-primary btn-small vehicle-open');
      open.href = window.ROS.url('rovers.html#vehicle-' + vehicle.id);
      open.appendChild(element('span', '', t('roversPage.card.more', 'Подробнее')));
      open.appendChild(element('span', 'visually-hidden', ': ' + name));
      actions.appendChild(open);
    }
    var compare = element('label', 'compare-toggle');
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'compare-check';
    box.value = vehicle.id;
    compare.appendChild(box);
    compare.appendChild(document.createTextNode(' '));
    compare.appendChild(element('span', '', t('roversPage.card.compare', 'Сравнить')));
    compare.appendChild(element('span', 'visually-hidden', ': ' + name));
    actions.appendChild(compare);
    body.appendChild(actions);

    // Характеристики для таблицы сравнения (cardData).
    var specs = element('div', 'vehicle-data');
    specs.hidden = true;
    specs.appendChild(definitionList('spec-list', specRows(vehicle)));
    body.appendChild(specs);

    article.appendChild(body);
    li.appendChild(article);
    return li;
  }

  function renderDataCards(keep) {
    // Отметки «Сравнить» сохраняются, когда карточки перестраиваются при смене языка.
    var checked = checkedBoxes().map(function (box) { return box.value; });
    if (!keep) {
      document.querySelectorAll('.vehicle-item.is-data').forEach(function (item) { item.remove(); });
    }
    (keep ? [] : dataVehicles.slice()).sort(function (a, b) { return a.num - b.num; }).forEach(function (vehicle) {
      var list = document.querySelector('#body-' + vehicle.body + ' .vehicle-list');
      if (list) {
        list.appendChild(dataCard(vehicle));
      }
    });
    checked.forEach(function (id) {
      var box = document.querySelector('.compare-check[value="' + id + '"]');
      if (box) {
        box.checked = true;
      }
    });
    renderLegend();
    applyFilters();
    renderCompare();
    // Сцена 3D добавляет отметки этих аппаратов (js/globe.js).
    document.dispatchEvent(new CustomEvent('ros:vehicles-ready'));
  }

  // Карточки из HTML получают из data/vehicles.json «крючок» (поле hook) под названием
  // и фото NASA с проверенной лицензией (поле photos): они заменяют превью.
  var photoVehicles = [];
  function applyCardPhotos() {
    photoVehicles.forEach(function (vehicle) {
      var card = document.getElementById(vehicle.site_card);
      if (!card) {
        return;
      }
      card.querySelectorAll('.card-hook').forEach(function (node) { node.remove(); });
      var name = card.querySelector('.vehicle-name');
      if (name && localName(vehicle.hook)) {
        name.insertAdjacentElement('afterend', element('p', 'card-hook', localName(vehicle.hook)));
      }
      if (!hasPhotos(vehicle)) {
        return;
      }
      card.querySelectorAll('.is-photo').forEach(function (node) { node.remove(); });
      var thumb = card.querySelector('.vehicle-thumb');
      if (thumb) {
        thumb.hidden = true;
        thumb.parentNode.insertBefore(photoFigure(window.ROS_PHOTO.main(vehicle), 'vehicle-thumb'), thumb);
      }
    });
  }

  document.addEventListener('ros:langchange', function () {
    applyCardPhotos();
    if (!dataVehicles.length) {
      return;
    }
    renderDataCards();
  });

  fetch('data/vehicles.json')
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      photoVehicles = (data.vehicles || []).filter(function (v) {
        return v.site_card;
      });
      // В собранном сайте фото и карточки из данных уже стоят в HTML.
      var ready = !PREVIEW && !!document.querySelector('.vehicle-item.is-data');
      if (!ready) {
        applyCardPhotos();
      }
      dataVehicles = (data.vehicles || []).filter(function (v) {
        return !v.site_card && (v.body === 'moon' || v.body === 'mars') && (v.verified !== false || PREVIEW);
      });
      numberDataVehicles();
      renderDataCards(ready);
      // Адрес rovers.html#vehicle-<id> мог указывать на карточку, которой до загрузки не было.
      if (/^#vehicle-/.test(window.location.hash)) {
        applyHash();
      }
    })
    .catch(function (error) {
      // Без JSON (например, при открытии файла с диска) остаются 12 карточек из HTML.
      console.warn('[rovers] Карточки остальных аппаратов не загружены:', error.message);
    });

  // Если 3D-модуль не загрузился (нет поддержки модулей, WebGL или файл открыт с диска),
  // показываем сообщение; выбор тела и список работают без него.
  window.addEventListener('load', function () {
    window.setTimeout(function () {
      if (!window.ROS_GLOBE) {
        stage.classList.add('is-fallback');
        var status = document.getElementById('globe-status');
        status.setAttribute('data-i18n', 'roversPage.scene.fallback');
        status.textContent = t('roversPage.scene.fallback', status.textContent);
      }
    }, 3000);
  });
})();
