/*
 * Rovers of Solar System — «Фото дня» на главной (NASA Astronomy Picture of the Day).
 *
 * Данные — официальная лента APOD на сайте NASA Science (RSS, без ключа). Прежний адрес
 * api.nasa.gov/planetary/apod с переездом APOD на science.nasa.gov в декабре 2026 отвечал ошибкой 503.
 * Ответ сохраняется в localStorage (ros-apod). Новое фото выходит около 05:05 UTC; пока его нет, лента
 * запрашивается не чаще раза в час. Если NASA не отвечает, показывается последнее сохранённое фото
 * с пометкой, а если его нет — короткая заглушка.
 * Повторная попытка после ошибки — не раньше чем через 10 минут (ros-apod-retry).
 *
 * Подпись — автор из ленты. Знак © не ставится у снимков космических агентств. Текст APOD только на английском:
 * на русской и казахской версии рядом стоит пометка «Оригинал на английском», перевод не делается.
 * Картинка берётся с сервера NASA, копия на сайте не хранится.
 */
(function () {
  'use strict';

  var box = document.getElementById('apod');
  if (!box) {
    return;
  }

  var FEED = 'https://science.nasa.gov/feed/apod-basic/';
  var SITE = 'https://science.nasa.gov/apod/';
  var STORE = 'ros-apod';
  var RETRY = 'ros-apod-retry';
  var RETRY_MS = 10 * 60 * 1000;
  var FRESH_MS = 60 * 60 * 1000;
  var RELEASE_MS = (5 * 60 + 10) * 60 * 1000;   // с запасом после 05:05 UTC
  var TIMEOUT_MS = 15000;
  var SHORT_SENTENCES = 3;
  var SHORT_CHARS = 340;

  var item = null;
  var problem = null;   // null | 'loading' | 'offline' | 'error'
  var full = false;

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) {
      n.className = cls;
    }
    if (text) {
      n.textContent = text;
    }
    return n;
  }

  function store(key, value) {
    try {
      if (value === undefined) {
        return JSON.parse(window.localStorage.getItem(key));
      }
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* хранилище недоступно — фото просто запросится заново */
    }
    return null;
  }

  // Дата фото, которое уже должно было выйти.
  function expectedDate() {
    return new Date(Date.now() - RELEASE_MS).toISOString().slice(0, 10);
  }

  function httpsUrl(value) {
    var url = String(value || '').trim().replace(/^\/\//, 'https://').replace(/^http:/, 'https:');
    return /^https:\/\/[^\s]+$/.test(url) ? url : '';
  }

  // Текст без разметки: ссылки и теги из ленты на страницу не попадают.
  function plain(markup) {
    return new DOMParser().parseFromString(markup, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
  }

  // Оригиналы бывают по 5–25 МБ, поэтому берётся уменьшенная копия с того же сервера NASA.
  function smaller(url) {
    return url.indexOf('https://assets.science.nasa.gov/content/dam/') === 0
      ? url.replace('/content/dam/', '/dynamicimage/assets/').split('?')[0] + '?w=900&h=900&fit=clip'
      : url;
  }

  // Самая новая запись ленты: только нужные поля.
  function parse(xml) {
    var feed = new DOMParser().parseFromString(xml, 'application/xml');
    var latest = null;
    Array.prototype.forEach.call(feed.getElementsByTagName('item'), function (entry) {
      function field(name) {
        var node = entry.getElementsByTagName(name)[0];
        return node ? node.textContent.trim() : '';
      }
      var time = Date.parse(field('pubDate'));
      var title = plain(field('title'));
      if (!time || !title || (latest && latest.time >= time)) {
        return;
      }
      latest = {
        time: time,
        date: new Date(time).toISOString().slice(0, 10),
        title: title,
        text: plain(field('apod:explanation').replace(/<br\s*\/?>/g, ' '))
          .replace(/^Explanation:\s*/, '').replace(/\s*Tomorrow's picture:.*$/, ''),
        type: /<(?:video|iframe)\b/i.test(field('content:encoded')) ? 'video' : 'image',
        image: smaller(httpsUrl(field('apod:hdurl'))),
        page: httpsUrl(field('link')) || SITE,
        author: plain(field('apod:copyright') || field('apod:credit'))
      };
    });
    return latest;
  }

  // Две-три первые фразы, не длиннее SHORT_CHARS (но хотя бы одна).
  function shorten(text) {
    var parts = text.match(/[^.!?]+[.!?]+["»”)]*(?:\s+|$)/g) || [text];
    var out = '';
    for (var i = 0; i < parts.length && i < SHORT_SENTENCES; i++) {
      if (out && (out + parts[i]).length > SHORT_CHARS) {
        break;
      }
      out += parts[i];
    }
    return out.trim();
  }

  function dateText(date) {
    var p = date.split('-').map(Number);
    var months = String(t('apod.months', '')).split(',');
    return months.length === 12
      ? t('apod.date', '{d} {month} {y} года').replace('{d}', p[2]).replace('{month}', months[p[1] - 1]).replace('{y}', p[0])
      : date;
  }

  function outLink(href, text, cls) {
    var a = el('a', cls || 'ext-link', text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(el('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
    return a;
  }

  function media() {
    if (!item.image) {
      return null;
    }
    var link = outLink(item.page, '', 'apod-media');
    var img = el('img');
    img.src = item.image;
    img.alt = item.title;
    img.lang = 'en';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      // Картинка не открылась (например, нет сети): текст и ссылка остаются.
      link.replaceWith(el('p', 'apod-empty', t('apod.noImage', 'Картинка сейчас не открывается.')));
    });
    link.insertBefore(img, link.firstChild);
    if (item.type === 'video') {
      link.appendChild(el('span', 'apod-play', '▶ ' + t('apod.video', 'Это видео — открыть')));
    }
    return link;
  }

  function credit() {
    if (!item.author) {
      return 'NASA / APOD';
    }
    return (/\b(?:NASA|ESA|ESO|JAXA|CC BY)\b/.test(item.author) ? '' : '© ') + item.author;
  }

  function note() {
    var text = {
      offline: t('apod.offline', 'Нет интернета: новое фото появится, когда устройство подключится к сети.'),
      error: t('apod.error', 'Сервер NASA сейчас не отвечает. Загляни позже.')
    }[problem];
    return text ? el('p', 'hint', (item ? t('apod.old', 'Показано последнее сохранённое фото.') + ' ' : '') + text) : null;
  }

  function draw() {
    box.innerHTML = '';
    box.appendChild(el('p', 'eyebrow', t('apod.title', 'Фото дня')));
    if (!item) {
      box.appendChild(el('h3', 'daily-name', t('apod.emptyTitle', 'Снимок космоса от NASA')));
      box.appendChild(problem === 'loading' ? el('p', 'hint', t('apod.loading', 'Загружаем фото…')) : note());
      box.appendChild(outLink(SITE, t('apod.site', 'Открыть сайт APOD')));
      return;
    }
    var picture = media();
    if (picture) {
      box.appendChild(picture);
    }
    var body = el('div', 'apod-body');
    var title = el('h3', 'daily-name', item.title);
    title.lang = 'en';
    body.appendChild(title);
    body.appendChild(el('p', 'apod-credit', dateText(item.date) + ' · ' + credit()));
    if (item.text) {
      if ((document.documentElement.lang || 'ru') !== 'en') {
        body.appendChild(el('p', 'hint', t('apod.english', 'Оригинал на английском')));
      }
      var short = shorten(item.text);
      var text = el('p', 'apod-text', full ? item.text : short);
      text.id = 'apod-text';
      text.lang = 'en';
      body.appendChild(text);
      if (short.length < item.text.length) {
        var more = el('button', 'btn btn-ghost btn-small', full ? t('apod.less', 'Свернуть') : t('apod.more', 'Читать полностью'));
        more.type = 'button';
        more.setAttribute('aria-expanded', String(full));
        more.setAttribute('aria-controls', 'apod-text');
        more.addEventListener('click', function () {
          full = !full;
          text.textContent = full ? item.text : short;
          more.textContent = full ? t('apod.less', 'Свернуть') : t('apod.more', 'Читать полностью');
          more.setAttribute('aria-expanded', String(full));
        });
        body.appendChild(more);
      }
    }
    var source = el('p', 'apod-source');
    source.appendChild(outLink(item.page, t('apod.original', 'Оригинал на сайте APOD')));
    body.appendChild(source);
    var warn = note();
    if (warn) {
      body.appendChild(warn);
    }
    box.appendChild(body);
  }

  function request() {
    var abort = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (abort) {
        abort.abort();
      }
    }, TIMEOUT_MS);
    return fetch(FEED, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: abort ? abort.signal : undefined
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.text();
    }).then(function (xml) {
      window.clearTimeout(timer);
      var fresh = parse(xml);
      if (!fresh) {
        throw new Error('неожиданный ответ');
      }
      return fresh;
    }, function (error) {
      window.clearTimeout(timer);
      throw error;
    });
  }

  function load() {
    var saved = store(STORE);
    item = saved && saved.item && saved.item.page ? saved.item : null;
    if (item && (item.date >= expectedDate() || (saved.at <= Date.now() && Date.now() - saved.at < FRESH_MS))) {
      problem = null;
      draw();
      return;
    }
    if (navigator.onLine === false) {
      problem = 'offline';
      draw();
      return;
    }
    var retry = store(RETRY);
    if (retry && Date.now() - retry.at < RETRY_MS && Date.now() >= retry.at) {
      problem = 'error';
      draw();
      return;
    }
    problem = item ? null : 'loading';
    draw();
    // Запрос к NASA — только когда до фото долистали.
    window.ROS.whenNear(box, ask, true);
  }

  function ask() {
    request().then(function (fresh) {
      item = fresh;
      problem = null;
      store(STORE, { at: Date.now(), item: fresh });
      draw();
    }, function () {
      problem = navigator.onLine === false ? 'offline' : 'error';
      if (problem !== 'offline') {
        store(RETRY, { at: Date.now() });
      }
      draw();
    });
  }

  box.hidden = false;
  load();
  document.addEventListener('ros:langchange', draw);
  window.addEventListener('online', load);
})();
