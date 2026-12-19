/*
 * Rovers of Solar System — викторина (quiz.html).
 *
 * Банк вопросов — data/quiz.json (формат — docs/SPEC.md, раздел 4.7; правила — docs/quiz.md).
 * Перед попыткой выбирается тема (MODES):
 *   mixed   — «Смешанный», по умолчанию: 5 вопросов про аварии + 5 про аппараты;
 *   vehicle — «Аппараты»: 10 вопросов category: vehicle;
 *   failure — «Аварии»: 10 вопросов category: failure.
 * Вопросы без повторов, порядок вопросов и вариантов перемешивается.
 * Вопросы с draft: true и неполные вопросы не показываются.
 * Если готовых вопросов темы меньше 10, «Аппараты» и «Аварии» показывают сколько есть
 * и честно об этом пишут. «Смешанный» в переходном режиме добирает недостающее
 * общими вопросами (category: general) с пометкой.
 *
 * Итог попытки сохраняется в localStorage (ключ ros-quiz, формат — js/progress.js).
 * Режим предпросмотра (?preview=1, window.ROS.preview): в банк попадают и черновики
 * (draft: true) с заполненными текстами, у них пометка «Черновик»; итог не сохраняется.
 */
(function () {
  'use strict';

  var DATA_URL = 'data/quiz.json';
  var PROGRESS_KEY = 'ros-quiz';
  var PER_CATEGORY = 5;
  var ATTEMPT_SIZE = 10;
  var MODES = ['mixed', 'vehicle', 'failure'];
  var DEFAULT_MODE = 'mixed';
  var PREVIEW = !!(window.ROS && window.ROS.preview);

  var app = document.getElementById('quiz-app');
  var note = document.getElementById('quiz-note');
  var errorEl = document.getElementById('quiz-error');
  if (!app) {
    return;
  }

  var bank = [];
  var attempt = [];      // [{ q, order }]: order — исходные номера вариантов в показанном порядке
  var index = 0;
  var answers = {};      // номер вопроса в попытке → исходный номер выбранного варианта
  var phase = 'start';   // start → question → result
  var mode = DEFAULT_MODE;
  var transitional = false;
  var saved = false;

  /* ---------- Тексты ---------- */

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function fill(template, map) {
    return String(template).replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(map, name) ? map[name] : match;
    });
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function local(value) {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return value[lang()] || value.ru || '';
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

  /* ---------- Банк вопросов ---------- */

  function isPublished(q) {
    if (!q || (q.draft !== false && !PREVIEW) || !q.question || !q.question.ru || !Array.isArray(q.options)) {
      return false;
    }
    var minOptions = q.category === 'general' ? 2 : 4;
    var filled = q.options.filter(function (option) { return option && option.ru; }).length;
    return filled === q.options.length && q.options.length >= minOptions &&
      typeof q.correct === 'number' && q.correct >= 0 && q.correct < q.options.length;
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pool(category) {
    return shuffle(bank.filter(function (q) { return q.category === category && isPublished(q); }));
  }

  function readyCount(category) {
    return bank.filter(function (q) { return q.category === category && isPublished(q); }).length;
  }

  // Сколько вопросов получит попытка в теме и можно ли её начать.
  function modeInfo(name) {
    if (name === 'mixed') {
      var main = Math.min(PER_CATEGORY, readyCount('failure')) + Math.min(PER_CATEGORY, readyCount('vehicle'));
      var total = Math.min(ATTEMPT_SIZE, main + readyCount('general'));
      return { ready: main, total: total, available: total > 0 };
    }
    var ready = Math.min(ATTEMPT_SIZE, readyCount(name));
    return { ready: ready, total: ready, available: ready > 0 };
  }

  function buildAttempt() {
    var chosen;
    if (mode === 'mixed') {
      chosen = pool('failure').slice(0, PER_CATEGORY).concat(pool('vehicle').slice(0, PER_CATEGORY));
      transitional = chosen.length < ATTEMPT_SIZE;
      if (transitional) {
        chosen = chosen.concat(pool('general').slice(0, ATTEMPT_SIZE - chosen.length));
      }
    } else {
      // Строгая тема: только вопросы этой категории, без добора общими.
      chosen = pool(mode).slice(0, ATTEMPT_SIZE);
      transitional = false;
    }
    attempt = shuffle(chosen).map(function (q) {
      return { q: q, order: shuffle(q.options.map(function (option, i) { return i; })) };
    });
    index = 0;
    answers = {};
    phase = 'question';
    saved = false;
    note.hidden = !transitional || !attempt.length;
  }

  function modeName(name) {
    return t('quiz.mode.' + name + '.title', name);
  }

  // Честная пометка для темы, где готовых вопросов меньше 10.
  function shortNote() {
    if (mode === 'mixed' || attempt.length >= ATTEMPT_SIZE) {
      return null;
    }
    return element('p', 'notice quiz-note', fill(t('quiz.shortAttempt',
      'В теме «{mode}» пока готово только {count} из 10 вопросов, поэтому попытка короче. В звание и лучший результат темы она не засчитывается.'), {
      mode: modeName(mode), count: String(attempt.length)
    }));
  }

  /* ---------- Выбор темы ---------- */

  function renderStart() {
    note.hidden = true;
    var title = element('h2', '', t('quiz.chooseTitle', 'Выбери тему'));
    title.id = 'quiz-start-title';
    title.tabIndex = -1;
    app.appendChild(title);
    app.appendChild(element('p', '', t('quiz.chooseLead', 'Выбери, о чём будут вопросы. Тему можно сменить после каждой попытки.')));

    var list = element('ul', 'quiz-modes');
    MODES.forEach(function (name) {
      var info = modeInfo(name);
      var li = element('li', 'quiz-mode' + (name === DEFAULT_MODE ? ' is-default' : ''));
      var descId = 'quiz-mode-desc-' + name;
      var button = element('button', 'btn ' + (name === DEFAULT_MODE ? 'btn-primary' : 'btn-ghost'), modeName(name));
      button.type = 'button';
      button.setAttribute('aria-describedby', descId);
      button.disabled = !info.available;
      button.addEventListener('click', function () {
        mode = name;
        buildAttempt();
        render('prompt');
      });
      li.appendChild(button);
      var desc = element('div', 'quiz-mode-desc');
      desc.id = descId;
      desc.appendChild(element('p', '', t('quiz.mode.' + name + '.desc', '')));
      var status;
      if (!info.available) {
        status = t('quiz.modeEmpty', 'Вопросы этой темы ещё готовятся.');
      } else if (name === 'mixed' && info.ready < ATTEMPT_SIZE) {
        status = t('quiz.modeMixedFill', 'Пока часть вопросов — из общего набора.');
      } else if (info.total < ATTEMPT_SIZE) {
        status = fill(t('quiz.modeFewer', 'Готово {count} из 10 вопросов.'), { count: String(info.total) });
      } else {
        status = t('quiz.modeReady', '10 вопросов.');
      }
      if (name === DEFAULT_MODE) {
        status = t('quiz.modeDefault', 'По умолчанию.') + ' ' + status;
      }
      desc.appendChild(element('p', 'quiz-mode-status', status));
      li.appendChild(desc);
      list.appendChild(li);
    });
    app.appendChild(list);
    return title;
  }

  /* ---------- Прогресс ---------- */

  function score(filter) {
    var result = { right: 0, total: 0 };
    attempt.forEach(function (entry, i) {
      if (filter && entry.q.category !== filter) {
        return;
      }
      result.total += 1;
      if (answers[i] === entry.q.correct) {
        result.right += 1;
      }
    });
    return result;
  }

  function isFull() {
    return !transitional && attempt.length === ATTEMPT_SIZE;
  }

  function saveProgress() {
    if (saved || PREVIEW) {
      return;
    }
    saved = true;
    var all = score();
    var vehicle = score('vehicle');
    var full = isFull();
    try {
      var data = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) || '{}') || {};
      data.attempts = (data.attempts || 0) + 1;
      // Лучший результат темы — только по полной попытке из 10 вопросов этой темы
      // (не переходной и не укороченной). best — лучший из всех тем, по нему считается звание.
      if (full) {
        var byMode = data.bestByMode && typeof data.bestByMode === 'object' ? data.bestByMode : {};
        if (typeof byMode[mode] !== 'number' || all.right > byMode[mode]) {
          byMode[mode] = all.right;
        }
        data.bestByMode = byMode;
        if (typeof data.best !== 'number' || all.right > data.best) {
          data.best = all.right;
        }
      }
      // «Знаток роверов»: в одной попытке любой темы не меньше 5 вопросов про аппараты и все верные.
      if (vehicle.total >= PER_CATEGORY && vehicle.right === vehicle.total) {
        data.roverExpert = true;
      }
      data.last = { right: all.right, total: all.total, mode: mode, full: full };
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
    } catch (error) {
      /* Хранилище недоступно — результат просто не запомнится. */
    }
    document.dispatchEvent(new CustomEvent('ros:quiz-finished', { detail: {
      right: all.right, total: all.total, mode: mode,
      rightIds: attempt.filter(function (entry, i) { return answers[i] === entry.q.correct; }).map(function (entry) { return entry.q.id; })
    } }));
  }

  /* ---------- Вопрос ---------- */

  function badge(text) {
    return element('span', 'badge badge-type', text);
  }

  function moreLink(q) {
    if (!q.link) {
      return null;
    }
    var link = element('a', 'quiz-more', t('quiz.more', 'Прочитать подробнее'));
    link.href = window.ROS.url(q.link);
    return link;
  }

  function sourceLine(q) {
    if (!q.source || !q.source.url) {
      return null;
    }
    var p = element('p', 'quiz-source', t('quiz.source', 'Источник:') + ' ');
    var a = element('a', 'ext-link', q.source.title || q.source.url);
    a.href = q.source.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(element('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
    p.appendChild(a);
    return p;
  }

  function renderQuestion(focusTarget) {
    var entry = attempt[index];
    var q = entry.q;
    var answered = Object.prototype.hasOwnProperty.call(answers, index);

    var short = shortNote();
    if (short && index === 0) {
      app.appendChild(short);
    }
    app.appendChild(element('p', 'quiz-progress', fill(t('quiz.progressMode', '{mode} · вопрос {current} из {total}'), {
      mode: modeName(mode), current: String(index + 1), total: String(attempt.length)
    })));

    var meta = element('p', 'quiz-meta');
    meta.appendChild(badge(t('quiz.cat.' + q.category, q.category)));
    if (q.level) {
      meta.appendChild(badge(t('quiz.level.' + q.level, q.level)));
    }
    if (q.draft !== false) {
      var draftBadge = badge(t('preview.draft', 'Черновик'));
      draftBadge.classList.add('badge-unverified');
      meta.appendChild(draftBadge);
    }
    app.appendChild(meta);

    var form = element('form');
    var fieldset = element('fieldset', 'quiz-options');
    var legend = element('legend', 'quiz-prompt', local(q.question));
    legend.tabIndex = -1;
    fieldset.appendChild(legend);
    entry.order.forEach(function (original, shownIndex) {
      var id = 'quiz-answer-' + index + '-' + shownIndex;
      var label = element('label', 'quiz-option');
      label.setAttribute('for', id);
      var input = element('input');
      input.type = 'radio';
      input.name = 'answer';
      input.id = id;
      input.value = String(original);
      input.disabled = answered;
      input.checked = answered && answers[index] === original;
      label.appendChild(input);
      var text = element('span', '', local(q.options[original]));
      label.appendChild(text);
      if (answered && original === q.correct) {
        label.classList.add('is-correct');
        label.appendChild(element('span', 'answer-mark', ' — ' + t('quiz.correctMark', 'верный ответ')));
      } else if (answered && original === answers[index]) {
        label.classList.add('is-wrong');
        label.appendChild(element('span', 'answer-mark', ' — ' + t('quiz.yourMark', 'твой ответ')));
      }
      fieldset.appendChild(label);
    });
    form.appendChild(fieldset);

    var feedback = element('div', 'quiz-feedback');
    feedback.setAttribute('role', 'status');
    if (answered) {
      var ok = answers[index] === q.correct;
      feedback.classList.add(ok ? 'is-correct' : 'is-wrong');
      feedback.appendChild(element('p', 'quiz-verdict', ok ? t('quiz.correct', 'Верно.') : t('quiz.wrong', 'Пока не так.')));
      feedback.appendChild(element('p', '', local(q.explanation)));
      var more = moreLink(q);
      if (more) {
        var p = element('p');
        p.appendChild(more);
        feedback.appendChild(p);
      }
      var src = sourceLine(q);
      if (src) {
        feedback.appendChild(src);
      }
      feedback.tabIndex = -1;
    }
    form.appendChild(feedback);

    var actions = element('div', 'quiz-actions');
    if (!answered) {
      var check = element('button', 'btn btn-primary', t('quiz.check', 'Проверить'));
      check.type = 'submit';
      check.disabled = true;
      form.addEventListener('change', function () {
        check.disabled = !form.querySelector('input[name="answer"]:checked');
      });
      actions.appendChild(check);
    } else {
      var last = index === attempt.length - 1;
      var next = element('button', 'btn btn-primary', last ? t('quiz.results', 'К результату') : t('quiz.next', 'Дальше'));
      next.type = 'button';
      next.addEventListener('click', function () {
        if (last) {
          phase = 'result';
          render('title');
        } else {
          index += 1;
          render('prompt');
        }
      });
      actions.appendChild(next);
    }
    form.appendChild(actions);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var checked = form.querySelector('input[name="answer"]:checked');
      if (!checked || answered) {
        return;
      }
      answers[index] = parseInt(checked.value, 10);
      render('feedback');
    });
    app.appendChild(form);

    var target = focusTarget === 'feedback' ? feedback : focusTarget === 'prompt' ? legend : null;
    if (target) {
      target.focus();
    }
  }

  /* ---------- Итог ---------- */

  function renderResult() {
    saveProgress();
    var title = element('h2', '', t('quiz.resultTitle', 'Результат'));
    title.id = 'quiz-result-title';
    title.tabIndex = -1;
    app.appendChild(title);

    var all = score();
    app.appendChild(element('p', 'quiz-result-mode', fill(t('quiz.resultMode', 'Тема: {mode}'), { mode: modeName(mode) })));
    app.appendChild(element('p', 'quiz-score', fill(t('quiz.resultText', 'Верных ответов: {score} из {total}.'), {
      score: String(all.right), total: String(all.total)
    })));
    var gain = window.ROS_GAME && !PREVIEW && window.ROS_GAME.gainNode();
    if (gain) {
      app.appendChild(gain);
    }

    var byCat = element('ul', 'quiz-by-category');
    ['failure', 'vehicle', 'general'].forEach(function (category) {
      var part = score(category);
      if (!part.total) {
        return;
      }
      byCat.appendChild(element('li', '', fill(t('quiz.byCategory', '{cat}: {score} из {total}'), {
        cat: t('quiz.cat.' + category, category), score: String(part.right), total: String(part.total)
      })));
    });
    app.appendChild(byCat);
    var short = shortNote();
    if (short) {
      app.appendChild(short);
    } else if (transitional) {
      app.appendChild(element('p', 'notice quiz-note', t('quiz.transitionalResult',
        'В попытке были общие вопросы, поэтому она не засчитывается в звание и лучший результат темы.')));
    }

    var mistakes = attempt.map(function (entry, i) { return { entry: entry, i: i }; })
      .filter(function (item) { return answers[item.i] !== item.entry.q.correct; });
    app.appendChild(element('h3', 'quiz-mistakes-title', t('quiz.mistakesTitle', 'Ошибки')));
    if (!mistakes.length) {
      app.appendChild(element('p', '', t('quiz.noMistakes', 'Ошибок нет — все ответы верные.')));
    } else {
      var list = element('ul', 'quiz-mistakes');
      mistakes.forEach(function (item) {
        var q = item.entry.q;
        var li = element('li');
        li.appendChild(element('p', 'quiz-mistake-question', local(q.question)));
        li.appendChild(element('p', '', t('quiz.rightAnswer', 'Верный ответ:') + ' ' + local(q.options[q.correct])));
        var more = moreLink(q);
        if (more) {
          var p = element('p');
          p.appendChild(more);
          li.appendChild(p);
        }
        list.appendChild(li);
      });
      app.appendChild(list);
    }

    var actions = element('div', 'quiz-actions');
    var restart = element('button', 'btn btn-primary', t('quiz.restart', 'Пройти ещё раз'));
    restart.type = 'button';
    restart.addEventListener('click', function () {
      buildAttempt();
      render('prompt');
    });
    actions.appendChild(restart);
    var change = element('button', 'btn btn-ghost', t('quiz.changeMode', 'Сменить тему'));
    change.type = 'button';
    change.addEventListener('click', function () {
      phase = 'start';
      render('title');
    });
    actions.appendChild(change);
    app.appendChild(actions);
    if (window.ROS_SHARE) {
      app.appendChild(window.ROS_SHARE.button(function () {
        return {
          eyebrow: t('share.quizEyebrow', 'Викторина о космосе'),
          big: all.right + '/' + all.total,
          title: fill(t('quiz.resultMode', 'Тема: {mode}'), { mode: modeName(mode) }),
          lines: [t('share.quizCall', 'Сможешь больше? Проверь себя!')]
        };
      }));
    }
    return title;
  }

  /* ---------- Отрисовка ---------- */

  function render(focusTarget) {
    app.innerHTML = '';
    if (!MODES.some(function (name) { return modeInfo(name).available; })) {
      note.hidden = true;
      app.appendChild(element('p', 'notice', t('quiz.empty', 'Вопросы викторины пока готовятся. Загляни позже.')));
      return;
    }
    if (phase === 'start' || !attempt.length) {
      phase = 'start';
      var startTitle = renderStart();
      if (focusTarget) {
        startTitle.focus();
      }
      return;
    }
    if (phase === 'result') {
      var title = renderResult();
      if (focusTarget) {
        title.focus();
      }
      return;
    }
    renderQuestion(focusTarget);
  }

  document.addEventListener('ros:langchange', function () {
    if (bank.length) {
      render();
    }
  });

  fetch(DATA_URL)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      bank = data && Array.isArray(data.questions) ? data.questions : [];
      render();
    })
    .catch(function (error) {
      console.error('[quiz] Не удалось загрузить ' + DATA_URL + ':', error);
      errorEl.hidden = false;
    });
})();
