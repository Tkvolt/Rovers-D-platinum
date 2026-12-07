/*
 * Rovers of Solar System — прогресс пользователя: звания и значки.
 *
 * Прогресс собирается из того, что уже сохраняют вкладки сайта в localStorage:
 *   ros-quiz              — викторина (js/quiz.js): attempts; bestByMode {mixed, vehicle, failure} —
 *                           лучший результат темы из 10 по полной попытке; best — лучший из всех тем;
 *                           roverExpert — true, если в одной попытке ≥ 5 вопросов про аппараты и все верные;
 *                           vehicleBest — старый формат (до выбора темы), читается только для значка
 *   ros-solved-failures   — id раскрытых аварий (правильный ответ, не «Показать ответ») (js/failures.js)
 *   ros-badge-historian   — '1', если машина времени доведена до текущего года      (js/time-machine.js)
 *   ros-missions          — сохранённые миссии конструктора                          (js/constructor.js)
 *   ros-videos-watched    — id роликов, досмотренных хотя бы до 90 %                 (js/rovers.js)
 *   ros-landing-game      — '1', если в игре «Семь минут ужаса» была мягкая посадка   (js/landing-game.js)
 *   ros-daily-days        — даты (ГГГГ-ММ-ДД), когда открыта авария дня или дан ответ на вопрос дня (js/daily.js);
 *                           хранится только в этом браузере, в облако не переносится
 * Работает без аккаунта. При входе в аккаунт (этап 9.2) эти данные переносятся в облако.
 *
 * Условия званий и значков — в RANKS и BADGES ниже; команда может их менять (docs/account.md).
 * window.ROS_PROGRESS: read(), summary(), rank(), badges(), reset(), encodeMission(), decodeMission().
 */
