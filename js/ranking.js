/*
 * Rovers of Solar System — страница «Рейтинг и команды» (ranking.html). Только с аккаунтом и интернетом.
 * Данные — функции Supabase (supabase/update-gamification.sql): game_ranking, team_ranking, my_team,
 * create_team, join_team, leave_team, delete_team, set_ranking_visibility. Наружу выходят только никнеймы,
 * XP и названия команд; в общий рейтинг человек попадает, только если сам это включил.
 * Имена ещё раз проверяет js/name-filter.js со списком data/blocked-words.json.
 * Правила — docs/account.md, раздел 5.7.
 */
(function () {
  'use strict';

  var CLOUD = window.ROS_CLOUD;
  var G = window.ROS_GAME;
  var FILTER = window.ROS_NAME_FILTER;
  var app = document.getElementById('rank-app');
  var note = document.getElementById('rank-note');
  var login = document.getElementById('rank-login');
  var status = document.getElementById('rank-status');
  var teamBox = document.getElementById('rank-team');
  var forms = document.getElementById('rank-team-forms');
  var people = document.getElementById('rank-people');
  var teams = document.getElementById('rank-teams');
  var show = document.getElementById('rank-show');
  var createForm = document.getElementById('team-create');
  var joinForm = document.getElementById('team-join');
  if (!CLOUD || !G || !app) {
    return;
  }

  var MAX = 6;
  var ERRORS = ['bad_name', 'name_taken', 'in_team', 'team_not_found', 'team_full', 'too_many'];
  var blocked = [];
  var period = 'week';
  var team = null;
  var rows = { people: [], teams: [] };
  var busy = false;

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

  function safeName(name, instead) {
    return name && FILTER.check(name, blocked).ok ? name : t('ranking.' + instead);
  }

  function errorText(error) {
    var text = String(error && error.message || '');
    var key = ERRORS.filter(function (k) { return text.indexOf(k) !== -1; })[0];
    return t('ranking.err.' + (key || 'net'));
  }

  function say(text, bad) {
    status.textContent = text || '';
    status.classList.toggle('is-error', !!bad);
  }

  function table(caption, heads, list) {
    if (!list.length) {
      return el('p', 'hint', t('ranking.empty'));
    }
    var wrap = el('div', 'groups-table-wrap');
    var tb = el('table', 'groups-table');
    tb.appendChild(el('caption', 'visually-hidden', caption));
    var tr = el('tr');
    heads.forEach(function (text) {
      var th = el('th', '', text);
      th.scope = 'col';
      tr.appendChild(th);
    });
    tb.appendChild(el('thead')).appendChild(tr);
    var body = tb.appendChild(el('tbody'));
    list.forEach(function (row) {
      var line = el('tr', row.mine ? 'is-me' : '');
      row.cells.forEach(function (text, i) {
        var td = line.appendChild(el('td', '', text));
        if (i === row.nick && window.ROS_ASTRO) {   // космонавт рядом с ником; украшение, поэтому скрыт от экранного диктора
          td.prepend(window.ROS_ASTRO.iconNode(row.astro));
        }
      });
      body.appendChild(line);
    });
    wrap.appendChild(tb);
    return wrap;
  }

  /* ---------- Команда ---------- */

  function button(text, cls, handler) {
    var b = el('button', 'btn btn-small ' + cls, text);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }

  function teamTasks() {
    var ul = el('ul', 'xp-tasks');
    (team.tasks || []).forEach(function (row) {
      var task = G.config().team_tasks.filter(function (x) { return x.id === row.id; })[0];
      if (!task) {
        return;
      }
      var have = Math.min(row.have, task.need);
      var done = have >= task.need;
      var li = el('li', 'xp-task' + (done ? ' is-done' : ''));
      var mark = el('span', 'xp-task-mark', done ? '✓' : '');
      mark.setAttribute('aria-hidden', 'true');
      li.appendChild(mark);
      var body = el('div', 'xp-task-body');
      var name = el(done ? 'span' : 'a', '', G.local(task.name));
      if (!done) {
        name.href = window.ROS.url(task.link);
      }
      body.appendChild(name);
      body.appendChild(el('span', 'xp-task-meta', (done ? t('xp.done') : t('xp.progress', { have: have, need: task.need })) +
        ' · +' + task.xp + ' ' + t('gameTerms.xp') + ' · +' + task.coins + ' ' + t('gameTerms.coins')));
      li.appendChild(body);
      ul.appendChild(li);
    });
    return ul;
  }

  function drawTeam() {
    teamBox.innerHTML = '';
    forms.hidden = !!team;
    if (!team) {
      return;
    }
    var name = safeName(team.name, 'hiddenTeam');
    teamBox.appendChild(el('h3', '', name));
    teamBox.appendChild(el('p', 'hint', t('ranking.members', { n: team.members.length, max: MAX })));
    teamBox.appendChild(table(t('ranking.membersCaption'), [t('ranking.nick'), t('gameTerms.xp')], team.members.map(function (m) {
      return { mine: m.is_me, nick: 0, astro: m.astro, cells: [safeName(m.nickname, 'hidden') + (m.is_me ? ' ' + t('ranking.you') : ''), m.xp === null ? '—' : num(m.xp)] };
    })));
    teamBox.appendChild(el('h3', 'xp-subtitle', t('ranking.tasksTitle')));
    teamBox.appendChild(teamTasks());
    teamBox.appendChild(el('p', 'hint', t('ranking.tasksNote')));
    teamBox.appendChild(el('p', '', t('ranking.code', { code: team.code })));
    var actions = el('div', 'groups-actions');
    actions.appendChild(button(t('ranking.copy'), 'btn-ghost', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(team.code).then(function () { say(t('ranking.copied')); }, function () { say(team.code); });
      } else {
        say(team.code);
      }
    }));
    actions.appendChild(button(t('ranking.leave'), 'btn-ghost', function () { quit('leave', name); }));
    if (team.is_owner) {
      actions.appendChild(button(t('ranking.delete'), 'btn-ghost', function () { quit('delete', name); }));
    }
    teamBox.appendChild(actions);
  }

  function quit(kind, name) {
    window.ROS.confirm(t('ranking.' + kind + 'Confirm', { name: name }), t('ranking.' + kind + 'Yes')).then(function (yes) {
      if (yes) {
        run(kind + '_team', {}, t(kind === 'leave' ? 'ranking.left' : 'ranking.deleted'));
      }
    });
  }

  function run(fn, args, done) {
    if (busy) {
      return;
    }
    busy = true;
    say(t('ranking.loading'));
    CLOUD.rpc(fn, args).then(function (answer) {
      if (typeof answer === 'string' && answer !== 'ok') {
        throw new Error(answer);   // join_team отвечает причиной отказа
      }
      busy = false;
      return load().then(function (failed) {
        if (!failed) {
          say(done || '');
        }
      });
    }).catch(function (error) {
      busy = false;
      say(errorText(error), true);
    });
  }

  createForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var check = FILTER.check(createForm.elements.name.value, blocked);
    if (!check.ok) {
      say(t('ranking.err.bad_name'), true);
      createForm.elements.name.focus();
      return;
    }
    run('create_team', { p_name: check.value });
  });

  joinForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var code = joinForm.elements.code.value.trim().toUpperCase();
    if (!code) {
      joinForm.elements.code.focus();
      return;
    }
    run('join_team', { p_code: code });
  });

  /* ---------- Рейтинги ---------- */

  function levelOf(xp) {
    return G.config().levels.filter(function (l) { return xp >= l.xp; }).length;
  }

  function drawPeople() {
    people.innerHTML = '';
    people.appendChild(table(t('ranking.peopleTitle'), [t('ranking.place'), t('ranking.nick'), t('ranking.level'), t('gameTerms.xp')],
      rows.people.map(function (r) {
        return { mine: r.is_me, nick: 1, astro: r.astro, cells: [num(r.place), safeName(r.nickname, 'hidden') + (r.is_me ? ' ' + t('ranking.you') : ''), levelOf(r.total_xp), num(r.xp)] };
      })));
    document.querySelectorAll('[data-period]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.period === period));
    });
  }

  function drawTeams() {
    teams.innerHTML = '';
    teams.appendChild(table(t('ranking.teamsCaption'), [t('ranking.place'), t('ranking.team'), t('ranking.people'), t('gameTerms.xp')],
      rows.teams.map(function (r) {
        return { mine: r.is_mine, cells: [num(r.place), safeName(r.name, 'hiddenTeam') + (r.is_mine ? ' ' + t('ranking.yours') : ''), r.members, num(r.xp)] };
      })));
  }

  function loadPeople() {
    var asked = period;
    return CLOUD.rpc('game_ranking', { p_today: G.today(), p_period: asked }).then(function (res) {
      if (asked === period) {
        rows.people = res.rows || [];
        show.checked = !!res.visible;
        drawPeople();
      }
    });
  }

  document.querySelectorAll('[data-period]').forEach(function (b) {
    b.addEventListener('click', function () {
      period = b.dataset.period;
      loadPeople().catch(function (error) { say(errorText(error), true); });
    });
  });

  show.addEventListener('change', function () {
    var on = show.checked;
    show.disabled = true;
    CLOUD.rpc('set_ranking_visibility', { p_on: on }).then(function () {
      return loadPeople().then(function () { say(t(on ? 'ranking.showOn' : 'ranking.showOff')); });
    }).catch(function (error) {
      show.checked = !on;
      say(errorText(error), true);
    }).then(function () { show.disabled = false; });
  });

  /* ---------- Страница ---------- */

  function notice(key, guest) {
    app.hidden = true;
    note.hidden = false;
    note.textContent = t('ranking.' + key);
    login.hidden = !guest;
    note.dataset.key = key;
  }

  function load() {
    if (!CLOUD.configured()) {
      notice('off');
      return Promise.resolve();
    }
    if (!CLOUD.hasSession()) {
      notice('guest', true);
      return Promise.resolve();
    }
    if (navigator.onLine === false) {
      notice('offline');
      return Promise.resolve();
    }
    if (app.hidden) {
      notice('loading');
    }
    // Сначала отправить накопленный XP: он может закрыть задание команды и изменить место.
    return G.sync().then(function () {
      return Promise.all([
        CLOUD.rpc('my_team', { p_today: G.today() }),
        CLOUD.rpc('team_ranking', { p_today: G.today() }),
        loadPeople()
      ]);
    }).then(function (res) {
      team = res[0] || null;
      rows.teams = res[1] || [];
      note.hidden = true;
      login.hidden = true;
      app.hidden = false;
      drawTeam();
      drawTeams();
      CLOUD.showUnranked();
    }, function (error) {
      console.warn('[ranking]', error && error.message ? error.message : error);
      if (error && error.code === 'PGRST202') {
        notice('off');   // не запущен supabase/update-gamification.sql
      } else if (app.hidden) {
        note.hidden = false;
        note.textContent = errorText(error);
      } else {
        say(errorText(error), true);
      }
      return true;
    });
  }

  fetch('data/blocked-words.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (json) {
    blocked = json && Array.isArray(json.words) ? json.words : [];
    return G.ready;
  }).then(function () {
    load();
    document.addEventListener('ros:authchange', load);
    window.addEventListener('online', load);
    window.addEventListener('offline', load);
    document.addEventListener('ros:langchange', function () {
      if (app.hidden) {
        note.textContent = t('ranking.' + (note.dataset.key || 'loading'));
        return;
      }
      drawTeam();
      drawPeople();
      drawTeams();
    });
  }, function () { notice('off'); });
})();
