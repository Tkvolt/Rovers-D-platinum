/*
 * Rovers of Solar System — аккаунт и облако (Supabase). Правила — docs/account.md, раздел 7.
 *
 * window.ROS_CLOUD:
 *   configured()        — вставлены ли адрес и ключ в js/config.js (иначе вход отключён);
 *   hasSession()        — есть ли в браузере сохранённый вход (без загрузки библиотеки);
 *   client()            — Promise с клиентом supabase-js (библиотека грузится по требованию);
 *   sync()              — объединить локальный прогресс с облаком и записать в оба места;
 *   setMissionPublic(id, on), resetCloud(), publicMissions(limit), report(missionId),
 *   rpc(name, args), showUnranked(), groups.*, sendFeedback({ rating, topic, message, lang }).
 *
 * Без входа ничего не происходит: библиотека не загружается, всё работает в localStorage.
 * После входа изменения прогресса (события ros:*) отправляются в облако.
 *
 * Чей прогресс лежит в браузере, запоминается в ros-cloud-owner (id пользователя).
 * При входе: данные гостя (владельца нет) или того же пользователя объединяются с облаком;
 * данные другого аккаунта в новый аккаунт не загружаются — браузер получает данные
 * вошедшего аккаунта из облака (docs/account.md, раздел 7).
 */
