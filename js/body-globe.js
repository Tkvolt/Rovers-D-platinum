/*
 * Rovers of Solar System — 3D-глобус одного небесного тела (Луна, Марс или Земля).
 *
 * Небольшой переиспользуемый модуль для машины времени (failures.html), а позже —
 * для конструктора миссий и профиля. Сцена из трёх тел на rovers.html (js/globe.js)
 * им не затрагивается.
 *
 * Использование:
 *   var globe = window.ROS_BodyGlobe.create(container, { body: 'moon', label: '…' });
 *   globe.setMarkers([{ id, lat, lon, kind: 'vehicle' | 'failure', label, onClick }]);
 *   globe.rotateTo(lat, lon);  globe.flash(id);  globe.showLabel(id, text, ms);
 *   globe.setOverlay(canvas | null) — временно заменить поверхность слоем (карта высот и т. п.);
 *   options.onPick(lat, lon) — щелчок по поверхности без перетаскивания (выбор места посадки).
 *   options.spin — медленное вращение, градусов долготы в секунду (главная страница).
 *   Вращение останавливается, пока пользователь двигает глобус, при prefers-reduced-motion
 *   и через globe.setSpin(false) (кнопка «Остановить вращение», WCAG 2.2.2).
 *   Виды отметок: vehicle, failure, mine (миссия пользователя), pick (выбранная точка).
 *   options.orbit — глобус чуть меньше, вокруг него пунктирное «кольцо космоса». Отметка
 *   { id, space: true, angle, kind, label } стоит на кольце, а не на поверхности: это условное
 *   место для аварий без точки на поверхности (потеря связи в полёте, на орбите). Угол — в градусах
 *   против часовой стрелки от направления «вправо»; кольцо не вращается вместе с планетой.
 *
 * Поверхность — те же глобальные мозаики NASA, что на rovers.html (подписи на странице).
 * Координаты: северная широта и восточная долгота положительные.
 * Без WebGL глобус заменяется сообщением, а create() возвращает объект с ready: false.
 */