(function () {
  'use strict';

  var KEYS = {
    quiz: 'ros-quiz',
    solved: 'ros-solved-failures',
    historian: 'ros-badge-historian',
    missions: 'ros-missions',
    videos: 'ros-videos-watched',
    landingGame: 'ros-landing-game',
    daily: 'ros-daily-days'
  };
  // Значок «Неделя без пропусков»: столько дней подряд с аварией или вопросом дня.
  var DAILY_STREAK = 7;
  var TOTAL_FAILURES = 24;
  // Роликов в data/videos.js — по одному на каждый из 24 аппаратов (ноябрь 2026).
  var TOTAL_VIDEOS = 24;
  // Срок работы миссии конструктора для значка «Долгожитель», земных суток.
  var LONG_MISSION_DAYS = 365;

  var QUIZ_MODES = ['mixed', 'vehicle', 'failure'];

  // Звания по порядку. requires: quizBest — лучший результат викторины из 10 (полная попытка любой темы),
  // solved — раскрыто аварий, landings — успешных посадок в конструкторе, bothBodies — посадки и на Луне, и на Марсе.
  var RANKS = [
    { id: 'trainee', requires: {} },
    { id: 'engineer', requires: { quizBest: 7, solved: 5, landings: 1 } },
    { id: 'flight_director', requires: { quizBest: 10, solved: 15, bothBodies: true } }
  ];

  var BADGES = [
    { id: 'first_landing', test: function (s) { return s.landings >= 1; } },
    { id: 'detective', test: function (s) { return s.solved >= 5; } },
    { id: 'chief_investigator', test: function (s) { return s.solved >= TOTAL_FAILURES; } },
    { id: 'rover_expert', test: function (s) { return s.roverExpert; } },
    { id: 'two_worlds', test: function (s) { return s.landedMoon && s.landedMars; } },
    { id: 'historian', test: function (s) { return s.historian; } },
    { id: 'perfect_quiz', test: function (s) { return s.quizBest === 10; } },
    { id: 'long_mission', test: function (s) { return s.longMission; } },
    { id: 'cinephile', test: function (s) { return s.videosWatched >= TOTAL_VIDEOS; } },
    { id: 'soft_landing', test: function (s) { return s.landingGame; } },
    { id: 'daily_streak', test: function (s) { return s.dailyBest >= DAILY_STREAK; } }
  ];

  // Самая длинная серия дней подряд в списке дат ГГГГ-ММ-ДД.
  function longestRun(dates) {
    var days = dates.map(function (d) {
      var p = d.split('-');
      return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
    }).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return a - b; });
    var best = 0;
    var run = 0;
    days.forEach(function (n, i) {
      run = i > 0 && n === days[i - 1] + 1 ? run + 1 : (i > 0 && n === days[i - 1] ? run : 1);
      best = Math.max(best, run);
    });
    return best;
  }

  function flag(key) {
    try {
      return window.localStorage.getItem(key) === '1';
    } catch (error) {
      return false;
    }
  }

  function readJson(key, fallback) {
    try {
      var value = JSON.parse(window.localStorage.getItem(key));
      return value === null || value === undefined ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function read() {
    var quiz = readJson(KEYS.quiz, {}) || {};
    var solved = readJson(KEYS.solved, []);
    var missions = readJson(KEYS.missions, []);
    var videos = readJson(KEYS.videos, []);
    var historian = flag(KEYS.historian);
    var stored = quiz.bestByMode && typeof quiz.bestByMode === 'object' ? quiz.bestByMode : {};
    var bestByMode = {};
    QUIZ_MODES.forEach(function (m) {
      bestByMode[m] = typeof stored[m] === 'number' ? stored[m] : null;
    });
    // До выбора темы все полные попытки были смешанными (5 + 5).
    if (!quiz.bestByMode && typeof quiz.best === 'number') {
      bestByMode.mixed = quiz.best;
    }
    var best = typeof quiz.best === 'number' ? quiz.best : null;
    QUIZ_MODES.forEach(function (m) {
      if (bestByMode[m] !== null && (best === null || bestByMode[m] > best)) {
        best = bestByMode[m];
      }
    });
    return {
      quiz: {
        attempts: typeof quiz.attempts === 'number' ? quiz.attempts : 0,
        best: best,
        bestByMode: bestByMode,
        // Старый формат: 5 из 5 по аппаратам в попытке 5 + 5 — то же условие значка.
        roverExpert: quiz.roverExpert === true || quiz.vehicleBest === 5
      },
      solved: Array.isArray(solved) ? solved.filter(function (id) { return typeof id === 'string'; }) : [],
      historian: historian,
      missions: Array.isArray(missions) ? missions : [],
      videos: Array.isArray(videos) ? videos.filter(function (id) { return typeof id === 'string'; }) : [],
      landingGame: flag(KEYS.landingGame),
      daily: (function () {
        var days = readJson(KEYS.daily, []);
        return Array.isArray(days) ? days.filter(function (d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }) : [];
      })()
    };
  }

  function summary(data) {
    var d = data || read();
    var landed = d.missions.filter(function (m) { return m && m.result && m.result.landed; });
    return {
      quizAttempts: d.quiz.attempts,
      quizBest: d.quiz.best,
      quizBestByMode: d.quiz.bestByMode,
      roverExpert: d.quiz.roverExpert,
      solved: d.solved.length,
      totalFailures: TOTAL_FAILURES,
      missions: d.missions.length,
      landings: landed.length,
      landedMoon: landed.some(function (m) { return m.body === 'moon'; }),
      landedMars: landed.some(function (m) { return m.body === 'mars'; }),
      longMission: landed.some(function (m) { return typeof m.result.days === 'number' && m.result.days >= LONG_MISSION_DAYS; }),
      historian: d.historian,
      videosWatched: d.videos.length,
      totalVideos: TOTAL_VIDEOS,
      landingGame: d.landingGame,
      dailyBest: longestRun(d.daily),
      dailyStreak: DAILY_STREAK
    };
  }

  // Каждое условие звания: что требуется, сколько есть, выполнено ли.
  function requirementList(rankDef, s) {
    var r = rankDef.requires;
    var list = [];
    if (r.quizBest !== undefined) {
      list.push({ id: 'quizBest', need: r.quizBest, have: s.quizBest || 0, done: (s.quizBest || 0) >= r.quizBest });
    }
    if (r.solved !== undefined) {
      list.push({ id: 'solved', need: r.solved, have: s.solved, done: s.solved >= r.solved });
    }
    if (r.landings !== undefined) {
      list.push({ id: 'landings', need: r.landings, have: s.landings, done: s.landings >= r.landings });
    }
    if (r.bothBodies) {
      list.push({ id: 'bothBodies', need: 2, have: (s.landedMoon ? 1 : 0) + (s.landedMars ? 1 : 0), done: s.landedMoon && s.landedMars });
    }
    return list;
  }

  function rank(sum) {
    var s = sum || summary();
    // Звания идут по порядку: следующее засчитывается, только если получены все предыдущие.
    var index = 0;
    while (index + 1 < RANKS.length && requirementList(RANKS[index + 1], s).every(function (req) { return req.done; })) {
      index += 1;
    }
    var current = RANKS[index];
    var next = RANKS[index + 1] || null;
    var reqs = next ? requirementList(next, s) : [];
    var progress = next ? reqs.reduce(function (sumPart, req) { return sumPart + Math.min(1, req.have / req.need); }, 0) / reqs.length : 1;
    return { current: current.id, index: index, next: next ? next.id : null, requirements: reqs, progress: progress };
  }

  function badges(sum) {
    var s = sum || summary();
    return BADGES.map(function (b) { return { id: b.id, earned: !!b.test(s) }; });
  }

  function reset() {
    Object.keys(KEYS).forEach(function (k) {
      try {
        window.localStorage.removeItem(KEYS[k]);
      } catch (error) {
        /* хранилище недоступно */
      }
    });
    document.dispatchEvent(new CustomEvent('ros:progress-reset'));
  }

  /* ---------- Ссылка на миссию конструктора (base64url JSON) ---------- */

  function encodeMission(data) {
    var bytes = new TextEncoder().encode(JSON.stringify(data));
    var binary = '';
    bytes.forEach(function (b) { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeMission(text) {
    try {
      var base = String(text).replace(/-/g, '+').replace(/_/g, '/');
      var binary = atob(base + '==='.slice((base.length + 3) % 4));
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (error) {
      return null;
    }
  }

  window.ROS_PROGRESS = {
    KEYS: KEYS,
    TOTAL_VIDEOS: TOTAL_VIDEOS,
    QUIZ_MODES: QUIZ_MODES,
    RANKS: RANKS,
    BADGES: BADGES,
    read: read,
    summary: summary,
    rank: rank,
    badges: badges,
    reset: reset,
    encodeMission: encodeMission,
    decodeMission: decodeMission
  };
})();
