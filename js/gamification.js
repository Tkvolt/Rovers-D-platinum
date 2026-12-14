/*
 * Rovers of Solar System — игровая система: XP, уровни, достижения, задания.
 * Правила и числа — data/gamification.json; описание — docs/account.md, раздел 5.
 *
 * Отдельного «второго прогресса» нет: условия достижений считаются по ROS_PROGRESS.summary()
 * (js/progress.js), а этот файл хранит только список событий, за которые начислен XP, — ключ ros-game:
 *   owner   — id аккаунта, чьи это данные (null — гость);
 *   xp, coins, counts {событие: сколько раз}, seen {«событие|предмет»: 1} — итоги за всё время;
 *   events  — события последних KEEP_DAYS дней (задания, дневные ограничения, история наград);
 *   pending — события, которые сервер ещё не подтвердил;
 *   box     — коллекция (js/game-items.js): items — предметы из паков и покупок, spent и refund — потраченные
 *             и возвращённые Space Coins, dry — открытий подряд без нового предмета, look — что надето
 *             (look.astro — наряд космонавта, js/astronaut.js);
 *   bought  — вещи гардероба, купленные без аккаунта: при первом входе сервер купит их там же;
 *   dress   — true, если новый наряд ещё не сохранён в аккаунте.
 *
 * Без аккаунта всё считается в браузере. С аккаунтом XP начисляет сервер: сайт отправляет только
 * события (что и когда сделано), функция sync_game (supabase/update-gamification.sql) проверяет их
 * по той же таблице правил и возвращает итоги, а браузер показывает именно их. Пока нет сети,
 * показывается предварительный счёт.
 *
 * window.ROS_GAME: ready (Promise), record(kind, ref), state(), tasks(), achievements(), level(),
 *   history(limit), config(), gainNode(), local(value), sync(), forgetOwner(),
 *   change(fn) — изменить состояние, server(name, args) — действие на сервере (null — считать в браузере),
 *   balance() — сколько Space Coins можно потратить, dress(outfit) — переодеть космонавта.
 * Событие ros:game-change — счёт изменился.
 */
