/*
 * Rovers of Solar System — калькулятор «Ты на Луне и Марсе» (you.html, docs/you.md).
 *
 * Считает только на устройстве: введённые числа никуда не отправляются и не сохраняются
 * (ни в localStorage, ни в адресе страницы). Константы — из NASA NSSDCA и NIST, ссылки —
 * внизу страницы и в docs/you.md.
 */
(function () {
  'use strict';

  var form = document.getElementById('you-form');
  if (!form) {
    return;
  }

  // Ускорение свободного падения, м/с² (NSSDCA: Earth — «Surface gravity (mean)» 9.820,
  // Moon — 1.62, Mars — «Surface gravity (mean)» 3.73).
  var G = { earth: 9.82, moon: 1.62, mars: 3.73 };
  var EARTH_YEAR_DAYS = 365.242;   // NSSDCA Earth: tropical orbit period, сут
  var MARS_YEAR_DAYS = 686.98;     // NSSDCA Mars: sidereal orbit period, сут
  var SOL_HOURS = 24.6597;         // NSSDCA Mars: length of day (солнечные сутки), ч
  var MOON_KM = 384400;            // NSSDCA Moon: semimajor axis 0.3844·10⁶ км
  var MARS_MIN_KM = 54.6e6;        // NSSDCA Mars: distance from Earth, minimum
  var MARS_MAX_KM = 401.4e6;       // NSSDCA Mars: distance from Earth, maximum
  var LIGHT_KM_S = 299792.458;     // NIST CODATA 2022: скорость света (точно)
  var CAR_KMH = 100;

  var LIMITS = { mass: [10, 300], age: [1, 120], jump: [1, 150] };
  var DEFAULT_JUMP = 40;

  var errorEl = document.getElementById('you-error');
  var last = null;

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback;
  }

  // В казахском, как и в русском, дробную часть отделяет запятая, а разряды — пробел.
  // Не во всех браузерах есть правила для kk-KZ (бывает точка), поэтому числа для kk — по ru-RU.
  function locale() {
    return document.documentElement.lang === 'en' ? 'en-GB' : 'ru-RU';
  }

  function num(value, digits) {
    return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
  }

  function set(id, text) {
    var el = document.getElementById(id);
    if (el) {
      el.textContent = text;
    }
  }

  function unit(key, fallback) {
    return t('youPage.unit.' + key, fallback);
  }

  // Время в пути: до двух суток — в часах, до года — в сутках, дальше — в годах (с одной цифрой
  // после запятой: так подпись грамматически верна при любом числе — «160,2 суток», «62,3 года»).
  function duration(hours) {
    if (hours < 48) {
      return num(hours, 0) + ' ' + unit('h', 'ч');
    }
    var days = hours / 24;
    if (days < 365) {
      return num(days, 1) + ' ' + unit('days', 'суток');
    }
    return num(days / EARTH_YEAR_DAYS, 1) + ' ' + unit('years', 'года');
  }

  function signal(seconds) {
    if (seconds < 60) {
      return num(seconds, 2) + ' ' + unit('s', 'с');
    }
    var whole = Math.round(seconds);
    return num(Math.floor(whole / 60), 0) + ' ' + unit('min', 'мин') + ' ' + num(whole % 60, 0) + ' ' + unit('s', 'с');
  }

  function km(value) {
    if (value >= 1e6) {
      return num(value / 1e6, 1) + ' ' + unit('mkm', 'млн км');
    }
    return num(value, 0) + ' ' + unit('km', 'км');
  }

  function length(cm) {
    return cm >= 100 ? num(cm / 100, 2) + ' ' + unit('m', 'м') : num(cm, 0) + ' ' + unit('cm', 'см');
  }

  function renderTrips() {
    [['moon', MOON_KM], ['marsmin', MARS_MIN_KM], ['marsmax', MARS_MAX_KM]].forEach(function (row) {
      set('you-d-' + row[0], km(row[1]));
      set('you-car-' + row[0], duration(row[1] / CAR_KMH));
      set('you-sig-' + row[0], signal(row[1] / LIGHT_KM_S));
    });
    ['earth', 'moon', 'mars'].forEach(function (body) {
      set('you-g-' + body, num(G[body], 2) + ' ' + unit('ms2', 'м/с²'));
    });
  }

  function read(name) {
    var input = form.elements[name];
    var raw = String(input.value).replace(',', '.').trim();
    if (raw === '' && name === 'jump') {
      return DEFAULT_JUMP;
    }
    var value = Number(raw);
    var ok = raw !== '' && isFinite(value) && value >= LIMITS[name][0] && value <= LIMITS[name][1];
    input.setAttribute('aria-invalid', String(!ok));
    return ok ? value : null;
  }

  function calculate(showErrors) {
    var mass = read('mass');
    var age = read('age');
    var jump = read('jump');
    if (mass === null || age === null || jump === null) {
      if (showErrors) {
        errorEl.textContent = t('youPage.form.error', 'Проверь числа: масса — от 10 до 300 кг, возраст — от 1 до 120 лет, прыжок — от 1 до 150 см.');
      }
      return;
    }
    errorEl.textContent = '';
    last = { mass: mass, age: age, jump: jump };

    ['earth', 'moon', 'mars'].forEach(function (body) {
      var scale = mass * G[body] / G.earth;
      set('you-scale-' + body, (body === 'earth' ? '' : '≈ ') + num(scale, 1) + ' ' + unit('kg', 'кг'));
      set('you-mass-' + body, num(mass, 1) + ' ' + unit('kg', 'кг'));
      set('you-force-' + body, '≈ ' + num(mass * G[body], 0) + ' ' + unit('n', 'Н'));
      set('you-jump-' + body, (body === 'earth' ? '' : '≈ ') + length(jump * G.earth / G[body]));
    });

    var days = age * EARTH_YEAR_DAYS;
    set('you-mars-years', '≈ ' + num(days / MARS_YEAR_DAYS, 1));
    set('you-sols', '≈ ' + num(Math.round(days * 24 / SOL_HOURS), 0));
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    calculate(true);
    if (!errorEl.textContent) {
      document.dispatchEvent(new CustomEvent('ros:calculator'));
    }
  });
  form.addEventListener('input', function () {
    calculate(false);
  });

  // «Поделиться»: по умолчанию на картинке только общие факты; свои числа — если человек сам отметил.
  var shareBox = document.getElementById('you-share');
  var mine = document.getElementById('you-share-mine');
  if (shareBox && window.ROS_SHARE) {
    shareBox.appendChild(window.ROS_SHARE.button(function () {
      var eyebrow = t('youPage.title', 'Ты на Луне и Марсе');
      if (mine && mine.checked && last) {
        return {
          eyebrow: eyebrow,
          big: num(last.mass * G.moon / G.earth, 1) + ' ' + unit('kg', 'кг'),
          title: t('youPage.share.mineTitle', 'покажут весы на Луне'),
          lines: [
            t('youPage.share.mineMars', 'На Марсе:') + ' ' + num(last.mass * G.mars / G.earth, 1) + ' ' + unit('kg', 'кг'),
            t('youPage.age.years', 'Марсианских лет') + ': ' + num(last.age * EARTH_YEAR_DAYS / MARS_YEAR_DAYS, 1)
          ]
        };
      }
      return {
        eyebrow: eyebrow,
        big: '×' + num(G.moon / G.earth, 2),
        title: t('youPage.share.title', 'столько от земного веса покажут весы на Луне'),
        lines: [
          t('youPage.share.mars', 'На Марсе — ×0,38 от земного веса'),
          t('youPage.share.call', 'А сколько весишь ты? Посчитай!')
        ]
      };
    }));
  } else if (shareBox) {
    shareBox.hidden = true;
  }

  function renderAll() {
    renderTrips();
    calculate(false);
  }

  document.addEventListener('ros:langchange', renderAll);
  renderAll();
})();
