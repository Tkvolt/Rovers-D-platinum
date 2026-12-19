/*
 * Rovers of Solar System — расследование на странице аварии failures/<id> (собирает tools/build-pages.py).
 *
 * Хронология, улики, официальный вывод и источники уже есть в HTML. Вывод лежит в <details id="answer">:
 * 1. Скрипт добавляет перед ним форму «Какая версия причины верна?» (варианты — в #failure-data).
 * 2. После проверки ответа вывод раскрывается. Верный ответ запоминается в ros-solved-failures.
 * 3. Если открыть вывод до ответа, расследование не засчитывается.
 * Авария дня (js/daily.js), открытая в тот же день, засчитывается сразу.
 * В режиме предпросмотра (?preview=1) прогресс не меняется.
 */
(function () {
  'use strict';

  var SOLVED_KEY = 'ros-solved-failures';
  var dataNode = document.getElementById('failure-data');
  var slot = document.getElementById('investigation');
  var answer = document.getElementById('answer');
  if (!dataNode || !slot || !answer) {
    return;
  }
  var data = JSON.parse(dataNode.textContent);
  var answered = false;

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  function readSolved() {
    try {
      var value = JSON.parse(window.localStorage.getItem(SOLVED_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function showSolved() {
    document.getElementById('solved-badge').hidden = false;
  }

  // true — авария раскрыта впервые.
  function markSolved() {
    var solved = readSolved();
    if (window.ROS.preview || solved.indexOf(data.id) !== -1) {
      return false;
    }
    solved.push(data.id);
    try {
      window.localStorage.setItem(SOLVED_KEY, JSON.stringify(solved));
    } catch (error) {
      /* Хранилище недоступно — прогресс просто не запомнится. */
    }
    document.dispatchEvent(new CustomEvent('ros:failure-solved', { detail: { id: data.id } }));
    showSolved();
    return true;
  }

  /* ---------- Форма ---------- */

  var form = element('form', 'investigation-form');
  var fieldset = element('fieldset');
  fieldset.appendChild(element('legend', '', t('failuresPage.question', 'Какая версия причины верна?')));
  // Версии перемешаны по дате и id аварии: порядок стабилен весь день, верная не всегда первая.
  var rows = {};
  window.ROS.seededOrder(data.options.length, 'failure-' + data.id).forEach(function (index) {
    var row = element('div', 'answer-option');
    var input = element('input');
    input.type = 'radio';
    input.name = 'answer';
    input.id = 'answer-' + index;
    input.value = String(index);
    var label = element('label', '', data.options[index]);
    label.htmlFor = input.id;
    row.appendChild(input);
    row.appendChild(label);
    fieldset.appendChild(row);
    rows[index] = row;
  });
  form.appendChild(fieldset);
  var actions = element('div', 'investigation-actions');
  var check = element('button', 'btn btn-primary btn-small', t('failuresPage.check', 'Проверить'));
  check.type = 'submit';
  actions.appendChild(check);
  form.appendChild(actions);
  var feedback = element('p', 'investigation-feedback');
  feedback.setAttribute('role', 'status');
  feedback.tabIndex = -1;
  form.appendChild(feedback);

  function mark(index, className, text) {
    rows[index].classList.add(className);
    rows[index].querySelector('label').appendChild(element('span', 'answer-mark', ' — ' + text));
  }

  function finish(chosen) {
    answered = true;
    mark(data.correct, 'is-correct', t('failuresPage.correctMark', 'верная версия'));
    if (chosen !== null && chosen !== data.correct) {
      mark(chosen, 'is-wrong', t('failuresPage.yourMark', 'твой выбор'));
    }
    fieldset.querySelectorAll('input').forEach(function (input) { input.disabled = true; });
    actions.remove();
    if (chosen === null) {
      feedback.textContent = t('failuresPage.revealed', 'Ответ показан. Раскрытым это расследование не засчитывается.');
      return;
    }
    feedback.textContent = chosen === data.correct
      ? t('failuresPage.right', 'Верно! Твоя версия совпадает с выводом комиссии.')
      : t('failuresPage.wrong', 'Не совсем. Сравни свою версию с выводом комиссии.');
    if (chosen === data.correct && markSolved()) {
      var gain = window.ROS_GAME && window.ROS_GAME.gainNode();
      if (gain) {
        form.appendChild(gain);
      }
    }
    answer.open = true;
    feedback.focus();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var checked = form.querySelector('input[name="answer"]:checked');
    if (!checked) {
      feedback.textContent = t('failuresPage.chooseFirst', 'Сначала выбери одну из версий.');
      return;
    }
    finish(parseInt(checked.value, 10));
  });
  answer.addEventListener('toggle', function () {
    if (answer.open && !answered) {
      finish(null);
    }
  });
  slot.appendChild(form);
  slot.classList.add('is-ready');

  if (readSolved().indexOf(data.id) !== -1) {
    showSolved();
  }

  // После load все скрипты страницы (XP, облако) уже готовы принять события.
  window.addEventListener('load', function () {
    var daily = window.ROS_DAILY && window.ROS_DAILY.pickFailure(data.all.map(function (id) {
      return { id: id, verified: true };
    }));
    if (daily && daily.id === data.id) {
      markSolved();
      window.ROS_DAILY.markDay();
      if (!window.ROS.preview) {
        document.dispatchEvent(new CustomEvent('ros:daily-failure', { detail: { id: data.id } }));
      }
    }
  });
})();
