/*
 * Rovers of Solar System — небольшой глобус с одной отметкой на страницах аппаратов и аварий.
 * <div data-place-globe data-body data-lat data-lon data-kind data-label> (tools/build-pages.py).
 * Без data-lat отметка условная — на «кольце космоса»: точного места на поверхности нет.
 * Three.js и js/body-globe.js загружаются, только когда до глобуса долистали. Координаты
 * и пояснение есть текстом рядом, поэтому без WebGL страница ничего не теряет.
 */
(function () {
  'use strict';

  Array.prototype.forEach.call(document.querySelectorAll('[data-place-globe]'), function (box) {
    window.ROS.whenNear(box, function () {
      window.ROS.loadScript('js/vendor/three.classic.min.js').then(function () {
        return window.ROS.loadScript('js/body-globe.js');
      }).then(function () {
        var space = !box.hasAttribute('data-lat');
        var globe = window.ROS_BodyGlobe.create(box, {
          body: box.getAttribute('data-body'), label: box.getAttribute('data-label'), orbit: space
        });
        if (!globe.ready) {
          box.hidden = true;
          return;
        }
        var marker = { id: 'place', kind: box.getAttribute('data-kind'), label: box.getAttribute('data-label') };
        if (space) {
          marker.space = true;
          marker.angle = 40;
        } else {
          marker.lat = Number(box.getAttribute('data-lat'));
          marker.lon = Number(box.getAttribute('data-lon'));
        }
        globe.setMarkers([marker]);
        if (!space) {
          globe.rotateTo(marker.lat, marker.lon);
        }
      }).catch(function (error) {
        box.hidden = true;
        console.warn('[place-globe] глобус не загружен:', error);
      });
    });
  });
})();
