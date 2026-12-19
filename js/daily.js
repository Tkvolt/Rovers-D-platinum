/*
 * Rovers of Solar System — «Авария дня» и «Вопрос дня».
 *
 * Выбор зависит только от даты (местное время): у всех в один день одна и та же авария
 * и один и тот же вопрос. Номер дня считается от 1 января 1970 года; список отсортирован по id,
 * поэтому порядок не зависит от порядка записей в файле.
 *   Авария дня — из data/failures.json (только verified: true).
 *   Вопрос дня — из data/quiz.json (только draft: false).
 *
 * Открыть аварию дня (страницу failures/<id> в тот же день) — значит раскрыть её:
 * js/failure-page.js засчитывает расследование. Ответ на вопрос дня и открытие аварии дня
 * отмечают день в localStorage (ros-daily-days); 7 дней подряд — значок «Неделя без пропусков»
 * (js/progress.js). Ответ на вопрос дня запоминается до конца дня (ros-daily-question).
 *
 * Только в приложении (класс is-app) на главной есть ещё два блока:
 *   Стрик — сколько дней подряд отмечено в ros-daily-days (сегодня ещё не отмечено — ряд не прерван)
 *   и последние 7 дней;
 *   Факт дня — поле hook проверенного аппарата из data/vehicles.json, выбор тоже по дате.
 *
 * window.ROS_DAILY: today(), pickFailure(list), pickQuestion(list), markDay(),
 *                   renderFailure(container), renderQuestion(container).
 */
