/*
 * Rovers of Solar System — «Админка» (admin.html). Описание — docs/admin.md.
 *
 * Права проверяет сервер: каждая функция из supabase/update-admins.sql сама вызывает is_admin(). Этот файл только
 * показывает кнопки, поэтому открыть страницу или изменить код в браузере недостаточно, чтобы что-то сделать.
 * Пока is_admin() не ответила true, на странице только «Нет доступа», и никакие данные не запрашиваются.
 * Почты пользователей здесь нет: у человека видны никнейм и начало внутреннего номера (#1a2b), чтобы
 * отличить одинаковые никнеймы.
 */
(function () {
  'use strict';

  var CLOUD = window.ROS_CLOUD;
  var app = document.getElementById('adm-app');
  var note = document.getElementById('adm-note');
  var login = document.getElementById('adm-login');
  var status = document.getElementById('adm-status');
  var tabsBox = document.getElementById('adm-tabs');
  var panel = document.getElementById('adm-panel');
  if (!app) {
    return;
  }

  var TABS = ['reports', 'nicks', 'blocks', 'ratings', 'stats', 'coins', 'log'];
  var ERRORS = ['mission_not_found', 'user_not_found', 'score_not_found', 'target_is_admin', 'bad_amount'];
  var MAX_COINS = 10000;
  var VERSION = (document.currentScript.src.split('?')[1] || '');
  var tab = 'reports';
  var view = { reported: true, query: '', period: 'week' };
  var logRows = [];
  var busy = false;
  var asked = 0;   // номер последнего запроса: ответ на прежнюю вкладку не рисуется

  function t(key, map) {
    var text = (window.ROS && window.ROS.t('admin.' + key)) || '';
    return text.replace(/\{(\w+)\}/g, function (m, k) { return map && map[k] !== undefined && map[k] !== null ? map[k] : m; });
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

  function button(text, handler, primary) {
    var b = el('button', 'btn btn-small ' + (primary ? 'btn-primary' : 'btn-ghost'), text);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }

  function num(n) {
    return n === null || n === undefined ? '—' : Number(n).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'ru-RU');
  }

  // Названия месяцев — из словаря: не все браузеры знают казахские.
  function day(d) {
    var format = window.ROS_I18N[document.documentElement.lang].date;
    return format.pattern.replace('{d}', String(d.getDate())).replace('{month}', format.months[d.getMonth()]).replace('{y}', String(d.getFullYear()));
  }

  function when(iso) {
    var d = new Date(iso);
    return day(d) + ', ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function say(text, bad) {
    status.textContent = text || '';
    status.classList.toggle('is-error', !!bad);
  }

  function who(user) {
    return user.nickname + ' #' + String(user.user_id).slice(0, 4);
  }

  /* ---------- Доступ ---------- */

  function deny(guest) {
    asked += 1;
    app.hidden = true;
    panel.innerHTML = '';
    note.hidden = false;
    note.setAttribute('data-i18n', 'admin.denied');
    note.textContent = t('denied');
    login.hidden = !guest;
  }

  function failed(error) {
    var text = String(error && error.message || '');
    console.warn('[admin]', text || error);
    if (/not_admin|permission denied|JWT/.test(text)) {
      deny(!CLOUD.hasSession());
      return;
    }
    var key = ERRORS.filter(function (k) { return text.indexOf(k) !== -1; })[0];
    say(t('err.' + (key || 'net')), true);
  }

  // Расчёт монет и ссылки на миссии нужны только админу: эти скрипты загружаются после проверки.
  function script(name) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'js/' + name + (VERSION ? '?' + VERSION : '');
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Не загружен js/' + name)); };
      document.head.appendChild(s);
    });
  }

  function start() {
    if (!CLOUD || !CLOUD.configured() || !CLOUD.hasSession()) {
      deny(true);
      return;
    }
    CLOUD.rpc('is_admin').then(function (yes) {
      if (yes !== true) {
        deny(false);
        return null;
      }
      return script('progress.js').then(function () { return script('gamification.js'); })
        .then(function () { return window.ROS_GAME.ready; })
        .then(function () {
          note.hidden = true;
          login.hidden = true;
          app.hidden = false;
          open(tab);
        });
    }).catch(function (error) {
      console.warn('[admin]', error && error.message ? error.message : error);
      deny(false);
    });
  }

  /* ---------- Общие части ---------- */

  function drawTabs() {
    tabsBox.innerHTML = '';
    TABS.forEach(function (name) {
      var b = button(t('tab.' + name), function () {
        say('');
        open(name);
      });
      b.setAttribute('aria-pressed', String(name === tab));
      tabsBox.appendChild(b);
    });
  }

  function open(name, focus) {
    var mine = asked += 1;
    tab = name;
    var pressed = tabsBox.contains(document.activeElement);
    drawTabs();
    if (pressed) {
      tabsBox.querySelector('[aria-pressed="true"]').focus();
    }
    panel.innerHTML = '';
    var title = panel.appendChild(el('h2', '', t('tab.' + name)));
    title.tabIndex = -1;
    if (focus) {
      title.focus();   // список перерисован, кнопки, на которой стоял фокус, уже нет
    }
    var box = panel.appendChild(el('div', 'adm-body'));
    box.appendChild(el('p', 'hint', t('loading')));
    SECTIONS[name]().then(function (nodes) {
      if (mine === asked) {
        box.innerHTML = '';
        nodes.forEach(function (n) { box.appendChild(n); });
      }
    }, function (error) {
      if (mine === asked) {
        box.innerHTML = '';
        box.appendChild(button(t('retry'), function () { say(''); open(name, true); }));
        failed(error);
      }
    });
  }

  // Действие: вопрос, запрос на сервер, сообщение и обновлённый список.
  function act(question, yes, request, done) {
    if (busy) {
      return;
    }
    window.ROS.confirm(question, yes).then(function (sure) {
      if (!sure || busy) {
        return;
      }
      busy = true;
      say(t('loading'));
      request().then(function (answer) {
        busy = false;
        say(done(answer));
        open(tab, true);
      }, function (error) {
        busy = false;
        failed(error);
      });
    });
  }

  function rpcAct(question, yes, name, args, done) {
    act(question, yes, function () { return CLOUD.rpc(name, args); }, done);
  }

  function userButtons(user) {
    var out = [];
    var name = { name: user.nickname };
    out.push(button(t('nickReset'), function () {
      rpcAct(t('nickConfirm', name), t('nickReset'), 'admin_reset_nickname', { p_user: user.user_id },
        function (fresh) { return t('nickDone', { name: fresh }); });
    }));
    if (user.admin) {
      return out;   // другого админа из админки заблокировать нельзя
    }
    out.push(button(t(user.blocked ? 'unblock' : 'block'), function () {
      rpcAct(t(user.blocked ? 'unblockConfirm' : 'blockConfirm', name), t(user.blocked ? 'unblock' : 'block'),
        'admin_set_block', { p_user: user.user_id, p_on: !user.blocked },
        function () { return t(user.blocked ? 'unblockDone' : 'blockDone', name); });
    }));
    return out;
  }

  function item(title, meta, buttons) {
    var li = el('li', 'acc-mission');
    li.appendChild(el('p', 'acc-mission-name', title));
    meta.filter(Boolean).forEach(function (text) { li.appendChild(el('p', 'hint', text)); });
    var row = li.appendChild(el('div', 'acc-mission-actions'));
    buttons.forEach(function (b) {
      if (b.tagName === 'BUTTON') {
        b.setAttribute('aria-label', b.textContent + ': ' + title);
      }
      row.appendChild(b);
    });
    return li;
  }

  function list(items, emptyKey) {
    if (!items.length) {
      return el('p', 'hint', t(emptyKey));
    }
    var ul = el('ul', 'acc-missions');
    items.forEach(function (li) { ul.appendChild(li); });
    return ul;
  }

  function table(caption, heads, rows) {
    var wrap = el('div', 'groups-table-wrap');
    var tb = wrap.appendChild(el('table', 'groups-table adm-table'));
    tb.appendChild(el('caption', 'visually-hidden', caption));
    var tr = tb.appendChild(el('thead')).appendChild(el('tr'));
    heads.forEach(function (text) {
      tr.appendChild(el('th', '', text)).scope = 'col';
    });
    var body = tb.appendChild(el('tbody'));
    rows.forEach(function (cells) {
      var line = body.appendChild(el('tr'));
      cells.forEach(function (text) { line.appendChild(el('td', '', text)); });
    });
    return wrap;
  }

  // Переключатель из двух кнопок (все миссии или с жалобами, неделя или всё время).
  function choice(label, options, current, pick) {
    var box = el('div', 'col-tabs');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    options.forEach(function (option) {
      var b = button(option[1], function () {
        pick(option[0]);
        say('');
        open(tab, true);
      });
      b.setAttribute('aria-pressed', String(option[0] === current));
      box.appendChild(b);
    });
    return box;
  }

  function userItem(user) {
    return item(who(user), [
      user.admin ? t('isAdmin') : '', user.blocked ? t('isBlocked') : '', user.ok ? '' : t('badNick'),
      user.created_at ? t('since', { date: when(user.created_at) }) : ''
    ], userButtons(user));
  }

  /* ---------- Разделы ---------- */

  function missionItem(m) {
    var buttons = [];
    var name = { name: m.name };
    if (m.params) {
      var link = el('a', 'btn btn-ghost btn-small', t('missionOpen'));
      link.href = 'constructor.html?mission=' + window.ROS_PROGRESS.encodeMission(m.params);
      buttons.push(link);
    }
    if (m.hidden || m.reports) {
      var key = m.hidden ? 'missionReturn' : 'missionKeep';
      buttons.push(button(t(key), function () {
        rpcAct(t('missionReturnConfirm', name), t(key), 'admin_set_mission_hidden', { p_mission: m.id, p_hidden: false },
          function () { return t('missionReturned', name); });
      }));
    }
    if (!m.hidden) {
      buttons.push(button(t('missionHide'), function () {
        rpcAct(t('missionHideConfirm', name), t('missionHide'), 'admin_set_mission_hidden', { p_mission: m.id, p_hidden: true },
          function () { return t('missionHidden', name); });
      }));
    }
    var li = item(m.name, [
      t('body.' + m.body) + ' · ' + t('reports', { n: m.reports }) + ' · ' + t(m.hidden ? 'stateHidden' : m.blocked ? 'stateBlocked' : 'stateShown'),
      t('author', { name: who(m) })
    ], buttons);
    var author = li.appendChild(el('details', 'adm-author'));
    author.appendChild(el('summary', '', t('authorActions')));
    var row = author.appendChild(el('div', 'acc-mission-actions'));
    userButtons(m).forEach(function (b) {
      b.setAttribute('aria-label', b.textContent + ': ' + who(m));
      row.appendChild(b);
    });
    return li;
  }

  var SECTIONS = {
    reports: function () {
      return CLOUD.rpc('admin_missions', { p_reported: view.reported }).then(function (rows) {
        return [
          choice(t('missionsFilter'), [[true, t('onlyReported')], [false, t('allPublic')]], view.reported, function (v) { view.reported = v; }),
          list(rows.map(missionItem), view.reported ? 'reportsEmpty' : 'missionsEmpty')
        ];
      });
    },

    nicks: function () {
      return CLOUD.rpc('admin_find_users', { p_query: view.query }).then(function (rows) {
        var form = el('form', 'groups-form');
        var label = form.appendChild(el('label', '', t('nickLabel')));
        label.htmlFor = 'adm-nick';
        var row = form.appendChild(el('div', 'groups-row'));
        var input = row.appendChild(el('input'));
        input.id = 'adm-nick';
        input.type = 'search';
        input.maxLength = 40;
        input.autocomplete = 'off';
        input.value = view.query;
        var send = row.appendChild(el('button', 'btn btn-primary btn-small', t('find')));
        send.type = 'submit';
        form.addEventListener('submit', function (event) {
          event.preventDefault();
          view.query = input.value.trim();
          say('');
          open('nicks', true);
        });
        return [form, el('p', 'hint adm-gap', view.query ? t('found', { q: view.query, n: rows.length }) : t('badNicks')),
          list(rows.map(userItem), view.query ? 'foundEmpty' : 'badNicksEmpty')];
      });
    },

    blocks: function () {
      return CLOUD.rpc('admin_blocked').then(function (rows) {
        return [el('p', 'hint', t('blocksHint')), list(rows.map(userItem), 'blocksEmpty')];
      });
    },

    ratings: function () {
      return Promise.all([
        CLOUD.rpc('admin_scores', { p_period: view.period }),
        CLOUD.rpc('admin_xp_ranking', { p_period: view.period })
      ]).then(function (res) {
        return [
          choice(t('period'), [['week', t('week')], ['all', t('all')]], view.period, function (v) { view.period = v; }),
          el('h3', '', t('scoresTitle')),
          list(res[0].map(function (s) {
            return item(t('points', { n: num(s.score) }) + ' — ' + who(s), [when(s.created_at)], [button(t('scoreDelete'), function () {
              rpcAct(t('scoreConfirm', { name: s.nickname, n: num(s.score) }), t('scoreDelete'), 'admin_delete_score', { p_score: s.id },
                function () { return t('scoreDone'); });
            })]);
          }), 'ratingEmpty'),
          el('h3', '', t('xpTitle')),
          el('p', 'hint', t('xpHint')),
          list(res[1].map(function (u) {
            return item(num(u.xp) + ' ' + window.ROS.t('gameTerms.xp') + ' — ' + who(u), [], [button(t('xpDelete'), function () {
              rpcAct(t('xpConfirm', { name: u.nickname }), t('xpDelete'), 'admin_reset_xp_rank', { p_user: u.user_id },
                function () { return t('xpDone', { name: u.nickname }); });
            })]);
          }), 'ratingEmpty')
        ];
      });
    },

    stats: function () {
      return CLOUD.rpc('admin_stats').then(function (s) {
        var dl = el('dl', 'facts acc-stats');
        ['users', 'blocked', 'missions', 'public_missions', 'teams', 'quiz_avg', 'solved_avg', 'xp_avg', 'score_avg'].forEach(function (key) {
          var div = dl.appendChild(el('div'));
          div.appendChild(el('dt', '', t('stat.' + key)));
          div.appendChild(el('dd', '', num(s[key])));
        });
        return [el('p', 'hint', t('statsHint')), dl, el('h3', '', t('daysTitle')),
          table(t('daysTitle'), [t('dayCol'), t('joined'), t('active'), t('actions')], s.days.map(function (d) {
            var date = new Date(d.day + 'T12:00:00');   // без года: таблица помещается на телефоне
            return [date.getDate() + ' ' + window.ROS_I18N[document.documentElement.lang].date.months[date.getMonth()], num(d.joined), num(d.active), num(d.actions)];
          }))];
      });
    },

    coins: function () {
      return CLOUD.rpc('admin_my_grants').then(function (rows) {
        var G = window.ROS_GAME;
        var form = el('form', 'groups-form');
        form.noValidate = true;
        var label = form.appendChild(el('label', '', t('amount', { max: num(MAX_COINS) })));
        label.htmlFor = 'adm-amount';
        var row = form.appendChild(el('div', 'groups-row'));
        var input = row.appendChild(el('input'));
        input.id = 'adm-amount';
        input.type = 'number';
        input.inputMode = 'numeric';
        input.min = 1;
        input.max = MAX_COINS;
        input.step = 1;
        var send = row.appendChild(el('button', 'btn btn-primary btn-small', t('grant')));
        send.type = 'submit';
        form.addEventListener('submit', function (event) {
          event.preventDefault();
          var n = Number(input.value);
          var ok = input.value !== '' && Math.floor(n) === n && n >= 1 && n <= MAX_COINS;
          input.setAttribute('aria-invalid', String(!ok));
          if (!ok) {
            say(t('err.bad_amount'), true);
            input.focus();
            return;
          }
          act(t('grantConfirm', { n: num(n) }), t('grant'), function () {
            return G.server('admin_grant_coins', { amount: n }).then(function (res) {
              if (!res) {
                throw new Error('no_answer');
              }
            });
          }, function () { return t('grantDone', { n: num(n), balance: num(G.balance()) }); });
        });
        return [el('p', 'hint', t('coinsHint')), el('p', 'adm-balance', t('balance', { n: num(G.balance()) })), form,
          el('h3', '', t('historyTitle')),
          rows.length ? table(t('historyTitle'), [t('whenCol'), t('sumCol'), t('beforeCol'), t('afterCol')], rows.map(function (r) {
            return [when(r.created_at), '+' + num(r.details.amount), num(r.details.before), num(r.details.after)];
          })) : el('p', 'hint', t('historyEmpty'))];
      });
    },

    log: function () {
      return CLOUD.rpc('admin_log_list', { p_before: null }).then(function (rows) {
        logRows = rows;
        var box = el('div');
        drawLog(box, rows.length === 50);
        return [box];
      });
    }
  };

  function logText(r) {
    var d = r.details || {};
    return t('done.' + r.action, {
      name: d.name || d.nickname || t('deletedUser'), fresh: d.new, n: num(d.score !== undefined ? d.score : d.amount),
      before: num(d.before), after: num(d.after)
    }) || r.action;
  }

  function drawLog(box, more) {
    box.innerHTML = '';
    if (!logRows.length) {
      box.appendChild(el('p', 'hint', t('logEmpty')));
      return;
    }
    box.appendChild(table(t('tab.log'), [t('whenCol'), t('whoCol'), t('whatCol')], logRows.map(function (r) {
      return [when(r.created_at), r.admin || t('deletedUser'), logText(r)];
    })));
    if (more) {
      var b = box.appendChild(button(t('more'), function () {
        b.disabled = true;
        CLOUD.rpc('admin_log_list', { p_before: logRows[logRows.length - 1].id }).then(function (rows) {
          logRows = logRows.concat(rows);
          drawLog(box, rows.length === 50);
        }, function (error) {
          b.disabled = false;
          failed(error);
        });
      }));
    }
  }

  document.addEventListener('ros:langchange', function () {
    if (!app.hidden) {
      say('');
      open(tab);
    }
  });

  start();
})();
