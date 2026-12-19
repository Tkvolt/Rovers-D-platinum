/*
 * Rovers of Solar System — страница «Гардероб» (wardrobe.html): примерка, покупка и смена вещей космонавта.
 * Каталог — data/wardrobe.json, рисунки — js/astronaut.js, хранение и сверка — js/gamification.js,
 * правила — docs/account.md, раздел 5.9.
 *
 * Своя вещь надевается сразу. Чужая — примеряется: она видна на космонавте до покупки, но не сохраняется.
 * С аккаунтом покупку проводит только сервер (функция buy_wardrobe: сама проверяет баланс и списывает
 * Space Coins); без аккаунта — браузер. Случайности и настоящих денег здесь нет.
 */
(function () {
  'use strict';

  var G = window.ROS_GAME;
  var A = window.ROS_ASTRO;
  var app = document.getElementById('wd-app');
  if (!G || !A || !app) {
    return;   // js/main.js покажет #wd-error: у #wd-loading нет отметки data-app-ready
  }
  document.getElementById('wd-loading').setAttribute('data-app-ready', '');

  var stage = document.getElementById('wd-stage');
  var panel = document.getElementById('wd-panel');
  var balance = document.getElementById('wd-balance');
  var tabs = document.getElementById('wd-tabs');
  var title = document.getElementById('wd-slot-title');
  var grid = document.getElementById('wd-grid');
  var status = document.getElementById('wd-status');
  var LOOKS = 'body';   // вкладка «Внешность»: цвет кожи и мимика
  var ERRORS = ['no_coins', 'not_open', 'not_ready', 'signin'];
  var catalog = null;
  var slot = 'suit';
  var tried = null;     // вещь, которую примеряют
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

  function coins(n) {
    return n + ' ' + t('gameTerms.coins');
  }

  function rarity(id) {
    var row = G.config().rarities.filter(function (r) { return r.id === id; })[0];
    return el('span', 'rarity rarity-' + id, G.local(row.name));
  }

  function achievement(id) {
    return G.achievements().filter(function (a) { return a.id === id; })[0];
  }

  // Наряд на экране: надетое плюс вещь, которую примеряют.
  function shown() {
    var o = A.outfit();
    if (tried) {
      o[tried.slot] = tried.id;
    }
    return A.clean(o);
  }

  function fail(code) {
    var error = new Error(code);
    error.code = code;
    return Promise.reject(error);
  }

  function buy(item) {
    if (G.balance() < item.price) {
      return fail('no_coins');
    }
    return G.server('buy_wardrobe', { p_item: item.id }).then(function (res) {
      if (res) {
        return;
      }
      if (G.state().owner) {   // покупки аккаунта проводит только сервер
        return fail(window.ROS_CLOUD && window.ROS_CLOUD.hasSession() ? 'not_ready' : 'signin');
      }
      G.change(function (s) {
        s.box.spent += item.price;
        s.box.items.push(item.id);
        s.bought = (s.bought || []).concat(item.id);
      });
    });
  }

  function wear(part, id) {
    var o = A.outfit();
    if (id) {
      o[part] = id;
    } else {
      delete o[part];
    }
    G.dress(o);
  }

  /* ---------- Космонавт и панель примерки ---------- */

  function button(text, cls, handler) {
    var b = el('button', 'btn btn-small ' + cls, text);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }

  function drawStage() {
    var o = shown();
    stage.innerHTML = A.svg(o);
    stage.setAttribute('aria-label', A.describe(o));
    balance.textContent = coins(G.balance());
    panel.innerHTML = '';
    if (!tried) {
      panel.appendChild(el('p', 'hint', t('wardrobe.tryHint')));
      return;
    }
    var name = A.name(tried.name);
    panel.appendChild(el('p', 'wd-try', t('wardrobe.trying', { name: name })));
    var actions = el('p', 'wd-actions');
    if (tried.achievement) {
      var a = achievement(tried.achievement);
      panel.appendChild(el('p', 'hint', t('wardrobe.opensFor', { name: a.name }) + ' ' + a.how + (a.need > 1 ? ' ' + t('xp.progress', { have: a.have, need: a.need }) + '.' : '')));
    } else if (G.balance() < tried.price) {
      panel.appendChild(el('p', 'hint', t('wardrobe.poor', { price: coins(tried.price), left: coins(tried.price - G.balance()) })));
      var link = el('a', 'btn btn-small btn-primary', t('wardrobe.toTasks'));
      link.href = window.ROS.url('account.html#tasks-title');
      actions.appendChild(link);
    } else {
      var b = button(t('wardrobe.buy', { price: coins(tried.price) }), 'btn-primary', function () { ask(tried); });
      b.id = 'wd-buy';
      b.setAttribute('aria-label', b.textContent + ': ' + name);
      b.disabled = busy;
      actions.appendChild(b);
    }
    actions.appendChild(button(t('wardrobe.cancel'), 'btn-ghost', function () {
      var id = tried.id;
      tried = null;
      status.textContent = '';
      draw(id);
    }));
    panel.appendChild(actions);
  }

  function ask(item) {
    if (busy) {
      return;
    }
    window.ROS.confirm(t('wardrobe.confirm', { name: A.name(item.name), price: coins(item.price) }), t('wardrobe.confirmYes')).then(function (yes) {
      if (!yes || busy) {
        return;
      }
      busy = true;
      status.textContent = t('wardrobe.buying');
      drawStage();
      buy(item).then(function () {
        busy = false;
        tried = null;
        wear(item.slot, item.id);
        draw(item.id);
        status.textContent = t('wardrobe.bought', { name: A.name(item.name) });
      }, function (error) {
        var text = String(error && error.code || '') + ' ' + String(error && error.message || '');
        busy = false;
        draw(item.id);
        status.textContent = t('wardrobe.error.' + (ERRORS.filter(function (k) { return text.indexOf(k) !== -1; })[0] || 'net'));
      });
    });
  }

  /* ---------- Вещи ---------- */

  // Карточка — одна кнопка: рисунок, название, редкость и состояние словами (не только цветом).
  function card(o) {
    var li = el('li');
    var b = el('button', 'item-card wd-item ' + (o.open ? 'is-open' : 'is-locked') + (o.on ? ' is-on' : ''));
    b.type = 'button';
    b.dataset.item = o.id;
    b.setAttribute('aria-pressed', String(!!(o.on || o.trying)));
    var art = el('span', 'item-art');
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = o.art;
    b.appendChild(art);
    b.appendChild(el('span', 'item-name', o.name));
    if (o.rarity) {
      b.appendChild(rarity(o.rarity));
    }
    b.appendChild(el('span', 'wd-state', o.state));
    b.addEventListener('click', o.click);
    li.appendChild(b);
    return li;
  }

  function itemCard(item, have, now) {
    var open = !!have[item.id];
    var on = now[item.slot] === item.id;
    var trying = tried === item;
    var must = !!catalog['default'][item.slot];   // без скафандра, шлема, визора и фона нельзя
    return card({
      id: item.id, art: A.thumb(item), name: A.name(item.name), rarity: item.rarity, open: open, on: on, trying: trying,
      state: on ? '✓ ' + t('wardrobe.on') : open ? t('wardrobe.have')
        : (trying ? t('wardrobe.tryingNow') + ' · ' : '') + (item.achievement ? '★ ' + t('wardrobe.award', { name: achievement(item.achievement).name }) : coins(item.price)),
      click: function (event) {
        status.textContent = '';
        if (open) {
          tried = null;
          if (!on || !must) {
            wear(item.slot, on ? null : item.id);
            status.textContent = t(on ? 'wardrobe.tookOff' : 'wardrobe.putOn', { name: A.name(item.name) });
          }
        } else {
          tried = trying ? null : item;
        }
        draw(item.id);
        var buyButton = document.getElementById('wd-buy');
        if (event.detail === 0 && tried && buyButton) {
          buyButton.focus();   // с клавиатуры: сразу к покупке, «Снять примерку» вернёт к карточке
        }
      }
    });
  }

  function pick(part, id, label) {
    return function () {
      wear(part, id);
      draw(part + '-' + id);
      status.textContent = t('wardrobe.putOn', { name: label });
    };
  }

  function drawLooks(now) {
    catalog.skins.forEach(function (skin, i) {
      var label = t('wardrobe.skin', { n: i + 1, total: catalog.skins.length });
      var on = now.skin === skin.id;
      grid.appendChild(card({
        id: 'skin-' + skin.id, art: '<span class="wd-skin" style="background:' + skin.color + '"></span>', name: label,
        open: true, on: on, state: on ? '✓ ' + t('wardrobe.chosen') : t('wardrobe.free'), click: pick('skin', skin.id, label)
      }));
    });
    catalog.faces.forEach(function (face) {
      var label = A.name(face.name);
      var on = now.face === face.id;
      var o = A.outfit();
      o.face = face.id;
      grid.appendChild(card({
        id: 'face-' + face.id, art: A.icon(o), name: label,
        open: true, on: on, state: on ? '✓ ' + t('wardrobe.chosen') : t('wardrobe.free'), click: pick('face', face.id, label)
      }));
    });
  }

  function itemsOf(part) {
    return catalog.items.filter(function (item) { return item.slot === part; });
  }

  function drawTabs(have) {
    tabs.innerHTML = '';
    [LOOKS].concat(catalog.slots).forEach(function (part) {
      var list = itemsOf(part);
      var n = list.filter(function (item) { return have[item.id]; }).length;
      var b = button(t('wardrobe.slots.' + part) + (list.length ? ' ' + n + '/' + list.length : ''), 'btn-ghost', function () {
        slot = part;
        draw();
        tabs.querySelector('[aria-pressed="true"]').focus();
      });
      b.setAttribute('aria-pressed', String(part === slot));
      tabs.appendChild(b);
    });
  }

  function draw(focusId) {
    var have = A.owned();
    var now = A.outfit();
    if (tried && have[tried.id]) {
      tried = null;   // вещь уже твоя: куплена на другой вкладке или открыта достижением
    }
    drawStage();
    drawTabs(have);
    title.textContent = t('wardrobe.slots.' + slot);
    grid.innerHTML = '';
    if (slot === LOOKS) {
      drawLooks(now);
    } else {
      itemsOf(slot).forEach(function (item) { grid.appendChild(itemCard(item, have, now)); });
    }
    var again = focusId && grid.querySelector('[data-item="' + focusId + '"]');
    if (again) {
      again.focus({ preventScroll: true });
    }
  }

  // Перерисовка из-за события (сверка с аккаунтом, смена языка) не должна сбивать фокус.
  function refresh() {
    var active = document.activeElement;
    if (!busy) {
      draw(active && active.dataset ? active.dataset.item : null);
    }
  }

  Promise.all([G.ready, A.load()]).then(function (res) {
    catalog = res[1];
    app.hidden = false;
    document.getElementById('wd-loading').hidden = true;
    var cloud = window.ROS_CLOUD;
    document.getElementById('wd-guest').hidden = !(cloud && cloud.configured() && !cloud.hasSession());
    draw();
    ['ros:game-change', 'ros:langchange', 'ros:authchange'].forEach(function (event) {
      document.addEventListener(event, refresh);
    });
  }, function () {
    document.getElementById('wd-loading').hidden = true;
    document.getElementById('wd-error').hidden = false;
  });
})();
