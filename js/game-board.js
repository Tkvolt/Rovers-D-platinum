/*
 * Rovers of Solar System — таблица рекордов игры «Семь минут ужаса» (game.html, блок #lg-board).
 *
 * Данные — Supabase: таблица game_scores и функция game_leaderboard (supabase/schema.sql).
 * Если Supabase не настроен (js/config.js), блок остаётся скрытым.
 * «Лучшие за неделю» и «Лучшие за всё время» — топ-10, по одному лучшему результату на игрока.
 * Никнеймы, которые не проходят фильтр (js/name-filter.js, data/blocked-words.json),
 * заменяются на «Игрок».
 * Игра (js/landing-game.js) по окончании присылает событие ros:game-end с итогом.
 * Отправить его в таблицу может только вошедший пользователь, и только по своей кнопке:
 * в таблице будет виден его ник. Диапазон очков проверяет база.
 * Игры в режиме «Новичок» (резервная система) в таблицу не отправляются: правила другие.
 */
(function () {
  'use strict';

  var box = document.getElementById('lg-board');
  var CLOUD = window.ROS_CLOUD;
  if (!box || !CLOUD || !CLOUD.configured()) {
    return;
  }

  var list = document.getElementById('lg-board-list');
  var status = document.getElementById('lg-board-status');
  var submitBox = document.getElementById('lg-board-submit');
  var periodButtons = Array.prototype.slice.call(box.querySelectorAll('[data-period]'));
  var FILTER = window.ROS_NAME_FILTER;
  var blocked = [];
  var period = 'week';
  var rows = [];
  var lastResult = null;
  var sent = false;

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function fill(text, map) {
    return String(text).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) {
      n.className = cls;
    }
    if (text !== undefined && text !== null) {
      n.textContent = text;
    }
    return n;
  }

  function safeName(name) {
    if (!FILTER) {
      return name;
    }
    return FILTER.check(name, blocked).ok ? name : t('gameBoard.hiddenName', 'Игрок');
  }

  function modeName(mode) {
    return t('gameBoard.mode.' + mode, mode);
  }

  function renderList() {
    list.innerHTML = '';
    if (!rows.length) {
      status.textContent = t('gameBoard.empty', 'Пока здесь пусто — стань первым!');
      return;
    }
    status.textContent = '';
    rows.forEach(function (row) {
      var li = el('li', row.is_me ? 'is-me' : '');
      var name = el('span', 'lg-board-name', safeName(row.nickname) + (row.is_me ? ' ' + t('gameBoard.me', '(ты)') : ''));
      if (window.ROS_ASTRO) {
        name.prepend(window.ROS_ASTRO.iconNode(row.astro));
      }
      li.appendChild(name);
      li.appendChild(el('span', 'lg-board-score', fill(t('gameBoard.points', '{n} очк.'), { n: row.score })));
      li.appendChild(el('span', 'lg-board-mode', modeName(row.timer_mode) + (row.landed ? ' · ' + t('gameBoard.landed', 'посадка') : '')));
      list.appendChild(li);
    });
  }

  function load() {
    // Без сети таблица рекордов недоступна: так и пишем, а при появлении сети загружаем снова.
    if (navigator.onLine === false) {
      rows = [];
      list.innerHTML = '';
      status.textContent = t('gameBoard.offline', 'Нет интернета. Таблица рекордов появится, когда устройство подключится к сети.');
      return;
    }
    status.textContent = t('gameBoard.loading', 'Загружаем таблицу…');
    CLOUD.gameScores.leaderboard(period).then(function (data) {
      rows = Array.isArray(data) ? data : [];
      renderList();
    }, function (error) {
      rows = [];
      list.innerHTML = '';
      // PGRST202 / 404 — функции ещё нет в базе (не запущен supabase/update-2026-12.sql): блок прячем.
      if (error && (error.code === 'PGRST202' || error.code === '404')) {
        box.hidden = true;
      }
      status.textContent = t('gameBoard.error', 'Таблица рекордов сейчас недоступна.');
      console.warn('[game-board]', error && error.message ? error.message : error);
    });
  }

  window.addEventListener('online', function () { load(); });
  window.addEventListener('offline', function () { load(); });

  function setPeriod(value) {
    period = value;
    periodButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-period') === value));
    });
    load();
  }

  function renderSubmit() {
    submitBox.innerHTML = '';
    if (!lastResult) {
      submitBox.hidden = true;
      return;
    }
    submitBox.hidden = false;
    submitBox.appendChild(el('p', '', fill(t('gameBoard.yourResult', 'Твой результат: {n} очк.'), { n: lastResult.score })));
    var note = el('p', 'hint share-card-status');
    note.setAttribute('role', 'status');
    if (lastResult.novice) {
      submitBox.appendChild(el('p', 'hint', t('gameBoard.noviceNote', 'Это игра в режиме «Новичок»: в таблицу рекордов идут только результаты без резервной системы.')));
      return;
    }
    if (!CLOUD.hasSession()) {
      var link = el('a', '', t('gameBoard.signIn', 'Войди в профиль'));
      link.href = window.ROS.url('account.html');
      var p = el('p', 'hint');
      p.appendChild(link);
      p.appendChild(document.createTextNode(' ' + t('gameBoard.signInWhy', '— тогда результат можно отправить в таблицу под твоим ником.')));
      submitBox.appendChild(p);
      return;
    }
    var btn = el('button', 'btn btn-primary btn-small', t('gameBoard.submit', 'Отправить в таблицу рекордов'));
    btn.type = 'button';
    btn.disabled = sent;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      note.textContent = t('gameBoard.sending', 'Отправляем…');
      CLOUD.gameScores.submit(lastResult).then(function () {
        sent = true;
        load();
        return CLOUD.showUnranked().then(function (state) {
          note.textContent = state.admin ? t('ranking.adminNote') : state.blocked ? t('ranking.blockedNote')
            : t('gameBoard.sent', 'Готово! Результат в таблице.');
        });
      }, function (error) {
        btn.disabled = false;
        var msg = error && error.message ? error.message : '';
        note.textContent = navigator.onLine === false
          ? t('gameBoard.sendOffline', 'Нет интернета. Отправь результат, когда устройство подключится к сети.')
          : /game_rate/.test(msg)
            ? t('gameBoard.rate', 'Слишком много результатов за час. Попробуй позже.')
            : t('gameBoard.sendError', 'Не получилось отправить результат.');
        console.warn('[game-board]', msg);
      });
    });
    submitBox.appendChild(btn);
    submitBox.appendChild(note);
  }

  periodButtons.forEach(function (b) {
    b.addEventListener('click', function () { setPeriod(b.getAttribute('data-period')); });
  });

  document.addEventListener('ros:game-end', function (event) {
    var d = event.detail || {};
    lastResult = { score: d.score, timer_mode: d.timerMode, passed: d.passed, landed: !!d.landed, novice: !!d.novice };
    sent = false;
    renderSubmit();
  });

  document.addEventListener('ros:langchange', function () {
    renderList();
    renderSubmit();
  });

  box.hidden = false;
  fetch('data/blocked-words.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    .then(function (data) {
      blocked = data && Array.isArray(data.words) ? data.words : [];
      setPeriod('week');
    });
})();
