/*
 * Rovers of Solar System — общий скрипт страниц.
 * 1. Мобильное меню.
 * 2. Языки. В собранном сайте (dist/, tools/build-pages.py; атрибут data-built у <html>) у каждого языка
 *    свои страницы: /…, /kk/…, /en/…. Переключатель — ссылки на ту же страницу другого языка, выбор
 *    запоминается (ros-lang). В исходниках и в админке язык меняется на месте, без перезагрузки.
 *    Ссылки на страницы сайта из скриптов строит window.ROS.url('rovers.html#…').
 * 3. Режим предпросмотра для команды (?preview=1): window.ROS.preview = true и плашка
 *    вверху страницы. Скрипты страниц показывают непроверенные записи и черновики
 *    и ничего не записывают в прогресс. Параметр действует только на открытой странице
 *    (docs/PUBLISH.md, раздел «Режим предпросмотра»).
 * 4. Ссылка из письма входа, пришедшая не на «Профиль», передаётся на account.html.
 * 5. window.ROS.confirm(текст) — окно подтверждения на <dialog> (Promise<boolean>).
 * 6. Офлайн-режим: регистрирует sw.js?v=<штамп> (страница «Приложение», docs/SPEC.md 4.16).
 * 7. В установленном сайте (окно приложения) пункт «Приложение» убирается из меню и подвала.
 * 8. Вход: без аккаунта в шапке кнопки «Войти» и «Регистрация», пункта «Профиль» нет;
 *    после входа — кнопка и пункт «Профиль». Вход определяется по сессии Supabase
 *    в localStorage (ключ ros-auth, js/cloud.js); account.js сообщает о входе и выходе
 *    событием ros:authchange.
 * 9. Запасное сообщение для блоков, которые строит скрипт страницы (data-app-fallback="id"):
 *    если к событию load у блока нет отметки data-app-ready (скрипт не загрузился
 *    или упал), блок скрывается и показывается элемент с этим id. Кнопка [data-reload]
 *    перезагружает страницу.
 *
 * 10. В приложении: переключатель языков переносится из шапки в «Профиль» (#app-lang);
 *    меню «…» нижней панели закрывается щелчком мимо и клавишей Esc.
 *
 * Тексты на русском языке уже есть в HTML, поэтому без JavaScript
 * сайт остаётся полностью доступным на языке по умолчанию.
 */
