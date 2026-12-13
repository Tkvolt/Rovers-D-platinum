/*
 * Rovers of Solar System — главная страница (index.html).
 *
 * Глобус Марса на первом экране. Сначала показана статичная картинка (мозаика Viking).
 * После загрузки страницы, если браузер поддерживает WebGL и устройство не слабое,
 * лениво подгружаются Three.js и js/body-globe.js, а отметки берутся из
 * data/vehicles.json (круг — аппарат) и data/failures.json (ромб — авария).
 * Аварии без места на поверхности не отмечаются. Щелчок по отметке ведёт к карточке.
 * При открытии с диска (file://) и при ошибке загрузки остаётся статичная картинка.
 *
 * В установленном приложении (класс is-app) глобус и «Попробуй» не показываются и не загружаются:
 * там на главной только стрик, вопрос и факты дня (js/daily.js).
 */
/* Блок «Попробуй»: три случайных крючка (поле hook) из проверенных аварий и аппаратов
 * со ссылками на их карточки. Только данные из data/failures.json и data/vehicles.json. */
(function () {
  'use strict';

  var list = document.getElementById('home-try');
  var more = document.getElementById('home-try-more');
  if (!list || document.documentElement.classList.contains('is-app')) {
    return;
  }
  var pool = { failure: [], vehicle: [] };
  var shown = [];

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function pick(text) {
    if (!text || typeof text !== 'object') {
      return text || '';
    }
    return text[document.documentElement.lang || 'ru'] || text.ru || '';
  }

  function randomItem(items, exclude) {
    var free = items.filter(function (x) { return exclude.indexOf(x) === -1; });
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  // Хотя бы одна авария и один аппарат; третий — из любых, без повторов предыдущей тройки.
  function choose() {
    var previous = shown;
    var all = pool.failure.concat(pool.vehicle);
    var exclude = all.length > 6 ? previous.slice() : [];
    var result = [];
    [pool.failure, pool.vehicle, all].forEach(function (items) {
      var item = randomItem(items, exclude.concat(result));
      if (item) {
        result.push(item);
      }
    });
    shown = result;
  }

  function draw() {
    list.innerHTML = '';
    shown.forEach(function (item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'card try-card';
      a.href = item.href;
      var kind = document.createElement('span');
      kind.className = 'eyebrow';
      kind.textContent = t('home.try.' + item.kind, item.kind === 'failure' ? 'Авария' : 'Аппарат');
      var hook = document.createElement('span');
      hook.className = 'card-hook';
      hook.textContent = pick(item.hook);
      var name = document.createElement('span');
      name.className = 'try-name';
      name.textContent = pick(item.name) + ' →';
      a.appendChild(kind);
      a.appendChild(hook);
      a.appendChild(name);
      li.appendChild(a);
      list.appendChild(li);
    });
    list.hidden = !shown.length;
    more.hidden = pool.failure.length + pool.vehicle.length <= 3;
  }

  function getJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': ' + response.status);
      }
      return response.json();
    });
  }

  Promise.all([getJson('data/failures.json'), getJson('data/vehicles.json')]).then(function (results) {
    (results[0].failures || []).forEach(function (f) {
      if (f.verified && pick(f.hook)) {
        pool.failure.push({ kind: 'failure', name: f.name, hook: f.hook, href: 'failures.html#failure-' + f.id });
      }
    });
    (results[1].vehicles || []).forEach(function (v) {
      if (v.verified && pick(v.hook)) {
        pool.vehicle.push({ kind: 'vehicle', name: v.name, hook: v.hook, href: 'rovers.html#' + (v.site_card || ('vehicle-' + v.id)) });
      }
    });
    choose();
    draw();
  }).catch(function (error) {
    console.warn('[home] блок «Попробуй» не загружен:', error.message || error);
  });

  more.addEventListener('click', function () {
    choose();
    draw();
    var first = list.querySelector('a');
    if (first) {
      first.focus();
    }
  });
  document.addEventListener('ros:langchange', draw);
})();

