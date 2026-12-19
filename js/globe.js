/*
 * Rovers of Solar System — интерактивная 3D-сцена Земли, Луны и Марса (rovers.html).
 *
 * Поверхности — глобальные мозаики снимков NASA (см. подписи на странице).
 * Отметки ставятся по data-lat / data-lon карточек. Обычно это координаты NSSDCA.
 * Карточки из data/vehicles.json дорисовывает js/rovers.js; после события ros:vehicles-ready
 * отметки строятся заново.
 *
 * Машина времени: ползунок «Год» под сценой (от 1959 до текущего года). Отметка видна,
 * если год посадки (data-year) не позже выбранного; «Воспроизвести» проходит годы по одному.
 * Значок «Историк» (ros-badge-historian): пользователь сам довёл ползунок или
 * воспроизведение до текущего года (кроме режима предпросмотра).
 * Исключение: InSight — Golombek et al., 2020, Nature Communications (не NSSDCA).
 * Ingenuity — конец 72-го полёта из файла маршрута NASA, округлённый до 0,0001°.
 * Аппараты без числовых координат отметок не получают.
 *
 * Скрипт работает поверх js/rovers.js: выбор тела, подробные карточки и список
 * остаются доступными и без WebGL.
 *
 * Режим «внешних отметок» (failures.html): у #globe-stage атрибут data-markers="external".
 * Тогда отметки не берутся из карточек аппаратов, а передаются через
 * window.ROS_GLOBE.setMarkers(list) — так машина времени аварий (js/time-machine.js)
 * ставит места всех аварий на ту же сцену. Элемент списка:
 * { id, body, lat, lon } — точка на поверхности, или { id, body, space: true, angle } —
 * условная отметка на пунктирном «кольце космоса» вокруг тела (у аварии нет точки на поверхности);
 * kind ('failure-solved' / 'failure-unsolved') — значок, label — доступное название,
 * info — содержимое панели { kicker, title, meta, site, action: { text, onClick } }.
 * Кнопки тел над сценой в этом режиме обслуживает сам скрипт. Отметки и кольца видны только
 * у выбранного тела: в общем виде их нет, под сценой — подсказка [data-overview-note].
 *
 * Подключается обычным скриптом (не ES-модулем), Three.js загружает сам:
 * браузеры запрещают загружать модули при открытии страницы с диска (file://).
 */
