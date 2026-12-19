/*
 * Rovers of Solar System — «Миссии других участников» на вкладке «Конструктор» (docs/account.md, раздел 7.3).
 *
 * Показывает последние публичные миссии из представления public_missions (Supabase):
 * название, тело и итог модели, без никнеймов. Названия, не прошедшие фильтр недопустимых
 * слов (js/name-filter.js, data/blocked-words.json), не показываются.
 * «Пожаловаться» — только у чужих миссий и только после входа (функция report_mission).
 * Если вход не настроен (js/config.js), блок остаётся скрытым.
 */
(function () {
  'use strict';

  var CLOUD = window.ROS_CLOUD;
  var FILTER = window.ROS_NAME_FILTER;
  var section = document.getElementById('ctor-public');
  var list = document.getElementById('ctor-public-list');
  var status = document.getElementById('ctor-public-status');
  if (!section || !CLOUD || !CLOUD.configured() || !FILTER) {
    return;
  }

  var LIMIT = 20;
  var missions = [];
  var blocked = [];
  var loaded = false;
  var failed = false;

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function fill(template, map) {
    return String(template).replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(map, name) ? map[name] : match;
    });
  }

  function num(value) {
    var lang = document.documentElement.lang || 'ru';
    var locale = lang === 'kk' ? 'kk-KZ' : lang === 'en' ? 'en-GB' : 'ru-RU';
    return Number(value).toLocaleString(locale, { maximumFractionDigits: 0 });
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    return node;
  }

  function acceptable(m) {
    return m && typeof m.id === 'string' && (m.body === 'moon' || m.body === 'mars') &&
      m.result && typeof m.result === 'object' && FILTER.check(m.name, blocked).ok;
  }

  function outcome(result) {
    if (result.landed) {
      return fill(t('constructorPage.public.landed', 'посадка удалась · {days} земных суток · очки: {points}'), {
        days: num(result.days || 0), points: num(result.points || 0)
      });
    }
    return t('constructorPage.public.crashed', 'посадка не удалась');
  }

  function reportMission(m, button) {
    if (!CLOUD.hasSession()) {
      status.textContent = '';
      var p = element('span', '', t('constructorPage.public.loginToReport', 'Чтобы пожаловаться, войди в аккаунт:') + ' ');
      var a = element('a', '', t('nav.account', 'Профиль'));
      a.href = window.ROS.url('account.html');
      status.appendChild(p);
      status.appendChild(a);
      return;
    }
    window.ROS.confirm(fill(t('constructorPage.public.reportConfirm', 'Пожаловаться на миссию «{name}»? После нескольких жалоб она скрывается, а команда её проверяет.'), { name: m.name })).then(function (yes) {
      if (yes) {
        sendReport(m, button);
      }
    });
  }

  function sendReport(m, button) {
    button.disabled = true;
    CLOUD.report(m.id).then(function () {
      missions = missions.filter(function (x) { return x.id !== m.id; });
      render();
      status.textContent = t('constructorPage.public.reported', 'Спасибо, жалоба отправлена. Миссия скрыта у тебя на странице.');
    }, function (error) {
      button.disabled = false;
      var notReportable = error && /mission_not_reportable/.test(String(error.message || ''));
      status.textContent = notReportable
        ? t('constructorPage.public.reportGone', 'На эту миссию уже нельзя пожаловаться: её скрыли или сделали личной.')
        : t('constructorPage.public.reportError', 'Не удалось отправить жалобу. Проверь подключение к интернету и попробуй ещё раз.');
    });
  }

  function render() {
    list.innerHTML = '';
    if (!loaded) {
      return;
    }
    section.hidden = false;
    if (failed) {
      status.textContent = t('constructorPage.public.loadError', 'Не удалось загрузить миссии других участников. Проверь подключение к интернету.');
      return;
    }
    var shown = missions.filter(acceptable);
    if (!shown.length) {
      list.appendChild(element('li', 'hint', t('constructorPage.public.empty', 'Пока никто не поделился миссией. Сохрани свою и отметь «Показывать всем» в «Профиле».')));
      return;
    }
    shown.forEach(function (m) {
      var li = element('li', 'acc-mission');
      li.appendChild(element('p', 'acc-mission-name', FILTER.check(m.name, blocked).value));
      li.appendChild(element('p', 'hint', t('constructorPage.bodyName.' + m.body, m.body) + ' · ' + outcome(m.result)));
      var row = element('div', 'acc-mission-actions');
      if (m.params && window.ROS_PROGRESS) {
        var open = element('a', 'btn btn-ghost btn-small', t('constructorPage.public.open', 'Открыть в конструкторе'));
        open.href = window.ROS.url('constructor.html') + '?mission=' + window.ROS_PROGRESS.encodeMission(m.params);
        row.appendChild(open);
      }
      if (m.mine) {
        row.appendChild(element('span', 'hint', t('constructorPage.public.mine', 'Это твоя миссия')));
      } else {
        var report = element('button', 'btn btn-ghost btn-small', t('constructorPage.public.report', 'Пожаловаться'));
        report.type = 'button';
        report.setAttribute('aria-label', fill(t('constructorPage.public.reportLabel', 'Пожаловаться на миссию «{name}»'), { name: m.name }));
        report.addEventListener('click', function () { reportMission(m, report); });
        row.appendChild(report);
      }
      li.appendChild(row);
      list.appendChild(li);
    });
  }

  function load() {
    Promise.all([
      fetch('data/blocked-words.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      CLOUD.publicMissions(LIMIT)
    ]).then(function (res) {
      blocked = res[0] && Array.isArray(res[0].words) ? res[0].words : [];
      missions = Array.isArray(res[1]) ? res[1] : [];
      failed = false;
    }, function (error) {
      console.warn('[public-missions]', error && error.message ? error.message : error);
      failed = true;
    }).then(function () {
      loaded = true;
      render();
    });
  }

  document.addEventListener('ros:langchange', render);
  load();
})();
