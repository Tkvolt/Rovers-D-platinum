/*
 * Rovers of Solar System — «Фото дня» на главной (NASA Astronomy Picture of the Day).
 *
 * Данные — https://api.nasa.gov/planetary/apod, ключ nasaApiKey в js/config.js (он публичный).
 * Без ключа используется DEMO_KEY: у него маленький общий лимит запросов.
 * Ответ сохраняется в localStorage (ros-apod) и за день запрашивается один раз. Если API не ответил,
 * показывается последнее сохранённое фото с пометкой, а если его нет — короткая заглушка.
 * Повторная попытка после ошибки — не раньше чем через 10 минут (ros-apod-retry).
 *
 * Подпись: поле copyright есть — «© Имя», нет — «NASA / APOD». Текст APOD только на английском:
 * на русской и казахской версии рядом стоит пометка «Оригинал на английском», перевод не делается.
 * Картинка берётся с сервера NASA, копия на сайте не хранится.
 */
(function () {
  'use strict';

  var box = document.getElementById('apod');
  if (!box) {
    return;
  }

  var API = 'https://api.nasa.gov/planetary/apod';
  var STORE = 'ros-apod';
  var RETRY = 'ros-apod-retry';
  var RETRY_MS = 10 * 60 * 1000;
  var TIMEOUT_MS = 15000;
  var SHORT_SENTENCES = 3;
  var SHORT_CHARS = 340;

  var item = null;
  var problem = null;   // null | 'loading' | 'offline' | 'limit' | 'error'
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

  function today() {
    var d = new Date();
    return [d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-');
  }

  function httpsUrl(value) {
    var url = String(value || '').trim().replace(/^\/\//, 'https://').replace(/^http:/, 'https:');
    return /^https:\/\/[^\s]+$/.test(url) ? url : '';
  }

  // Оставляем только нужные поля и только ожидаемые типы.
  function clean(data) {
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !data.title) {
      return null;
    }
    return {
      date: data.date,
      title: String(data.title).trim(),
      text: String(data.explanation || '').replace(/\s+/g, ' ').trim(),
      type: data.media_type === 'image' ? 'image' : data.media_type === 'video' ? 'video' : 'other',
      url: httpsUrl(data.url),
      thumb: httpsUrl(data.thumbnail_url),
      author: String(data.copyright || '').replace(/\s+/g, ' ').trim()
    };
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

  function pageUrl(date) {
    return 'https://apod.nasa.gov/apod/ap' + date.slice(2).replace(/-/g, '') + '.html';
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
    var src = item.type === 'image' ? item.url : item.type === 'video' ? item.thumb : '';
    if (!src) {
      return null;
    }
    var link = outLink(item.type === 'video' ? (item.url || pageUrl(item.date)) : pageUrl(item.date), '', 'apod-media');
    var img = el('img');
    img.src = src;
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

  function note() {
    var text = {
      limit: t('apod.limit', 'Лимит запросов к NASA на сейчас исчерпан. Новое фото появится позже.'),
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
      box.appendChild(outLink('https://apod.nasa.gov/apod/astropix.html', t('apod.site', 'Открыть сайт APOD')));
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
    body.appendChild(el('p', 'apod-credit', dateText(item.date) + ' · ' + (item.author ? '© ' + item.author : 'NASA / APOD')));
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
    source.appendChild(outLink(pageUrl(item.date), t('apod.original', 'Оригинал на сайте APOD')));
    body.appendChild(source);
    var warn = note();
    if (warn) {
      body.appendChild(warn);
    }
    box.appendChild(body);
  }

  function request() {
    var key = (window.ROS_CONFIG && window.ROS_CONFIG.nasaApiKey) || 'DEMO_KEY';
    var abort = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (abort) {
        abort.abort();
      }
    }, TIMEOUT_MS);
    return fetch(API + '?thumbs=true&api_key=' + encodeURIComponent(key), {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: abort ? abort.signal : undefined
    }).then(function (response) {
      if (!response.ok) {
        throw new Error(response.status === 429 ? 'limit' : 'HTTP ' + response.status);
      }
      return response.json();
    }).then(function (data) {
      window.clearTimeout(timer);
      var fresh = clean(data);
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
    item = saved && saved.item && saved.item.date ? saved.item : null;
    if (item && saved.day === today()) {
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
      problem = retry.why === 'limit' ? 'limit' : 'error';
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
      store(STORE, { day: today(), item: fresh });
      draw();
    }, function (error) {
      problem = error && error.message === 'limit' ? 'limit' : navigator.onLine === false ? 'offline' : 'error';
      if (problem !== 'offline') {
        store(RETRY, { at: Date.now(), why: problem });
      }
      draw();
    });
  }

  box.hidden = false;
  load();
  document.addEventListener('ros:langchange', draw);
  window.addEventListener('online', load);
})();