(function () {
  'use strict';

  var view = document.getElementById('home-globe');
  if (!view || document.documentElement.classList.contains('is-app')) {
    return;
  }
  var spinBtn = document.getElementById('home-globe-spin');
  // Версия файлов берётся из адреса этого скрипта (?v=…), чтобы не обновлять её вручную.
  var self = document.currentScript;
  var VERSION = (self && /[?&]v=([^&]+)/.exec(self.src) || [])[1] || '1';

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function pick(text) {
    if (!text || typeof text !== 'object') {
      return text || '';
    }
    return text[lang()] || text.ru || '';
  }

  // Слабое устройство, экономия трафика или нет WebGL — остаётся статичная картинка.
  function canUse3d() {
    if (window.location.protocol === 'file:') {
      return false;
    }
    var connection = navigator.connection;
    if (connection && connection.saveData) {
      return false;
    }
    if ((navigator.deviceMemory && navigator.deviceMemory < 2) ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 3)) {
      return false;
    }
    try {
      var canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch (error) {
      return false;
    }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function getJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': ' + response.status);
      }
      return response.json();
    });
  }

  var globe = null;
  var data = null;

  function markers() {
    var list = [];
    data.vehicles.forEach(function (v) {
      if (v.body !== 'mars' || !v.verified || typeof v.lat !== 'number') {
        return;
      }
      var card = v.site_card || ('vehicle-' + v.id);
      list.push({
        id: 'v-' + v.id,
        lat: v.lat,
        lon: v.lon,
        kind: 'vehicle',
        label: pick(v.name) + ' — ' + t('home.globe.vehicle', 'аппарат на поверхности'),
        onClick: function () { window.location.href = 'rovers.html#' + card; }
      });
    });
    data.failures.forEach(function (f) {
      if (f.body !== 'mars' || (f.coords_body && f.coords_body !== 'mars') || !f.verified || typeof f.lat !== 'number') {
        return;
      }
      list.push({
        id: 'f-' + f.id,
        lat: f.lat,
        lon: f.lon,
        kind: 'failure',
        label: pick(f.name) + ' — ' + t('home.globe.failure', 'место аварии'),
        onClick: function () { window.location.href = 'failures.html#failure-' + f.id; }
      });
    });
    return list;
  }

  function setSpinButton(on) {
    spinBtn.setAttribute('aria-pressed', String(on));
    spinBtn.setAttribute('data-i18n', on ? 'home.globe.stop' : 'home.globe.start');
    spinBtn.textContent = on ? t('home.globe.stop', 'Остановить вращение') : t('home.globe.start', 'Включить вращение');
  }

  function start() {
    var base = 'v=' + VERSION;
    Promise.all([
      window.THREE ? Promise.resolve() : loadScript('js/vendor/three.classic.min.js'),
      getJson('data/vehicles.json?' + base),
      getJson('data/failures.json?' + base)
    ]).then(function (results) {
      data = { vehicles: results[1].vehicles || [], failures: results[2].failures || [] };
      return window.ROS_BodyGlobe ? null : loadScript('js/body-globe.js?' + base);
    }).then(function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var holder = document.createElement('div');
      holder.className = 'home-globe-3d';
      view.appendChild(holder);
      globe = window.ROS_BodyGlobe.create(holder, {
        body: 'mars',
        spin: 6,
        label: t('home.globe.label', 'Глобус Марса с отметками аппаратов и аварий. Стрелки поворачивают глобус.')
      });
      if (!globe.ready) {
        holder.remove();
        return;
      }
      view.classList.add('is-3d');
      globe.setMarkers(markers());
      if (!reduce) {
        spinBtn.hidden = false;
        setSpinButton(true);
      }
    }).catch(function (error) {
      // Остаётся статичная картинка; ошибку видно в консоли для команды.
      console.warn('[home] глобус не загружен:', error);
    });
  }

  spinBtn.addEventListener('click', function () {
    var on = spinBtn.getAttribute('aria-pressed') !== 'true';
    setSpinButton(on);
    if (globe) {
      globe.setSpin(on);
    }
  });

  document.addEventListener('ros:langchange', function () {
    if (globe && data) {
      globe.setMarkers(markers());
      globe.setLabel(t('home.globe.label', ''));
      setSpinButton(spinBtn.getAttribute('aria-pressed') === 'true');
    }
  });

  if (!canUse3d()) {
    return;
  }
  // Глобус не мешает первой отрисовке: грузится после загрузки страницы, в свободное время.
  function later() {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(start, { timeout: 2000 });
    } else {
      window.setTimeout(start, 300);
    }
  }
  if (document.readyState === 'complete') {
    later();
  } else {
    window.addEventListener('load', later);
  }
})();
