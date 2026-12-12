/*
 * Rovers of Solar System — «Ровер в твоей комнате» (ar.html, docs/ar.md).
 *
 * 3D-просмотр — <model-viewer> (js/vendor/model-viewer-4.4.0.min.js, Apache-2.0).
 * AR включается только в установленном приложении (класс is-app на <html>): тогда у
 * <model-viewer> появляется атрибут ar, а кнопка «Поставить в комнате» вызывает activateAR().
 * Режимы: WebXR и Scene Viewer (Android с ARCore), Quick Look (iPhone, iPad). Разрешение на
 * камеру система спрашивает только после нажатия кнопки. Если AR недоступен или человек
 * не дал разрешение, остаётся обычный 3D-просмотр.
 */
(function () {
  'use strict';

  var viewer = document.getElementById('ar-viewer');
  if (!viewer) {
    return;
  }

  // Модели — NASA 3D Resources (лицензия и обработка — docs/ar.md).
  var MODELS = {
    curiosity: {
      src: 'models/curiosity.glb',
      poster: 'img/models/curiosity-render.webp',
      credit: 'https://science.nasa.gov/3d-resources/curiosity-rover-msl/'
    },
    perseverance: {
      src: 'models/perseverance.glb',
      poster: 'img/models/perseverance-render.webp',
      credit: 'https://science.nasa.gov/3d-resources/mars-2020-perseverance-rover/'
    },
    ingenuity: {
      src: 'models/ingenuity.glb',
      poster: 'img/models/ingenuity-render.webp',
      credit: 'https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Ingenuity%20Mars%20Helicopter'
    }
  };

  // Модель Perseverance сжата Draco: декодер лежит в проекте, а не на CDN Google, —
  // так модель открывается и без интернета. Путь задаётся до первой загрузки модели
  // (поэтому src у <model-viewer> ставит этот скрипт, а не HTML).
  var ViewerClass = window.customElements && window.customElements.get('model-viewer');
  if (ViewerClass) {
    ViewerClass.dracoDecoderLocation = new URL('js/vendor/draco-1.5.6/', document.baseURI).href;
  }

  var isApp = document.documentElement.classList.contains('is-app');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.ar-pick-btn'));
  var startBtn = document.getElementById('ar-start');
  var statusEl = document.getElementById('ar-status');
  var vehicles = {};
  var current = 'curiosity';

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback;
  }

  function lang() {
    var l = document.documentElement.lang;
    return l === 'kk' || l === 'en' ? l : 'ru';
  }

  function pick(value) {
    if (!value) {
      return '';
    }
    return typeof value === 'string' ? value : (value[lang()] || value.ru || '');
  }

  function metres(value) {
    var locale = lang() === 'en' ? 'en-GB' : 'ru-RU';
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value) + ' ' + t('youPage.unit.m', 'м');
  }

  function status(key, fallback) {
    statusEl.textContent = key ? t(key, fallback) : '';
  }

  // Подпись: название и размеры из data/vehicles.json (поле dimensions).
  function renderCaption() {
    var v = vehicles[current];
    var name = v ? pick(v.name) : current;
    document.getElementById('ar-name').textContent = name;
    viewer.setAttribute('alt', t('arPage.alt', '3D-модель аппарата') + ' ' + name);
    var sizeEl = document.getElementById('ar-size');
    var noteEl = document.getElementById('ar-size-note');
    var dims = v && v.dimensions;
    var parts = [];
    if (dims && dims.length_m) {
      parts.push(t('arPage.length', 'длина') + ' ' + metres(dims.length_m));
      parts.push(t('arPage.width', 'ширина') + ' ' + metres(dims.width_m));
      parts.push(t('arPage.height', 'высота') + ' ' + metres(dims.height_m));
    } else if (dims && dims.rotor_span_m) {
      parts.push(t('arPage.rotorSpan', 'размах лопастей') + ' ' + metres(dims.rotor_span_m));
    }
    var text = parts.length ? t('arPage.size', 'Размеры:') + ' ' + parts.join(' · ') : '';
    if (dims && dims.comparison) {
      text += text ? ' — ' + pick(dims.comparison) : pick(dims.comparison);
    }
    sizeEl.textContent = text;
    noteEl.textContent = dims && dims.note ? pick(dims.note) : '';
    noteEl.hidden = !noteEl.textContent;
  }

  function select(id) {
    if (!MODELS[id]) {
      return;
    }
    current = id;
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-model') === id));
    });
    viewer.setAttribute('poster', MODELS[id].poster);
    viewer.setAttribute('src', MODELS[id].src);
    document.getElementById('ar-credit-link').href = MODELS[id].credit;
    status('', '');
    if (isApp) {
      startBtn.disabled = true;
    }
    renderCaption();
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      select(b.getAttribute('data-model'));
    });
  });

  viewer.addEventListener('error', function () {
    status('arPage.loadError', 'Не удалось загрузить модель. Проверь подключение к интернету или выбери другой аппарат.');
  });

  // AR — только в приложении. На сайте атрибута ar нет, кнопка и раздел скрыты (css).
  if (isApp) {
    viewer.setAttribute('ar', '');
    viewer.addEventListener('load', function () {
      if (viewer.canActivateAR) {
        startBtn.disabled = false;
        status('', '');
      } else {
        startBtn.disabled = true;
        status('arPage.unsupported', 'На этом устройстве AR недоступен. Рассматривай модель в 3D-просмотре — вращай её пальцем.');
      }
    });
    startBtn.addEventListener('click', function () {
      status('arPage.starting', 'Запускаем камеру…');
      try {
        viewer.activateAR();
      } catch (e) {
        status('arPage.failed', 'Не получилось включить AR: возможно, нет разрешения на камеру или телефон не поддерживает AR. 3D-просмотр работает как прежде.');
      }
    });
    viewer.addEventListener('ar-status', function (event) {
      var s = event.detail && event.detail.status;
      if (s === 'failed') {
        status('arPage.failed', 'Не получилось включить AR: возможно, нет разрешения на камеру или телефон не поддерживает AR. 3D-просмотр работает как прежде.');
      } else if (s === 'session-started') {
        status('arPage.started', 'Наведи камеру на пол и медленно поводи телефоном.');
      } else if (s === 'not-presenting') {
        status('', '');
      }
    });
  }

  fetch('data/vehicles.json').then(function (r) {
    return r.ok ? r.json() : null;
  }).then(function (data) {
    (data && data.vehicles || []).forEach(function (v) {
      if (MODELS[v.id]) {
        vehicles[v.id] = v;
      }
    });
    renderCaption();
  }).catch(function () {
    renderCaption();
  });

  document.addEventListener('ros:langchange', renderCaption);
  select(current);
})();