(function () {
  'use strict';

  var PR = window.ROS_PROGRESS;
  if (!PR) {
    return;
  }

  var KEY = PR.KEYS.game;
  var KEEP_DAYS = 31;
  var SYNC_DELAY = 1500;
  var MAX_SEND = 500;
  var PREVIEW = !!(window.ROS && window.ROS.preview);

  var cfg = null;
  var queue = [];
  var lastGain = 0;
  var lastGainAt = 0;
  var syncTimer = null;
  var syncing = false;
  var again = false;
  var serverReady = true;   // false — в базе ещё нет функции sync_game
  var wardrobeReady = true;   // false — в базе ещё нет функций гардероба (supabase/update-wardrobe.sql)

  /* ---------- Даты ---------- */

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dayNumber(date) {
    return Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  }

  function dayFromNumber(n) {
    return new Date(n * 86400000).toISOString().slice(0, 10);
  }

  // Номер недели (с понедельника): 1 января 1970 года — четверг.
  function weekNumber(date) {
    return Math.floor((dayNumber(date) + 3) / 7);
  }

  function weekStart(date) {
    return dayFromNumber(weekNumber(date) * 7 - 3);
  }

  /* ---------- Хранилище ---------- */

  function emptyBox() {
    return { items: [], spent: 0, refund: 0, dry: {}, look: {} };
  }

  function empty(owner) {
    return { v: 1, owner: owner || null, xp: 0, coins: 0, counts: {}, seen: {}, events: [], pending: [], box: emptyBox() };
  }

  function load() {
    try {
      var s = JSON.parse(window.localStorage.getItem(KEY));
      if (s && s.v === 1 && Array.isArray(s.events) && Array.isArray(s.pending) && s.seen && s.counts) {
        s.box = s.box || emptyBox();
        return s;
      }
    } catch (error) {
      /* хранилище недоступно или повреждено — начинаем с пустого списка */
    }
    return empty(null);
  }

  function save(s) {
    var from = dayNumber(today()) - KEEP_DAYS;
    Object.keys(s.seen).forEach(function (key) {   // отметки о старых заданиях больше не нужны
      var m = /^task\|(\d{4}-\d{2}-\d{2}):/.exec(key);
      if (m && dayNumber(m[1]) < from) {
        delete s.seen[key];
      }
    });
    s.events = s.events.filter(function (e) { return dayNumber(e.d) >= from || isOnce(e.k); });
    s.pending = s.pending.filter(function (e) { return dayNumber(e.d) >= from || isOnce(e.k); });
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
    } catch (error) {
      /* хранилище недоступно — счёт просто не запомнится */
    }
  }

  function isOnce(kind) {
    var rule = cfg && cfg.events[kind];
    return !!rule && rule.repeat === 'once';
  }

  /* ---------- Правила ---------- */

  function add(s, e) {
    s.events.push(e);
    s.xp += e.x;
    s.coins += e.c;
    s.counts[e.k] = (s.counts[e.k] || 0) + 1;
    s.seen[e.k + '|' + e.r] = 1;
    return e;
  }

  // Событие пользователя: проверяет повтор и дневное ограничение. Возвращает событие или null.
  function accept(s, kind, ref, day) {
    var rule = cfg.events[kind];
    if (!rule || !ref) {
      return null;
    }
    if (rule.repeat === 'once' && s.seen[kind + '|' + ref]) {
      return null;
    }
    var same = s.events.filter(function (e) { return e.k === kind && e.d === day; });
    if (same.length >= rule.per_day || same.some(function (e) { return e.r === ref; })) {
      return null;
    }
    return add(s, { k: kind, r: ref, d: day, x: rule.xp, c: 0, t: Date.now() });
  }

  function metrics(s) {
    var sum = PR.summary();
    return {
      landings: sum.landings,
      solved: sum.solved,
      roverExpert: sum.roverExpert ? 1 : 0,
      worlds: (sum.landedMoon ? 1 : 0) + (sum.landedMars ? 1 : 0),
      historian: sum.historian ? 1 : 0,
      quizBest: sum.quizBest || 0,
      longMission: sum.longestMission,
      videos: sum.videosWatched,
      landingGame: sum.landingGame ? 1 : 0,
      dailyBest: sum.dailyBest,
      rank: PR.rank(sum).index,
      hardLandings: s.seen['game_landing|hard'] ? 1 : 0,
      quizCorrect: s.counts.quiz_correct || 0,
      tasksDone: s.counts.task || 0,
      calculator: s.counts.calculator || 0,
      aliens: Object.keys(s.seen).filter(function (key) { return key.indexOf('alien_planet|') === 0; }).length
    };
  }

  function levelOf(xp) {
    var n = 1;
    cfg.levels.forEach(function (l, i) {
      if (xp >= l.xp) {
        n = i + 1;
      }
    });
    return n;
  }

  // Три задания на период: список по кругу, у всех одинаково. То же правило — в sync_game.
  function pickTasks(period, date) {
    var list = cfg.tasks[period];
    var n = period === 'daily' ? dayNumber(date) : weekNumber(date);
    return [0, 1, 2].map(function (i) { return list[(n * 3 + i) % list.length]; });
  }

  function taskProgress(s, task, period, date) {
    var from = period === 'daily' ? dayNumber(date) : dayNumber(weekStart(date));
    var to = period === 'daily' ? from : from + 6;
    var unique = {};
    s.events.forEach(function (e) {
      var n = dayNumber(e.d);
      var fits = task.kinds[0] === '*' ? !!cfg.events[e.k] : task.kinds.indexOf(e.k) !== -1;
      if (n >= from && n <= to && fits && (!task.ref || task.ref === e.r)) {
        unique[task.distinct === 'day' ? e.d : e.r + '|' + e.d] = 1;
      }
    });
    return Math.min(task.need, Object.keys(unique).length);
  }

  function taskRef(task, period, date) {
    return (period === 'daily' ? date : weekStart(date)) + ':' + task.id;
  }

  // Достижения, задания и уровни, условия которых уже выполнены. Награда за задание может поднять
  // уровень, а задание — дать достижение, поэтому проверка идёт по кругу, пока есть новое.
  function evaluate(s, date) {
    var found = true;
    while (found) {
      found = false;
      var m = metrics(s);
      cfg.achievements.forEach(function (a) {
        if (!s.seen['achievement|' + a.id] && (m[a.metric] || 0) >= a.need) {
          add(s, { k: 'achievement', r: a.id, d: date, x: a.xp, c: a.coins, t: Date.now() });
          found = true;
        }
      });
      ['daily', 'weekly'].forEach(function (period) {
        pickTasks(period, date).forEach(function (task) {
          var ref = taskRef(task, period, date);
          if (!s.seen['task|' + ref] && taskProgress(s, task, period, date) >= task.need) {
            add(s, { k: 'task', r: ref, d: date, x: task.xp, c: task.coins, t: Date.now() });
            found = true;
          }
        });
      });
      for (var n = 2; n <= levelOf(s.xp); n++) {
        if (!s.seen['level|' + n]) {
          add(s, { k: 'level', r: String(n), d: date, x: 0, c: cfg.level_coins, t: Date.now() });
          found = true;
        }
      }
    }
  }

  // Гостю всё считает браузер. Вошедшему достижения и задания подтверждает сервер; сам браузер
  // считает их, только пока есть неотправленные события (например, без сети).
  function settle(s, date) {
    if (!s.owner || s.pending.length) {
      evaluate(s, date);
    }
  }

  function changed() {
    document.dispatchEvent(new CustomEvent('ros:game-change'));
  }

  // Одно действие может дать несколько событий подряд (посадка и значок) — складываем их.
  function gained(xp) {
    var now = Date.now();
    lastGain = now - lastGainAt < 1000 ? lastGain + xp : xp;
    lastGainAt = now;
  }

  function recordNow(kind, refs, day) {
    var s = load();
    var before = s.xp;
    var date = day || today();
    var count = 0;
    refs.forEach(function (ref) {
      if (accept(s, kind, String(ref), date)) {
        s.pending.push({ k: kind, r: String(ref), d: date });
        count += 1;
      }
    });
    // Достижения зависят и от прогресса (js/progress.js), поэтому проверяем их и без нового события.
    settle(s, today());
    if (count || s.xp !== before) {
      save(s);
      if (!day) {
        gained(s.xp - before);
      }
      changed();
      scheduleSync();
    } else if (!day) {
      gained(0);
    }
  }

  function record(kind, refs) {
    if (PREVIEW) {
      return;
    }
    var list = Array.isArray(refs) ? refs : [refs];
    if (cfg) {
      recordNow(kind, list);
    } else {
      queue.push([kind, list]);
    }
  }

  // То, что пользователь сделал до появления XP (декабрь 2026) или на другом устройстве, — по прогрессу.
  function importProgress() {
    var s = load();
    var data = PR.read();
    [['failure_solved', data.solved],
      ['time_machine', data.historian ? ['done'] : []],
      ['mission_saved', data.missions.filter(function (m) {
        return m && m.id && String(m.created || '') < cfg.import_before;
      }).map(function (m) { return m.id; })]
    ].forEach(function (row) {
      var fresh = row[1].filter(function (ref) { return !s.seen[row[0] + '|' + ref]; });
      if (fresh.length) {
        recordNow(row[0], fresh, cfg.import_day);
      }
    });
  }

  /* ---------- Сверка с аккаунтом ---------- */

  function cloudUser() {
    var cloud = window.ROS_CLOUD;
    if (PREVIEW || !serverReady || !cloud || !cloud.rpc || !cloud.configured() || !cloud.hasSession()) {
      return Promise.resolve(null);
    }
    return cloud.currentUser();
  }

  function scheduleSync() {
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(sync, SYNC_DELAY);
  }

  function sync() {
    if (!cfg) {
      return Promise.resolve(null);
    }
    if (syncing) {
      again = true;
      return Promise.resolve(null);
    }
    syncing = true;
    return cloudUser().then(function (user) {
      if (!user) {
        return null;
      }
      var s = load();
      if (s.owner && s.owner !== user.id) {
        s = empty(user.id);   // данные другого аккаунта остаются в том аккаунте
      }
      var sent = s.pending.slice(0, MAX_SEND);
      return window.ROS_CLOUD.rpc('sync_game', { p_today: today(), p_events: sent }).then(function (res) {
        var now = load();
        var left = now.owner && now.owner !== user.id ? [] : now.pending.filter(function (e) {
          return !sent.some(function (x) { return x.k === e.k && x.r === e.r && x.d === e.d; });
        });
        applyServer(user.id, res, left);
        return pushWardrobe(user.id);
      });
    }).then(function () {
      syncing = false;
      if (again) {
        again = false;
        scheduleSync();
      }
    }, function (error) {
      syncing = false;
      again = false;
      if (error && error.code === 'PGRST202') {
        serverReady = false;   // не запущен supabase/update-gamification.sql: считаем в браузере
        return;
      }
      console.warn('[game] сверка с аккаунтом не удалась:', error && error.message ? error.message : error);
    });
  }

  function applyServer(uid, res, left) {
    if (!res || typeof res.xp !== 'number') {
      return;
    }
    var before = load();
    var s = empty(uid);
    s.xp = res.xp;
    s.coins = res.coins || 0;
    s.counts = res.counts || {};
    (res.seen || []).forEach(function (key) { s.seen[key] = 1; });
    s.events = res.events || [];
    s.box = res.box || (before.owner === uid ? before.box : emptyBox());
    keepWardrobe(s, before);
    left.forEach(function (e) {
      if (accept(s, e.k, e.r, e.d)) {
        s.pending.push(e);
      }
    });
    settle(s, today());
    save(s);
    changed();
    document.dispatchEvent(new CustomEvent('ros:game-synced', { detail: res }));
    if (left.length) {
      scheduleSync();
    }
  }

  // Что из гардероба браузера ещё нужно отправить в аккаунт: покупки гостя — при первом входе, наряд —
  // если его сменили здесь. Наряд, который в аккаунте уже есть, гостевой не заменяет.
  function keepWardrobe(s, before) {
    var mine = before.owner === s.owner;
    var dress = (before.box.look || {}).astro;
    if (before.owner && !mine) {
      return;
    }
    if ((before.bought || []).length) {
      s.bought = before.bought;
    }
    s.box.look = s.box.look || {};
    if (dress && (mine && before.dress || !s.box.look.astro)) {
      s.box.look.astro = dress;
      s.dress = true;
    }
  }

  // Сервер сам проверяет баланс и достижения: чего нельзя — того в ответе не будет.
  function pushWardrobe(uid) {
    var s = load();
    if (!wardrobeReady || s.owner !== uid || s.pending.length || !(s.dress || (s.bought || []).length)) {
      return null;
    }
    var sent = JSON.stringify(s.box.look.astro || {});
    return window.ROS_CLOUD.rpc('save_wardrobe', { p_items: s.bought || [], p_outfit: s.box.look.astro || {} }).then(function (res) {
      var now = load();
      if (now.owner !== uid) {
        return;
      }
      delete now.bought;
      if (JSON.stringify(now.box.look.astro || {}) === sent) {
        delete now.dress;
      }
      save(now);
      applyServer(uid, res.state, now.pending);
      if (now.dress) {
        again = true;   // наряд сменили, пока шёл запрос
      }
    }, function (error) {
      if (!error || error.code !== 'PGRST202') {
        throw error;
      }
      wardrobeReady = false;   // не запущен supabase/update-wardrobe.sql: наряд пока хранится в браузере
    });
  }

  function balance(state) {
    var s = state || load();
    return s.coins - (s.box.spent || 0) + (s.box.refund || 0);
  }

  function dress(outfit) {
    change(function (s) {
      s.box.look = s.box.look || {};
      s.box.look.astro = outfit;
      s.dress = true;
    });
    scheduleSync();
  }

  function change(fn) {
    var s = load();
    fn(s);
    save(s);
    changed();
  }

  // Действие на сервере (открыть пак, купить, надеть). Ответ — { items, state }; null — аккаунта нет или в базе
  // ещё нет этих функций, тогда действие выполняет браузер.
  function server(name, args) {
    return cloudUser().then(function (user) {
      if (!user) {
        return null;
      }
      return sync().then(function () {   // сначала отправить накопленное: от него зависит баланс
        return serverReady ? window.ROS_CLOUD.rpc(name, args) : null;
      }).then(function (res) {
        if (res) {
          applyServer(user.id, res.state, load().pending);
        }
        return res;
      });
    }).catch(function (error) {
      if (error && error.code === 'PGRST202') {
        return null;
      }
      throw error;
    });
  }

  // Аккаунт удалён: данные браузера снова ничьи и перейдут в следующий аккаунт.
  function forgetOwner() {
    var s = load();
    s.owner = null;
    s.pending = s.events.filter(function (e) { return cfg && cfg.events[e.k]; })
      .map(function (e) { return { k: e.k, r: e.r, d: e.d }; });
    save(s);
  }

  /* ---------- Что показать ---------- */

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function local(value) {
    return value && typeof value === 'object' ? value[lang()] || value.ru || '' : value || '';
  }

  function level() {
    var xp = load().xp;
    var n = levelOf(xp);
    var current = cfg.levels[n - 1];
    var next = cfg.levels[n] || null;
    return {
      number: n, total: cfg.levels.length, name: local(current.name), xp: xp, from: current.xp,
      next: next ? next.xp : null, nextName: next ? local(next.name) : '',
      progress: next ? (xp - current.xp) / (next.xp - current.xp) : 1
    };
  }

  function tasks() {
    var s = load();
    var date = today();
    var out = {};
    ['daily', 'weekly'].forEach(function (period) {
      out[period] = pickTasks(period, date).map(function (task) {
        var done = !!s.seen['task|' + taskRef(task, period, date)];
        return {
          id: task.id, name: local(task.name), need: task.need, link: task.link, xp: task.xp, coins: task.coins,
          have: done ? task.need : taskProgress(s, task, period, date), done: done
        };
      });
    });
    return out;
  }

  function achievements() {
    var s = load();
    var m = metrics(s);
    return cfg.achievements.map(function (a) {
      return {
        id: a.id, name: local(a.name), how: local(a.how), xp: a.xp, coins: a.coins, need: a.need,
        // Условие выполнено — значок открыт, даже если сервер ещё не успел начислить награду.
        have: Math.min(a.need, m[a.metric] || 0), earned: !!s.seen['achievement|' + a.id] || (m[a.metric] || 0) >= a.need
      };
    });
  }

  // Название события для истории наград.
  function eventName(e) {
    if (e.k === 'achievement') {
      var a = cfg.achievements.filter(function (x) { return x.id === e.r; })[0];
      return a ? local(a.name) : e.r;
    }
    if (e.k === 'task' || e.k === 'team') {   // team — общее задание команды, его засчитывает только сервер
      var id = e.r.split(':')[1];
      var task = cfg.tasks.daily.concat(cfg.tasks.weekly, cfg.team_tasks).filter(function (x) { return x.id === id; })[0];
      return task ? local(task.name) : id;
    }
    if (e.k === 'level') {
      var l = cfg.levels[+e.r - 1];
      return l ? local(l.name) : e.r;
    }
    if (e.k === 'admin') {   // монеты, которые администратор выдал себе (supabase/update-admins.sql)
      return window.ROS.t('admin.coinsEvent');
    }
    return cfg.events[e.k] ? local(cfg.events[e.k].name) : e.k;
  }

  // Последние награды; одинаковые события одного дня (например, 8 верных ответов) — одной строкой.
  function history(limit) {
    var rows = [];
    load().events.slice().sort(function (a, b) { return b.t - a.t; }).forEach(function (e) {
      if (!e.x && !e.c) {
        return;
      }
      var plain = !!cfg.events[e.k];
      var same = plain && rows.filter(function (r) { return r.kind === e.k && r.day === e.d; })[0];
      if (same) {
        same.count += 1;
        same.xp += e.x;
        return;
      }
      rows.push({ kind: e.k, day: e.d, name: eventName(e), xp: e.x, coins: e.c, count: 1, ref: e.r });
    });
    return rows.slice(0, limit || 8);
  }

  // Сколько XP принесло последнее действие на странице. Строка показывается только в итогах
  // (викторина, расследование, игра), а не всплывающим окном.
  function gainNode() {
    if (!lastGain) {
      return null;
    }
    var p = document.createElement('p');
    p.className = 'xp-gain';
    p.textContent = '+' + lastGain + ' ' + ((window.ROS && window.ROS.t('gameTerms.xp')) || 'XP');
    return p;
  }

  /* ---------- События страниц ---------- */

  function on(name, handler) {
    document.addEventListener(name, function (event) { handler(event.detail || {}); });
  }

  on('ros:quiz-finished', function (d) { record('quiz_correct', d.rightIds || []); });
  on('ros:quiz-right', function (d) { record('quiz_correct', d.id); });
  on('ros:failure-solved', function (d) { record('failure_solved', d.id); });
  on('ros:daily-failure', function (d) { record('daily_failure', d.id); });
  on('ros:vehicle-studied', function (d) { record('vehicle_studied', d.id); });
  on('ros:alien-landed', function (d) { record('alien_planet', d.id); });
  on('ros:calculator', function () { record('calculator', 'done'); });
  on('ros:game-end', function (d) {
    // «Новичок» с резервной системой посадкой не считается — как и для значка «Мягкая посадка».
    record('game_landing', d.landed && !d.novice ? d.timerMode : []);
  });
  on('ros:missions-change', function (d) { record('mission_saved', d.saved || []); });
  on('ros:badge', function (d) { record('time_machine', d.id === 'historian' ? 'done' : []); });
  on('ros:daily-day', function () { record('daily_failure', []); });   // серия дней могла дать достижение
  on('ros:cloud-synced', function () {
    if (cfg) {
      importProgress();
      sync();
    }
  });
  on('ros:progress-reset', function () {
    lastGain = 0;
    changed();
  });
  window.addEventListener('online', scheduleSync);
  window.addEventListener('storage', function (event) {
    if (event.key === KEY) {
      changed();
    }
  });

  var ready = fetch('data/gamification.json').then(function (response) {
    if (!response.ok) {
      throw new Error('data/gamification.json: ' + response.status);
    }
    return response.json();
  }).then(function (data) {
    cfg = data;
    if (!PREVIEW) {
      importProgress();
      recordNow('', []);
      lastGain = 0;
      lastGainAt = 0;
      queue.forEach(function (row) { recordNow(row[0], row[1]); });
      queue = [];
      scheduleSync();
    }
    return cfg;
  });
  ready.catch(function (error) {
    console.warn('[game] правила не загружены:', error.message || error);
  });

  window.ROS_GAME = {
    ready: ready,
    config: function () { return cfg; },
    state: load,
    level: level,
    tasks: tasks,
    achievements: achievements,
    history: history,
    record: record,
    gainNode: gainNode,
    local: local,
    today: today,
    sync: sync,
    forgetOwner: forgetOwner,
    change: change,
    balance: balance,
    dress: dress,
    server: server
  };
})();