(function () {
  'use strict';

  var DAYS_KEY = 'ros-daily-days';
  var ANSWER_KEY = 'ros-daily-question';
  var MAX_DAYS = 366;
  // Разные сдвиги, чтобы авария и вопрос дня не шли «в ногу».
  var FAILURE_SALT = 0;
  var QUESTION_SALT = 11;
  var FACT_SALT = 5;

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function local(value) {
    if (!value || typeof value !== 'object') {
      return value || '';
    }
    return value[lang()] || value.ru || '';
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

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dayNumber(date) {
    var p = String(date).split('-');
    return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }

  function pick(list, salt) {
    if (!list.length) {
      return null;
    }
    var sorted = list.slice().sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
    var n = dayNumber(today()) + salt;
    return sorted[((n % sorted.length) + sorted.length) % sorted.length];
  }

  function pickFailure(failures) {
    return pick((failures || []).filter(function (f) { return f && f.verified; }), FAILURE_SALT);
  }

  function pickQuestion(questions) {
    return pick((questions || []).filter(function (q) { return q && q.draft === false; }), QUESTION_SALT);
  }

  function readJson(key, fallback) {
    try {
      var value = JSON.parse(window.localStorage.getItem(key));
      return value === null || value === undefined ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* хранилище недоступно — день просто не запомнится */
    }
  }

  // Отметить сегодняшний день (для значка за 7 дней подряд).
  function markDay() {
    var days = readJson(DAYS_KEY, []);
    if (!Array.isArray(days)) {
      days = [];
    }
    var d = today();
    if (days.indexOf(d) === -1) {
      days.push(d);
      days.sort();
      writeJson(DAYS_KEY, days.slice(-MAX_DAYS));
      document.dispatchEvent(new CustomEvent('ros:daily-day', { detail: { date: d } }));
    }
  }

  function getJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error(url + ': ' + response.status);
      }
      return response.json();
    });
  }

  /* ---------- Авария дня ---------- */

  function renderFailure(container) {
    if (!container) {
      return;
    }
    getJson('data/failures.json').then(function (data) {
      var item = pickFailure(data.failures);
      if (!item) {
        return;
      }
      function draw() {
        container.innerHTML = '';
        container.appendChild(el('p', 'eyebrow', t('daily.failureTitle', 'Авария дня')));
        var title = el('h3', 'daily-name', local(item.name) + (item.year ? ' (' + item.year + ')' : ''));
        container.appendChild(title);
        if (local(item.hook)) {
          container.appendChild(el('p', 'card-hook', local(item.hook)));
        }
        var link = el('a', 'btn btn-primary btn-small', t('daily.failureOpen', 'Открыть расследование'));
        link.href = window.ROS.url('failures.html#failure-' + item.id);
        container.appendChild(link);
        container.appendChild(el('p', 'hint', t('daily.failureNote', 'Открой аварию дня — расследование засчитается как раскрытое. Завтра будет новая.')));
      }
      draw();
      container.hidden = false;
      document.addEventListener('ros:langchange', draw);
    }).catch(function (error) {
      console.warn('[daily] авария дня не загружена:', error.message || error);
    });
  }

  /* ---------- Вопрос дня ---------- */

  function optionOrder(q) {
    if (window.ROS && window.ROS.seededOrder) {
      return window.ROS.seededOrder(q.options.length, 'daily-' + q.id);
    }
    return q.options.map(function (o, i) { return i; });
  }

  function renderQuestion(container) {
    if (!container) {
      return;
    }
    getJson('data/quiz.json').then(function (data) {
      var q = pickQuestion(data.questions);
      if (!q) {
        return;
      }
      var saved = readJson(ANSWER_KEY, null);
      var answer = saved && saved.date === today() && saved.id === q.id ? saved.answer : null;

      function draw(moveFocus) {
        container.innerHTML = '';
        container.appendChild(el('p', 'eyebrow', t('daily.questionTitle', 'Вопрос дня')));
        var heading = el('h3', 'daily-question', local(q.question));
        container.appendChild(heading);
        var group = el('div', 'daily-options');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', local(q.question));
        // Порядок вариантов перемешан по дате: одинаков у всех сегодня, правильный не всегда первый.
        optionOrder(q).forEach(function (i) {
          var opt = q.options[i];
          var b = el('button', 'btn lg-option', local(opt));
          b.type = 'button';
          if (answer !== null) {
            b.disabled = true;
            if (i === q.correct) {
              b.classList.add('is-right');
            } else if (i === answer) {
              b.classList.add('is-wrong');
            }
          }
          b.addEventListener('click', function () {
            answer = i;
            writeJson(ANSWER_KEY, { date: today(), id: q.id, answer: i });
            if (i === q.correct) {
              document.dispatchEvent(new CustomEvent('ros:quiz-right', { detail: { id: q.id } }));
            }
            markDay();
            draw(true);
          });
          group.appendChild(b);
        });
        container.appendChild(group);
        var result = el('div', 'daily-result');
        result.setAttribute('role', 'status');
        if (answer !== null) {
          var ok = answer === q.correct;
          var verdict = el('p', 'daily-verdict ' + (ok ? 'is-ok' : 'is-bad'), (ok ? '✓ ' : '✕ ') + (ok ? t('daily.right', 'Верно!') : t('daily.wrong', 'Не совсем.')));
          verdict.tabIndex = -1;
          result.appendChild(verdict);
          result.appendChild(el('p', '', local(q.explanation)));
          var more = el('p', 'hint');
          if (q.link) {
            var a = el('a', '', t('daily.more', 'Подробнее'));
            a.href = window.ROS.url(q.link);
            more.appendChild(a);
            more.appendChild(document.createTextNode(' · '));
          }
          if (q.source && q.source.url) {
            var src = el('a', 'ext-link', q.source.title || q.source.url);
            src.href = q.source.url;
            src.target = '_blank';
            src.rel = 'noopener';
            src.appendChild(el('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
            more.appendChild(document.createTextNode(t('daily.source', 'Источник:') + ' '));
            more.appendChild(src);
          }
          result.appendChild(more);
          result.appendChild(el('p', 'hint', t('daily.tomorrow', 'Завтра будет новый вопрос.')));
          if (moveFocus) {
            container.appendChild(result);
            verdict.focus();
            return;
          }
        }
        container.appendChild(result);
      }
      draw(false);
      container.hidden = false;
      document.addEventListener('ros:langchange', function () { draw(false); });
    }).catch(function (error) {
      console.warn('[daily] вопрос дня не загружен:', error.message || error);
    });
  }

  /* ---------- Факт дня (приложение) ---------- */

  function renderFact(container) {
    if (!container) {
      return;
    }
    getJson('data/vehicles.json').then(function (data) {
      var item = pick((data.vehicles || []).filter(function (v) { return v && v.verified && local(v.hook); }), FACT_SALT);
      if (!item) {
        return;
      }
      function draw() {
        container.innerHTML = '';
        container.appendChild(el('p', 'eyebrow', t('daily.factTitle', 'Факт дня')));
        container.appendChild(el('h3', 'daily-name', local(item.name)));
        container.appendChild(el('p', 'card-hook', local(item.hook)));
        var link = el('a', 'btn btn-ghost btn-small', t('daily.more', 'Подробнее'));
        link.href = window.ROS.url('rovers.html#vehicle-' + item.id);
        container.appendChild(link);
      }
      draw();
      container.hidden = false;
      document.addEventListener('ros:langchange', draw);
    }).catch(function (error) {
      console.warn('[daily] факт дня не загружен:', error.message || error);
    });
  }

  /* ---------- Стрик (приложение) ---------- */

  function dateFromNumber(n) {
    return new Date(n * 86400000).toISOString().slice(0, 10);
  }

  /*
   * Значки дней: семь планет Солнечной системы без Земли, по одной на день недели
   * (понедельник — Меркурий … воскресенье — Нептун, по порядку от Солнца).
   * Условные рисунки: размеры планет одинаковые, цвета близки к снимкам.
   */
  function planetIcon(weekday) {
    var R = 12;
    function disc(color, radius) {
      return '<circle cx="20" cy="20" r="' + (radius || R) + '" fill="' + color + '"/>';
    }
    function dot(x, y, r, color) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '"/>';
    }
    // Полоса облаков от y1 до y2 (от центра диска), края повторяют край планеты.
    function band(y1, y2, color, radius) {
      var rad = radius || R;
      var a = Math.sqrt(rad * rad - y1 * y1).toFixed(2);
      var b = Math.sqrt(rad * rad - y2 * y2).toFixed(2);
      var arc = 'A' + rad + ' ' + rad + ' 0 0 1 ';
      return '<path fill="' + color + '" d="M' + (20 - a) + ' ' + (20 + y1) + 'H' + (20 + +a) + arc + (20 + +b) + ' ' + (20 + y2) +
        'H' + (20 - b) + arc + (20 - a) + ' ' + (20 + y1) + 'z"/>';
    }
    var art = [
      // Вс — Нептун
      disc('#4f86e8') + band(-5, -2, '#78a6f2') + band(4, 6, '#3f70cf') + '<ellipse cx="16.5" cy="21" rx="3" ry="1.5" fill="#2f57a8"/>',
      // Пн — Меркурий
      disc('#a9a39b') + dot(16, 15.5, 2.6, '#8a847d') + dot(24, 19, 1.8, '#8a847d') + dot(18, 24.5, 2, '#8a847d') + dot(25, 25.5, 1.3, '#c4beb6'),
      // Вт — Венера
      disc('#ecd39b') + band(-7, -4, '#f6e6bf') + band(-1, 2, '#dcbc7c') + band(5, 7.5, '#f6e6bf'),
      // Ср — Марс
      disc('#d2693c') + band(-12, -10, '#f7efe8') + '<path d="M11 19c3-3 6 1 9-1s5-2 8 0c-2 4-6 3-9 4s-6 0-8-3z" fill="#9c4526"/>' + dot(16, 26, 1.7, '#e48a5e'),
      // Чт — Юпитер
      disc('#e7cfae') + band(-8, -5.5, '#b98256') + band(-2.5, 0.5, '#c08a5e') + band(6, 8, '#b98256') +
        '<ellipse cx="24" cy="23.4" rx="3" ry="1.9" fill="#c4502f"/>',
      // Пт — Сатурн
      '<g transform="rotate(-18 20 20)"><path d="M4 20a16 5 0 0 1 32 0" fill="none" stroke="#b79a66" stroke-width="2.6"/>' +
        disc('#e9d19b', 9.5) + band(-5, -3, '#d3b377', 9.5) + band(1, 3, '#d3b377', 9.5) +
        '<path d="M4 20a16 5 0 0 0 32 0" fill="none" stroke="#d9bd85" stroke-width="2.6"/></g>',
      // Сб — Уран
      disc('#9fe0e4') + band(-12, -8, '#c3f0f1') + band(6, 12, '#86cdd3')
    ][weekday];
    // Тень с правой стороны делает диск объёмным; у Сатурна диск меньше.
    var rad = weekday === 5 ? 9.5 : R;
    var edge = (rad * 0.72).toFixed(2);
    var shade = '<path fill="#0b1020" fill-opacity="0.28" d="M' + (20 + +edge * 0.35).toFixed(2) + ' ' + (20 - rad * 0.94).toFixed(2) +
      'A' + rad + ' ' + rad + ' 0 0 1 ' + (20 + +edge * 0.35).toFixed(2) + ' ' + (20 + rad * 0.94).toFixed(2) +
      'A' + (rad * 1.35).toFixed(2) + ' ' + (rad * 1.35).toFixed(2) + ' 0 0 0 ' + (20 + +edge * 0.35).toFixed(2) + ' ' + (20 - rad * 0.94).toFixed(2) + 'z"/>';
    return '<svg viewBox="' + (weekday === 5 ? '3 3 34 34' : '6 6 28 28') + '" focusable="false">' + art + (weekday === 5 ? '' : shade) + '</svg>';
  }

  function renderStreak(container) {
    if (!container) {
      return;
    }
    function draw() {
      var days = readJson(DAYS_KEY, []);
      days = Array.isArray(days) ? days : [];
      var now = dayNumber(today());
      function done(n) {
        return days.indexOf(dateFromNumber(n)) !== -1;
      }
      // Сегодняшний день ещё не отмечен — считаем ряд до вчерашнего.
      var count = 0;
      for (var n = done(now) ? now : now - 1; done(n); n--) {
        count++;
      }
      container.innerHTML = '';
      container.appendChild(el('h3', 'eyebrow', t('daily.streakTitle', 'Твой стрик')));
      var line = el('p', 'streak-count', t('daily.streakDays', 'Дней подряд:') + ' ');
      line.appendChild(el('strong', '', String(count)));
      container.appendChild(line);
      var names = t('daily.weekdays', 'Вс,Пн,Вт,Ср,Чт,Пт,Сб').split(',');
      var list = el('ul', 'streak-week');
      for (var d = now - 6; d <= now; d++) {
        var li = el('li', (done(d) ? 'is-done' : '') + (d === now ? ' is-today' : ''));
        var weekday = new Date(d * 86400000).getUTCDay();
        li.appendChild(el('span', '', names[weekday]));
        var mark = el('span', 'streak-mark');
        mark.innerHTML = planetIcon(weekday);
        if (done(d)) {
          mark.appendChild(el('span', 'streak-check', '✓'));
        }
        mark.setAttribute('aria-hidden', 'true');
        li.appendChild(mark);
        li.appendChild(el('span', 'visually-hidden', ' — ' + (done(d) ? t('daily.dayDone', 'засчитан') : t('daily.dayMissed', 'не засчитан'))));
        list.appendChild(li);
      }
      container.appendChild(list);
      container.appendChild(el('p', 'hint', done(now) ?
        t('daily.streakDone', 'Сегодня засчитано. Возвращайся завтра!') :
        t('daily.streakTodo', 'Ответь на вопрос дня или открой аварию дня — и сегодняшний день засчитается.')));
      var cloud = window.ROS_CLOUD;
      if (cloud && cloud.configured() && !cloud.hasSession()) {
        var login = el('a', '', t('daily.streakLogin', 'Войди, чтобы стрик сохранялся в аккаунте'));
        login.href = window.ROS.url('account.html#login');
        container.appendChild(login);
      }
    }
    draw();
    container.hidden = false;
    document.addEventListener('ros:daily-day', draw);
    document.addEventListener('ros:cloud-synced', draw);   // дни с других устройств (js/cloud.js)
    document.addEventListener('ros:langchange', draw);
    // Возврат кнопкой «Назад» с открытой аварии дня: страница берётся из памяти, счёт обновляем.
    window.addEventListener('pageshow', draw);

    // Приложение могло пролежать открытым до следующего дня — показываем новый вопрос и факты.
    var openedOn = today();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && today() !== openedOn) {
        window.location.reload();
      }
    });
  }

  window.ROS_DAILY = {
    today: today,
    pickFailure: pickFailure,
    pickQuestion: pickQuestion,
    markDay: markDay,
    renderFailure: renderFailure,
    renderQuestion: renderQuestion
  };

  renderFailure(document.getElementById('daily-failure'));
  renderQuestion(document.getElementById('daily-question'));
  if (document.documentElement.classList.contains('is-app')) {
    renderStreak(document.getElementById('daily-streak'));
    renderFact(document.getElementById('daily-fact'));
    // В приложении сначала вопрос (он продолжает стрик), потом факты.
    var question = document.getElementById('daily-question');
    if (question) {
      question.parentNode.prepend(question);
    }
  }
})();