(function () {
  'use strict';

  // Класс .js ставится только здесь: если скрипт не загрузился, стили «без JS»
  // оставляют навигацию открытой, и сайт остаётся доступным.
  document.documentElement.classList.add('js');

  var SUPPORTED_LANGS = ['ru', 'kk', 'en'];
  var DEFAULT_LANG = 'ru';
  var STORAGE_KEY = 'ros-lang';

  // Сообщение об ошибке нужно показать даже тогда, когда файл перевода не загрузился,
  // поэтому оно хранится прямо в скрипте на всех трёх языках.
  var LOAD_ERROR = {
    ru: 'Не удалось загрузить перевод. Попробуйте обновить страницу.',
    kk: 'Аударманы жүктеу мүмкін болмады. Бетті жаңартып көріңіз.',
    en: 'The translation could not be loaded. Please reload the page.'
  };

  // Словари подключаются файлами i18n/ru.js, i18n/kk.js, i18n/en.js.
  var dictionaries = window.ROS_I18N || {};
  var ROOT = document.documentElement;
  var BUILT = ROOT.hasAttribute('data-built');
  // Начало адресов страниц этого языка: '' (русский), 'kk/' или 'en/'.
  var PREFIX = ROOT.getAttribute('data-prefix') || '';
  var currentLang = BUILT ? ROOT.lang : DEFAULT_LANG;
  var PREVIEW = new URLSearchParams(window.location.search).get('preview') === '1';
  // Штамп версии из адреса этого скрипта (js/main.js?v=…) — им же помечается sw.js.
  var SCRIPT_VERSION = (/[?&]v=([^&]+)/.exec((document.currentScript && document.currentScript.src) || '') || [])[1] || '';

  /* ---------- Хранилище выбранного языка ---------- */

  function readStoredLang() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED_LANGS.indexOf(value) !== -1 ? value : null;
    } catch (error) {
      return null;
    }
  }

  function storeLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
      /* Хранилище недоступно (приватный режим и т. п.) — язык просто не запомнится. */
    }
  }

  /* ---------- Загрузка и применение переводов ---------- */

  function getDictionary(lang) {
    var dictionary = dictionaries[lang];
    return dictionary && typeof dictionary === 'object' ? dictionary : null;
  }

  function lookup(dictionary, key) {
    var value = key.split('.').reduce(function (node, part) {
      return node && typeof node === 'object' ? node[part] : undefined;
    }, dictionary);
    return typeof value === 'string' ? value : null;
  }

  function applyDictionary(dictionary, lang) {
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      var key = element.getAttribute('data-i18n');
      var text = lookup(dictionary, key);
      if (text === null) {
        console.warn('[i18n] Нет перевода "' + key + '" для языка ' + lang);
        return;
      }
      element.textContent = text;
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(function (element) {
      element.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var parts = pair.split(':');
        var attribute = parts[0] && parts[0].trim();
        var key = parts[1] && parts[1].trim();
        if (!attribute || !key) {
          return;
        }
        var text = lookup(dictionary, key);
        if (text === null) {
          console.warn('[i18n] Нет перевода "' + key + '" для языка ' + lang);
          return;
        }
        element.setAttribute(attribute, text);
      });
    });

    document.documentElement.lang = lang;
    formatDates(dictionary);
  }

  // Даты в <time datetime="ГГГГ-ММ-ДД"> выводятся на языке страницы.
  // Названия месяцев берутся из словаря: встроенный Intl не во всех браузерах
  // полностью поддерживает казахский язык.
  function formatDates(dictionary) {
    var format = dictionary.date;
    if (!format || !format.pattern || !format.months) {
      return;
    }
    document.querySelectorAll('time[datetime]').forEach(function (element) {
      var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(element.getAttribute('datetime'));
      if (!parts) {
        return;
      }
      element.textContent = format.pattern
        .replace('{d}', String(parseInt(parts[3], 10)))
        .replace('{month}', format.months[parseInt(parts[2], 10) - 1])
        .replace('{y}', parts[1]);
    });
  }

  function updateLangButtons(lang) {
    document.querySelectorAll('.lang-btn').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === lang));
    });
  }

  function showError(lang) {
    var box = document.getElementById('lang-error');
    if (box) {
      box.setAttribute('lang', lang);
      box.textContent = LOAD_ERROR[lang] || LOAD_ERROR[DEFAULT_LANG];
    }
  }

  function clearError() {
    var box = document.getElementById('lang-error');
    if (box) {
      box.textContent = '';
    }
  }

  function announce(dictionary) {
    var status = document.getElementById('lang-status');
    var text = lookup(dictionary, 'lang.changed');
    if (status && text) {
      status.textContent = text;
    }
  }

  function setLanguage(lang, options) {
    var silent = options && options.silent;
    if (SUPPORTED_LANGS.indexOf(lang) === -1) {
      return;
    }

    var dictionary = getDictionary(lang);
    if (!dictionary) {
      console.error('[i18n] Словарь "' + lang + '" не загружен: проверьте подключение i18n/' + lang + '.js');
      updateLangButtons(currentLang);
      showError(lang);
      return;
    }

    applyDictionary(dictionary, lang);
    updateLangButtons(lang);
    clearError();
    currentLang = lang;
    storeLang(lang);
    if (!silent) {
      announce(dictionary);
    }
    // Сообщаем скриптам страниц о смене языка (например, чтобы обновить счётчики).
    document.dispatchEvent(new CustomEvent('ros:langchange', { detail: { lang: lang } }));
  }

  // Доступ к текущему словарю для скриптов отдельных страниц.
  // Порядок вариантов ответа, одинаковый для всех в один день (по местной дате) и для одного ключа.
  // seededOrder(4, 'quiz-q12') → например [2, 0, 3, 1]: на первом месте показывается вариант 2.
  function seededOrder(count, key) {
    var d = new Date();
    var seed = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '|' + key;
    var h = 2166136261;
    for (var c = 0; c < seed.length; c++) {
      h = Math.imul(h ^ seed.charCodeAt(c), 16777619) >>> 0;
    }
    function next() { // mulberry32
      h = (h + 0x6D2B79F5) >>> 0;
      var x = Math.imul(h ^ (h >>> 15), h | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    var order = [];
    for (var i = 0; i < count; i++) {
      order.push(i);
    }
    for (var j = count - 1; j > 0; j--) {
      var k = Math.floor(next() * (j + 1));
      var tmp = order[j];
      order[j] = order[k];
      order[k] = tmp;
    }
    return order;
  }

  // Адрес страницы сайта на текущем языке. 'failures.html#failure-luna-25' и 'rovers.html#vehicle-yutu'
  // ведут на отдельные страницы failures/luna-25 и rovers/yutu. Другие адреса не меняются.
  function siteUrl(path) {
    var parts = /^([a-z]+)\.html(.*)$/.exec(path || '');
    if (!parts) {
      return path;
    }
    var record = /^#(?:failure|vehicle)-([a-z0-9-]+)$/.exec(parts[2]);
    if (record) {
      return PREFIX + parts[1] + '/' + record[1];
    }
    if (!BUILT) {
      return path;
    }
    return (PREFIX + (parts[1] === 'index' ? '' : parts[1]) || './') + parts[2];
  }

  var scripts = {};

  // Подключает скрипт сайта один раз; штамп версии добавляется сам (кроме библиотек js/vendor/).
  function loadScript(src) {
    if (!scripts[src]) {
      scripts[src] = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = src + (SCRIPT_VERSION && src.indexOf('js/vendor/') !== 0 ? '?v=' + SCRIPT_VERSION : '');
        script.onload = resolve;
        script.onerror = function () { reject(new Error(src)); };
        document.head.appendChild(script);
      });
    }
    return scripts[src];
  }

  // Тяжёлые блоки (3D, видео) запускаются, когда человек начал пользоваться страницей
  // и блок рядом с экраном: до этого они не мешают странице открыться.
  // onlyNear — не ждать действий, достаточно близости к экрану.
  var ACTIONS = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'];
  function whenNear(element, run, onlyNear) {
    if (typeof IntersectionObserver !== 'function') {
      run();
      return;
    }
    var near = false;
    var active = Boolean(onlyNear);
    function check() {
      if (near && active) {
        observer.disconnect();
        run();
      }
    }
    function act() {
      ACTIONS.forEach(function (type) { window.removeEventListener(type, act); });
      active = true;
      check();
    }
    var observer = new IntersectionObserver(function (entries) {
      near = entries[entries.length - 1].isIntersecting;
      check();
    }, { rootMargin: '300px' });
    observer.observe(element);
    if (active) {
      return;
    }
    ACTIONS.forEach(function (type) { window.addEventListener(type, act, { passive: true }); });
  }

  window.ROS = {
    preview: PREVIEW,
    url: siteUrl,
    loadScript: loadScript,
    whenNear: whenNear,
    confirm: confirmAction,
    seededOrder: seededOrder,
    t: function (key) {
      var dictionary = getDictionary(currentLang);
      return dictionary ? lookup(dictionary, key) : null;
    }
  };

  function initLanguageSwitch() {
    var switcher = document.querySelector('.lang-switch');
    if (!switcher) {
      return;
    }

    switcher.hidden = false;
    var profileSlot = document.getElementById('app-lang');
    if (profileSlot && document.documentElement.classList.contains('is-app')) {
      profileSlot.appendChild(switcher);
    }
    if (BUILT) {
      switcher.addEventListener('click', function (event) {
        var link = event.target.closest('.lang-btn');
        if (link) {
          storeLang(link.getAttribute('data-lang'));
          link.search = window.location.search;
          link.hash = window.location.hash;
        }
      });
      return;
    }
    switcher.addEventListener('click', function (event) {
      var button = event.target.closest('.lang-btn');
      if (!button) {
        return;
      }
      var lang = button.getAttribute('data-lang');
      if (lang !== currentLang) {
        setLanguage(lang);
      }
    });

    var storedLang = readStoredLang();
    if (storedLang && storedLang !== DEFAULT_LANG) {
      setLanguage(storedLang, { silent: true });
    }
  }

  /* ---------- Мобильное меню ---------- */

  function initNavigation() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) {
      return;
    }

    toggle.hidden = false;

    // На узком экране (до 600 px) переключатель языков живёт в меню: шапка остаётся в одну строку.
    var header = toggle.parentElement;
    var langs = header.querySelector('.lang-switch');
    if (langs) {
      langs.id = langs.id || 'lang-switch';
      toggle.setAttribute('aria-controls', nav.id + ' ' + langs.id);
    }

    function setOpen(isOpen) {
      toggle.setAttribute('aria-expanded', String(isOpen));
      nav.classList.toggle('is-open', isOpen);
      header.classList.toggle('is-menu-open', isOpen);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    // Закрываем меню после перехода по якорной ссылке внутри него.
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        setOpen(false);
      }
    });
  }

  /* ---------- Меню «…» нижней панели приложения ---------- */

  function initAppMore() {
    var more = document.querySelector('.app-more');
    if (!more) {
      return;
    }
    document.addEventListener('click', function (event) {
      if (more.open && !more.contains(event.target)) {
        more.open = false;
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && more.open) {
        more.open = false;
        more.querySelector('summary').focus();
      }
    });
    // Возврат кнопкой «Назад»: меню не должно остаться открытым.
    window.addEventListener('pagehide', function () { more.open = false; });
  }

  /* ---------- Статистика посещений ---------- */

  // Cloudflare Web Analytics: без cookies и личных данных (privacy.html). Подключается, только когда в js/config.js
  // вписан токен. Не считаются админка (data-stats="off" у <html>), локальный запуск и страница из письма:
  // в её адресе после # лежит ключ входа.
  function initStats() {
    var host = window.location.hostname;
    var secret = /access_token|refresh_token|token_hash/.test(window.location.hash + window.location.search);
    if (document.documentElement.getAttribute('data-stats') === 'off' || secret || !/\./.test(host) || /^[\d.]+$/.test(host)) {
      return;
    }
    window.addEventListener('load', function () {
      var token = (window.ROS_CONFIG || {}).analyticsToken;
      if (!/^[0-9a-f]{32}$/i.test(token || '') || navigator.onLine === false) {
        return;
      }
      var script = document.createElement('script');
      script.defer = true;
      script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      script.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
      document.body.appendChild(script);
    });
  }

  /* ---------- Подтверждение действия ---------- */

  // Окно подтверждения на <dialog> вместо window.confirm(): системные окна браузера
  // бывают отключены (встроенные браузеры, некоторые настройки), и тогда действие
  // молча отменяется. Возвращает Promise<boolean>. Без поддержки <dialog> —
  // обычный window.confirm().
  function confirmAction(message, okText) {
    var probe = document.createElement('dialog');
    if (typeof probe.showModal !== 'function') {
      return Promise.resolve(window.confirm(message));
    }
    var tr = window.ROS && window.ROS.t;
    return new Promise(function (resolve) {
      var dialog = document.createElement('dialog');
      dialog.className = 'confirm-dialog';
      dialog.setAttribute('aria-labelledby', 'confirm-dialog-text');
      var text = document.createElement('p');
      text.id = 'confirm-dialog-text';
      text.textContent = message;
      var actions = document.createElement('div');
      actions.className = 'confirm-dialog-actions';
      var ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'btn btn-primary btn-small';
      ok.textContent = okText || (tr && tr('common.confirmYes')) || 'Да';
      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'btn btn-ghost btn-small';
      cancel.textContent = (tr && tr('common.confirmNo')) || 'Отмена';
      actions.appendChild(ok);
      actions.appendChild(cancel);
      dialog.appendChild(text);
      dialog.appendChild(actions);
      document.body.appendChild(dialog);
      var answer = false;
      ok.addEventListener('click', function () { answer = true; dialog.close(); });
      cancel.addEventListener('click', function () { dialog.close(); });
      dialog.addEventListener('close', function () {
        dialog.remove();
        resolve(answer);
      });
      dialog.showModal();
      cancel.focus();
    });
  }

  /* ---------- Ссылки из писем входа ---------- */

  // Если Supabase вернул ссылку из письма (подтверждение, сброс пароля) не на «Профиль»,
  // а на другую страницу (например, на Site URL — главную), передаём адрес с токеном
  // или ошибкой на account.html: только там вход завершается (js/account.js).
  function forwardAuthLink() {
    var hash = window.location.hash;
    if (!/(^|[#&])(access_token|error_code|error_description)=/.test(hash)) {
      return false;
    }
    if (document.getElementById('acc-auth')) {
      return false;
    }
    window.location.replace(siteUrl('account.html') + hash);
    return true;
  }

  /* ---------- Режим предпросмотра ---------- */

  function initPreview() {
    if (!PREVIEW) {
      return;
    }
    document.documentElement.classList.add('is-preview');
    var banner = document.createElement('div');
    banner.className = 'preview-banner';
    banner.setAttribute('role', 'note');
    var title = document.createElement('strong');
    title.setAttribute('data-i18n', 'preview.banner');
    title.textContent = window.ROS.t('preview.banner') || 'Режим предпросмотра: показаны непроверенные данные';
    var note = document.createElement('span');
    note.setAttribute('data-i18n', 'preview.note');
    note.textContent = window.ROS.t('preview.note') || 'Это вид для команды. Прогресс и значки в этом режиме не сохраняются.';
    banner.appendChild(title);
    banner.appendChild(note);
    var skip = document.querySelector('.skip-link');
    document.body.insertBefore(banner, skip ? skip.nextSibling : document.body.firstChild);
  }

  if (forwardAuthLink()) {
    return;
  }
  // Ссылка «подробнее» на закрытый блок <details> открывает его (например, #ctor-more).
  function openDetailsFromHash() {
    var id = window.location.hash.slice(1);
    var target = id && document.getElementById(decodeURIComponent(id));
    if (target && target.tagName === 'DETAILS') {
      target.open = true;
    }
  }

  // Офлайн-режим работает только по http(s) и только если у страницы есть штамп версии.
  function registerOffline() {
    if (!('serviceWorker' in navigator) || !SCRIPT_VERSION || !/^https?:$/.test(window.location.protocol)) {
      return;
    }
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(SCRIPT_VERSION)).catch(function () {
        /* без офлайн-режима сайт работает как обычно */
      });
      // Основные страницы на выбранном языке сохраняются у всех, страницы аппаратов и аварий на всех языках —
      // только в установленном приложении (sw.js, cache-pages).
      navigator.serviceWorker.ready.then(function (registration) {
        window.setTimeout(function () {
          if (registration.active) {
            registration.active.postMessage({ type: 'cache-pages', lang: currentLang, app: ROOT.classList.contains('is-app') });
          }
        }, 4000);
      });
      // Картинки, карты высот и 3D-модели заранее докачивает только установленное приложение:
      // через несколько секунд после загрузки страницы, чтобы не отнимать у неё сеть; в режиме
      // экономии трафика — нет. На сайте в браузере сохраняется лишь то, что человек открыл.
      var connection = navigator.connection;
      if (!document.documentElement.classList.contains('is-app') || (connection && connection.saveData)) {
        return;
      }
      navigator.serviceWorker.ready.then(function (registration) {
        window.setTimeout(function () {
          if (registration.active) {
            registration.active.postMessage({ type: 'cache-media', app: true });
          }
        }, 4000);
      });
    });
  }

  // Сайт открыт как установленное приложение: инструкция по установке там не нужна.
  function hideAppLinkInApp() {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (!standalone) {
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll('a[href$="app"], a[href$="app.html"]'), function (link) {
      var item = link.closest('li');
      (item || link).remove();
    });
  }

  function signedIn() {
    try {
      return !!window.localStorage.getItem('ros-auth');
    } catch (error) {
      return false;
    }
  }

  function renderAuthLinks(isUser) {
    var user = typeof isUser === 'boolean' ? isUser : signedIn();
    Array.prototype.forEach.call(document.querySelectorAll('[data-auth]'), function (node) {
      node.hidden = node.getAttribute('data-auth') !== (user ? 'user' : 'guest');
    });
  }

  function initAuthLinks() {
    renderAuthLinks();
    document.addEventListener('ros:authchange', function (event) {
      renderAuthLinks(!!(event.detail && event.detail.signedIn));
    });
    // Вход или выход в другой вкладке.
    window.addEventListener('storage', function (event) {
      if (event.key === 'ros-auth' || event.key === null) {
        renderAuthLinks();
      }
    });
  }

  function initAppFallbacks() {
    document.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('[data-reload]')) {
        window.location.reload();
      }
    });
    var apps = document.querySelectorAll('[data-app-fallback]');
    if (!apps.length) {
      return;
    }
    function check() {
      Array.prototype.forEach.call(apps, function (app) {
        if (app.hasAttribute('data-app-ready')) {
          return;
        }
        var box = document.getElementById(app.getAttribute('data-app-fallback'));
        if (box) {
          app.hidden = true;
          box.hidden = false;
        }
      });
    }
    // К событию load все скрипты с defer уже выполнены.
    if (document.readyState === 'complete') {
      check();
    } else {
      window.addEventListener('load', check);
    }
  }

  hideAppLinkInApp();
  initAuthLinks();
  initAppFallbacks();
  initPreview();
  initNavigation();
  initLanguageSwitch();
  initAppMore();
  initStats();
  registerOffline();
  openDetailsFromHash();
  window.addEventListener('hashchange', openDetailsFromHash);
})();
