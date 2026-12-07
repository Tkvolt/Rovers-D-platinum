/*
 * Rovers of Solar System — «Авария дня» и «Вопрос дня».
 *
 * Выбор зависит только от даты (местное время): у всех в один день одна и та же авария
 * и один и тот же вопрос. Номер дня считается от 1 января 1970 года; список отсортирован по id,
 * поэтому порядок не зависит от порядка записей в файле.
 *   Авария дня — из data/failures.json (только verified: true).
 *   Вопрос дня — из data/quiz.json (только draft: false).
 *
 * Открыть аварию дня (failures.html#failure-<id> в тот же день) — значит раскрыть её:
 * js/failures.js засчитывает расследование. Ответ на вопрос дня и открытие аварии дня
 * отмечают день в localStorage (ros-daily-days); 7 дней подряд — значок «Неделя без пропусков»
 * (js/progress.js). Ответ на вопрос дня запоминается до конца дня (ros-daily-question).
 *
 * window.ROS_DAILY: today(), pickFailure(list), pickQuestion(list), markDay(),
 *                   renderFailure(container), renderQuestion(container).
 */
(function () {
  'use strict';

  var DAYS_KEY = 'ros-daily-days';
  var ANSWER_KEY = 'ros-daily-question';
  var MAX_DAYS = 60;
  // Разные сдвиги, чтобы авария и вопрос дня не шли «в ногу».
  var FAILURE_SALT = 0;
  var QUESTION_SALT = 11;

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
        link.href = 'failures.html#failure-' + item.id;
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
            a.href = q.link;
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
})();
