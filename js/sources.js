/*
 * Rovers of Solar System — страница «Источники» (sources.html): списки, собранные из данных.
 *
 *  - «Основные источники» — материалы, на которые опирается больше всего записей
 *    data/vehicles.json и data/failures.json (по адресу ссылки, не меньше MIN_USES записей);
 *  - «Аварии» — источники каждой из 24 аварий;
 *  - «Аппараты» — источники каждого из 24 аппаратов.
 * Номера записей те же, что на «Авариях» и «Роверах»: отдельно для Луны и Марса по дате
 * (у аппаратов сначала карточки из rovers.html — поле site_card, затем остальные).
 *
 * Названия записей переводятся вместе с языком сайта; названия материалов даются
 * как в оригинале. Без JavaScript на странице остаётся пояснение со ссылками на
 * «Аварии» и «Роверы», где источники показаны в карточках.
 */
(function () {
  'use strict';

  var MIN_USES = 3;
  var lists = document.querySelectorAll('[data-source-list]');
  if (!lists.length) {
    return;
  }

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function local(value) {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return value[document.documentElement.lang] || value.ru || '';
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

  function sourceLink(s) {
    var a = element('a', 'ext-link');
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(element('span', '', s.title || s.url));
    a.appendChild(element('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
    return a;
  }

  var records = { failures: [], vehicles: [], top: [] };

  var BODY_ORDER = { moon: 0, mars: 1 };

  // Номера по телу и дате; groups — порядок групп внутри тела (карточки HTML раньше).
  function numberRecords(items, dateOf, groupOf) {
    items.sort(function (a, b) {
      return (BODY_ORDER[a.body] - BODY_ORDER[b.body]) ||
        (groupOf(a) - groupOf(b)) ||
        String(dateOf(a)).localeCompare(String(dateOf(b)));
    });
    var counters = { moon: 0, mars: 0 };
    items.forEach(function (item) {
      counters[item.body] += 1;
      item.num = counters[item.body];
    });
    return items;
  }

  function recordLabel(item) {
    return t('roversPage.body.' + item.body, item.body) + ' · ' + item.num + ' · ' + local(item.name);
  }

  function renderRecords(container, items) {
    items.forEach(function (item) {
      var sources = (item.sources || []).filter(function (s) { return s && s.url; });
      var details = element('details', 'source-record');
      details.appendChild(element('summary', '', recordLabel(item) + ' · ' +
        t('sourcesPage.recordCount', 'источников: {n}').replace('{n}', String(sources.length))));
      var ul = element('ul', 'source-links');
      sources.forEach(function (s) {
        var li = element('li');
        li.appendChild(sourceLink(s));
        ul.appendChild(li);
      });
      details.appendChild(ul);
      container.appendChild(details);
    });
  }

  function renderTop(container) {
    var ul = element('ul', 'source-links');
    records.top.forEach(function (entry) {
      var li = element('li');
      li.appendChild(sourceLink(entry.source));
      li.appendChild(element('span', 'source-uses', ' — ' +
        t('sourcesPage.usedIn', 'записей: {n}').replace('{n}', String(entry.count))));
      ul.appendChild(li);
    });
    container.appendChild(ul);
  }

  function renderAll() {
    Array.prototype.forEach.call(lists, function (container) {
      container.innerHTML = '';
      var kind = container.getAttribute('data-source-list');
      if (kind === 'top') {
        renderTop(container);
      } else {
        renderRecords(container, records[kind] || []);
      }
    });
  }

  // Самые используемые материалы: группировка по адресу ссылки.
  function topSources(all) {
    var byUrl = {};
    all.forEach(function (item) {
      var seen = {};
      (item.sources || []).forEach(function (s) {
        if (!s || !s.url || seen[s.url]) {
          return;
        }
        seen[s.url] = true;
        if (!byUrl[s.url]) {
          // Одна ссылка на книгу или таблицу в разных записях подписана разделом
          // («запись «Luna 15»»); в общем списке раздел не указывается.
          var title = String(s.title || s.url).replace(/,\s*запись\s*«[^»]*»(\s*\([^)]*\))?\s*$/, '');
          byUrl[s.url] = { source: { url: s.url, title: title }, count: 0 };
        }
        byUrl[s.url].count += 1;
      });
    });
    return Object.keys(byUrl).map(function (url) { return byUrl[url]; })
      .filter(function (entry) { return entry.count >= MIN_USES; })
      .sort(function (a, b) { return b.count - a.count || String(a.source.title).localeCompare(String(b.source.title)); });
  }

  function load(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': HTTP ' + response.status);
      }
      return response.json();
    });
  }

  Promise.all([load('data/failures.json'), load('data/vehicles.json')])
    .then(function (results) {
      var failures = (results[0].failures || []).filter(function (f) { return f.verified === true; });
      var vehicles = (results[1].vehicles || []).filter(function (v) {
        return v.verified !== false && (v.body === 'moon' || v.body === 'mars');
      });
      records.failures = numberRecords(failures, function (f) { return f.date || f.year || ''; }, function () { return 0; });
      records.vehicles = numberRecords(vehicles, function (v) { return v.landing_date || ''; }, function (v) { return v.site_card ? 0 : 1; });
      records.top = topSources(failures.concat(vehicles));
      renderAll();
      document.addEventListener('ros:langchange', renderAll);
    })
    .catch(function (error) {
      console.error('[sources] Не удалось загрузить данные:', error);
      Array.prototype.forEach.call(document.querySelectorAll('.source-data-error'), function (node) { node.hidden = false; });
    });
})();