(function () {
'use strict';

let THREE = null;
const DEG = Math.PI / 180;
const stage = document.getElementById('globe-stage');
const viewport = document.getElementById('globe-viewport');
const markersLayer = document.getElementById('globe-markers');
const statusEl = document.getElementById('globe-status');
const controlsEl = document.getElementById('globe-controls');
const infoEl = document.getElementById('globe-info');
const markersToggle = document.getElementById('globe-markers-toggle');
const external = Boolean(stage && stage.dataset.markers === 'external');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function t(key, fallback) {
  return (window.ROS && window.ROS.t(key)) || fallback || '';
}

function setStatus(key, hideAfter) {
  statusEl.hidden = false;
  statusEl.setAttribute('data-i18n', key);
  statusEl.textContent = t(key, statusEl.textContent);
  if (hideAfter) {
    window.setTimeout(() => { statusEl.hidden = true; }, hideAfter);
  }
}

function fallback() {
  stage.classList.add('is-fallback');
  setStatus(external ? 'roversPage.scene.fallbackFailures' : 'roversPage.scene.fallback');
  window.ROS_GLOBE = { ready: false };
}

/* ---------- Проверка поддержки WebGL ---------- */

// Сцена запускается, когда человек начал пользоваться страницей и блок рядом с экраном (ROS.whenNear)
// или нажал кнопку в легенде (ROS_GLOBE.start). Three.js загружается тогда же.
let renderer = null;
let starting = null;
let wantedBody = null; // тело, выбранное кнопкой, пока сцена ещё загружается («Аварии»)

function boot() {
  THREE = window.THREE;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (error) {
    renderer = null;
  }
  if (renderer) {
    init();
  } else {
    fallback();
  }
  document.dispatchEvent(new CustomEvent('ros:globe-ready'));
}

function start() {
  if (!starting) {
    starting = window.ROS.loadScript('js/vendor/three.classic.min.js').then(boot, boot);
  }
  return starting;
}

if (stage) {
  window.ROS_GLOBE = { ready: false, start };
  if (external) {
    stage.addEventListener('click', (event) => {
      const button = event.target.closest('.globe-body-btn');
      if (button) {
        wantedBody = button.dataset.body;
      }
    });
  }
  window.ROS.whenNear(stage, start);
}

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.className = 'globe-canvas';
  viewport.insertBefore(renderer.domElement, markersLayer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-5, 2.5, 6);
  scene.add(sun);

  /* ---------- Небесные тела ---------- */

  // Размеры и расстояния на сцене условные (это отмечено на странице).
  const BODIES = {
    earth: { radius: 1, position: new THREE.Vector3(-1.9, 0, 0), texture: 'img/textures/earth-bluemarble-2048.jpg', view: { lat: 20, lon: 40 } },
    moon: { radius: 0.32, orbit: 2.05, texture: 'img/textures/moon-lroc-color-2k.webp', bump: 'img/textures/moon-lola-elevation-1k.jpg', view: { lat: 5, lon: 0 } },
    mars: { radius: 0.62, position: new THREE.Vector3(2.4, 0, 0), texture: 'img/textures/mars-viking-1440.webp', view: { lat: 10, lon: -20 } },
  };

  // На «Авариях» Земля повёрнута к Южной Америке и Тихому океану: там места падения Марса-96 и Фобос-Грунта.
  if (external) {
    BODIES.earth.view = { lat: -25, lon: -80 };
  }

  const loader = new THREE.TextureLoader();
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  let pendingTextures = 0;
  let textureError = false;

  // При открытии с диска браузер не передаёт локальные файлы изображений в WebGL,
  // поэтому берём встроенные копии текстур из data/textures-embedded.js.
  const textureJobs = [];
  function startTextures() {
    if (window.location.protocol !== 'file:') {
      textureJobs.forEach((job) => job());
      return;
    }
    const script = document.createElement('script');
    script.src = 'data/textures-embedded.js';
    script.onload = () => textureJobs.forEach((job) => job());
    script.onerror = () => textureJobs.forEach((job) => job());
    document.head.appendChild(script);
  }

  function resolveTexture(url) {
    return (window.ROS_TEXTURES && window.ROS_TEXTURES[url.replace('.webp', '.jpg')]) || url;
  }

  function loadTexture(url, material, slot, isColor) {
    pendingTextures += 1;
    textureJobs.push(() => loader.load(resolveTexture(url), (texture) => {
      if (isColor) {
        texture.colorSpace = THREE.SRGBColorSpace;
      }
      texture.anisotropy = Math.min(8, maxAnisotropy);
      material[slot] = texture;
      if (slot === 'map') {
        // Цвет-заглушка нужен только до загрузки текстуры.
        material.color.set(0xffffff);
      }
      material.needsUpdate = true;
      textureDone();
    }, undefined, () => {
      textureError = true;
      textureDone();
    }));
  }

  function textureDone() {
    pendingTextures -= 1;
    if (pendingTextures === 0) {
      if (textureError) {
        setStatus('roversPage.scene.loadError');
      } else {
        statusEl.hidden = true;
      }
      requestRender();
    }
  }

  const fallbackColors = { earth: 0x2b5a8a, moon: 0x9a9a9a, mars: 0xb5532c };

  Object.entries(BODIES).forEach(([name, body]) => {
    const group = new THREE.Group();
    const segments = name === 'moon' ? 96 : 128;
    const geometry = new THREE.SphereGeometry(body.radius, segments, segments / 2);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
    material.color.set(fallbackColors[name]);
    loadTexture(body.texture, material, 'map', true);
    if (body.bump) {
      // Рельеф Луны по высотам LOLA, визуально усиленный.
      loadTexture(body.bump, material, 'bumpMap', false);
      material.bumpScale = 3;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.body = name;
    group.add(mesh);
    scene.add(group);
    body.group = group;
    body.mesh = mesh;
    body.material = material;
    setOrientation(body, body.view.lat, body.view.lon);
    if (body.position) {
      group.position.copy(body.position);
    }
  });

  startTextures();

  // Декоративная линия орбиты Луны в общем виде (не в масштабе).
  const orbitPoints = [];
  for (let i = 0; i <= 128; i += 1) {
    const a = (i / 128) * Math.PI * 2;
    orbitPoints.push(new THREE.Vector3(Math.cos(a) * BODIES.moon.orbit, 0, Math.sin(a) * BODIES.moon.orbit));
  }
  const orbitLine = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(orbitPoints),
    new THREE.LineBasicMaterial({ color: 0x8fa3d9, transparent: true, opacity: 0.28 })
  );
  orbitLine.position.copy(BODIES.earth.position);
  scene.add(orbitLine);

  // Пунктирное «кольцо космоса» у каждого тела (только в режиме внешних отметок):
  // на нём стоят условные отметки аварий, у которых нет точки на поверхности.
  const RING_K = 1.35;
  const rings = [];
  if (external) {
    Object.values(BODIES).forEach((body) => {
      const points = [];
      for (let i = 0; i <= 96; i += 1) {
        const a = (i / 96) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a) * body.radius * RING_K, Math.sin(a) * body.radius * RING_K, 0));
      }
      const ring = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineDashedMaterial({ color: 0x9aa3b5, dashSize: 0.03, gapSize: 0.03, transparent: true, opacity: 0.7 })
      );
      ring.computeLineDistances();
      body.group.add(ring);
      rings.push(ring);
    });
  }

  let moonAngle = -0.6;
  function placeMoon() {
    BODIES.moon.group.position.set(
      BODIES.earth.position.x + Math.cos(moonAngle) * BODIES.moon.orbit,
      0,
      BODIES.earth.position.z + Math.sin(moonAngle) * BODIES.moon.orbit
    );
  }
  placeMoon();

  // Ориентация: точка (lat, lon) обращена к камере (+Z).
  function setOrientation(body, lat, lon) {
    body.mesh.rotation.set(lat * DEG, -Math.PI / 2 - lon * DEG, 0);
  }

  function latLonToLocal(lat, lon, radius) {
    const phi = (90 - lat) * DEG;
    const theta = (lon + 180) * DEG;
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  /* ---------- Отметки аппаратов ---------- */

  const markers = [];
  const MIN_YEAR = 1959;
  const MAX_YEAR = new Date().getFullYear();
  let year = MAX_YEAR;

  function clearMarkers() {
    markers.forEach((m) => {
      m.anchor.parent.remove(m.anchor);
      m.button.remove();
      if (m.popup) {
        m.popup.remove();
      }
    });
    markers.length = 0;
  }

  // Идентификаторы объектов отметки: у аппаратов — все аппараты в точке, у внешних — одна запись.
  function markerIds(m) {
    return m.cluster ? m.cluster.items.map((i) => i.id) : [m.data.id];
  }

  function externalIcon(kind) {
    const icon = window.ROS_BodyGlobe && window.ROS_BodyGlobe.failureIcon ? window.ROS_BodyGlobe.failureIcon(kind) : '';
    return icon || '<span class="globe-marker-dot" aria-hidden="true"></span>';
  }

  function setExternalMarkers(list) {
    clearMarkers();
    (list || []).forEach((data) => {
      const body = BODIES[data.body];
      const onRing = data.space === true && typeof data.angle === 'number';
      if (!body || (!onRing && (typeof data.lat !== 'number' || typeof data.lon !== 'number'))) {
        return;
      }
      const anchor = new THREE.Object3D();
      if (onRing) {
        // Кольцо не вращается вместе с телом: отметка прикреплена к группе, а не к сфере.
        const r = body.radius * RING_K;
        anchor.position.set(Math.cos(data.angle * DEG) * r, Math.sin(data.angle * DEG) * r, 0);
        body.group.add(anchor);
      } else {
        anchor.position.copy(latLonToLocal(data.lat, data.lon, body.radius * 1.002));
        body.mesh.add(anchor);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'globe-marker globe-marker-icon' + (onRing ? ' is-space' : '');
      button.hidden = true;
      button.innerHTML = externalIcon(data.kind);
      button.setAttribute('aria-label', data.label || data.id);
      button.title = data.label || '';
      const marker = { body: data.body, anchor, button, data, space: onRing, inYear: true };
      button.addEventListener('click', () => openExternal(marker));
      markersLayer.appendChild(button);
      markers.push(marker);
    });
    if (selectedIds.length && !markers.some((m) => m.data.id === selectedIds[0])) {
      closeInfo(false);
    } else if (selectedIds.length) {
      // Панель уже открыта: обновляем её (например, авария только что раскрыта).
      openExternal(markers.find((m) => m.data.id === selectedIds[0]), { keepScroll: true });
    }
    updateMarkerStates();
  }

  function flash(id) {
    const m = markers.find((x) => !x.cluster && x.data.id === id);
    if (!m || reduceMotion.matches) {
      return;
    }
    m.button.classList.remove('is-new');
    void m.button.offsetWidth; // перезапуск CSS-анимации
    m.button.classList.add('is-new');
  }

  function showLabel(id, text, ms) {
    const m = markers.find((x) => !x.cluster && x.data.id === id);
    if (!m) {
      return;
    }
    if (m.popup) {
      m.popup.remove();
    }
    const popup = document.createElement('span');
    popup.className = 'globe-popup';
    popup.setAttribute('aria-hidden', 'true');
    popup.textContent = text;
    popup.hidden = true;
    markersLayer.appendChild(popup);
    m.popup = popup;
    requestRender();
    window.setTimeout(() => {
      if (m.popup === popup) {
        popup.remove();
        m.popup = null;
      }
    }, ms || 2000);
  }

  function buildMarkers() {
    if (external) {
      return;
    }
    clearMarkers();
    const vehicleItems = Array.from(document.querySelectorAll('.vehicle-item'));
    ['moon', 'mars'].forEach((bodyName) => {
      const body = BODIES[bodyName];
      const clusters = [];
      vehicleItems
        .filter((item) => item.dataset.body === bodyName && item.dataset.lat)
        .forEach((item) => {
          const lat = parseFloat(item.dataset.lat);
          const lon = parseFloat(item.dataset.lon);
          // Аппараты ближе 1° друг к другу (Surveyor 3 и ALSEP — 180 м) показываются одной отметкой.
          const near = clusters.find((c) => Math.abs(c.lat - lat) < 1 && Math.abs(c.lon - lon) < 1);
          const entry = {
            id: item.dataset.id,
            num: item.dataset.num,
            year: parseInt(item.dataset.year, 10) || null,
            name: item.querySelector('.vehicle-name').textContent,
          };
          if (near) {
            near.items.push(entry);
          } else {
            clusters.push({ lat, lon, items: [entry] });
          }
        });

      clusters.forEach((cluster) => {
        cluster.items.sort((a, b) => (parseInt(a.num, 10) || 0) - (parseInt(b.num, 10) || 0));
        const anchor = new THREE.Object3D();
        anchor.position.copy(latLonToLocal(cluster.lat, cluster.lon, body.radius * 1.002));
        body.mesh.add(anchor);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'globe-marker';
        button.hidden = true;
        button.setAttribute('lang', 'en');
        button.addEventListener('click', () => {
          openInfo(visibleItems(cluster).map((i) => i.id), cluster);
        });
        markersLayer.appendChild(button);
        markers.push({ body: bodyName, anchor, button, cluster });
      });
    });
    updateMarkerLabels();
    updateMarkerStates();
  }

  // Аппараты отметки, севшие не позже выбранного года (без года — всегда видны).
  function visibleItems(cluster) {
    return cluster.items.filter((i) => !i.year || i.year <= year);
  }

  function updateMarkerLabels() {
    markers.forEach((m) => {
      const items = visibleItems(m.cluster);
      m.inYear = items.length > 0;
      m.button.dataset.ids = items.map((i) => i.id).join(' ');
      m.button.setAttribute('aria-label', items.map((i) => i.name).join(', '));
      m.button.innerHTML = '<span class="globe-marker-dot" aria-hidden="true"></span>' +
        '<span class="globe-marker-num" aria-hidden="true">' + items.map((i) => i.num).join(', ') + '</span>';
    });
  }

  // Подписи тел в общем виде (дублируют доступные кнопки над сценой, поэтому скрыты от скринридеров).
  const bodyLabels = {};
  ['earth', 'moon', 'mars'].forEach((name) => {
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'globe-body-label';
    label.tabIndex = -1;
    label.setAttribute('aria-hidden', 'true');
    const span = document.createElement('span');
    span.setAttribute('data-i18n', 'roversPage.body.' + name);
    span.textContent = t('roversPage.body.' + name, name);
    label.appendChild(span);
    label.addEventListener('click', () => selectFromScene(name));
    markersLayer.appendChild(label);
    bodyLabels[name] = label;
  });

  /* ---------- Камера и переходы ---------- */

  let focus = 'overview';
  let zoom = 3.4;              // расстояние до тела в радиусах
  const ZOOM_MIN = 1.45;
  const ZOOM_MAX = 7;
  let overviewDistance = 8;
  const cameraTarget = new THREE.Vector3();
  const anim = { active: false };
  let autoRotate = !reduceMotion.matches;
  let markersOn = true;
  let selectedIds = [];
  let visibleIds = null;      // фильтр списка: null — все

  function overviewCamera() {
    // Камера немного сверху, чтобы орбита Луны читалась как эллипс и Луна реже закрывала Землю.
    return { position: new THREE.Vector3(0.25, overviewDistance * 0.32, overviewDistance), target: new THREE.Vector3(0.25, -0.1, 0) };
  }

  function focusCamera(name) {
    const body = BODIES[name];
    const target = body.group.position.clone();
    // В узкой вертикальной области отодвигаем камеру, чтобы тело помещалось по ширине.
    const fit = Math.max(1, 1.15 / camera.aspect);
    return { position: target.clone().add(new THREE.Vector3(0, 0, body.radius * zoom * fit)), target };
  }

  function desiredCamera() {
    return focus === 'overview' ? overviewCamera() : focusCamera(focus);
  }

  function moveCamera(instant) {
    const goal = desiredCamera();
    if (instant || reduceMotion.matches) {
      camera.position.copy(goal.position);
      cameraTarget.copy(goal.target);
      camera.lookAt(cameraTarget);
      anim.active = false;
    } else {
      anim.active = true;
      anim.start = performance.now();
      anim.duration = 900;
      anim.fromPos = camera.position.clone();
      anim.fromTarget = cameraTarget.clone();
      anim.toPos = goal.position;
      anim.toTarget = goal.target;
    }
    requestRender();
  }

  function updateVisibility() {
    Object.entries(BODIES).forEach(([name, body]) => {
      body.group.visible = focus === 'overview' || focus === name;
    });
    orbitLine.visible = focus === 'overview';
    rings.forEach((ring) => { ring.visible = focus !== 'overview'; });
  }

  function setFocus(name, options = {}) {
    if (name === focus && !options.force) {
      return;
    }
    focus = name;
    zoom = 3.4;
    closeInfo(false);
    if (external) {
      stage.dataset.focus = name;
      stage.querySelectorAll('.globe-body-btn').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.body === name));
      });
      const note = stage.querySelector('[data-overview-note]');
      if (note) {
        note.hidden = name !== 'overview';
      }
    }
    if (name !== 'overview') {
      const body = BODIES[name];
      if (!options.keepOrientation) {
        setOrientation(body, body.view.lat, body.view.lon);
      }
    }
    updateVisibility();
    moveCamera(options.instant);
  }

  function selectFromScene(name) {
    if (window.ROS_ROVERS) {
      window.ROS_ROVERS.selectBody(name, { fromGlobe: true });
    }
    setFocus(name);
  }

  document.addEventListener('ros:body-select', (event) => {
    setFocus(event.detail.body);
  });

  if (external) {
    stage.querySelectorAll('.globe-body-btn').forEach((button) => {
      button.addEventListener('click', () => setFocus(button.dataset.body));
    });
  }

  /* ---------- Поворот тела к аппарату ---------- */

  const rotAnim = { active: false };

  function rotateTo(body, lat, lon) {
    const targetX = lat * DEG;
    let targetY = -Math.PI / 2 - lon * DEG;
    const currentY = body.mesh.rotation.y;
    // Кратчайший путь по долготе.
    targetY = currentY + Math.atan2(Math.sin(targetY - currentY), Math.cos(targetY - currentY));
    if (reduceMotion.matches) {
      body.mesh.rotation.x = targetX;
      body.mesh.rotation.y = targetY;
      requestRender();
      return;
    }
    Object.assign(rotAnim, {
      active: true, body, start: performance.now(), duration: 900,
      fromX: body.mesh.rotation.x, fromY: currentY, toX: targetX, toY: targetY,
    });
    requestRender();
  }

  function focusVehicle(id) {
    const item = document.querySelector('.vehicle-item[data-id="' + id + '"]');
    if (!item) {
      return;
    }
    const bodyName = item.dataset.body;
    if (focus !== bodyName) {
      if (window.ROS_ROVERS) {
        window.ROS_ROVERS.selectBody(bodyName, { fromGlobe: true });
      }
      setFocus(bodyName, { keepOrientation: true });
    }
    const marker = markers.find((m) => m.cluster.items.some((i) => i.id === id));
    if (marker) {
      autoRotate = false;
      syncRotateButton();
      rotateTo(BODIES[bodyName], marker.cluster.lat, marker.cluster.lon);
      openInfo(marker.cluster.items.map((i) => i.id), marker.cluster);
    } else {
      openInfo([id], null);
    }
  }

  // Внешняя отметка: выбрать её тело, повернуть к точке и открыть панель.
  function focusMarker(id) {
    const m = markers.find((x) => !x.cluster && x.data.id === id);
    if (!m) {
      return false;
    }
    if (focus !== m.body) {
      setFocus(m.body, { keepOrientation: true });
    }
    if (!m.space) {
      autoRotate = false;
      syncRotateButton();
      rotateTo(BODIES[m.body], m.data.lat, m.data.lon);
    }
    openExternal(m);
    return true;
  }

  /* ---------- Информационная панель ---------- */

  // Панель внешней отметки: содержимое готовит страница (data.info).
  function openExternal(m, options = {}) {
    if (!m) {
      return;
    }
    const info = m.data.info || {};
    selectedIds = [m.data.id];
    infoEl.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'globe-info-head';
    const kicker = document.createElement('p');
    kicker.className = 'globe-info-kicker globe-info-kicker-icon';
    kicker.innerHTML = externalIcon(m.data.kind);
    kicker.appendChild(document.createTextNode(' ' + (info.kicker || '')));
    head.appendChild(kicker);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-ghost btn-small globe-info-close';
    close.appendChild(span('roversPage.info.close'));
    close.addEventListener('click', () => closeInfo(true));
    head.appendChild(close);
    infoEl.appendChild(head);

    const entry = document.createElement('div');
    entry.className = 'globe-info-entry';
    const title = document.createElement('h3');
    title.className = 'globe-info-title';
    title.id = 'globe-info-title';
    title.textContent = info.title || m.data.label || '';
    entry.appendChild(title);
    [['meta', 'globe-info-meta'], ['site', 'globe-info-site']].forEach(([key, cls]) => {
      if (info[key]) {
        const p = document.createElement('p');
        p.className = cls;
        p.textContent = info[key];
        entry.appendChild(p);
      }
    });
    if (info.action) {
      const actions = document.createElement('div');
      actions.className = 'globe-info-actions';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-primary btn-small';
      button.textContent = info.action.text;
      button.addEventListener('click', () => info.action.onClick());
      actions.appendChild(button);
      entry.appendChild(actions);
    }
    infoEl.appendChild(entry);
    infoEl.hidden = false;
    if (!options.keepScroll && window.matchMedia('(max-width: 63.99em)').matches) {
      infoEl.scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
    updateMarkerStates();
    requestRender();
  }

  function span(key) {
    const el = document.createElement('span');
    el.setAttribute('data-i18n', key);
    el.textContent = t(key);
    return el;
  }

  function openInfo(ids, cluster) {
    selectedIds = ids;
    infoEl.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'globe-info-head';
    const kicker = document.createElement('p');
    kicker.className = 'globe-info-kicker';
    if (ids.length > 1) {
      kicker.appendChild(span('roversPage.info.shared'));
    } else {
      const item = document.querySelector('.vehicle-item[data-id="' + ids[0] + '"]');
      kicker.appendChild(item.querySelector('.badge-type').cloneNode(true));
    }
    head.appendChild(kicker);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-ghost btn-small globe-info-close';
    close.appendChild(span('roversPage.info.close'));
    close.addEventListener('click', () => closeInfo(true));
    head.appendChild(close);
    infoEl.appendChild(head);

    ids.forEach((id, index) => {
      const item = document.querySelector('.vehicle-item[data-id="' + id + '"]');
      const card = item.querySelector('.vehicle-card');
      const entry = document.createElement('div');
      entry.className = 'globe-info-entry';

      const title = document.createElement('h3');
      title.className = 'globe-info-title';
      if (index === 0) {
        title.id = 'globe-info-title';
      }
      title.lang = 'en';
      title.textContent = card.querySelector('.vehicle-name').textContent;
      entry.appendChild(title);

      const mission = card.querySelector('.vehicle-mission').cloneNode(true);
      mission.className = 'globe-info-meta';
      entry.appendChild(mission);

      const shortEl = card.querySelector('.vehicle-short');
      if (shortEl) {
        const short = shortEl.cloneNode(true);
        short.className = 'globe-info-text';
        entry.appendChild(short);
      }

      const coords = card.querySelector('.vehicle-coords span');
      if (!coords && item.dataset.lat) {
        const site = document.createElement('p');
        site.className = 'globe-info-site';
        site.appendChild(span('roversPage.info.site'));
        site.appendChild(document.createTextNode(' ' + item.dataset.lat + ', ' + item.dataset.lon));
        entry.appendChild(site);
      } else if (coords) {
        const site = document.createElement('p');
        site.className = 'globe-info-site';
        site.appendChild(span('roversPage.info.site'));
        site.appendChild(document.createTextNode(' '));
        site.appendChild(coords.cloneNode(true));
        entry.appendChild(site);
      } else {
        const none = document.createElement('p');
        none.className = 'globe-info-site';
        none.appendChild(span('roversPage.panel.noCoords'));
        entry.appendChild(none);
      }

      const actions = document.createElement('div');
      actions.className = 'globe-info-actions';
      const details = document.createElement('a');
      details.href = card.querySelector('.vehicle-open').getAttribute('href');
      details.className = 'btn btn-primary btn-small';
      details.appendChild(span('roversPage.info.details'));
      const inList = document.createElement('button');
      inList.type = 'button';
      inList.className = 'btn btn-ghost btn-small';
      inList.appendChild(span('roversPage.info.inList'));
      inList.addEventListener('click', () => window.ROS_ROVERS && window.ROS_ROVERS.showInList(id));
      actions.appendChild(details);
      actions.appendChild(inList);
      entry.appendChild(actions);
      infoEl.appendChild(entry);
    });

    infoEl.hidden = false;
    // На узких экранах панель находится под сценой — показываем её.
    if (window.matchMedia('(max-width: 63.99em)').matches) {
      infoEl.scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
    if (window.ROS_ROVERS) {
      window.ROS_ROVERS.highlight(ids[0]);
    }
    updateMarkerStates();
    requestRender();
  }

  function closeInfo(returnFocus) {
    const wasOpen = !infoEl.hidden;
    infoEl.hidden = true;
    infoEl.innerHTML = '';
    const previous = selectedIds;
    selectedIds = [];
    updateMarkerStates();
    if (returnFocus && wasOpen && previous.length) {
      const marker = markers.find((m) => markerIds(m).indexOf(previous[0]) !== -1);
      if (marker && !marker.button.hidden) {
        marker.button.focus();
      } else {
        viewport.focus();
      }
    }
  }

  document.addEventListener('ros:vehicle-select', (event) => {
    const id = event.detail.id;
    selectedIds = [id];
    updateMarkerStates();
  });

  document.addEventListener('ros:filter-change', (event) => {
    visibleIds = event.detail.visible;
    updateMarkerStates();
  });

  function updateMarkerStates() {
    markers.forEach((m) => {
      const ids = markerIds(m);
      const active = ids.some((id) => selectedIds.indexOf(id) !== -1);
      m.button.classList.toggle('is-active', active);
      m.button.setAttribute('aria-pressed', String(active));
      const dim = visibleIds && m.body === focus && !ids.some((id) => visibleIds.indexOf(id) !== -1);
      m.button.classList.toggle('is-dim', Boolean(dim));
    });
    requestRender();
  }

  /* ---------- Управление: мышь, касание, колесо, клавиатура ---------- */

  const pointers = new Map();
  let dragMoved = false;
  let pinchStart = 0;
  let pinchZoom = zoom;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function rotateBy(dx, dy) {
    const list = focus === 'overview' ? Object.values(BODIES) : [BODIES[focus]];
    list.forEach((body) => {
      body.mesh.rotation.y += dx;
      if (focus !== 'overview') {
        body.mesh.rotation.x = Math.max(-1.3, Math.min(1.3, body.mesh.rotation.x + dy));
      }
    });
    requestRender();
  }

  function setZoom(value) {
    if (focus === 'overview') {
      return;
    }
    zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, value));
    moveCamera(true);
  }

  viewport.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) {
      return;
    }
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    dragMoved = false;
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchZoom = zoom;
    }
  });

  viewport.addEventListener('pointermove', (event) => {
    const p = pointers.get(event.pointerId);
    if (!p) {
      return;
    }
    const dx = event.clientX - p.x;
    const dy = event.clientY - p.y;
    p.x = event.clientX;
    p.y = event.clientY;
    if (Math.hypot(event.clientX - p.startX, event.clientY - p.startY) > 5) {
      dragMoved = true;
    }
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart > 0) {
        setZoom(pinchZoom * (pinchStart / distance));
      }
      return;
    }
    if (dragMoved) {
      rotateBy(dx * 0.006, dy * 0.006);
    }
  });

  function endPointer(event) {
    const p = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (pointers.size < 2) {
      pinchStart = 0;
    }
    if (p && !dragMoved && event.type === 'pointerup') {
      handleClick(event);
    }
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  function handleClick(event) {
    if (focus !== 'overview') {
      return;
    }
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(Object.values(BODIES).map((b) => b.mesh))[0];
    if (hit) {
      selectFromScene(hit.object.userData.body);
    }
  }

  // Колесо масштабирует только выбранное тело; в общем виде страница прокручивается как обычно.
  viewport.addEventListener('wheel', (event) => {
    if (focus === 'overview') {
      return;
    }
    event.preventDefault();
    setZoom(zoom * (event.deltaY > 0 ? 1.1 : 0.9));
  }, { passive: false });

  viewport.addEventListener('keydown', (event) => {
    const step = 0.12;
    switch (event.key) {
      case 'ArrowLeft': rotateBy(-step, 0); break;
      case 'ArrowRight': rotateBy(step, 0); break;
      case 'ArrowUp': rotateBy(0, -step); break;
      case 'ArrowDown': rotateBy(0, step); break;
      case '+': case '=': setZoom(zoom * 0.85); break;
      case '-': case '_': setZoom(zoom * 1.15); break;
      default: return;
    }
    event.preventDefault();
  });

  stage.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !infoEl.hidden) {
      closeInfo(true);
    }
  });

  /* ---------- Кнопки управления ---------- */

  const rotateButton = controlsEl.querySelector('[data-action="rotate"]');

  function syncRotateButton() {
    rotateButton.setAttribute('aria-pressed', String(autoRotate));
    const label = rotateButton.querySelector('span');
    const key = autoRotate ? 'roversPage.scene.pause' : 'roversPage.scene.play';
    label.setAttribute('data-i18n', key);
    label.textContent = t(key);
  }

  controlsEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }
    switch (button.dataset.action) {
      case 'zoom-in': setZoom(zoom * 0.8); break;
      case 'zoom-out': setZoom(zoom * 1.25); break;
      case 'rotate':
        autoRotate = !autoRotate;
        syncRotateButton();
        requestRender();
        break;
      case 'reset':
        zoom = 3.4;
        closeInfo(false);
        if (focus === 'overview') {
          Object.values(BODIES).forEach((body) => setOrientation(body, body.view.lat, body.view.lon));
        } else {
          const body = BODIES[focus];
          setOrientation(body, body.view.lat, body.view.lon);
        }
        moveCamera(false);
        break;
      default:
    }
  });

  markersToggle.addEventListener('change', () => {
    markersOn = markersToggle.checked;
    requestRender();
  });

  /* ---------- Машина времени на сцене ---------- */

  const timeBox = document.getElementById('globe-time');
  const slider = document.getElementById('globe-year');
  const yearOut = document.getElementById('globe-year-out');
  const playBtn = document.getElementById('globe-play');
  let playTimer = null;
  let movedBack = false;

  function markHistorian() {
    if (window.ROS && window.ROS.preview) {
      return;
    }
    try {
      if (window.localStorage.getItem('ros-badge-historian') !== '1') {
        window.localStorage.setItem('ros-badge-historian', '1');
        document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'historian' } }));
      }
    } catch (error) {
      /* хранилище недоступно — значок просто не запомнится */
    }
  }

  function setYear(value, byUser) {
    year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, value));
    slider.value = String(year);
    yearOut.textContent = String(year);
    slider.setAttribute('aria-valuetext', String(year));
    if (year < MAX_YEAR) {
      movedBack = true;
    } else if (byUser && movedBack) {
      markHistorian();
    }
    updateMarkerLabels();
    if (selectedIds.length && !selectedIds.some((id) => markers.some((m) => m.cluster && visibleItems(m.cluster).some((i) => i.id === id)))) {
      closeInfo(false);
    }
    requestRender();
  }

  function stopPlay() {
    if (playTimer) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.querySelector('span').setAttribute('data-i18n', 'roversPage.time.play');
    playBtn.querySelector('span').textContent = t('roversPage.time.play', 'Воспроизвести');
  }

  if (timeBox && slider) {
    slider.min = String(MIN_YEAR);
    slider.max = String(MAX_YEAR);
    timeBox.hidden = false;
    slider.addEventListener('input', () => {
      stopPlay();
      setYear(parseInt(slider.value, 10), true);
    });
    playBtn.addEventListener('click', () => {
      if (playTimer) {
        stopPlay();
        return;
      }
      if (year >= MAX_YEAR) {
        setYear(MIN_YEAR, false);
      }
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.querySelector('span').setAttribute('data-i18n', 'roversPage.time.pause');
      playBtn.querySelector('span').textContent = t('roversPage.time.pause', 'Пауза');
      playTimer = window.setInterval(() => {
        setYear(year + 1, true);
        if (year >= MAX_YEAR) {
          stopPlay();
        }
      }, reduceMotion.matches ? 1500 : 700);
    });
    // Начальное значение без перерисовки: цикл отрисовки объявлен ниже.
    slider.value = String(MAX_YEAR);
    yearOut.textContent = String(MAX_YEAR);
    slider.setAttribute('aria-valuetext', String(MAX_YEAR));
  }

  /* ---------- Размер и цикл отрисовки ---------- */

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height) {
      return;
    }
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // На узких экранах отодвигаем камеру, чтобы все три тела помещались.
    overviewDistance = 8 / Math.min(1, camera.aspect / 1.55);
    camera.updateProjectionMatrix();
    if (!anim.active) {
      moveCamera(true);
    }
  }
  new ResizeObserver(resize).observe(viewport);

  const worldPos = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const screenPos = new THREE.Vector3();

  function project(vector) {
    screenPos.copy(vector).project(camera);
    return {
      x: (screenPos.x * 0.5 + 0.5) * viewport.clientWidth,
      y: (-screenPos.y * 0.5 + 0.5) * viewport.clientHeight,
    };
  }

  const MIN_GAP = 22; // px: внешние отметки, оказавшиеся на экране слишком близко, раздвигаются

  function updateOverlay() {
    const placed = [];
    markers.forEach((m) => {
      // Отметки видны только у выбранного тела (в общем виде их нет).
      const show = markersOn && m.inYear && m.body === focus && !anim.active;
      let facing = 1;
      if (show && !m.space) {
        const body = BODIES[m.body];
        m.anchor.getWorldPosition(worldPos);
        normal.copy(worldPos).sub(body.group.position).normalize();
        toCamera.copy(camera.position).sub(worldPos).normalize();
        facing = normal.dot(toCamera);
      } else if (show) {
        m.anchor.getWorldPosition(worldPos);
      }
      // Отметки на обратной стороне тела скрыты (и недоступны с клавиатуры).
      if (!show || facing < 0.15) {
        m.button.hidden = true;
        if (m.popup) {
          m.popup.hidden = true;
        }
        return;
      }
      const p = project(worldPos);
      if (external) {
        placed.forEach((other) => {
          let dx = p.x - other.x;
          let dy = p.y - other.y;
          let dist = Math.hypot(dx, dy);
          if (dist < MIN_GAP) {
            if (dist < 0.5) {
              dx = 1;
              dy = 0;
              dist = 1;
            }
            p.x = other.x + (dx / dist) * MIN_GAP;
            p.y = other.y + (dy / dist) * MIN_GAP;
          }
        });
        placed.push(p);
      }
      const move = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      m.button.hidden = false;
      m.button.style.transform = move;
      m.button.style.opacity = String(Math.min(1, 0.35 + facing));
      if (m.popup) {
        m.popup.hidden = false;
        m.popup.style.transform = move;
      }
    });

    Object.entries(bodyLabels).forEach(([name, label]) => {
      if (focus !== 'overview' || anim.active) {
        label.hidden = true;
        return;
      }
      const body = BODIES[name];
      worldPos.copy(body.group.position).add(new THREE.Vector3(0, -body.radius - 0.12, 0));
      const p = project(worldPos);
      label.hidden = false;
      label.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
    });
  }

  let running = false;
  let inView = true;
  let needsRender = true;
  let lastTime = performance.now();

  function requestRender() {
    needsRender = true;
    if (!running && inView && !document.hidden) {
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function ease(x) {
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    let animating = false;

    if (autoRotate) {
      animating = true;
      if (focus === 'overview') {
        BODIES.earth.mesh.rotation.y += dt * 0.12;
        BODIES.mars.mesh.rotation.y += dt * 0.1;
        moonAngle += dt * 0.12;
        placeMoon();
      } else if (!rotAnim.active && pointers.size === 0) {
        BODIES[focus].mesh.rotation.y += dt * 0.08;
      }
    }

    if (rotAnim.active) {
      animating = true;
      const k = Math.min(1, (now - rotAnim.start) / rotAnim.duration);
      const e = ease(k);
      rotAnim.body.mesh.rotation.x = rotAnim.fromX + (rotAnim.toX - rotAnim.fromX) * e;
      rotAnim.body.mesh.rotation.y = rotAnim.fromY + (rotAnim.toY - rotAnim.fromY) * e;
      if (k === 1) {
        rotAnim.active = false;
      }
    }

    if (anim.active) {
      animating = true;
      const k = Math.min(1, (now - anim.start) / anim.duration);
      const e = ease(k);
      camera.position.lerpVectors(anim.fromPos, anim.toPos, e);
      cameraTarget.lerpVectors(anim.fromTarget, anim.toTarget, e);
      camera.lookAt(cameraTarget);
      if (k === 1) {
        anim.active = false;
      }
    } else if (focus !== 'overview') {
      // Камера следует за выбранным телом (Луна в общем виде движется по орбите).
      const goal = focusCamera(focus);
      camera.position.copy(goal.position);
      cameraTarget.copy(goal.target);
      camera.lookAt(cameraTarget);
    }

    renderer.render(scene, camera);
    updateOverlay();
    needsRender = false;

    if ((animating || needsRender) && inView && !document.hidden) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  // Не тратим ресурсы, когда сцена вне экрана или вкладка скрыта.
  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    if (inView) {
      requestRender();
    }
  }).observe(viewport);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      requestRender();
    }
  });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      autoRotate = false;
      syncRotateButton();
    }
  });

  /* ---------- Запуск ---------- */

  buildMarkers();
  document.addEventListener('ros:vehicles-ready', buildMarkers);

  controlsEl.hidden = false;
  syncRotateButton();
  resize();
  const initial = window.ROS_ROVERS ? window.ROS_ROVERS.currentBody() : wantedBody || 'overview';
  setFocus(initial, { instant: true, force: true });
  requestRender();

  window.ROS_GLOBE = {
    ready: true,
    focusVehicle,
    setFocus: (name) => setFocus(name),
    setMarkers: setExternalMarkers,
    focusMarker,
    flash,
    showLabel,
  };
}
})();
