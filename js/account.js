/*
 * Rovers of Solar System — вкладка «Профиль» (account.html).
 * Звание с полосой прогресса, значки, статистика и «Мои миссии» с глобусом.
 * Данные — window.ROS_PROGRESS (js/progress.js); правила — docs/account.md.
 * Аккаунт (Supabase): вход, регистрация, сброс пароля, удаление, «Показывать всем» — js/cloud.js,
 * настройки — js/config.js, правила — docs/account.md, раздел 7.
 * Профиль (звание, значки, статистика, группы, миссии, сброс) виден только после входа
 * (карточки с data-member). Без входа на странице только вход и регистрация;
 * account.html#login и #signup открывают нужную форму. О входе и выходе account.js
 * сообщает шапке событием ros:authchange (js/main.js).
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
      rankBox.appendChild(element('p', 'hint', t('accountPage.rankMax', 'Это высшее звание в приложении.')));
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
    historian: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    perfect_quiz: '<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/>',
    long_mission: '<rect x="2.5" y="3" width="11" height="11" rx="1.5"/><path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3M5.5 9.5h2"/>',
    cinephile: '<rect x="1.5" y="3.5" width="13" height="9" rx="1.5"/><path d="M6.5 6v4l3.5-2z"/>',
    soft_landing: '<path d="M8 1.5v6M5 5l3 3 3-3"/><path d="M4 10.5l-2 4M12 10.5l2 4M4 10.5h8"/>',
    daily_streak: '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3M5.5 10l1.8 1.8L11 8.5"/>'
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

  /* ---------- Поделиться прогрессом (js/share-card.js) ---------- */

  var shareBox = document.getElementById('acc-share');
  if (shareBox && window.ROS_SHARE) {
    shareBox.appendChild(window.ROS_SHARE.button(function () {
      var sum = PR.summary();
      var r = PR.rank(sum);
      var earned = PR.badges(sum).filter(function (b) { return b.earned; }).length;
      return {
        eyebrow: t('share.profileEyebrow', 'Моё звание'),
        big: earned + '/' + PR.BADGES.length,
        title: fill(t('share.rankLine', 'Звание: {rank}. Значков: {n} из {total}'), { rank: t('accountPage.rank.' + r.current, r.current), n: earned, total: PR.BADGES.length }),
        lines: [
          fill(t('share.solved', 'Раскрыто аварий: {n} из {total}'), { n: sum.solved, total: sum.totalFailures }),
          fill(t('share.quizBest', 'Лучший результат викторины: {n} из 10'), { n: sum.quizBest === null ? '—' : sum.quizBest }),
          fill(t('share.landings', 'Удачных посадок в конструкторе: {n}'), { n: sum.landings })
        ]
      };
    }));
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

  // Сброс доступен только с аккаунтом (карточка видна после входа).
  resetBtn.addEventListener('click', function () {
    if (!signedIn) {
      return;
    }
    window.ROS.confirm(t('accountPage.resetConfirmCloud', 'Удалить прогресс и миссии из аккаунта? Отменить это нельзя.')).then(function (yes) {
      if (yes) {
        resetCloudAndLocal();
      }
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

  var authTitle = document.getElementById('account-title');
  var memberCards = document.querySelectorAll('[data-member]');

  function show(state) {
    var member = state === 'user';
    Array.prototype.forEach.call(memberCards, function (card) { card.hidden = !member; });
    var titleKey = member ? 'accountPage.accountTitleUser' : 'accountPage.accountTitle';
    authTitle.setAttribute('data-i18n', titleKey);
    authTitle.textContent = t(titleKey, member ? 'Аккаунт' : 'Вход и регистрация');
    document.getElementById('acc-app').classList.toggle('is-member', member);
    // Подзаголовок: гостю — что откроется после входа, вошедшему — что здесь есть.
    var lead = document.getElementById('acc-lead');
    if (lead) {
      var leadKey = member ? 'accountPage.leadUser' : 'accountPage.lead';
      lead.setAttribute('data-i18n', leadKey);
      lead.textContent = t(leadKey, lead.textContent);
    }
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

  function announce() {
    document.dispatchEvent(new CustomEvent('ros:authchange', { detail: { signedIn: signedIn } }));
  }

  function enterUser(user, isRecovery) {
    signedIn = true;
    announce();
    userEmail = user.email || '';
    lastSync = null;
    if (isRecovery) {
      show('recovery');
    } else {
      show('user');
      renderUser();
    }
    render();
    renderGroups();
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
    announce();
    userEmail = '';
    nickname = '';
    show('guest');
    render();
    renderGroups();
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
        setView(window.location.hash === '#signup' ? 'signup' : 'login');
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

  /* ---------- Рейтинг с друзьями: группы по коду (supabase/schema.sql) ---------- */

  var groupsGuest = document.getElementById('groups-guest');
  var groupsApp = document.getElementById('groups-app');
  var groupsList = document.getElementById('groups-list');
  var groupsStatus = document.getElementById('groups-status');
  var groupsCreate = document.getElementById('groups-create');
  var groupsJoin = document.getElementById('groups-join');
  var GROUP_ERRORS = { group_not_found: 'notFound', too_many_groups: 'tooMany', group_full: 'full' };

  function groupError(error) {
    var text = String((error && (error.message || error.code)) || '') + ' ' + String((error && error.code) || '');
    var key = Object.keys(GROUP_ERRORS).filter(function (k) { return text.indexOf(k) !== -1; })[0];
    if (key) {
      return t('accountPage.groups.err.' + GROUP_ERRORS[key], '');
    }
    // Функции ещё не созданы в базе: команда не запустила новую версию supabase/schema.sql.
    if (/PGRST202|could not find the function|schema cache/i.test(text)) {
      return t('accountPage.groups.err.notInstalled', 'Рейтинг ещё не включён в базе приложения.');
    }
    return t('accountPage.auth.err.' + errorKey(error), t('accountPage.auth.err.unknown', ''));
  }

  function groupsSay(text, isError) {
    groupsStatus.textContent = text || '';
    groupsStatus.classList.toggle('is-error', !!isError);
  }

  function leaderboardTable(group, rows) {
    var table = element('table', 'groups-table');
    var caption = element('caption', 'visually-hidden', fill(t('accountPage.groups.tableCaption', 'Рейтинг группы «{name}»'), { name: group.name }));
    table.appendChild(caption);
    var head = element('thead');
    var hr = element('tr');
    ['place', 'nickname', 'quiz', 'solved'].forEach(function (k) {
      var th = element('th', '', t('accountPage.groups.col.' + k, k));
      th.scope = 'col';
      hr.appendChild(th);
    });
    head.appendChild(hr);
    table.appendChild(head);
    var body = element('tbody');
    rows.forEach(function (row, i) {
      var tr = element('tr', row.is_me ? 'is-me' : '');
      var place = element('th', '', String(i + 1));
      place.scope = 'row';
      tr.appendChild(place);
      var nick = element('td', '', row.nickname + (row.is_me ? ' ' + t('accountPage.groups.you', '(ты)') : ''));
      tr.appendChild(nick);
      tr.appendChild(element('td', '', row.best_quiz_score === null || row.best_quiz_score === undefined ? '—' : row.best_quiz_score + '/10'));
      tr.appendChild(element('td', '', row.solved + '/24'));
      body.appendChild(tr);
    });
    table.appendChild(body);
    return table;
  }

  function groupCard(group) {
    var card = element('article', 'groups-item');
    var title = element('h3', '', group.name);
    card.appendChild(title);
    var meta = element('p', 'groups-meta', fill(t('accountPage.groups.meta', 'Код: {code} · участников: {n}'), { code: group.code, n: group.members }));
    card.appendChild(meta);
    var actions = element('div', 'groups-actions');
    var copy = element('button', 'btn btn-ghost btn-small', t('accountPage.groups.copy', 'Скопировать код'));
    copy.type = 'button';
    copy.addEventListener('click', function () {
      var done = function () { groupsSay(fill(t('accountPage.groups.copied', 'Код {code} скопирован.'), { code: group.code })); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(group.code).then(done, function () { groupsSay(group.code); });
      } else {
        groupsSay(group.code);
      }
    });
    actions.appendChild(copy);
    var leave = element('button', 'btn btn-ghost btn-small', t('accountPage.groups.leave', 'Выйти из группы'));
    leave.type = 'button';
    leave.addEventListener('click', function () {
      window.ROS.confirm(fill(t('accountPage.groups.leaveConfirm', 'Выйти из группы «{name}»?'), { name: group.name })).then(function (yes) {
        if (!yes) {
          return;
        }
        CLOUD.groups.leave(group.id).then(function () {
          groupsSay(fill(t('accountPage.groups.left', 'Ты вышел из группы «{name}».'), { name: group.name }));
          renderGroups();
        }, function (error) { groupsSay(groupError(error), true); });
      });
    });
    actions.appendChild(leave);
    card.appendChild(actions);
    var tableBox = element('div', 'groups-table-wrap', t('accountPage.groups.loading', 'Загружаю…'));
    card.appendChild(tableBox);
    CLOUD.groups.leaderboard(group.id).then(function (rows) {
      tableBox.textContent = '';
      tableBox.appendChild(leaderboardTable(group, rows || []));
    }, function (error) {
      tableBox.textContent = groupError(error);
    });
    return card;
  }

  function renderGroups() {
    if (!groupsApp) {
      return;
    }
    var ready = signedIn && CLOUD && CLOUD.groups;
    groupsGuest.hidden = !!ready;
    groupsApp.hidden = !ready;
    if (!ready) {
      groupsList.textContent = '';
      return;
    }
    groupsList.textContent = t('accountPage.groups.loading', 'Загружаю…');
    CLOUD.groups.list().then(function (rows) {
      groupsList.textContent = '';
      if (!rows || !rows.length) {
        groupsList.appendChild(element('p', 'hint', t('accountPage.groups.empty', 'Ты пока не состоишь ни в одной группе.')));
        return;
      }
      rows.forEach(function (g) { groupsList.appendChild(groupCard(g)); });
    }, function (error) {
      groupsList.textContent = '';
      groupsSay(groupError(error), true);
    });
  }

  if (groupsCreate) {
    groupsCreate.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = groupsCreate.elements.name;
      var check = window.ROS_NAME_FILTER ? window.ROS_NAME_FILTER.check(input.value, blocked) : { ok: input.value.trim().length >= 3, value: input.value.trim(), reason: 'length' };
      markInvalid(input, !check.ok);
      if (!check.ok) {
        groupsSay(t('accountPage.auth.err.nick_' + check.reason, ''), true);
        return;
      }
      groupsSay(t('accountPage.groups.loading', 'Загружаю…'));
      CLOUD.groups.create(check.value).then(function (rows) {
        var g = (rows || [])[0] || {};
        input.value = '';
        groupsSay(fill(t('accountPage.groups.created', 'Группа создана. Код для друзей: {code}'), { code: g.code || '' }));
        renderGroups();
      }, function (error) { groupsSay(groupError(error), true); });
    });
    groupsJoin.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = groupsJoin.elements.code;
      var code = input.value.trim().toUpperCase();
      var ok = /^[A-HJ-NP-Z2-9]{6}$/.test(code);
      markInvalid(input, !ok);
      if (!ok) {
        groupsSay(t('accountPage.groups.err.badCode', 'Код — это 6 латинских букв и цифр, например K7M2QX.'), true);
        return;
      }
      groupsSay(t('accountPage.groups.loading', 'Загружаю…'));
      CLOUD.groups.join(code).then(function (rows) {
        var g = (rows || [])[0] || {};
        input.value = '';
        groupsSay(fill(t('accountPage.groups.joined', 'Ты в группе «{name}».'), { name: g.name || code }));
        renderGroups();
      }, function (error) { groupsSay(groupError(error), true); });
    });
    document.addEventListener('ros:langchange', function () {
      if (signedIn) {
        renderGroups();
      }
    });
    renderGroups();
  }

  // Без сети вход и облако не работают: под заголовком — понятное сообщение.
  var offlineNote = document.getElementById('acc-offline');
  function showOffline() {
    if (offlineNote) {
      offlineNote.hidden = navigator.onLine !== false;
    }
  }
  showOffline();
  window.addEventListener('online', showOffline);
  window.addEventListener('offline', showOffline);

  fetch('data/blocked-words.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
    blocked = data && Array.isArray(data.words) ? data.words : [];
  }).catch(function () { blocked = []; });

  startAuth();
  // Кнопки «Войти» и «Регистрация» в шапке на этой же странице меняют только адрес после #.
  window.addEventListener('hashchange', function () {
    var hash = window.location.hash;
    if (!signedIn && !authGuest.hidden && (hash === '#signup' || hash === '#login')) {
      setView(hash === '#signup' ? 'signup' : 'login');
      var field = forms[view].querySelector('input');
      if (field) {
        field.focus();
      }
    }
  });

  document.addEventListener('ros:langchange', render);
  // Прогресс мог измениться в другой вкладке браузера.
  window.addEventListener('storage', render);
  render();
})();
