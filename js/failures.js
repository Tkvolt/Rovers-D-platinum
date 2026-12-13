/*
 * Rovers of Solar System — вкладка «Аварии»: каталог аварий и расследования (failures.html).
 *
 * Данные: data/failures.json (формат — docs/SPEC.md, раздел 9.5).
 * 1. Карточки аварий и фильтры: тело, страна, этап, десятилетие.
 * 2. Расследование в <dialog>: хронология и улики → выбор причины → официальный вывод,
 *    урок для инженеров и источники. «Показать ответ» открывает вывод без выбора.
 * 3. Правильно раскрытые аварии запоминаются в localStorage (ключ ros-solved-failures),
 *    их подхватит страница прогресса. Ответ через «Показать ответ» не засчитывается.
 *
 * Непроверенные записи (verified: false) показывают только название: черновые причины
 * из draft_note на сайт не выводятся. В режиме предпросмотра (?preview=1, window.ROS.preview)
 * они показываются полностью с пометкой «Не проверено», а раскрытые аварии запоминаются
 * только до закрытия страницы и в прогресс не попадают.
 */
(function () {
  'use strict';

  var DATA_URL = 'data/failures.json';
  var SOLVED_KEY = 'ros-solved-failures';
  var PREVIEW = !!(window.ROS && window.ROS.preview);
  var previewSolved = [];

  var form = document.getElementById('failure-filters');
  var list = document.getElementById('failure-list');
  var countOutput = document.getElementById('results-count');
  var emptyMessage = document.getElementById('no-results');
  var errorMessage = document.getElementById('failures-error');
  var dialog = document.getElementById('failure-dialog');
  if (!form || !list || !dialog) {
    return;
  }
  var countrySelect = form.querySelector('#country-filter');
  var phaseSelect = form.querySelector('#phase-filter');
  var decadeSelect = form.querySelector('#decade-filter');
  var dialogTitle = dialog.querySelector('#failure-dialog-title');
  var dialogBody = dialog.querySelector('.dialog-body');
  var supportsDialog = typeof dialog.showModal === 'function';

  var failures = [];
  // Состояние открытого расследования: сохраняется при смене языка.
  var current = null;

  /* ---------- Тексты и языки ---------- */

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  // Текст из объекта { ru, kk, en }: при отсутствии перевода показывается русский.
  function local(value) {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return value[lang()] || value.ru || '';
  }

  function formatDate(iso) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    var dict = window.ROS_I18N && window.ROS_I18N[lang()];
    var format = dict && dict.date;
    if (!parts || !format || !format.months) {
      return iso || '';
    }
    return format.pattern
      .replace('{d}', String(parseInt(parts[3], 10)))
      .replace('{month}', format.months[parseInt(parts[2], 10) - 1])
      .replace('{y}', parts[1]);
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

  /* ---------- Раскрытые аварии ---------- */

  function readStoredSolved() {
    try {
      var value = JSON.parse(window.localStorage.getItem(SOLVED_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function readSolved() {
    return readStoredSolved().concat(previewSolved);
  }

  function markSolved(id) {
    var solved = readSolved();
    if (solved.indexOf(id) !== -1) {
      return;
    }
    if (PREVIEW) {
      previewSolved.push(id);
      document.dispatchEvent(new CustomEvent('ros:preview-solved', { detail: { id: id } }));
      return;
    }
    solved = readStoredSolved();
    solved.push(id);
    try {
      window.localStorage.setItem(SOLVED_KEY, JSON.stringify(solved));
    } catch (error) {
      /* Хранилище недоступно — прогресс просто не запомнится. */
    }
    document.dispatchEvent(new CustomEvent('ros:failure-solved', { detail: { id: id } }));
  }

  /* ---------- Что можно показать ---------- */

  function isVerified(item) {
    return item.verified === true || PREVIEW;
  }

  function hasInvestigation(item) {
    return isVerified(item) &&
      Array.isArray(item.timeline) && item.timeline.length > 0 &&
      Array.isArray(item.clues) && item.clues.length > 0 &&
      Array.isArray(item.answer_options) && item.answer_options.length > 1 &&
      typeof item.correct_option === 'number' &&
      item.correct_option >= 0 && item.correct_option < item.answer_options.length;
  }

  function hasDetails(item) {
    return isVerified(item) && (hasInvestigation(item) || local(item.short_cause) || local(item.official_conclusion));
  }

  function decadeOf(item) {
    return typeof item.year === 'number' ? Math.floor(item.year / 10) * 10 : null;
  }

  function countryKey(item) {
    return item.country && item.country.en ? item.country.en : '';
  }

  /* ---------- Значок итога: иконка + подпись ---------- */

  var OUTCOME_ICONS = {
    crash: '<path d="M4 4l8 8M12 4l-8 8"/>',
    lost_contact: '<path d="M3 6.5a7 7 0 0 1 10 0M5 9a4 4 0 0 1 6 0"/><circle cx="8" cy="11.5" r="0.8"/><path d="M2.5 2.5l11 11"/>',
    missed: '<circle cx="10.5" cy="9.5" r="3"/><path d="M1.5 4.5h6l2-2"/>',
    partial: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11"/>',
    crew_return: '<path d="M12.5 9.5a4.5 4.5 0 1 1-1.3-3.2"/><path d="M11.5 2.5v3.8h-3.8"/>',
    objective_failed: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/><path d="M3 13L13 3"/>',
    stranded: '<circle cx="8" cy="8" r="3"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5"/>',
    aborted: '<path d="M2.5 8h7"/><path d="M7 5l3 3-3 3"/><path d="M13 3v10"/>'
  };

  function outcomeBadge(outcome) {
    var badge = element('span', 'badge badge-outcome');
    if (outcome && OUTCOME_ICONS[outcome]) {
      badge.setAttribute('data-outcome', outcome);
      badge.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + OUTCOME_ICONS[outcome] + '</svg>';
      badge.appendChild(element('span', '', t('failuresPage.outcome.' + outcome, outcome)));
    } else {
      badge.appendChild(element('span', '', t('failuresPage.outcome.unknown', 'Итог уточняется')));
    }
    return badge;
  }

  /* ---------- Карточки ---------- */

  function fact(labelKey, labelFallback, value) {
    var row = element('div');
    row.appendChild(element('dt', '', t(labelKey, labelFallback)));
    row.appendChild(element('dd', value ? '' : 'is-pending', value || t('failuresPage.pending', 'уточняется')));
    return row;
  }

  function renderCard(item, solved) {
    var li = element('li', 'failure-item');
    li.setAttribute('data-id', item.id);

    var article = element('article', 'failure-card');
    article.id = 'failure-' + item.id;
    var titleId = 'failure-title-' + item.id;
    article.setAttribute('aria-labelledby', titleId);

    var badges = element('p', 'mission-badges');
    if (item.num) {
      var num = element('span', 'map-num', String(item.num));
      num.setAttribute('aria-hidden', 'true');
      badges.appendChild(num);
    }
    badges.appendChild(element('span', 'badge badge-' + item.body, t('failuresPage.body.' + item.body, item.body)));
    badges.appendChild(outcomeBadge(isVerified(item) ? item.outcome : null));
    if (PREVIEW && item.verified !== true) {
      badges.appendChild(element('span', 'badge badge-unverified', t('preview.unverified', 'Не проверено')));
    }
    if (solved.indexOf(item.id) !== -1) {
      var solvedBadge = element('span', 'badge badge-solved');
      solvedBadge.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3 3 7-7"/></svg>';
      solvedBadge.appendChild(element('span', '', t('failuresPage.solved', 'Раскрыто')));
      badges.appendChild(solvedBadge);
    }
    article.appendChild(badges);

    // Снимок места аварии с орбиты или фото аппарата до запуска (поле photos, js/photo.js).
    // Если фото с проверенной лицензией нет — заглушка «Фото нет».
    if (window.ROS_PHOTO && item.photos && item.photos.length) {
      article.insertBefore(window.ROS_PHOTO.figure(item.photos[0], 'failure-photo'), badges);
    } else {
      var empty = element('div', 'failure-photo failure-photo-empty');
      empty.innerHTML = '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/><path d="M3 3l18 18"/></svg>';
      empty.appendChild(element('span', '', t('failuresPage.noPhoto', 'Фото нет')));
      article.insertBefore(empty, badges);
    }

    var title = element('h3', 'failure-name', local(item.name));
    title.id = titleId;
    title.setAttribute('tabindex', '-1');
    article.appendChild(title);
    if (local(item.hook)) {
      article.appendChild(element('p', 'card-hook', local(item.hook)));
    }

    // Компактная карточка: страна и год; этап, хронология и причина — в расследовании (<dialog>).
    var meta = [local(item.country), isVerified(item) && item.year ? String(item.year) : ''].filter(Boolean).join(' · ');
    if (meta) {
      article.appendChild(element('p', 'failure-meta', meta));
    }

    if (hasDetails(item)) {
      var open = element('button', 'btn btn-primary btn-small failure-open');
      open.type = 'button';
      open.setAttribute('data-id', item.id);
      open.appendChild(element('span', '', t(hasInvestigation(item) ? 'failuresPage.investigate' : 'failuresPage.details',
        hasInvestigation(item) ? 'Расследовать' : 'Подробнее')));
      var hidden = element('span', 'visually-hidden', ': ' + local(item.name));
      open.appendChild(hidden);
      article.appendChild(open);
    } else {
      article.appendChild(element('p', 'failure-pending', t('failuresPage.notVerified',
        'Сведения готовятся: команда проверяет причину по официальному отчёту.')));
    }

    li.appendChild(article);
    return li;
  }

  /* ---------- Фильтры ---------- */

  function fillSelect(select, values, labelOf) {
    var chosen = select.value;
    while (select.options.length > 1) {
      select.remove(1);
    }
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = String(value);
      option.textContent = labelOf(value);
      select.appendChild(option);
    });
    select.value = values.map(String).indexOf(chosen) !== -1 ? chosen : 'all';
  }

  function buildFilterOptions() {
    var countries = {};
    var decades = {};
    failures.forEach(function (item) {
      if (isVerified(item) && countryKey(item)) {
        countries[countryKey(item)] = item.country;
      }
      var decade = isVerified(item) ? decadeOf(item) : null;
      if (decade !== null) {
        decades[decade] = true;
      }
    });
    var countryKeys = Object.keys(countries).sort(function (a, b) {
      return local(countries[a]).localeCompare(local(countries[b]), lang());
    });
    fillSelect(countrySelect, countryKeys, function (key) { return local(countries[key]); });
    var decadeKeys = Object.keys(decades).map(Number).sort(function (a, b) { return a - b; });
    fillSelect(decadeSelect, decadeKeys, function (decade) {
      return t('failuresPage.filters.decadeLabel', '{decade}-е').replace('{decade}', String(decade));
    });
  }

  function selectedBody() {
    var checked = form.querySelector('input[name="body"]:checked');
    return checked ? checked.value : 'all';
  }

  function matches(item) {
    var body = selectedBody();
    var country = countrySelect.value;
    var phase = phaseSelect.value;
    var decade = decadeSelect.value;
    var verified = isVerified(item);
    return (body === 'all' || item.body === body) &&
      (country === 'all' || (verified && countryKey(item) === country)) &&
      (phase === 'all' || (verified && item.phase === phase)) &&
      (decade === 'all' || (verified && String(decadeOf(item)) === decade));
  }

  function render() {
    var solved = readSolved();
    list.innerHTML = '';
    var shown = 0;
    failures.forEach(function (item) {
      if (matches(item)) {
        list.appendChild(renderCard(item, solved));
        shown += 1;
      }
    });
    emptyMessage.hidden = shown !== 0;
    countOutput.textContent = t('failuresPage.results.count', 'Показано аварий: {shown} из {total}')
      .replace('{shown}', String(shown))
      .replace('{total}', String(failures.length));
  }

  // Быстрые фильтры «Все / Луна / Марс» над каталогом (на телефоне, до 768 px включительно) —
  // те же радиокнопки формы, только кнопками.
  var quick = document.getElementById('quick-filters');

  // На телефоне форма фильтров свёрнута в «Ещё фильтры», на экранах шире 768 px всегда открыта.
  var filtersMore = document.getElementById('filters-more');
  var wide = window.matchMedia('(min-width: 48.0625em)');
  function syncFiltersMore() {
    if (wide.matches) {
      filtersMore.open = true;
    }
  }
  syncFiltersMore();
  if (wide.addEventListener) {
    wide.addEventListener('change', syncFiltersMore);
  }

  function syncQuick() {
    var checked = form.querySelector('input[name="body"]:checked');
    var value = checked ? checked.value : 'all';
    Array.prototype.forEach.call(quick.querySelectorAll('[data-body]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-body') === value));
    });
  }

  quick.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-body]');
    var radio = btn && form.querySelector('input[name="body"][value="' + btn.getAttribute('data-body') + '"]');
    if (radio) {
      radio.checked = true;
      syncQuick();
      render();
    }
  });

  form.addEventListener('change', function () {
    syncQuick();
    render();
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });
  form.addEventListener('reset', function () {
    window.setTimeout(function () {
      syncQuick();
      render();
    }, 0);
  });

  /* ---------- Расследование ---------- */

  function sectionTitle(key, fallback) {
    return element('h3', '', t(key, fallback));
  }

  function renderSources(item, parent) {
    if (!Array.isArray(item.sources) || !item.sources.length) {
      return;
    }
    parent.appendChild(sectionTitle('failuresPage.sources', 'Источники'));
    var ul = element('ul', 'source-links');
    item.sources.forEach(function (source) {
      if (!source || !source.url) {
        return;
      }
      var li = element('li');
      var link = element('a', 'ext-link', source.title || source.url);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.appendChild(element('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
      li.appendChild(link);
      ul.appendChild(li);
    });
    parent.appendChild(ul);
  }

  function renderConclusion(item, parent) {
    var box = element('section', 'investigation-result');
    box.setAttribute('aria-label', t('failuresPage.conclusion', 'Официальный вывод'));
    var gain = current && current.earned && window.ROS_GAME && window.ROS_GAME.gainNode();
    if (gain) {
      box.appendChild(gain);
    }
    if (local(item.official_conclusion)) {
      box.appendChild(sectionTitle('failuresPage.conclusion', 'Официальный вывод'));
      box.appendChild(element('p', '', local(item.official_conclusion)));
    } else if (local(item.short_cause)) {
      box.appendChild(sectionTitle('failuresPage.cause', 'Что пошло не так'));
      box.appendChild(element('p', '', local(item.short_cause)));
    }
    if (local(item.lesson)) {
      box.appendChild(sectionTitle('failuresPage.lesson', 'Урок для инженеров'));
      // Урок, сформулированный командой проекта (lesson_type: project_conclusion), а не цитата отчёта.
      if (item.lesson_type === 'project_conclusion') {
        box.appendChild(element('p', 'lesson-origin', t('failuresPage.lessonProject', 'Вывод команды проекта на основе официальной причины')));
      }
      box.appendChild(element('p', '', local(item.lesson)));
    }
    renderSources(item, box);
    parent.appendChild(box);
  }

  function renderInvestigation(item) {
    var wrap = element('div', 'investigation');

    var facts = element('dl', 'facts');
    facts.appendChild(fact('failuresPage.label.body', 'Тело', t('failuresPage.body.' + item.body, item.body)));
    facts.appendChild(fact('failuresPage.label.country', 'Страна', local(item.country)));
    facts.appendChild(fact('failuresPage.label.year', 'Год', item.year ? String(item.year) : ''));
    facts.appendChild(fact('failuresPage.label.phase', 'Этап', item.phase ? t('failuresPage.phase.' + item.phase, item.phase) : ''));
    wrap.appendChild(facts);

    if (!hasInvestigation(item)) {
      renderConclusion(item, wrap);
      return wrap;
    }

    wrap.appendChild(sectionTitle('failuresPage.timeline', 'Хронология событий'));
    var timeline = element('ol', 'investigation-timeline');
    item.timeline.forEach(function (event) {
      var li = element('li');
      if (event.date) {
        var time = element('time', 'timeline-date', formatDate(event.date));
        time.setAttribute('datetime', event.date);
        li.appendChild(time);
      }
      li.appendChild(element('p', '', local(event.text)));
      timeline.appendChild(li);
    });
    wrap.appendChild(timeline);

    wrap.appendChild(sectionTitle('failuresPage.clues', 'Улики'));
    var clues = element('ul', 'investigation-clues');
    item.clues.forEach(function (clue) {
      clues.appendChild(element('li', '', local(clue)));
    });
    wrap.appendChild(clues);

    var answerForm = element('form', 'investigation-form');
    var fieldset = element('fieldset');
    fieldset.appendChild(element('legend', '', t('failuresPage.question', 'Какая версия причины верна?')));
    // Версии перемешаны по дате и id аварии: порядок стабилен весь день, верная не всегда первая.
    var order = window.ROS && window.ROS.seededOrder
      ? window.ROS.seededOrder(item.answer_options.length, 'failure-' + item.id)
      : item.answer_options.map(function (o, i) { return i; });
    order.forEach(function (index) {
      var option = item.answer_options[index];
      var id = 'answer-' + item.id + '-' + index;
      var row = element('div', 'answer-option');
      var input = element('input');
      input.type = 'radio';
      input.name = 'answer';
      input.id = id;
      input.value = String(index);
      input.disabled = current.answered;
      input.checked = current.chosen === index;
      var label = element('label', '', local(option));
      label.setAttribute('for', id);
      if (current.answered && index === item.correct_option) {
        row.classList.add('is-correct');
        label.appendChild(element('span', 'answer-mark', ' — ' + t('failuresPage.correctMark', 'верная версия')));
      } else if (current.answered && index === current.chosen) {
        row.classList.add('is-wrong');
        label.appendChild(element('span', 'answer-mark', ' — ' + t('failuresPage.yourMark', 'твой выбор')));
      }
      row.appendChild(input);
      row.appendChild(label);
      fieldset.appendChild(row);
    });
    answerForm.appendChild(fieldset);

    var feedback = element('p', 'investigation-feedback');
    feedback.setAttribute('role', 'status');
    if (current.answered) {
      if (current.revealed) {
        feedback.textContent = t('failuresPage.revealed', 'Ответ показан. Раскрытым это расследование не засчитывается.');
      } else if (current.chosen === item.correct_option) {
        feedback.textContent = t('failuresPage.right', 'Верно! Твоя версия совпадает с выводом комиссии.');
      } else {
        feedback.textContent = t('failuresPage.wrong', 'Не совсем. Сравни свою версию с выводом комиссии.');
      }
    }

    if (!current.answered) {
      var actions = element('div', 'investigation-actions');
      var check = element('button', 'btn btn-primary btn-small', t('failuresPage.check', 'Проверить'));
      check.type = 'submit';
      var reveal = element('button', 'btn btn-ghost btn-small', t('failuresPage.reveal', 'Показать ответ'));
      reveal.type = 'button';
      reveal.addEventListener('click', function () {
        current.answered = true;
        current.revealed = true;
        renderDialog({ focusResult: true });
      });
      actions.appendChild(check);
      actions.appendChild(reveal);
      answerForm.appendChild(actions);
    }
    answerForm.appendChild(feedback);

    answerForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var checked = answerForm.querySelector('input[name="answer"]:checked');
      if (!checked) {
        feedback.textContent = t('failuresPage.chooseFirst', 'Сначала выбери одну из версий.');
        return;
      }
      current.chosen = parseInt(checked.value, 10);
      current.answered = true;
      current.revealed = false;
      if (current.chosen === item.correct_option) {
        current.earned = !PREVIEW && readSolved().indexOf(item.id) === -1;
        markSolved(item.id);
      }
      renderDialog({ focusResult: true });
    });
    wrap.appendChild(answerForm);

    if (current.answered) {
      renderConclusion(item, wrap);
    }
    return wrap;
  }

  function findFailure(id) {
    for (var i = 0; i < failures.length; i += 1) {
      if (failures[i].id === id) {
        return failures[i];
      }
    }
    return null;
  }

  function renderDialog(options) {
    var item = current && findFailure(current.id);
    if (!item) {
      return;
    }
    dialogTitle.textContent = local(item.name);
    dialogBody.innerHTML = '';
    dialogBody.appendChild(renderInvestigation(item));
    if (options && options.focusResult) {
      var feedback = dialogBody.querySelector('.investigation-feedback');
      if (feedback) {
        feedback.setAttribute('tabindex', '-1');
        feedback.focus();
      }
    }
  }

  function openInvestigation(id) {
    var item = findFailure(id);
    if (!item || !hasDetails(item)) {
      return;
    }
    current = { id: id, answered: false, revealed: false, chosen: null };
    renderDialog();
    if (supportsDialog) {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    dialogBody.scrollTop = 0;
  }

  // Открыть расследование с другого модуля (значки аварий в машине времени).
  window.ROS_FAILURES = {
    open: openInvestigation,
    canOpen: function (id) {
      var item = findFailure(id);
      return !!(item && hasDetails(item));
    },
    solved: readSolved
  };

  list.addEventListener('click', function (event) {
    var opener = event.target.closest('.failure-open');
    if (opener) {
      openInvestigation(opener.getAttribute('data-id'));
    }
  });

  dialog.querySelector('.dialog-close').addEventListener('click', function () {
    if (supportsDialog) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  });
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog && supportsDialog) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', function () {
    var id = current && current.id;
    current = null;
    // Убираем #failure-… из адреса, чтобы та же ссылка снова открывала расследование.
    if (/^#failure-/.test(window.location.hash) && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    dialogBody.innerHTML = '';
    // Обновляем отметку «Раскрыто» и возвращаем фокус на карточку.
    render();
    var button = id && list.querySelector('.failure-open[data-id="' + id + '"]');
    if (button) {
      button.focus();
    }
  });

  /* ---------- Смена языка и запуск ---------- */

  document.addEventListener('ros:langchange', function () {
    if (!failures.length) {
      return;
    }
    buildFilterOptions();
    render();
    if (current) {
      renderDialog();
    }
  });

  // Открыть расследование по адресу failures.html#failure-<id>.
  function applyHash() {
    var match = /^#failure-([a-z0-9-]+)$/.exec(window.location.hash);
    if (!match) {
      return;
    }
    // Авария дня (js/daily.js), открытая в тот же день, засчитывается как раскрытая.
    var daily = window.ROS_DAILY && window.ROS_DAILY.pickFailure(failures);
    if (daily && daily.id === match[1]) {
      var wasSolved = readSolved().indexOf(daily.id) !== -1;
      markSolved(daily.id);
      window.ROS_DAILY.markDay();
      if (!PREVIEW) {
        document.dispatchEvent(new CustomEvent('ros:daily-failure', { detail: { id: daily.id } }));
      }
      if (!wasSolved) {
        render();
      }
    }
    var card = document.getElementById('failure-' + match[1]);
    if (card) {
      card.scrollIntoView({ block: 'center' });
      var heading = card.querySelector('.failure-name');
      if (heading) {
        heading.focus({ preventScroll: true });
      }
    }
    // Ссылка ведёт прямо в расследование; после закрытия фокус вернётся на кнопку карточки.
    var target = findFailure(match[1]);
    if (target && hasDetails(target) && !(current && current.id === target.id)) {
      openInvestigation(target.id);
    }
  }

  // Номера как на «Роверах»: отдельно для Луны и Марса, по дате аварии.
  // Список идёт в том же порядке: сначала Луна, затем Марс.
  function numberFailures() {
    var BODY_ORDER = { moon: 0, mars: 1 };
    failures.sort(function (a, b) {
      var bodyDiff = (BODY_ORDER[a.body] || 0) - (BODY_ORDER[b.body] || 0);
      return bodyDiff || String(a.date || a.year || '').localeCompare(String(b.date || b.year || ''));
    });
    var counters = { moon: 0, mars: 0 };
    failures.forEach(function (item) {
      counters[item.body] = (counters[item.body] || 0) + 1;
      item.num = counters[item.body];
    });
  }

  function start(data) {
    failures = data && Array.isArray(data.failures) ? data.failures : [];
    numberFailures();
    form.hidden = false;
    quick.hidden = false;
    filtersMore.hidden = false;
    buildFilterOptions();
    render();
    applyHash();
  }

  fetch(DATA_URL)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(start)
    .catch(function (error) {
      console.error('[failures] Не удалось загрузить ' + DATA_URL + ':', error);
      errorMessage.hidden = false;
    });

  window.addEventListener('hashchange', applyHash);
})();
