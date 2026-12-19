/*
 * Rovers of Solar System — страница «Коллекция» (collection.html): Space Coins, Space Packs и все предметы.
 * Расчёт и хранение — js/game-items.js, рисунки — js/game-art.js, правила — docs/account.md, раздел 5.6.
 * Пак открывается только по нажатию. Анимация — не дольше 2 секунд, её можно пропустить, а при
 * prefers-reduced-motion её нет.
 */
(function () {
  'use strict';

  var G = window.ROS_GAME;
  var I = window.ROS_ITEMS;
  var ART = window.ROS_ART;
  var summary = document.getElementById('col-summary');
  var packList = document.getElementById('col-packs');
  var tabs = document.getElementById('col-tabs');
  var grid = document.getElementById('col-grid');
  var count = document.getElementById('col-count');
  var status = document.getElementById('col-status');
  var dialog = document.getElementById('pack-dialog');
  if (!G || !I || !ART || !grid) {
    return;   // js/main.js покажет #col-error: у #col-loading нет отметки data-app-ready
  }
  document.getElementById('col-loading').setAttribute('data-app-ready', '');

  var TYPES = ['card_vehicle', 'card_failure', 'card_mission', 'card_planet', 'avatar', 'frame', 'patch', 'badge', 'skin'];
  var REVEAL_MS = 1800;
  var type = TYPES[0];
  var busy = false;
  var revealTimer = null;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  function date(iso) {
    // Месяцы — из словаря: не все браузеры знают казахские названия.
    var parts = iso.split('-').map(Number);
    var format = window.ROS_I18N[document.documentElement.lang].date;
    return format.pattern.replace('{d}', String(parts[2])).replace('{month}', format.months[parts[1] - 1]).replace('{y}', String(parts[0]));
  }

  function art(item) {
    var box = el('div', 'item-art');
    var photo = item.data && (item.data.photos || [])[0];
    if (photo) {
      var img = el('img');
      img.src = photo.file;
      img.width = photo.width;
      img.height = photo.height;
      img.loading = 'lazy';
      img.alt = G.local(photo.alt);
      box.appendChild(img);
    } else if (item.data) {
      box.appendChild(el('span', 'item-nophoto', t('collection.noPhoto')));
    } else {
      box.innerHTML = ART.svg(item);
    }
    return box;
  }

  function rarityTag(id) {
    return el('span', 'rarity rarity-' + id, G.local(I.rarity(id).name));
  }

  function link(item) {
    if (item.planet) {
      return window.ROS.url('alien.html#' + item.planet.id);
    }
    if (item.type === 'card_failure') {
      return window.ROS.url('failures.html#failure-' + item.data.id);
    }
    return window.ROS.url('rovers.html#vehicle-' + item.data.id);
  }

  // Подпись открытой карточки: что это и чья картинка (фотография, снимок с орбиты, иллюстрация).
  function facts(item, li) {
    if (item.data) {
      var d = item.data;
      li.appendChild(el('p', 'item-meta', (item.type === 'card_failure' ? String(d.year) : date(d.landing_date)) + ' · ' + G.local(d.country)));
      var photo = (d.photos || [])[0];
      if (photo) {
        li.appendChild(el('p', 'item-credit', t('photo.kind.' + photo.kind) + ': ' + G.local(photo.credit)));
      }
    } else if (item.planet) {
      li.appendChild(el('p', 'fiction-mark', t('alien.mark')));
    } else if (item.inspired) {
      li.appendChild(el('p', 'item-meta', t('collection.inspired', { name: G.local(I.item('v:' + item.inspired).data.mission) })));
    }
  }

  function card(item, have, worn) {
    var open = !!have[item.id];
    var li = el('li', 'item-card ' + (open ? 'is-open' : 'is-locked'));
    if (open || !(item.data || item.planet)) {
      li.appendChild(art(item));
    } else {
      var box = el('div', 'item-art');
      box.appendChild(el('span', 'item-lock', '?'));
      box.firstChild.setAttribute('aria-hidden', 'true');
      li.appendChild(box);
    }
    li.appendChild(el('h3', 'item-name', G.local(item.name)));
    var tags = el('p', 'item-tags');
    tags.appendChild(rarityTag(item.rarity));
    tags.appendChild(el('span', 'item-state', open ? '✓ ' + t('collection.open') : t('collection.locked')));
    li.appendChild(tags);
    if (open) {
      facts(item, li);
    }
    if (item.data || item.planet) {
      if (!open) {
        li.appendChild(el('p', 'item-meta', t('collection.how.' + item.type)));
      }
      var a = el('a', '', t(open ? 'collection.more' : 'collection.go.' + item.type));
      a.href = !open && item.type === 'card_mission' ? window.ROS.url('quiz.html') : link(item);
      a.setAttribute('aria-label', a.textContent + ': ' + G.local(item.name));
      li.appendChild(a);
      return li;
    }
    var isOn = worn[item.type] && worn[item.type].id === item.id;
    var button = el('button', 'btn btn-small ' + (open ? 'btn-primary' : 'btn-ghost'),
      open ? t(isOn ? 'collection.takeOff' : 'collection.putOn') : t('collection.buy', { price: coins(I.rarity(item.rarity).price) }));
    button.type = 'button';
    button.setAttribute('aria-label', button.textContent + ': ' + G.local(item.name));
    button.dataset.item = item.id;
    button.addEventListener('click', function () {
      if (open) {
        act(function () { return I.wear(item.type, isOn ? null : item.id); },
          t(isOn ? 'collection.off' : 'collection.on', { name: G.local(item.name) }), item.id);
      } else {
        buy(item);
      }
    });
    li.appendChild(button);
    return li;
  }

  function message(error) {
    var text = String(error && (error.code || '')) + ' ' + String(error && (error.message || ''));
    var key = ['no_coins', 'pack_closed', 'pack_complete'].filter(function (k) { return text.indexOf(k) !== -1; })[0];
    return t('collection.error.' + (key || 'net'));
  }

  function act(start, done, focusId) {
    if (busy) {
      return;
    }
    busy = true;
    start().then(function () {
      busy = false;
      draw();
      status.textContent = done;
      var again = grid.querySelector('[data-item="' + focusId + '"]');
      if (again) {
        again.focus();
      }
    }, function (error) {
      busy = false;
      status.textContent = message(error);
    });
  }

  function buy(item) {
    var price = I.rarity(item.rarity).price;
    if (I.balance() < price) {
      status.textContent = t('collection.error.no_coins');
      return;
    }
    window.ROS.confirm(t('collection.confirmBuy', { name: G.local(item.name), price: coins(price) }), t('collection.confirmYes')).then(function (yes) {
      if (yes) {
        act(function () { return I.buy(item.id); }, t('collection.bought', { name: G.local(item.name) }), item.id);
      }
    });
  }

  /* ---------- Паки ---------- */

  function drawPacks() {
    var opened = Array.prototype.map.call(packList.querySelectorAll('details[open]'), function (d) { return d.dataset.pack; });
    packList.innerHTML = '';
    I.packs().forEach(function (pack) {
      var li = el('li', 'pack-card');
      var name = t('gameTerms.' + pack.id);
      var pic = el('div', 'pack-art');
      pic.innerHTML = ART.pack(pack.id);
      li.appendChild(pic);
      li.appendChild(el('h3', 'item-name', name));
      li.appendChild(el('p', 'item-meta', G.local(pack.about)));
      li.appendChild(el('p', 'item-meta', t('collection.packItems', { n: pack.count, left: pack.left, total: pack.total })));
      if (pack.event) {
        li.appendChild(el('p', 'item-meta', t('collection.event', { name: G.local(pack.event.name), date: date(pack.event.date) })));
      }
      var odds = el('details', 'pack-odds');
      odds.dataset.pack = pack.id;
      odds.open = opened.indexOf(pack.id) !== -1;
      odds.appendChild(el('summary', '', t('collection.odds')));
      var dl = el('dl', 'pack-odds-list');
      Object.keys(pack.odds).forEach(function (id) {
        dl.appendChild(el('dt', '', G.local(I.rarity(id).name)));
        dl.appendChild(el('dd', '', pack.odds[id] + ' %'));
      });
      odds.appendChild(dl);
      odds.appendChild(el('p', 'item-meta', t('collection.guarantee', { n: pack.guarantee, sure: pack.sure })));
      li.appendChild(odds);
      var button = el('button', 'btn btn-primary btn-small', t('collection.openFor', { price: coins(pack.price) }));
      button.type = 'button';
      button.dataset.pack = pack.id;
      button.setAttribute('aria-label', name + ': ' + button.textContent);
      var why = pack.closed ? 'pack_closed' : !pack.left ? 'pack_complete' : pack.poor ? 'no_coins' : '';
      button.disabled = !!why;
      button.addEventListener('click', function () { openPack(pack.id); });
      li.appendChild(button);
      if (why) {
        li.appendChild(el('p', 'item-meta', t('collection.error.' + why)));
      }
      packList.appendChild(li);
    });
  }

  function openPack(id) {
    if (busy) {
      return;
    }
    busy = true;
    status.textContent = '';
    I.open(id).then(function (out) {
      busy = false;
      draw();
      reveal(id, out);
    }, function (error) {
      busy = false;
      draw();
      status.textContent = message(error);
    });
  }

  function resultCard(x) {
    var item = I.item(x.id);
    var li = el('li', 'item-card is-open');
    li.appendChild(art(item));
    li.appendChild(el('h3', 'item-name', G.local(item.name)));
    var tags = el('p', 'item-tags');
    tags.appendChild(rarityTag(item.rarity));
    tags.appendChild(el('span', 'item-state', t('collection.type.' + item.type)));
    li.appendChild(tags);
    li.appendChild(el('p', 'item-meta', x.fresh ? t('collection.fresh') : t('collection.duplicate', { refund: coins(x.refund) })));
    return li;
  }

  function reveal(id, out) {
    var box = dialog.querySelector('#pack-result');
    var skip = dialog.querySelector('#pack-skip');
    var close = dialog.querySelector('#pack-close');
    dialog.querySelector('#pack-title').textContent = t('gameTerms.' + id);
    box.innerHTML = '';
    var pic = el('div', 'pack-opening');
    pic.innerHTML = ART.pack(id);
    box.appendChild(pic);
    var list = el('ul', 'item-grid pack-items');
    out.forEach(function (x) { list.appendChild(resultCard(x)); });

    function show() {
      window.clearTimeout(revealTimer);
      if (list.parentNode) {
        return;
      }
      box.innerHTML = '';
      box.appendChild(list);
      skip.hidden = true;
      close.hidden = false;
      close.focus();
    }
    skip.onclick = show;
    skip.hidden = false;
    close.hidden = true;
    dialog.onclose = function () {
      window.clearTimeout(revealTimer);
      var again = packList.querySelector('button[data-pack="' + id + '"]');
      if (again && !again.disabled) {
        again.focus();
      }
    };
    dialog.showModal();
    if (still) {
      show();
    } else {
      revealTimer = window.setTimeout(show, REVEAL_MS);
    }
  }

  /* ---------- Страница ---------- */

  function drawSummary(have) {
    var list = I.list();
    var n = list.filter(function (item) { return have[item.id]; }).length;
    var text = t('collection.total', { n: n, total: list.length });
    summary.innerHTML = '';
    var pic = el('div', 'col-portrait');
    pic.innerHTML = ART.portrait(I.look(), G.level().number);
    summary.appendChild(pic);
    var body = el('div');
    body.appendChild(el('p', 'col-balance', coins(I.balance())));
    body.appendChild(el('p', '', text));
    var bar = el('progress', 'acc-progress');
    bar.max = list.length;
    bar.value = n;
    bar.setAttribute('aria-label', text);
    body.appendChild(bar);
    var cloud = window.ROS_CLOUD;
    if (cloud && cloud.configured() && !cloud.hasSession()) {
      body.appendChild(el('p', 'hint', t('collection.guest')));
    }
    summary.appendChild(body);
  }

  function drawItems(have) {
    tabs.innerHTML = '';
    TYPES.forEach(function (id) {
      var list = I.list().filter(function (item) { return item.type === id; });
      var n = list.filter(function (item) { return have[item.id]; }).length;
      var button = el('button', 'btn btn-ghost btn-small', t('collection.types.' + id) + ' ' + n + '/' + list.length);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(id === type));
      button.addEventListener('click', function () {
        type = id;
        draw();
        tabs.querySelector('[aria-pressed="true"]').focus();
      });
      tabs.appendChild(button);
    });
    var shown = I.list().filter(function (item) { return item.type === type; });
    count.textContent = t('collection.types.' + type) + ': ' + t('collection.ofTotal', {
      n: shown.filter(function (item) { return have[item.id]; }).length, total: shown.length
    });
    document.getElementById('col-wardrobe').hidden = type !== 'patch';
    var worn = I.look();
    grid.innerHTML = '';
    shown.forEach(function (item) { grid.appendChild(card(item, have, worn)); });
  }

  function draw() {
    var have = I.owned();
    drawSummary(have);
    drawPacks();
    drawItems(have);
  }

  dialog.querySelector('#pack-close').addEventListener('click', function () { dialog.close(); });

  I.ready.then(function () {
    document.getElementById('col-app').hidden = false;
    document.getElementById('col-loading').hidden = true;
    draw();
    ['ros:game-change', 'ros:langchange', 'ros:authchange'].forEach(function (name) {
      document.addEventListener(name, function () {
        if (!busy) {
          draw();
        }
      });
    });
  }, function () {
    document.getElementById('col-loading').hidden = true;
    document.getElementById('col-error').hidden = false;
  });
})();
