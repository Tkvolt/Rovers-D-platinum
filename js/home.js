/*
 * Rovers of Solar System — главная страница (index.html).
 *
 * Глобус Марса на первом экране. Сначала показана статичная картинка (мозаика Viking).
 * После загрузки страницы, если браузер поддерживает WebGL и устройство не слабое,
 * лениво подгружаются Three.js и js/body-globe.js, а отметки берутся из
 * data/vehicles.json (круг — аппарат) и data/failures.json (ромб — авария).
 * Аварии без места на поверхности не отмечаются. Щелчок по отметке ведёт к карточке.
 * При открытии с диска (file://) и при ошибке загрузки остаётся статичная картинка.
 */
(function () {
  'use strict';

  var view = document.getElementById('home-globe');
  if (!view) {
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
      if (f.body !== 'mars' || !f.verified || typeof f.lat !== 'number') {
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
      window.THREE ? Promise.resolve() : loadScript('js/vendor/three.classic.min.js?' + base),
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