(function () {
  'use strict';

  var LIB_SRC = 'js/vendor/supabase-2.119.2.min.js';
  var STORAGE_KEY = 'ros-auth';
  var KEYS = {
    quiz: 'ros-quiz', solved: 'ros-solved-failures', historian: 'ros-badge-historian', missions: 'ros-missions',
    videos: 'ros-videos-watched', landingGame: 'ros-landing-game',
    daily: 'ros-daily-days'
  };
  var OWNER_KEY = 'ros-cloud-owner';
  var MODES = ['mixed', 'vehicle', 'failure'];
  var PUSH_DELAY = 800;

  var cfg = window.ROS_CONFIG || {};
  var clientPromise = null;
  var pushTimer = null;
  // Перед отправкой нужно объединиться с облаком (дни стрика могли добавиться на другом устройстве).
  var mergeFirst = false;
  var syncing = null;
  // Эти поля появились в декабре 2026. Если в базе какого-то из них ещё нет (не запущен
  // supabase/update-2026-12.sql), прогресс отправляется без него, а данные остаются в браузере.
  var extraColumns = {
    videos_watched: function (state) { return state.videos.slice(0, 100); },
    landing_game: function (state) { return !!state.landingGame; },
    daily_days: function (state) { return state.daily; }
  };
  // Столько последних дней стрика хранится (как MAX_DAYS в js/daily.js).
  var MAX_DAYS = 366;

  function configured() {
    return typeof cfg.supabaseUrl === 'string' && /^https:\/\/[^\s/]+/.test(cfg.supabaseUrl) &&
      typeof cfg.supabaseAnonKey === 'string' && cfg.supabaseAnonKey.length > 20 &&
      cfg.supabaseAnonKey.indexOf('YOUR_') !== 0;
  }

  function hasSession() {
    try {
      return !!window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return false;
    }
  }

  function loadLibrary() {
    return new Promise(function (resolve, reject) {
      if (window.supabase && window.supabase.createClient) {
        resolve(window.supabase);
        return;
      }
      var script = document.createElement('script');
      script.src = LIB_SRC;
      script.onload = function () {
        if (window.supabase && window.supabase.createClient) {
          resolve(window.supabase);
        } else {
          reject(new Error('supabase-js не найден'));
        }
      };
      script.onerror = function () { reject(new Error('Не удалось загрузить ' + LIB_SRC)); };
      document.head.appendChild(script);
    });
  }

  function client() {
    if (!configured()) {
      return Promise.reject(new Error('not_configured'));
    }
    if (!clientPromise) {
      clientPromise = loadLibrary().then(function (lib) {
        return lib.createClient(cfg.supabaseUrl.replace(/\/+$/, ''), cfg.supabaseAnonKey, {
          auth: { storageKey: STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
        });
      });
      clientPromise.catch(function () { clientPromise = null; });
    }
    return clientPromise;
  }

  function currentUser() {
    return client().then(function (sb) {
      return sb.auth.getSession().then(function (res) {
        return res.data && res.data.session ? res.data.session.user : null;
      });
    });
  }

  // Ник из таблицы profiles (для картинки «Поделиться»). Почту не возвращает.
  function nickname() {
    return currentUser().then(function (user) {
      if (!user) {
        return '';
      }
      return client().then(function (sb) {
        return sb.from('profiles').select('nickname').eq('id', user.id).maybeSingle();
      }).then(function (res) {
        return (res && res.data && res.data.nickname) || '';
      });
    });
  }

  /* ---------- Локальные данные ---------- */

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
      /* хранилище недоступно */
    }
  }

  function localState() {
    var quiz = readJson(KEYS.quiz, {}) || {};
    var historian = false;
    try {
      historian = window.localStorage.getItem(KEYS.historian) === '1';
    } catch (error) {
      historian = false;
    }
    var landingGame = false;
    try {
      landingGame = window.localStorage.getItem(KEYS.landingGame) === '1';
    } catch (error) {
      landingGame = false;
    }
    var missions = readJson(KEYS.missions, []);
    var solved = readJson(KEYS.solved, []);
    var videos = readJson(KEYS.videos, []);
    return {
      quiz: quiz,
      solved: strings(solved),
      historian: historian,
      missions: Array.isArray(missions) ? missions.filter(function (m) { return m && typeof m.id === 'string'; }) : [],
      videos: strings(videos),
      landingGame: landingGame,
      daily: dates(readJson(KEYS.daily, []))
    };
  }

  // Только существующие даты ГГГГ-ММ-ДД, по порядку, последние MAX_DAYS.
  function dates(list) {
    return strings(list).filter(function (d) {
      var time = /^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + 'T00:00:00Z') : NaN;
      return !isNaN(time) && new Date(time).toISOString().slice(0, 10) === d;
    }).sort().slice(-MAX_DAYS);
  }

  function strings(list) {
    return Array.isArray(list) ? list.filter(function (id) { return typeof id === 'string'; }) : [];
  }

  // Объединение двух списков id без повторов.
  function union(a, b) {
    var out = a.slice();
    strings(b).forEach(function (id) {
      if (out.indexOf(id) === -1) {
        out.push(id);
      }
    });
    return out;
  }

  function maxNum(a, b) {
    var x = typeof a === 'number' ? a : null;
    var y = typeof b === 'number' ? b : null;
    if (x === null) { return y; }
    if (y === null) { return x; }
    return Math.max(x, y);
  }

  // Объединение: максимумы, объединения списков, «получено хотя бы где-то».
  function merge(local, row, cloudMissions) {
    var cloud = row || {};
    var quiz = local.quiz;
    var byModeLocal = quiz.bestByMode && typeof quiz.bestByMode === 'object' ? quiz.bestByMode : {};
    if (!quiz.bestByMode && typeof quiz.best === 'number') {
      byModeLocal = { mixed: quiz.best };   // старый формат: полные попытки были смешанными
    }
    var byModeCloud = cloud.best_by_mode && typeof cloud.best_by_mode === 'object' ? cloud.best_by_mode : {};
    var bestByMode = {};
    MODES.forEach(function (m) {
      var v = maxNum(byModeLocal[m], byModeCloud[m]);
      if (v !== null && v >= 0 && v <= 10) {
        bestByMode[m] = v;
      }
    });
    var best = maxNum(quiz.best, cloud.best_quiz_score);
    MODES.forEach(function (m) { best = maxNum(best, bestByMode[m]); });
    var mergedQuiz = {
      attempts: Math.max(quiz.attempts || 0, cloud.quiz_attempts || 0),
      bestByMode: bestByMode,
      roverExpert: quiz.roverExpert === true || quiz.vehicleBest === 5 || cloud.rover_expert === true
    };
    if (best !== null) {
      mergedQuiz.best = best;
    }
    if (quiz.last) {
      mergedQuiz.last = quiz.last;
    }

    var solved = union(local.solved, cloud.solved_failures);

    var missions = local.missions.slice();
    (cloudMissions || []).forEach(function (r) {
      var existing = missions.filter(function (m) { return m.id === r.local_id; })[0];
      if (existing) {
        existing.public = !!r.is_public;
        return;
      }
      missions.push({
        id: r.local_id, name: r.name, body: r.body, params: r.params, result: r.result,
        lat: r.lat, lon: r.lon, created: r.created_at, public: !!r.is_public
      });
    });
    missions.sort(function (a, b) { return String(a.created || '').localeCompare(String(b.created || '')); });

    return {
      quiz: mergedQuiz, solved: solved, historian: local.historian || cloud.historian === true, missions: missions,
      videos: union(local.videos, cloud.videos_watched),
      landingGame: local.landingGame || cloud.landing_game === true,
      daily: dates(union(local.daily, cloud.daily_days))
    };
  }

  function writeLocal(state) {
    writeJson(KEYS.quiz, state.quiz);
    writeJson(KEYS.solved, state.solved);
    writeJson(KEYS.missions, state.missions);
    writeJson(KEYS.videos, state.videos);
    writeJson(KEYS.daily, state.daily);
    try {
      [[KEYS.historian, state.historian], [KEYS.landingGame, state.landingGame]].forEach(function (pair) {
        if (pair[1]) {
          window.localStorage.setItem(pair[0], '1');
        } else {
          window.localStorage.removeItem(pair[0]);
        }
      });
    } catch (error) {
      /* хранилище недоступно */
    }
  }

  function readOwner() {
    try {
      return window.localStorage.getItem(OWNER_KEY);
    } catch (error) {
      return null;
    }
  }

  function setOwner(uid) {
    try {
      if (uid) {
        window.localStorage.setItem(OWNER_KEY, uid);
      } else {
        window.localStorage.removeItem(OWNER_KEY);
      }
    } catch (error) {
      /* хранилище недоступно */
    }
  }

  var EMPTY_LOCAL = { quiz: {}, solved: [], historian: false, missions: [], videos: [], landingGame: false, daily: [] };

  function progressRow(uid, state) {
    var row = {
      user_id: uid,
      quiz_attempts: Math.min(100000, state.quiz.attempts || 0),
      best_quiz_score: typeof state.quiz.best === 'number' ? state.quiz.best : null,
      best_by_mode: state.quiz.bestByMode || {},
      rover_expert: state.quiz.roverExpert === true || state.quiz.vehicleBest === 5,
      solved_failures: state.solved.slice(0, 100),
      historian: !!state.historian,
      updated_at: new Date().toISOString()
    };
    Object.keys(extraColumns).forEach(function (name) {
      row[name] = extraColumns[name](state);
    });
    return row;
  }

  // PGRST204 — PostgREST не знает такого столбца (схема в Supabase ещё старая).
  function upsertProgress(sb, uid, state) {
    return sb.from('progress').upsert(progressRow(uid, state), { onConflict: 'user_id' }).then(function (res) {
      if (res && res.error && res.error.code === 'PGRST204') {
        // В тексте ошибки названо имя столбца, которого нет: убираем только его.
        var missing = Object.keys(extraColumns).filter(function (name) {
          return String(res.error.message).indexOf("'" + name + "'") !== -1;
        })[0];
        if (missing) {
          delete extraColumns[missing];
          return upsertProgress(sb, uid, state);
        }
      }
      return check(res);
    });
  }

  function missionRows(uid, missions) {
    var filter = window.ROS_NAME_FILTER;
    return missions.filter(function (m) {
      return m.name && (m.body === 'moon' || m.body === 'mars') && m.params && m.result &&
        typeof m.lat === 'number' && typeof m.lon === 'number' && (!filter || filter.check(m.name).ok);
    }).map(function (m) {
      return {
        user_id: uid, local_id: m.id, name: m.name, body: m.body, params: m.params, result: m.result,
        lat: m.lat, lon: m.lon, is_public: m.public === true,
        created_at: m.created || new Date().toISOString()
      };
    });
  }

  function check(res) {
    if (res && res.error) {
      throw res.error;
    }
    return res ? res.data : null;
  }

  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
  }

  /* ---------- Синхронизация ---------- */

  // Скачать облако, объединить с браузером, записать результат в оба места.
  function sync() {
    if (syncing) {
      return syncing;
    }
    syncing = client().then(function (sb) {
      return currentUser().then(function (user) {
        if (!user) {
          return null;
        }
        return Promise.all([
          sb.from('progress').select('*').eq('user_id', user.id).maybeSingle(),
          sb.from('missions').select('local_id,name,body,params,result,lat,lon,is_public,created_at').eq('user_id', user.id)
        ]).then(function (res) {
          var row = check(res[0]);
          var cloudMissions = check(res[1]) || [];
          var owner = readOwner();
          // В браузере данные другого аккаунта: в этот аккаунт их не переносим.
          var switched = !!owner && owner !== user.id;
          var first = !row && !switched;
          var state = merge(switched ? EMPTY_LOCAL : localState(), row, cloudMissions);
          writeLocal(state);
          setOwner(user.id);
          return upload(sb, user.id, state).then(function () {
            emit('ros:cloud-synced', { first: first, switched: switched });
            return { first: first, switched: switched };
          });
        });
      });
    }).then(function (result) {
      syncing = null;
      return result;
    }, function (error) {
      syncing = null;
      emit('ros:cloud-error', { error: error });
      throw error;
    });
    return syncing;
  }

  function upload(sb, uid, state) {
    var rows = missionRows(uid, state.missions);
    var jobs = [upsertProgress(sb, uid, state)];
    if (rows.length) {
      jobs.push(sb.from('missions').upsert(rows, { onConflict: 'user_id,local_id' }).then(check));
    }
    return Promise.all(jobs);
  }

  // Отправить текущее состояние браузера (после попытки, раскрытой аварии, значка, миссии).
  function push() {
    return currentUser().then(function (user) {
      // Пока вход не сверен с облаком (sync), браузерные данные в аккаунт не отправляются.
      if (!user || readOwner() !== user.id) {
        return null;
      }
      return client().then(function (sb) {
        return upload(sb, user.id, localState()).then(function () {
          emit('ros:cloud-synced', { first: false });
        });
      });
    }).catch(function (error) {
      emit('ros:cloud-error', { error: error });
    });
  }

  function schedulePush() {
    if (!configured() || !hasSession()) {
      return;
    }
    window.clearTimeout(pushTimer);
    pushTimer = window.setTimeout(flush, PUSH_DELAY);
  }

  function flush() {
    if (syncing) {
      // Идущая сверка могла прочитать браузер до нового изменения — отправим после неё.
      syncing.then(schedulePush, function () { /* нет сети: сверка будет при следующем открытии */ });
      return;
    }
    if (!mergeFirst) {
      push();
      return;
    }
    mergeFirst = false;
    sync().catch(function () { mergeFirst = true; });
  }

  // Новый день стрика отправляется только вместе со сверкой: приложение может быть открыто
  // несколько дней, и простая отправка стёрла бы дни, отмеченные на другом устройстве.
  function scheduleSync() {
    mergeFirst = true;
    schedulePush();
  }

  document.addEventListener('ros:daily-day', scheduleSync);
  // День, отмеченный без интернета, уходит в аккаунт, когда сеть вернулась.
  window.addEventListener('online', scheduleSync);

  ['ros:quiz-finished', 'ros:failure-solved', 'ros:badge', 'ros:missions-change'].forEach(function (name) {
    document.addEventListener(name, schedulePush);
  });

  /* ---------- Миссии и сброс ---------- */

  function setMissionPublic(localId, on) {
    var missions = localState().missions;
    var mission = missions.filter(function (m) { return m.id === localId; })[0];
    if (!mission) {
      return Promise.reject(new Error('mission_not_found'));
    }
    return currentUser().then(function (user) {
      if (!user) {
        throw new Error('not_authenticated');
      }
      return client().then(function (sb) {
        var rows = missionRows(user.id, [mission]);
        if (!rows.length) {
          throw new Error('mission_invalid');
        }
        rows[0].is_public = !!on;
        return sb.from('missions').upsert(rows, { onConflict: 'user_id,local_id' }).select('is_public').then(check);
      });
    }).then(function (saved) {
      if (on && saved && saved[0] && !saved[0].is_public) {
        throw new Error('blocked');   // заблокированному база не даёт публиковать (supabase/update-admins.sql)
      }
      mission.public = !!on;
      writeJson(KEYS.missions, missions);
    });
  }

  // Удалить прогресс и миссии в аккаунте (локальный сброс делает ROS_PROGRESS.reset()).
  function resetCloud() {
    return currentUser().then(function (user) {
      if (!user) {
        return null;
      }
      return client().then(function (sb) {
        return Promise.all([
          // XP, достижения и задания; PGRST202 — в базе ещё нет supabase/update-gamification.sql.
          sb.rpc('reset_game').then(function (res) { return res && res.error && res.error.code === 'PGRST202' ? null : check(res); }),
          sb.from('missions').delete().eq('user_id', user.id).then(check),
          sb.from('progress').delete().eq('user_id', user.id).then(check)
        ]);
      });
    });
  }

  /* ---------- Публичные миссии ---------- */

  // Гость читает представление напрямую через REST (без загрузки библиотеки),
  // вошедший — через клиент, чтобы поле mine отмечало его собственные миссии.
  function publicMissions(limit) {
    var n = Math.max(1, Math.min(50, limit || 20));
    var columns = 'id,name,body,params,result,lat,lon,created_at,mine';
    if (hasSession()) {
      return client().then(function (sb) {
        return sb.from('public_missions').select(columns).order('created_at', { ascending: false }).limit(n).then(check);
      });
    }
    var url = cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/public_missions?select=' + columns +
      '&order=created_at.desc&limit=' + n;
    return fetch(url, { headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey } })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      });
  }

  function report(missionId) {
    return client().then(function (sb) {
      return sb.rpc('report_mission', { p_mission: missionId }).then(check);
    });
  }

  /* ---------- Рейтинг викторины с друзьями (группы по коду, supabase/schema.sql) ---------- */

  function rpc(name, args) {
    return client().then(function (sb) {
      return sb.rpc(name, args || {}).then(check);
    });
  }

  // Администратор и заблокированный не участвуют в рейтингах: пояснение в блоках [data-unranked].
  // Возвращает { admin, blocked }; пока в базе нет supabase/update-admins.sql — пустой объект.
  function showUnranked() {
    var nodes = document.querySelectorAll('[data-unranked]');
    return (configured() && hasSession() ? rpc('my_status').catch(function () { return null; }) : Promise.resolve(null)).then(function (res) {
      var state = res || {};
      var key = state.admin ? 'ranking.adminNote' : state.blocked ? 'ranking.blockedNote' : '';
      Array.prototype.forEach.call(nodes, function (node) {
        node.hidden = !key;
        if (key) {
          node.setAttribute('data-i18n', key);
          node.textContent = window.ROS.t(key);
        }
      });
      return state;
    });
  }

  var groups = {
    list: function () { return rpc('my_quiz_groups'); },
    create: function (name) { return rpc('create_quiz_group', { p_name: name }); },
    join: function (code) { return rpc('join_quiz_group', { p_code: code }); },
    leave: function (id) { return rpc('leave_quiz_group', { p_group: id }); },
    leaderboard: function (id) { return rpc('quiz_group_leaderboard', { p_group: id }); }
  };

  /* ---------- Таблица рекордов игры (game.html; game_scores и game_leaderboard в supabase/schema.sql) ---------- */

  // Гость читает топ через REST без загрузки библиотеки; вошедший — через клиент (тогда is_me работает).
  function anonRpc(name, args) {
    var url = cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/' + name;
    return fetch(url, {
      method: 'POST',
      headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (response) {
      return response.json().catch(function () { return null; }).then(function (body) {
        if (response.ok) {
          return body;
        }
        var error = new Error((body && body.message) || ('HTTP ' + response.status));
        error.code = (body && body.code) || String(response.status);
        throw error;
      });
    });
  }

  var gameScores = {
    // record: { score, timer_mode, passed, landed }. Проверку диапазона очков делает база.
    submit: function (record) {
      return client().then(function (sb) {
        return sb.from('game_scores').insert({
          score: record.score,
          timer_mode: record.timer_mode,
          passed: record.passed,
          landed: record.landed
        }).then(check);
      });
    },
    leaderboard: function (period) {
      var args = { p_period: period === 'all' ? 'all' : 'week' };
      if (!configured()) {
        return Promise.reject(new Error('not_configured'));
      }
      return hasSession() ? rpc('game_leaderboard', args) : anonRpc('game_leaderboard', args);
    }
  };

  /* ---------- Отзыв о сайте (feedback.html, функция submit_feedback в supabase/schema.sql) ---------- */

  // Гость отправляет через REST без загрузки библиотеки, вошедший — через клиент (с его id).
  // Ошибка содержит code (PGRST202 — функции ещё нет в базе) и message (feedback_rate и т. п.).
  function sendFeedback(data) {
    var args = { p_rating: data.rating || null, p_topic: data.topic, p_message: data.message, p_lang: data.lang || null };
    if (!configured()) {
      return Promise.reject(new Error('not_configured'));
    }
    if (hasSession()) {
      return rpc('submit_feedback', args);
    }
    var url = cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/submit_feedback';
    return fetch(url, {
      method: 'POST',
      headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    }).then(function (response) {
      if (response.ok) {
        return null;
      }
      return response.json().catch(function () { return {}; }).then(function (body) {
        var error = new Error(body.message || ('HTTP ' + response.status));
        error.code = body.code || String(response.status);
        throw error;
      });
    });
  }

  window.ROS_CLOUD = {
    configured: configured,
    hasSession: hasSession,
    client: client,
    currentUser: currentUser,
    nickname: nickname,
    sync: sync,
    push: push,
    setMissionPublic: setMissionPublic,
    resetCloud: resetCloud,
    publicMissions: publicMissions,
    report: report,
    groups: groups,
    sendFeedback: sendFeedback,
    gameScores: gameScores,
    rpc: rpc,
    showUnranked: showUnranked,
    forgetOwner: function () {
      setOwner(null);
      if (window.ROS_GAME) {
        window.ROS_GAME.forgetOwner();
      }
    }
  };

  // На любой странице с этим скриптом: если пользователь вошёл, сверить данные с облаком.
  // На «Профиле» синхронизацию запускает js/account.js после проверки входа.
  if (configured() && hasSession() && !document.getElementById('acc-auth')) {
    sync().catch(function (error) {
      console.warn('[cloud] Синхронизация не удалась:', error && error.message ? error.message : error);
    });
  }
})();
