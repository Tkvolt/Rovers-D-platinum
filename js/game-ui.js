/*
 * Rovers of Solar System — отображение игровой системы (js/gamification.js).
 * На главной — блок #xp-home: уровень и 3 задания дня. В «Профиле» — #acc-level (уровень, вехи,
 * последние награды), #acc-astro (космонавт), #acc-tasks (задания дня и недели) и #acc-badges (достижения).
 * Блок рисуется, только если он есть на странице. Окон поверх страницы нет.
 */
(function () {
  'use strict';

  var G = window.ROS_GAME;
  var home = document.getElementById('xp-home');
  var levelBox = document.getElementById('acc-level');
  var tasksBox = document.getElementById('acc-tasks');
  var achBox = document.getElementById('acc-badges');
  var achCount = document.getElementById('acc-badges-count');
  if (!G || !(home || levelBox || tasksBox || achBox)) {
    return;
  }

  // Иконки достижений: id из data/gamification.json → контур 16×16.
  var ICONS = {
    first_landing: '<path d="M8 2v7M5 6l3 3 3-3M3 13h10"/>',
    detective: '<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4"/>',
    chief_investigator: '<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4M5 7l1.5 1.5L9 5.5"/>',
    rover_expert: '<rect x="3" y="5" width="10" height="5" rx="1"/><circle cx="5" cy="12" r="1.5"/><circle cx="11" cy="12" r="1.5"/><path d="M8 5V2"/>',
    two_worlds: '<circle cx="5.5" cy="8" r="3.5"/><circle cx="11.5" cy="8" r="2.5"/>',
    historian: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    perfect_quiz: '<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/>',
    long_mission: '<rect x="2.5" y="3" width="11" height="11" rx="1.5"/><path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3M5.5 9.5h2"/>',
    cinephile: '<rect x="1.5" y="3.5" width="13" height="9" rx="1.5"/><path d="M6.5 6v4l3.5-2z"/>',
    soft_landing: '<path d="M8 1.5v6M5 5l3 3 3-3"/><path d="M4 10.5l-2 4M12 10.5l2 4M4 10.5h8"/>',
    daily_streak: '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3M5.5 10l1.8 1.8L11 8.5"/>',
    rank_engineer: '<circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
    rank_director: '<path d="M3 9V8a5 5 0 0 1 10 0v1"/><rect x="1.8" y="8.5" width="2.8" height="4" rx="1"/><rect x="11.4" y="8.5" width="2.8" height="4" rx="1"/><path d="M12.8 12.5c0 1.5-1.8 2-3.8 2"/>',
    hard_landing: '<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z"/>',
    quiz_100: '<path d="M2 8.5l3 3 5-6M8 11l1 .5 5-6"/>',
    tasks_10: '<rect x="3" y="2.5" width="10" height="12" rx="1.5"/><path d="M6 1.5h4v2H6zM5.5 8.5l1.5 1.5 3.5-3.5"/>',
    tasks_50: '<rect x="1.5" y="3" width="13" height="8" rx="1"/><path d="M5.5 14h5M8 11v3M4 8l2-2 2 1.5L12 5.5"/>',
    scales: '<path d="M8 2v12M4.5 14h7M3 4.5h10M3 4.5L1.5 9h3zM13 4.5L11.5 9h3z"/>'
  };

  function t(key, map) {
    var text = (window.ROS && window.ROS.t(key)) || '';
    return text.replace(/\{(\w+)\}/g, function (m, k) { return map && map[k] !== undefined ? map[k] : m; });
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

  function num(n) {
    return Number(n).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'ru-RU');
  }

  // «+15 XP · +10 Space Coins».
  function reward(x) {
    return [x.xp && '+' + num(x.xp) + ' ' + t('gameTerms.xp'), x.coins && '+' + num(x.coins) + ' ' + t('gameTerms.coins')].filter(Boolean).join(' · ');
  }

  function icon(id) {
    var span = el('span', 'acc-badge-icon');
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = '<svg viewBox="0 0 16 16" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + (ICONS[id] || ICONS.perfect_quiz) + '</svg>';
    return span;
  }

  function bar(value, max, label) {
    var p = el('progress', 'acc-progress');
    p.max = max;
    p.value = value;
    p.setAttribute('aria-label', label);
    return p;
  }

  function levelView(box) {
    var l = G.level();
    box.appendChild(el('p', 'xp-level-number', t('xp.levelLine', { n: l.number, total: l.total })));
    box.appendChild(el('p', 'acc-rank-name', l.name));
    var text = l.next === null ? t('xp.max') : t('xp.toNext', { name: l.nextName, n: num(l.next - l.xp) });
    box.appendChild(bar(Math.round(l.progress * 100), 100, text));
    box.appendChild(el('p', 'xp-next', text));
  }

  function taskList(list) {
    var ul = el('ul', 'xp-tasks');
    list.forEach(function (task) {
      var li = el('li', 'xp-task' + (task.done ? ' is-done' : ''));
      var mark = el('span', 'xp-task-mark', task.done ? '✓' : '');
      mark.setAttribute('aria-hidden', 'true');
      li.appendChild(mark);
      var body = el('div', 'xp-task-body');
      var name = task.done ? el('span', '', task.name) : el('a', '', task.name);
      if (!task.done) {
        name.href = window.ROS.url(task.link);
      }
      body.appendChild(name);
      body.appendChild(el('span', 'xp-task-meta', (task.done ? t('xp.done') : t('xp.progress', { have: task.have, need: task.need })) + ' · ' + reward(task)));
      li.appendChild(body);
      ul.appendChild(li);
    });
    return ul;
  }

  function drawHome() {
    home.innerHTML = '';
    home.appendChild(el('h3', 'eyebrow', t('xp.homeTitle')));
    var grid = el('div', 'xp-home-grid');
    var left = el('div');
    levelView(left);
    var link = el('a', '', t('xp.openProfile'));
    link.href = window.ROS.url('account.html');
    left.appendChild(link);
    grid.appendChild(left);
    grid.appendChild(taskList(G.tasks().daily));
    home.appendChild(grid);
    home.hidden = false;
  }

  function drawLevel() {
    levelBox.innerHTML = '';
    levelView(levelBox);
    var l = G.level();
    levelBox.appendChild(el('p', 'hint', t('xp.total', { n: num(l.xp) })));

    levelBox.appendChild(el('h3', 'xp-subtitle', t('xp.ranksTitle')));
    var ranks = el('ul', 'acc-reqs');
    G.config().levels.forEach(function (row, i) {
      if (!row.rank) {
        return;
      }
      var done = l.number >= i + 1;
      var li = el('li', done ? 'is-done' : '');
      var mark = el('span', 'acc-req-mark', done ? '✓' : '○');
      mark.setAttribute('aria-hidden', 'true');
      li.appendChild(mark);
      li.appendChild(el('span', '', t('xp.rankAt', { name: G.local(row.name), n: i + 1 }) + (done ? ' — ' + t('xp.done') : '')));
      ranks.appendChild(li);
    });
    levelBox.appendChild(ranks);

    levelBox.appendChild(el('h3', 'xp-subtitle', t('xp.historyTitle')));
    var rows = G.history(8);
    if (!rows.length) {
      levelBox.appendChild(el('p', 'hint', t('xp.historyEmpty')));
    } else {
      var ul = el('ul', 'xp-history');
      rows.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', '', (r.kind === 'level' ? t('xp.levelUp', { name: r.name }) : r.name) + (r.count > 1 ? ' × ' + r.count : '')));
        li.appendChild(el('strong', '', reward(r)));
        ul.appendChild(li);
      });
      levelBox.appendChild(ul);
    }

    var cloud = window.ROS_CLOUD;
    if (cloud && cloud.configured() && !cloud.hasSession()) {
      levelBox.appendChild(el('p', 'hint', t('xp.guest')));
    } else if (cloud && cloud.hasSession() && G.state().pending.length) {
      levelBox.appendChild(el('p', 'hint', t('xp.pending')));
    }
  }

  function drawTasks() {
    tasksBox.innerHTML = '';
    var list = G.tasks();
    ['daily', 'weekly'].forEach(function (period) {
      tasksBox.appendChild(el('h3', 'xp-subtitle', t('xp.' + period)));
      tasksBox.appendChild(taskList(list[period]));
    });
    tasksBox.appendChild(el('p', 'hint', t('xp.tasksNote')));
  }

  function drawAchievements() {
    var list = G.achievements();
    achCount.textContent = t('xp.achCount', { n: list.filter(function (a) { return a.earned; }).length, total: list.length });
    achBox.innerHTML = '';
    list.forEach(function (a) {
      var li = el('li', 'acc-badge ' + (a.earned ? 'is-earned' : 'is-locked'));
      li.appendChild(icon(a.id));
      var body = el('span', 'acc-badge-body');
      body.appendChild(el('span', 'acc-badge-title', a.name));
      body.appendChild(el('span', 'acc-badge-status', a.earned ? '✓ ' + t('xp.done') : a.need > 1 ? t('xp.progress', { have: num(a.have), need: num(a.need) }) : t('xp.notYet')));
      body.appendChild(el('span', 'acc-badge-how', a.how));
      body.appendChild(el('span', 'acc-badge-reward', reward(a)));
      li.appendChild(body);
      achBox.appendChild(li);
    });
  }

  // Портрет и «N из M» коллекции (js/game-items.js); полная страница — collection.html.
  function drawCollection() {
    var I = window.ROS_ITEMS;
    var box = document.getElementById('acc-collection');
    if (!I || !box || !I.list().length) {
      return;
    }
    var have = I.owned();
    var n = I.list().filter(function (item) { return have[item.id]; }).length;
    var text = t('collection.total', { n: n, total: I.list().length });
    box.innerHTML = '';
    box.appendChild(el('p', '', text + ' · ' + num(I.balance()) + ' ' + t('gameTerms.coins')));
    box.appendChild(bar(n, I.list().length, text));
    var look = I.look();
    document.getElementById('acc-portrait').innerHTML = window.ROS_ART.portrait(look, G.level().number) +
      [look.patch, look.badge].filter(Boolean).map(window.ROS_ART.svg).join('');
  }

  // Космонавт целиком (js/astronaut.js); переодевают его на wardrobe.html.
  function drawAstro() {
    var A = window.ROS_ASTRO;
    var box = document.getElementById('acc-astro');
    if (!A || !box) {
      return;
    }
    A.load().then(function () {
      var outfit = A.outfit();
      box.innerHTML = A.svg(outfit);
      box.setAttribute('aria-label', A.describe(outfit));
    }, function () { box.parentNode.hidden = true; });
  }

  function draw() {
    if (home) { drawHome(); }
    if (levelBox) { drawLevel(); }
    if (tasksBox) { drawTasks(); }
    if (achBox) { drawAchievements(); }
    drawCollection();
    drawAstro();
  }

  if (window.ROS_ITEMS) {
    window.ROS_ITEMS.ready.then(drawCollection, function () { /* каталог не загрузился */ });
  }

  G.ready.then(function () {
    draw();
    document.addEventListener('ros:game-change', draw);
    document.addEventListener('ros:langchange', draw);
    document.addEventListener('ros:authchange', draw);
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        draw();
      }
    });
  }, function () { /* правила не загрузились — блоки остаются пустыми */ });
})();