(function () {
  'use strict';

  var DEG = Math.PI / 180;
  var TEXTURES = {
    moon: { map: 'img/textures/moon-lroc-color-2k.webp', bump: 'img/textures/moon-lola-elevation-1k.jpg', fallback: 0x9a9a9a },
    mars: { map: 'img/textures/mars-viking-1440.webp', bump: null, fallback: 0xb5532c },
    earth: { map: 'img/textures/earth-bluemarble-2048.jpg', bump: null, fallback: 0x2a5d9f }
  };
  var ORBIT_R = 1.3; // радиус «кольца космоса» в радиусах планеты
  var MIN_GAP = 26; // минимальное расстояние между отметками на экране, px

  function noop() {}

  // Значки аварий — ромбы, чтобы отличаться от круглых отметок аппаратов формой.
  // 'failure' — авария (ромб с крестом); 'failure-solved' — раскрытая в расследовании
  // (зелёный ромб с галочкой); 'failure-unsolved' — ещё не раскрытая (серый ромб со знаком «?»).
  // Раскрытые и нераскрытые различаются и знаком внутри, а не только цветом.
  function failureIcon(kind) {
    var start = '<svg class="body-globe-icon" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" focusable="false">';
    if (kind === 'failure') {
      return start + '<path d="M8 1l7 7-7 7-7-7z" fill="#e07a4f" stroke="#05070f" stroke-width="1.2"/>' +
        '<path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#05070f" stroke-width="1.6" stroke-linecap="round"/></svg>';
    }
    if (kind === 'failure-solved') {
      return start + '<path d="M8 1l7 7-7 7-7-7z" fill="#5fd38d" stroke="#05070f" stroke-width="1.2"/>' +
        '<path d="M5 8.2l2.1 2.1L11.2 6" fill="none" stroke="#05070f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (kind === 'failure-unsolved') {
      return start + '<path d="M8 1l7 7-7 7-7-7z" fill="#9aa3b5" stroke="#05070f" stroke-width="1.2"/>' +
        '<path d="M6.3 6.4a1.8 1.8 0 1 1 2.6 1.6c-.6.3-.9.7-.9 1.3" fill="none" stroke="#05070f" stroke-width="1.5" stroke-linecap="round"/>' +
        '<circle cx="8" cy="11.2" r=".9" fill="#05070f"/></svg>';
    }
    return '';
  }

  function createStub(container, message) {
    container.classList.add('is-fallback');
    var note = document.createElement('p');
    note.className = 'body-globe-fallback';
    note.textContent = message;
    container.appendChild(note);
    return {
      ready: false,
      setMarkers: noop,
      rotateTo: noop,
      flash: noop,
      showLabel: noop,
      setOverlay: noop,
      setLabel: noop,
      setSpin: noop,
      setFallbackText: function (text) { note.textContent = text; }
    };
  }

  function create(container, options) {
    options = options || {};
    var THREE = window.THREE;
    var bodyName = TEXTURES[options.body] ? options.body : 'moon';
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    var renderer = null;
    if (THREE) {
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch (error) {
        renderer = null;
      }
    }
    if (!renderer) {
      return createStub(container, options.fallbackText || '');
    }

    /* ---------- Сцена ---------- */

    container.classList.add('body-globe');
    var viewport = document.createElement('div');
    viewport.className = 'body-globe-viewport';
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'img');
    if (options.label) {
      viewport.setAttribute('aria-label', options.label);
    }
    var layer = document.createElement('div');
    layer.className = 'body-globe-markers';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = 'body-globe-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    viewport.appendChild(renderer.domElement);
    container.appendChild(viewport);
    container.appendChild(layer);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    // С кольцом космоса камера дальше: кольцо помещается в круглое окно глобуса.
    camera.position.set(0, 0, options.orbit ? 5.8 : 4.2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    var sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-4, 2, 5);
    scene.add(sun);

    var spec = TEXTURES[bodyName];
    var material = new THREE.MeshStandardMaterial({ color: spec.fallback, roughness: 1, metalness: 0 });
    var mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), material);
    scene.add(mesh);
    if (options.orbit) {
      var ringPoints = [];
      for (var i = 0; i < 128; i++) {
        ringPoints.push(new THREE.Vector3(Math.cos(i / 128 * 2 * Math.PI) * ORBIT_R, Math.sin(i / 128 * 2 * Math.PI) * ORBIT_R, 0));
      }
      var ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ringPoints),
        new THREE.LineDashedMaterial({ color: 0x9aa3b5, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.7 }));
      ring.computeLineDistances();
      scene.add(ring);
    }

    var loader = new THREE.TextureLoader();
    loader.load(spec.map, function (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
      material.color.set(0xffffff);
      material.needsUpdate = true;
      requestRender();
    }, undefined, function () {
      container.classList.add('has-texture-error');
    });
    if (spec.bump) {
      // Рельеф Луны по высотам LOLA, визуально усиленный (как на rovers.html).
      loader.load(spec.bump, function (texture) {
        material.bumpMap = texture;
        material.bumpScale = 3;
        material.needsUpdate = true;
        requestRender();
      });
    }

    // Ориентация: точка (lat, lon) обращена к камере (+Z). Та же формула, что в js/globe.js.
    var view = { lat: 10, lon: { moon: 0, mars: -20, earth: -60 }[bodyName] };
    var spin = Number(options.spin) || 0;
    var spinOn = spin > 0;
    var lastFrame = 0;
    var lastTouch = 0; // время последнего действия пользователя: после него вращение ждёт 4 с
    var target = { lat: view.lat, lon: view.lon };
    function applyOrientation() {
      mesh.rotation.set(view.lat * DEG, -Math.PI / 2 - view.lon * DEG, 0);
    }
    function latLonToLocal(lat, lon, radius) {
      var phi = (90 - lat) * DEG;
      var theta = (lon + 180) * DEG;
      return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
    }
    applyOrientation();

    /* ---------- Отметки ---------- */

    var markers = {}; // id → { anchor, button, data }

    function markerHtml(kind) {
      if (kind === 'mine') {
        // Миссия пользователя: звезда — отличается от отметок настоящих аппаратов формой.
        return '<svg class="body-globe-icon" viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">' +
          '<path d="M8 1.2l2 4.3 4.7.6-3.4 3.2.9 4.7L8 11.7 3.8 14l.9-4.7L1.3 6.1 6 5.5z" fill="#8fd3ff" stroke="#05070f" stroke-width="1.1" stroke-linejoin="round"/></svg>';
      }
      if (kind === 'pick') {
        // Выбранная точка посадки: перекрестие.
        return '<svg class="body-globe-icon" viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" focusable="false">' +
          '<circle cx="8" cy="8" r="5" fill="none" stroke="#ffe08a" stroke-width="2"/><path d="M8 0.5v4M8 11.5v4M0.5 8h4M11.5 8h4" stroke="#ffe08a" stroke-width="2"/></svg>';
      }
      return failureIcon(kind) || '<span class="body-globe-dot" aria-hidden="true"></span>';
    }

    function setMarkers(list) {
      var keep = {};
      (list || []).forEach(function (data) {
        var onRing = data.space === true && options.orbit && typeof data.angle === 'number';
        if (!onRing && (typeof data.lat !== 'number' || typeof data.lon !== 'number')) {
          return;
        }
        keep[data.id] = true;
        var entry = markers[data.id];
        if (entry && (entry.data.lat !== data.lat || entry.data.lon !== data.lon || entry.data.angle !== data.angle || entry.data.kind !== data.kind)) {
          // Точка переместилась (например, выбранное место посадки): создаём отметку заново.
          entry.anchor.parent.remove(entry.anchor);
          entry.button.remove();
          delete markers[data.id];
          entry = null;
        }
        if (!entry) {
          var anchor = new THREE.Object3D();
          if (onRing) {
            anchor.position.set(Math.cos(data.angle * DEG) * ORBIT_R, Math.sin(data.angle * DEG) * ORBIT_R, 0);
            scene.add(anchor);
          } else {
            anchor.position.copy(latLonToLocal(data.lat, data.lon, 1.002));
            mesh.add(anchor);
          }
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'body-globe-marker body-globe-marker-' + (data.kind || 'vehicle') + (onRing ? ' is-space' : '');
          button.innerHTML = markerHtml(data.kind);
          button.addEventListener('click', function () {
            if (typeof markers[data.id].data.onClick === 'function') {
              markers[data.id].data.onClick(data.id);
            }
          });
          layer.appendChild(button);
          entry = markers[data.id] = { anchor: anchor, button: button, data: data };
        }
        entry.data = data;
        entry.button.setAttribute('aria-label', data.label || data.id);
        entry.button.title = data.label || '';
      });
      Object.keys(markers).forEach(function (id) {
        if (!keep[id]) {
          var entry = markers[id];
          entry.anchor.parent.remove(entry.anchor);
          entry.button.remove();
          if (entry.popup) {
            entry.popup.remove();
          }
          delete markers[id];
        }
      });
      requestRender();
    }

    function flash(id) {
      var entry = markers[id];
      if (!entry || reduceMotion.matches) {
        return;
      }
      entry.button.classList.remove('is-new');
      // Перезапуск CSS-анимации: «вырастает из точки и коротко мигает».
      void entry.button.offsetWidth;
      entry.button.classList.add('is-new');
    }

    function showLabel(id, text, ms) {
      var entry = markers[id];
      if (!entry) {
        return;
      }
      if (entry.popup) {
        entry.popup.remove();
      }
      var popup = document.createElement('span');
      popup.className = 'body-globe-popup';
      popup.setAttribute('aria-hidden', 'true');
      popup.textContent = text;
      layer.appendChild(popup);
      entry.popup = popup;
      requestRender();
      window.setTimeout(function () {
        if (entry.popup === popup) {
          popup.remove();
          entry.popup = null;
        }
      }, ms || 2000);
    }

    /* ---------- Поворот ---------- */

    var anim = null;
    function rotateTo(lat, lon) {
      var dLon = ((lon - view.lon + 540) % 360) - 180; // кратчайший путь по долготе
      target = { lat: Math.max(-80, Math.min(80, lat)), lon: view.lon + dLon };
      if (reduceMotion.matches) {
        view = { lat: target.lat, lon: target.lon };
        applyOrientation();
        requestRender();
        return;
      }
      anim = { from: { lat: view.lat, lon: view.lon }, start: performance.now(), duration: 700 };
      requestRender();
    }

    function rotateBy(dLat, dLon) {
      anim = null;
      lastTouch = performance.now();
      view.lat = Math.max(-80, Math.min(80, view.lat + dLat));
      view.lon += dLon;
      applyOrientation();
      requestRender();
    }

    // Точка на поверхности под курсором → широта и долгота (обратное к latLonToLocal).
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    function pickAt(clientX, clientY) {
      // Размер и положение глобуса обновляем сразу, не дожидаясь следующего кадра.
      resize();
      applyOrientation();
      mesh.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      var rect = viewport.getBoundingClientRect();
      pointer.set((clientX - rect.left) / rect.width * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      var hit = raycaster.intersectObject(mesh, false)[0];
      if (!hit) {
        return null;
      }
      var local = mesh.worldToLocal(hit.point.clone()).normalize();
      var lat = Math.asin(Math.max(-1, Math.min(1, local.y))) / DEG;
      var lon = Math.atan2(local.z, -local.x) / DEG - 180;
      if (lon < -180) {
        lon += 360;
      }
      return { lat: lat, lon: lon };
    }

    var drag = null;
    viewport.addEventListener('pointerdown', function (event) {
      drag = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: 0, startX: event.clientX, startY: event.clientY };
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove', function (event) {
      if (!drag || drag.id !== event.pointerId) {
        return;
      }
      var size = viewport.clientWidth || 300;
      rotateBy((event.clientY - drag.y) / size * 120, -(event.clientX - drag.x) / size * 160);
      drag.moved += Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    viewport.addEventListener('pointerup', function (event) {
      // Щелчок без перетаскивания — выбор точки (если глобус создан с onPick).
      if (drag && drag.moved < 6 && typeof options.onPick === 'function') {
        var point = pickAt(event.clientX, event.clientY);
        if (point) {
          options.onPick(point.lat, point.lon);
        }
      }
      drag = null;
    });
    viewport.addEventListener('pointercancel', function () {
      drag = null;
    });

    /* ---------- Слой поверх поверхности (карта высот, освещённость) ---------- */

    var baseMap = null;
    function setOverlay(canvas) {
      if (!baseMap && material.map) {
        baseMap = material.map;
      }
      if (canvas) {
        var texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        material.map = texture;
      } else if (baseMap) {
        material.map = baseMap;
      }
      material.needsUpdate = true;
      requestRender();
    }
    viewport.addEventListener('keydown', function (event) {
      var step = 10;
      var moves = { ArrowLeft: [0, -step], ArrowRight: [0, step], ArrowUp: [step, 0], ArrowDown: [-step, 0] };
      if (moves[event.key]) {
        event.preventDefault();
        rotateBy(moves[event.key][0], moves[event.key][1]);
      }
    });

    /* ---------- Отрисовка ---------- */

    var width = 0;
    var height = 0;
    function resize() {
      var w = viewport.clientWidth;
      var h = viewport.clientHeight;
      if (!w || !h || (w === width && h === height)) {
        return;
      }
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      requestRender();
    }

    var world = new THREE.Vector3();
    var normal = new THREE.Vector3();
    var toCamera = new THREE.Vector3();
    function updateOverlay() {
      var placed = [];
      Object.keys(markers).forEach(function (id) {
        var entry = markers[id];
        entry.anchor.getWorldPosition(world);
        normal.copy(world).normalize();
        toCamera.copy(camera.position).sub(world).normalize();
        var facing = normal.dot(toCamera);
        // Отметки на кольце космоса видны всегда; на поверхности — только на видимой стороне.
        var visible = entry.anchor.parent === scene || facing > 0.15;
        entry.button.hidden = !visible;
        if (entry.popup) {
          entry.popup.hidden = !visible;
        }
        if (!visible) {
          return;
        }
        var p = world.clone().project(camera);
        var x = (p.x + 1) / 2 * width;
        var y = (1 - p.y) / 2 * height;
        // Раздвигаем отметки, которые на экране оказались слишком близко (например, Surveyor 3 и Apollo 12).
        placed.forEach(function (other) {
          var dx = x - other.x;
          var dy = y - other.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MIN_GAP) {
            if (dist < 0.5) {
              dx = 1;
              dy = 0;
              dist = 1;
            }
            x = other.x + dx / dist * MIN_GAP;
            y = other.y + dy / dist * MIN_GAP;
          }
        });
        placed.push({ x: x, y: y });
        entry.button.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        if (entry.popup) {
          entry.popup.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        }
      });
    }

    // Глобус вне экрана или в скрытой вкладке не перерисовывается: кадр откладывается,
    // пока он снова не станет видимым.
    var pending = false;
    var inView = true;
    var deferred = false;
    function requestRender() {
      if (!inView || document.hidden) {
        deferred = true;
        lastFrame = 0;
        return;
      }
      if (!pending) {
        pending = true;
        window.requestAnimationFrame(frame);
      }
    }
    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && deferred) {
          deferred = false;
          requestRender();
        }
      }, { rootMargin: '100px' }).observe(viewport);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && deferred) {
        deferred = false;
        requestRender();
      }
    });

    function frame(now) {
      pending = false;
      resize();
      var dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      if (spinOn && !anim && !drag && !reduceMotion.matches) {
        if (now - lastTouch > 4000) {
          view.lon += spin * dt;
          applyOrientation();
        }
        requestRender();
      }
      if (anim) {
        var k = Math.min(1, (now - anim.start) / anim.duration);
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        view.lat = anim.from.lat + (target.lat - anim.from.lat) * e;
        view.lon = anim.from.lon + (target.lon - anim.from.lon) * e;
        applyOrientation();
        if (k < 1) {
          requestRender();
        } else {
          anim = null;
        }
      }
      renderer.render(scene, camera);
      updateOverlay();
    }

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(requestRender).observe(viewport);
    } else {
      window.addEventListener('resize', requestRender);
    }
    requestRender();

    return {
      ready: true,
      setMarkers: setMarkers,
      rotateTo: rotateTo,
      flash: flash,
      showLabel: showLabel,
      setOverlay: setOverlay,
      setLabel: function (text) { viewport.setAttribute('aria-label', text); },
      setSpin: function (on) {
        spinOn = Boolean(on) && spin > 0;
        lastFrame = 0;
        requestRender();
      },
      setFallbackText: noop
    };
  }

  window.ROS_BodyGlobe = { create: create, failureIcon: failureIcon };
})();
