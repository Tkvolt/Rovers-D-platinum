/*
 * Rovers of Solar System — вкладка «Профиль» (account.html).
 * Звание с полосой прогресса, значки, статистика и «Мои миссии» с глобусом.
 * Данные — window.ROS_PROGRESS (js/progress.js); правила — account.md.
 * Аккаунт (Supabase): вход, регистрация, сброс пароля, удаление, «Показывать всем» — js/cloud.js,
 * настройки — js/config.js, правила — account.md, раздел 7. Без настроек всё работает в localStorage.
 */
(function () {
  'use strict';

  var PR = window.ROS_PROGRESS;
  var rankBox = document.getElementById('acc-rank');
  var badgesList = document.getElementById('acc-badges');
  var statsList = document.getElementById('acc-stats');
  var missionsList = document.getElementById('acc-missions');
  var missionsEmpty = document.getElementById('acc-missions-empty');
  var globeWrap = document.getElementById('acc-globe-wrap');
  var globeHolder = document.getElementById('acc-globe');
  var globeCaption = document.getElementById('acc-globe-caption');
  var resetBtn = document.getElementById('acc-reset');
  var resetStatus = document.getElementById('acc-reset-status');
  if (!PR || !rankBox) {
    return;
  }

  var globes = {};      // тело → { holder, globe }
  var shown = null;     // id миссии, показанной на глобусе

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function fill(template, map) {
    return String(template).replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(map, name) ? map[name] : match;
    });
  }

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function num(value, digits) {
    var locale = lang() === 'kk' ? 'kk-KZ' : lang() === 'en' ? 'en-GB' : 'ru-RU';
    return Number(value).toLocaleString(locale, { maximumFractionDigits: digits === undefined ? 0 : digits });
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

  /* ---------- Звание ---------- */

  function renderRank(sum) {
    var r = PR.rank(sum);
    rankBox.innerHTML = '';
    rankBox.appendChild(element('p', 'acc-rank-name', t('accountPage.rank.' + r.current, r.current)));
    if (!r.next) {
      rankBox.appendChild(element('p', 'hint', t('accountPage.rankMax', 'Это высшее звание на сайте.')));
      return;
    }
    var label = element('p', 'acc-next', fill(t('accountPage.nextRank', 'До звания «{rank}»: {pct} %'), {
      rank: t('accountPage.rank.' + r.next, r.next), pct: num(r.progress * 100)
    }));
    label.id = 'acc-next-label';
    rankBox.appendChild(label);
    var bar = element('progress', 'acc-progress');
    bar.max = 100;
    bar.value = Math.round(r.progress * 100);
    bar.setAttribute('aria-labelledby', 'acc-next-label');
    rankBox.appendChild(bar);
    var ul = element('ul', 'acc-reqs');
    r.requirements.forEach(function (req) {
      var li = element('li', req.done ? 'is-done' : '');
      li.appendChild(element('span', 'acc-req-mark', req.done ? '✓' : '○'));
      li.firstChild.setAttribute('aria-hidden', 'true');
      li.appendChild(element('span', '', fill(t('accountPage.req.' + req.id, ''), { need: req.need, have: req.have }) +
        ' — ' + (req.done ? t('accountPage.done', 'выполнено') : t('accountPage.notYet', 'ещё нет'))));
      ul.appendChild(li);
    });
    rankBox.appendChild(ul);
  }

  /* ---------- Значки ---------- */

  var BADGE_ICONS = {
    first_landing: '<path d="M8 2v7M5 6l3 3 3-3M3 13h10"/>',
    detective: '<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4"/>',
    chief_investigator: '<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4M5 7l1.5 1.5L9 5.5"/>',
    rover_expert: '<rect x="3" y="5" width="10" height="5" rx="1"/><circle cx="5" cy="12" r="1.5"/><circle cx="11" cy="12" r="1.5"/><path d="M8 5V2"/>',
    two_worlds: '<circle cx="5.5" cy="8" r="3.5"/><circle cx="11.5" cy="8" r="2.5"/>',
    historian: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>'
  };

  function renderBadges(sum) {
    badgesList.innerHTML = '';
    PR.badges(sum).forEach(function (b) {
      var li = element('li', 'acc-badge ' + (b.earned ? 'is-earned' : 'is-locked'));
      var icon = element('span', 'acc-badge-icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<svg viewBox="0 0 16 16" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + (BADGE_ICONS[b.id] || '') + '</svg>';
      li.appendChild(icon);
      var body = element('span', 'acc-badge-body');
      body.appendChild(element('span', 'acc-badge-title', t('accountPage.badge.' + b.id + '.title', b.id)));
      body.appendChild(element('span', 'acc-badge-status', b.earned ? t('accountPage.earned', 'Получен') : t('accountPage.locked', 'Ещё не получен')));
      body.appendChild(element('span', 'acc-badge-how', t('accountPage.badge.' + b.id + '.how', '')));
      li.appendChild(body);
      badgesList.appendChild(li);
    });
  }

  /* ---------- Статистика ---------- */

  function renderStats(sum) {
    statsList.innerHTML = '';
    function ofTen(value) {
      return value === null ? t('accountPage.stat.noFullAttempt', 'ещё нет полной попытки') : fill(t('accountPage.stat.ofTen', '{n} из 10'), { n: value });
    }
    [
      ['quizAttempts', num(sum.quizAttempts)],
      ['quizBest', ofTen(sum.quizBest)],
      ['bestMixed', ofTen(sum.quizBestByMode.mixed)],
      ['bestVehicle', ofTen(sum.quizBestByMode.vehicle)],
      ['bestFailure', ofTen(sum.quizBestByMode.failure)],
      ['solved', fill(t('accountPage.stat.ofTotal', '{n} из {total}'), { n: sum.solved, total: sum.totalFailures })],
      ['missions', num(sum.missions)],
      ['landings', num(sum.landings)],
      ['historian', sum.historian ? t('accountPage.stat.yes', 'да') : t('accountPage.stat.no', 'нет')]
    ].forEach(function (row) {
      var div = element('div');
      div.appendChild(element('dt', '', t('accountPage.stat.' + row[0], row[0])));
      div.appendChild(element('dd', '', row[1]));
      statsList.appendChild(div);
    });
  }

  /* ---------- Мои миссии ---------- */

  function bodyGlobe(body) {
    if (!globes[body] && window.ROS_BodyGlobe) {
      var holder = element('div', 'acc-globe-inner');
      globes[body] = {
        holder: holder,
        globe: window.ROS_BodyGlobe.create(holder, {
          body: body,
          label: t('accountPage.globeLabel', ''),
          fallbackText: t('accountPage.noWebgl', '3D-глобус недоступен на этом устройстве.')
        })
      };
    }
    return globes[body];
  }

  function showOnGlobe(mission) {
    var entry = bodyGlobe(mission.body);
    if (!entry) {
      return;
    }
    shown = mission.id;
    globeWrap.hidden = false;
    globeHolder.innerHTML = '';
    globeHolder.appendChild(entry.holder);
    var all = PR.read().missions.filter(function (m) { return m.body === mission.body; });
    entry.globe.setMarkers(all.map(function (m) {
      return {
        id: m.id, lat: m.lat, lon: m.lon, kind: 'mine', label: m.name,
        onClick: function () { entry.globe.showLabel(m.id, m.name, 2000); }
      };
    }));
    entry.globe.rotateTo(mission.lat, mission.lon);
    entry.globe.showLabel(mission.id, mission.name, 2500);
    globeCaption.textContent = fill(t('accountPage.globeCaption', '{body}: твои миссии отмечены звёздочками, глобус повёрнут к миссии «{name}».'), {
      body: t('accountPage.body.' + mission.body, mission.body), name: mission.name
    });
  }

  function renderMissions(data) {
    var list = data.missions.slice().reverse();
    missionsList.innerHTML = '';
    missionsEmpty.hidden = list.length > 0;
    if (!list.length) {
      globeWrap.hidden = true;
      shown = null;
      return;
    }
    list.forEach(function (m) {
      var li = element('li', 'acc-mission');
      li.appendChild(element('p', 'acc-mission-name', m.name));
      var outcome = m.result && m.result.landed
        ? fill(t('accountPage.missionLanded', 'посадка удалась · {days} земных суток · очки: {points}'), { days: num(m.result.days), points: num(m.result.points) })
        : t('accountPage.missionCrashed', 'посадка не удалась');
      li.appendChild(element('p', 'hint', t('accountPage.body.' + m.body, m.body) + ' · ' + outcome));
      var row = element('div', 'acc-mission-actions');
      var show = element('button', 'btn btn-ghost btn-small', t('accountPage.showOnGlobe', 'Показать на глобусе'));
      show.type = 'button';
      show.addEventListener('click', function () { showOnGlobe(m); });
      row.appendChild(show);
      if (m.params) {
        var open = element('a', 'btn btn-ghost btn-small', t('accountPage.openInConstructor', 'Открыть в конструкторе'));
        open.href = 'constructor.html?mission=' + PR.encodeMission(m.params);
        row.appendChild(open);
      }
      if (signedIn) {
        row.appendChild(publicToggle(m));
      }
      li.appendChild(row);
      missionsList.appendChild(li);
    });
    var current = list.filter(function (m) { return m.id === shown; })[0];
    if (current) {
      showOnGlobe(current);
    } else {
      globeWrap.hidden = true;
    }
  }

  /* ---------- Всё вместе ---------- */

  function render() {
    var data = PR.read();
    var sum = PR.summary(data);
    renderRank(sum);
    renderBadges(sum);
    renderStats(sum);
    renderMissions(data);
  }

  function resetCloudAndLocal() {
    resetBtn.disabled = true;
    CLOUD.resetCloud().then(function () {
      PR.reset();
      shown = null;
      render();
      resetStatus.textContent = t('accountPage.resetDoneCloud', 'Прогресс удалён из браузера и из аккаунта. Можно начинать заново.');
    }, function (error) {
      showError(error);
    }).then(function () { resetBtn.disabled = false; });
  }

  resetBtn.addEventListener('click', function () {
    if (signedIn) {
      window.ROS.confirm(t('accountPage.resetConfirmCloud', 'Удалить прогресс и миссии из этого браузера и из аккаунта? Отменить это нельзя.')).then(function (yes) {
        if (yes) {
          resetCloudAndLocal();
        }
      });
      return;
    }
    window.ROS.confirm(t('accountPage.resetConfirm', 'Удалить прогресс и сохранённые миссии из этого браузера? Отменить это нельзя.')).then(function (yes) {
      if (!yes) {
        return;
      }
      PR.reset();
      shown = null;
      render();
      resetStatus.textContent = t('accountPage.resetDone', 'Прогресс удалён. Можно начинать заново.');
    });
  });

  /* ---------- Аккаунт (Supabase, js/cloud.js) ---------- */

  var CLOUD = window.ROS_CLOUD;
  var signedIn = false;
  var userEmail = '';
  var nickname = '';
  var blocked = [];
  var lastSync = null;   // 'ok' | 'first' | 'error'
  var view = 'login';
  var authBox = document.getElementById('acc-auth');
  var authOff = document.getElementById('auth-off');
  var authLoading = document.getElementById('auth-loading');
  var authGuest = document.getElementById('auth-guest');
  var authUser = document.getElementById('auth-user');
  var forms = {
    login: document.getElementById('auth-login'),
    signup: document.getElementById('auth-signup'),
    forgot: document.getElementById('auth-forgot'),
    recovery: document.getElementById('auth-recovery')
  };
  var authError = document.getElementById('auth-error');
  var authStatus = document.getElementById('auth-status');
  var hello = document.getElementById('auth-hello');
  var syncLine = document.getElementById('auth-sync');

  // Коды ошибок Supabase Auth → ключи текстов accountPage.auth.err.*
  var ERRORS = {
    invalid_credentials: 'invalidLogin',
    email_not_confirmed: 'notConfirmed',
    user_already_exists: 'exists',
    email_exists: 'exists',
    weak_password: 'weakPassword',
    same_password: 'samePassword',
    email_address_invalid: 'badEmail',
    validation_failed: 'badEmail',
    over_email_send_rate_limit: 'emailRate',
    over_request_rate_limit: 'rate',
    signup_disabled: 'signupDisabled',
    otp_expired: 'linkExpired',
    not_configured: 'off',
    email_no_domain: 'noDomain',
    email_no_mail: 'noMail'
  };

  function errorKey(error) {
    if (!error) {
      return 'unknown';
    }
    var code = error.code || error.message;
    if (ERRORS[code]) {
      return ERRORS[code];
    }
    var message = String(error.message || '');
    if (/database error saving new user/i.test(message)) {
      return 'nicknameRejected';
    }
    if (/mission_not_reportable/.test(message)) {
      return 'notReportable';
    }
    if (error.name === 'AuthRetryableFetchError' || error.name === 'TypeError' || /fetch|network|load/i.test(message) || error.status === 0) {
      return 'network';
    }
    return 'unknown';
  }

  // Последнее сообщение запоминается, чтобы перевести его при смене языка.
  var lastMessage = null;

  function showMessage() {
    authError.textContent = '';
    authStatus.textContent = '';
    if (!lastMessage) {
      return;
    }
    var text = lastMessage.map ? fill(t(lastMessage.key, ''), lastMessage.map) : t(lastMessage.key, lastMessage.fallback || '');
    (lastMessage.error ? authError : authStatus).textContent = text;
  }

  function showError(error) {
    if (error) {
      console.warn('[account]', error.code || '', error.message || error);
    }
    lastMessage = { error: true, key: 'accountPage.auth.err.' + errorKey(error), fallback: 'Что-то пошло не так. Попробуй ещё раз.' };
    showMessage();
  }

  function showErrorKey(key) {
    lastMessage = { error: true, key: key };
    showMessage();
  }

  function say(key, map) {
    lastMessage = { error: false, key: key, map: map };
    showMessage();
  }

  function busy(form, on) {
    Array.prototype.forEach.call(form.querySelectorAll('button, input'), function (node) { node.disabled = on; });
  }

  function accountUrl() {
    return window.location.origin + window.location.pathname;
  }

  function setView(name) {
    view = name;
    ['login', 'signup', 'forgot'].forEach(function (key) {
      forms[key].hidden = key !== name;
    });
    Array.prototype.forEach.call(authGuest.querySelectorAll('.auth-switch [data-auth-view]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-auth-view') === name));
    });
  }

  function show(state) {
    authOff.hidden = state !== 'off';
    authLoading.hidden = state !== 'loading';
    authGuest.hidden = state !== 'guest';
    authUser.hidden = state !== 'user';
    forms.recovery.hidden = state !== 'recovery';
  }

  function renderUser() {
    hello.textContent = fill(t('accountPage.auth.hello', 'Ты вошёл как {nickname} ({email}).'), { nickname: nickname || '—', email: userEmail });
    syncLine.textContent = lastSync === 'error'
      ? t('accountPage.auth.syncError', 'Не удалось связаться с облаком. Прогресс сохранён в этом браузере и отправится при следующем входе.')
      : lastSync === 'switched'
        ? t('accountPage.auth.syncSwitched', 'В этом браузере был прогресс другого аккаунта: он остался в том аккаунте, а здесь показаны данные этого аккаунта.')
      : lastSync === 'first'
        ? t('accountPage.auth.syncFirst', 'Прогресс и миссии из этого браузера перенесены в аккаунт.')
        : lastSync === 'ok'
          ? t('accountPage.auth.syncOk', 'Прогресс сохранён в облаке.')
          : t('accountPage.auth.syncing', 'Сверяем прогресс с облаком…');
  }

  function loadNickname(user) {
    return CLOUD.client().then(function (sb) {
      return sb.from('profiles').select('nickname').eq('id', user.id).maybeSingle();
    }).then(function (res) {
      nickname = res && res.data ? res.data.nickname : (user.user_metadata && user.user_metadata.nickname) || '';
    }, function () {
      nickname = (user.user_metadata && user.user_metadata.nickname) || '';
    });
  }

  function enterUser(user, isRecovery) {
    signedIn = true;
    userEmail = user.email || '';
    lastSync = null;
    if (isRecovery) {
      show('recovery');
    } else {
      show('user');
      renderUser();
    }
    render();
    loadNickname(user).then(function () {
      if (!isRecovery) {
        renderUser();
      }
    });
    CLOUD.sync().then(function (result) {
      lastSync = result && result.switched ? 'switched' : result && result.first ? 'first' : 'ok';
    }, function (error) {
      console.warn('[account] sync', error && error.message);
      lastSync = 'error';
    }).then(function () {
      if (signedIn && forms.recovery.hidden) {
        renderUser();
      }
      render();
    });
  }

  function leaveUser() {
    signedIn = false;
    userEmail = '';
    nickname = '';
    show('guest');
    render();
  }

  // Ошибка из ссылки письма (например, ссылка устарела) приходит в адресе после #.
  function hashError() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!/error/.test(hash)) {
      return null;
    }
    var params = new URLSearchParams(hash);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    return { code: params.get('error_code') || params.get('error'), message: params.get('error_description') || '' };
  }

  function startAuth() {
    if (!CLOUD || !CLOUD.configured()) {
      show('off');
      return;
    }
    var linkError = hashError();
    var fromLink = /access_token=/.test(window.location.hash);
    var isRecovery = /type=recovery/.test(window.location.hash);
    if (linkError) {
      show('guest');
      setView('login');
      showError(linkError);
    }
    if (!fromLink && !CLOUD.hasSession()) {
      if (!linkError) {
        show('guest');
        setView('login');
      }
      return;
    }
    show('loading');
    attachClient().then(function (sb) {
      // Без связи supabase-js долго повторяет обновление входа: через 20 секунд
      // показываем ошибку сети вместо бесконечного «Проверяем вход…».
      return Promise.race([sb.auth.getSession(), new Promise(function (resolve, reject) {
        window.setTimeout(function () { reject({ name: 'AuthRetryableFetchError', message: 'timeout' }); }, 20000);
      })]);
    }).then(function (res) {
      var session = res.data && res.data.session;
      if (session) {
        enterUser(session.user, isRecovery);
        if (fromLink && !isRecovery) {
          say('accountPage.auth.confirmed');
        }
      } else {
        leaveUser();
        setView('login');
      }
    }, function (error) {
      leaveUser();
      setView('login');
      showError(error);
    });
  }

  var listening = false;
  function attachClient() {
    return CLOUD.client().then(function (sb) {
      if (!listening) {
        listening = true;
        sb.auth.onAuthStateChange(function (event, session) {
          if (event === 'PASSWORD_RECOVERY' && session) {
            show('recovery');
          } else if (event === 'SIGNED_OUT') {
            leaveUser();
          }
        });
      }
      return sb;
    });
  }

  function value(form, name) {
    var input = form.elements[name];
    return input ? String(input.value || '').trim() : '';
  }

  function markInvalid(input, bad) {
    if (bad) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    } else {
      input.removeAttribute('aria-invalid');
    }
  }

  function validEmail(form) {
    var input = form.elements.email;
    var ok = input.checkValidity() && value(form, 'email') !== '';
    markInvalid(input, !ok);
    if (!ok) {
      showError({ code: 'email_address_invalid' });
    }
    return ok;
  }

  // Есть ли у домена почты почтовый сервер (MX-запись DNS). Запрос идёт в Cloudflare DNS
  // over HTTPS; отправляется только домен — часть адреса после «@», без имени ящика.
  // Ответ: 'ok', 'missing' (домена нет), 'noMail' (домен не принимает почту) или 'unknown'
  // (проверить не удалось — тогда регистрацию не блокируем). Существование самого ящика
  // браузер проверить не может: его подтверждает письмо Supabase (включён Confirm email).
  var DOMAIN_RE = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

  function checkMailDomain(email) {
    var domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
    if (!DOMAIN_RE.test(domain)) {
      return Promise.resolve('missing');
    }
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) {
        controller.abort();
      }
    }, 6000);
    return fetch('https://cloudflare-dns.com/dns-query?type=MX&name=' + encodeURIComponent(domain), {
      headers: { accept: 'application/dns-json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (dns) {
      if (!dns) {
        return 'unknown';
      }
      if (dns.Status === 3) {
        return 'missing';
      }
      if (dns.Status !== 0) {
        return 'unknown';
      }
      var mx = (dns.Answer || []).filter(function (record) { return record.type === 15; });
      // Пустой ответ или «нулевая» MX-запись «0 .» (RFC 7505): домен почту не принимает.
      if (!mx.length || mx.length === 1 && /^0\s+\.?$/.test(String(mx[0].data).trim())) {
        return 'noMail';
      }
      return 'ok';
    }).catch(function () {
      return 'unknown';
    }).then(function (result) {
      clearTimeout(timer);
      return result;
    });
  }

  function validPassword(form) {
    var input = form.elements.password;
    var ok = input.value.length >= 8 || form === forms.login && input.value.length > 0;
    markInvalid(input, !ok);
    if (!ok) {
      showError({ code: form === forms.login ? 'invalid_credentials' : 'weak_password' });
    }
    return ok;
  }

  Array.prototype.forEach.call(authBox.querySelectorAll('[data-auth-view]'), function (btn) {
    btn.addEventListener('click', function () {
      lastMessage = null;
      showMessage();
      setView(btn.getAttribute('data-auth-view'));
      var first = forms[view].querySelector('input');
      if (first) {
        first.focus();
      }
    });
  });

  forms.login.addEventListener('submit', function (event) {
    event.preventDefault();
    var form = forms.login;
    if (!validEmail(form) || !validPassword(form)) {
      return;
    }
    busy(form, true);
    say('accountPage.auth.working');
    attachClient().then(function (sb) {
      return sb.auth.signInWithPassword({ email: value(form, 'email'), password: form.elements.password.value });
    }).then(function (res) {
      if (res.error) {
        throw res.error;
      }
      form.reset();
      say('accountPage.auth.loggedIn');
      enterUser(res.data.user, false);
    }).catch(showError).then(function () { busy(form, false); });
  });

  forms.signup.addEventListener('submit', function (event) {
    event.preventDefault();
    var form = forms.signup;
    var nickInput = form.elements.nickname;
    var check = window.ROS_NAME_FILTER ? window.ROS_NAME_FILTER.check(nickInput.value, blocked) : { ok: true, value: nickInput.value.trim() };
    markInvalid(nickInput, !check.ok);
    if (!check.ok) {
      showErrorKey('accountPage.auth.err.nick_' + check.reason);
      return;
    }
    if (!validEmail(form) || !validPassword(form)) {
      return;
    }
    busy(form, true);
    say('accountPage.auth.checkingEmail');
    var email = value(form, 'email');
    var emailInput = form.elements.email;
    checkMailDomain(email).then(function (result) {
      if (result === 'missing' || result === 'noMail') {
        markInvalid(emailInput, true);
        throw { code: result === 'missing' ? 'email_no_domain' : 'email_no_mail' };
      }
      markInvalid(emailInput, false);
      say('accountPage.auth.working');
      return attachClient();
    }).then(function (sb) {
      return sb.auth.signUp({
        email: email,
        password: form.elements.password.value,
        options: { data: { nickname: check.value }, emailRedirectTo: accountUrl() }
      });
    }).then(function (res) {
      if (res.error) {
        throw res.error;
      }
      form.reset();
      if (res.data && res.data.session) {
        enterUser(res.data.user, false);
        say('accountPage.auth.loggedIn');
      } else {
        setView('login');
        say('accountPage.auth.checkEmail', { email: email });
      }
    }).catch(showError).then(function () { busy(form, false); });
  });

  forms.forgot.addEventListener('submit', function (event) {
    event.preventDefault();
    var form = forms.forgot;
    if (!validEmail(form)) {
      return;
    }
    busy(form, true);
    var email = value(form, 'email');
    attachClient().then(function (sb) {
      return sb.auth.resetPasswordForEmail(email, { redirectTo: accountUrl() });
    }).then(function (res) {
      if (res.error) {
        throw res.error;
      }
      form.reset();
      say('accountPage.auth.resetSent', { email: email });
    }).catch(showError).then(function () { busy(form, false); });
  });

  forms.recovery.addEventListener('submit', function (event) {
    event.preventDefault();
    var form = forms.recovery;
    if (!validPassword(form)) {
      return;
    }
    busy(form, true);
    attachClient().then(function (sb) {
      return sb.auth.updateUser({ password: form.elements.password.value });
    }).then(function (res) {
      if (res.error) {
        throw res.error;
      }
      form.reset();
      show('user');
      renderUser();
      say('accountPage.auth.passwordChanged');
    }).catch(showError).then(function () { busy(form, false); });
  });

  document.getElementById('auth-logout').addEventListener('click', function () {
    var btn = this;
    btn.disabled = true;
    attachClient().then(function (sb) {
      // Без связи с сервером выход всё равно стирает вход в этом браузере.
      return sb.auth.signOut().then(function (res) {
        return res && res.error ? sb.auth.signOut({ scope: 'local' }) : res;
      }, function () {
        return sb.auth.signOut({ scope: 'local' });
      });
    }).then(function () {
      leaveUser();
      setView('login');
      say('accountPage.auth.loggedOut');
    }).catch(showError).then(function () { btn.disabled = false; });
  });

  document.getElementById('auth-delete').addEventListener('click', function () {
    var btn = this;
    window.ROS.confirm(t('accountPage.auth.deleteConfirm', 'Удалить аккаунт и все данные в облаке? Отменить это нельзя.')).then(function (yes) {
      if (yes) {
        deleteAccount(btn);
      }
    });
  });

  function deleteAccount(btn) {
    btn.disabled = true;
    attachClient().then(function (sb) {
      return sb.rpc('delete_my_account').then(function (res) {
        if (res.error) {
          throw res.error;
        }
        return sb.auth.signOut({ scope: 'local' });
      });
    }).then(function () {
      CLOUD.forgetOwner();
      leaveUser();
      setView('login');
      say('accountPage.auth.deleted');
    }).catch(showError).then(function () { btn.disabled = false; });
  }

  // «Показывать всем» — флажок у миссии; по умолчанию выключен.
  function publicToggle(m) {
    var label = element('label', 'acc-public');
    var box = element('input');
    box.type = 'checkbox';
    box.checked = m.public === true;
    box.addEventListener('change', function () {
      var on = box.checked;
      box.disabled = true;
      CLOUD.setMissionPublic(m.id, on).then(function () {
        say(on ? 'accountPage.auth.madePublic' : 'accountPage.auth.madePrivate', { name: m.name });
      }, function (error) {
        box.checked = !on;
        showError(error);
      }).then(function () { box.disabled = false; });
    });
    label.appendChild(box);
    label.appendChild(element('span', '', t('accountPage.auth.public', 'Показывать всем')));
    return label;
  }

  document.addEventListener('ros:cloud-synced', function () {
    if (signedIn) {
      render();
    }
  });
  document.addEventListener('ros:langchange', function () {
    if (signedIn) {
      renderUser();
    }
    showMessage();
  });

  fetch('data/blocked-words.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
    blocked = data && Array.isArray(data.words) ? data.words : [];
  }).catch(function () { blocked = []; });

  startAuth();

  document.addEventListener('ros:langchange', render);
  // Прогресс мог измениться в другой вкладке браузера.
  window.addEventListener('storage', render);
  render();
})();
