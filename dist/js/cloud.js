/*
 * Rovers of Solar System — аккаунт и облако (Supabase). Правила — account.md, раздел 7.
 *
 * window.ROS_CLOUD:
 *   configured()        — вставлены ли адрес и ключ в js/config.js (иначе вход отключён);
 *   hasSession()        — есть ли в браузере сохранённый вход (без загрузки библиотеки);
 *   client()            — Promise с клиентом supabase-js (библиотека грузится по требованию);
 *   sync()              — объединить локальный прогресс с облаком и записать в оба места;
 *   setMissionPublic(id, on), resetCloud(), publicMissions(limit), report(missionId).
 *
 * Без входа ничего не происходит: библиотека не загружается, всё работает в localStorage.
 * После входа изменения прогресса (события ros:*) отправляются в облако.
 *
 * Чей прогресс лежит в браузере, запоминается в ros-cloud-owner (id пользователя).
 * При входе: данные гостя (владельца нет) или того же пользователя объединяются с облаком;
 * данные другого аккаунта в новый аккаунт не загружаются — браузер получает данные
 * вошедшего аккаунта из облака (account.md, раздел 7).
 */
(function () {
  'use strict';

  var LIB_SRC = 'js/vendor/supabase-2.119.2.min.js';
  var STORAGE_KEY = 'ros-auth';
  var KEYS = { quiz: 'ros-quiz', solved: 'ros-solved-failures', historian: 'ros-badge-historian', missions: 'ros-missions' };
  var OWNER_KEY = 'ros-cloud-owner';
  var MODES = ['mixed', 'vehicle', 'failure'];
  var PUSH_DELAY = 800;

  var cfg = window.ROS_CONFIG || {};
  var clientPromise = null;
  var pushTimer = null;
  var syncing = null;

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
    var missions = readJson(KEYS.missions, []);
    var solved = readJson(KEYS.solved, []);
    return {
      quiz: quiz,
      solved: Array.isArray(solved) ? solved.filter(function (id) { return typeof id === 'string'; }) : [],
      historian: historian,
      missions: Array.isArray(missions) ? missions.filter(function (m) { return m && typeof m.id === 'string'; }) : []
    };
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

    var solved = local.solved.slice();
    (cloud.solved_failures || []).forEach(function (id) {
      if (typeof id === 'string' && solved.indexOf(id) === -1) {
        solved.push(id);
      }
    });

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

    return { quiz: mergedQuiz, solved: solved, historian: local.historian || cloud.historian === true, missions: missions };
  }

  function writeLocal(state) {
    writeJson(KEYS.quiz, state.quiz);
    writeJson(KEYS.solved, state.solved);
    writeJson(KEYS.missions, state.missions);
    try {
      if (state.historian) {
        window.localStorage.setItem(KEYS.historian, '1');
      } else {
        window.localStorage.removeItem(KEYS.historian);
      }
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

  var EMPTY_LOCAL = { quiz: {}, solved: [], historian: false, missions: [] };

  function progressRow(uid, state) {
    return {
      user_id: uid,
      quiz_attempts: Math.min(100000, state.quiz.attempts || 0),
      best_quiz_score: typeof state.quiz.best === 'number' ? state.quiz.best : null,
      best_by_mode: state.quiz.bestByMode || {},
      rover_expert: state.quiz.roverExpert === true || state.quiz.vehicleBest === 5,
      solved_failures: state.solved.slice(0, 100),
      historian: !!state.historian,
      updated_at: new Date().toISOString()
    };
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
    var jobs = [sb.from('progress').upsert(progressRow(uid, state), { onConflict: 'user_id' }).then(check)];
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
    pushTimer = window.setTimeout(push, PUSH_DELAY);
  }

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
        return sb.from('missions').upsert(rows, { onConflict: 'user_id,local_id' }).then(check);
      });
    }).then(function () {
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

  window.ROS_CLOUD = {
    configured: configured,
    hasSession: hasSession,
    client: client,
    currentUser: currentUser,
    sync: sync,
    push: push,
    setMissionPublic: setMissionPublic,
    resetCloud: resetCloud,
    publicMissions: publicMissions,
    report: report,
    forgetOwner: function () { setOwner(null); }
  };

  // На любой странице с этим скриптом: если пользователь вошёл, сверить данные с облаком.
  // На «Профиле» синхронизацию запускает js/account.js после проверки входа.
  if (configured() && hasSession() && !document.getElementById('acc-auth')) {
    sync().catch(function (error) {
      console.warn('[cloud] Синхронизация не удалась:', error && error.message ? error.message : error);
    });
  }
})();
