/*
 * Rovers of Solar System — коллекция, Space Coins и Space Packs (docs/account.md, раздел 5.6).
 * Правила — data/gamification.json (cards, rarities, items, packs); карточки строятся из
 * data/vehicles.json, data/failures.json и data/alien-planets.json. Хранилище и сверку с аккаунтом даёт js/gamification.js.
 *
 * Карточка открывается учёбой (изучил аппарат, раскрыл аварию, верно ответил на вопрос об аппарате
 * миссии) или из пака. Всё остальное — украшения: на XP, игру и рейтинги они не влияют. Space Coins
 * даются только за задания, достижения и уровни; купить их за деньги нельзя.
 *
 * Без аккаунта пак открывает браузер. С аккаунтом — только сервер (функция open_pack): шансы, случайный
 * выбор и баланс считаются там, браузер лишь показывает ответ.
 *
 * window.ROS_ITEMS: ready (Promise), list(), item(id), owned(), balance(), packs(), open(packId),
 *   buy(itemId), wear(type, id), look().
 */
(function () {
  'use strict';

  var G = window.ROS_GAME;
  if (!G) {
    return;
  }

  var RARITY = ['common', 'rare', 'epic', 'legendary'];
  var WEAR = ['avatar', 'frame', 'patch', 'badge', 'skin'];
  var cfg = null;
  var items = [];      // весь каталог: карточки и украшения
  var byId = {};
  var quizCard = {};   // вопрос викторины → карточка миссии
  var landings = [];   // годовщины посадок для Event Pack

  function json(path) {
    return fetch(path).then(function (response) {
      if (!response.ok) {
        throw new Error(path + ': ' + response.status);
      }
      return response.json();
    });
  }

  function add(item) {
    items.push(item);
    byId[item.id] = item;
  }

  function build(vehicles, failures, questions, planets) {
    var missionOf = {};
    vehicles.forEach(function (v) {
      add({ id: 'v:' + v.id, type: 'card_vehicle', rarity: cfg.cards.vehicle[v.type] || 'common', name: v.name, data: v });
      landings.push({ id: v.id, name: v.name, date: v.landing_date });
    });
    failures.forEach(function (f) {
      add({ id: 'f:' + f.id, type: 'card_failure', rarity: cfg.cards.failure, name: f.name, data: f });
    });
    vehicles.forEach(function (v) {
      if (cfg.cards.mission_skip.indexOf(v.id) === -1) {
        add({ id: 'm:' + v.id, type: 'card_mission', rarity: cfg.cards.mission, name: v.mission, data: v });
        missionOf[v.mission.ru] = 'm:' + v.id;
      }
    });
    vehicles.forEach(function (v) { missionOf[v.id] = missionOf[v.mission.ru]; });
    questions.forEach(function (q) {
      if (q.category === 'vehicle' && q.draft === false && missionOf[q.ref_id]) {
        quizCard[q.id] = missionOf[q.ref_id];
      }
    });
    // Карточки вымышленных планет в паки не входят: их открывает только посадка в Alien Planet Challenge.
    planets.forEach(function (p) {
      add({ id: 'x:' + p.id, type: 'card_planet', rarity: cfg.cards.planet, name: p.name, planet: p });
    });
    cfg.items.forEach(add);
  }

  /* ---------- Что есть у пользователя ---------- */

  // Предметы из паков и покупок плюс карточки, открытые учёбой.
  function owned(state) {
    var s = state || G.state();
    var have = {};
    (s.box.items || []).forEach(function (id) { have[id] = 1; });
    Object.keys(s.seen).forEach(function (key) {
      var i = key.indexOf('|');
      var kind = key.slice(0, i);
      var ref = key.slice(i + 1);
      var id = kind === 'vehicle_studied' ? 'v:' + ref : kind === 'failure_solved' ? 'f:' + ref
        : kind === 'alien_planet' ? 'x:' + ref : kind === 'quiz_correct' ? quizCard[ref] : null;
      if (id && byId[id]) {
        have[id] = 1;
      }
    });
    return have;
  }

  function rarity(id) {
    return cfg.rarities.filter(function (r) { return r.id === id; })[0];
  }

  /* ---------- Паки ---------- */

  function dayMs(date) {
    return Date.parse(date + 'T00:00:00Z');
  }

  // Ближайшая годовщина посадки в пределах event_days от сегодняшнего дня. То же правило — в open_pack.
  function anniversary() {
    var now = dayMs(G.today());
    var year = +G.today().slice(0, 4);
    var best = null;
    landings.forEach(function (l) {
      [year - 1, year, year + 1].forEach(function (y) {
        var far = Math.abs(dayMs(y + l.date.slice(4)) - now) / 86400000;
        if (far <= cfg.event_days && (!best || far < best.far)) {
          best = { far: far, id: l.id, name: l.name, date: l.date };
        }
      });
    });
    return best;
  }

  function pool(pack) {
    return items.filter(function (item) { return pack.pool.indexOf(item.type) !== -1; });
  }

  function packs() {
    var s = G.state();
    var have = owned(s);
    return cfg.packs.map(function (pack) {
      var list = pool(pack);
      var left = list.filter(function (item) { return !have[item.id]; }).length;
      var event = pack.window === 'event' ? anniversary() : null;
      var dry = (s.box.dry || {})[pack.id] || 0;
      return {
        id: pack.id, about: pack.about, price: pack.price, count: pack.count, odds: pack.odds, pool: pack.pool,
        guarantee: pack.guarantee, total: list.length, left: left, event: event,
        // Сколько открытий осталось до гарантированного нового предмета.
        sure: Math.max(1, pack.guarantee - dry),
        closed: pack.window === 'event' && !event, poor: G.balance(s) < pack.price
      };
    });
  }

  // Случайное число от 0 до 1 из криптографического генератора браузера.
  function random() {
    var a = new Uint32Array(1);
    window.crypto.getRandomValues(a);
    return a[0] / 4294967296;
  }

  function pick(list) {
    return list[Math.floor(random() * list.length)];
  }

  function roll(pack, have, dry) {
    var list = pool(pack);
    var out = [];
    for (var i = 0; i < pack.count; i++) {
      var fresh = out.some(function (x) { return x.fresh; });
      var unseen = list.filter(function (item) { return !have[item.id]; });
      var item;
      if (i === pack.count - 1 && !fresh && dry + 1 >= pack.guarantee && unseen.length) {
        item = pick(unseen);
      } else {
        var r = random() * 100;
        var sum = 0;
        var rare = RARITY.filter(function (id) { sum += pack.odds[id]; return r < sum; })[0] || RARITY[0];
        item = pick(list.filter(function (x) { return x.rarity === rare; }));
      }
      var isNew = !have[item.id];
      have[item.id] = 1;
      out.push({ id: item.id, fresh: isNew, refund: isNew ? 0 : rarity(item.rarity).refund });
    }
    return out;
  }

  function fail(code) {
    var error = new Error(code);
    error.code = code;
    return Promise.reject(error);
  }

  function openLocal(pack) {
    var s = G.state();
    var dry = (s.box.dry || {})[pack.id] || 0;
    var have = owned(s);
    var out = roll(pack, have, dry);
    G.change(function (state) {
      var box = state.box;
      box.spent += pack.price;
      var fresh = false;
      out.forEach(function (x) {
        box.refund += x.refund;
        if (x.fresh) {
          fresh = true;
          box.items.push(x.id);
        }
      });
      box.dry[pack.id] = fresh ? 0 : dry + 1;
    });
    return Promise.resolve(out);
  }

  function open(id) {
    var view = packs().filter(function (p) { return p.id === id; })[0];
    var pack = cfg.packs.filter(function (p) { return p.id === id; })[0];
    if (view.closed) {
      return fail('pack_closed');
    }
    if (!view.left) {
      return fail('pack_complete');
    }
    if (view.poor) {
      return fail('no_coins');
    }
    return G.server('open_pack', { p_today: G.today(), p_pack: id }).then(function (res) {
      return res ? res.items : openLocal(pack);
    });
  }

  // Украшение можно не ждать из пака, а купить по цене его редкости. Карточки не продаются.
  function buy(id) {
    var item = byId[id];
    var price = rarity(item.rarity).price;
    if (owned()[id]) {
      return Promise.resolve();
    }
    if (G.balance() < price) {
      return fail('no_coins');
    }
    return G.server('buy_item', { p_item: id }).then(function (res) {
      if (!res) {
        G.change(function (state) {
          state.box.spent += price;
          state.box.items.push(id);
        });
      }
    });
  }

  /* ---------- Что надето ---------- */

  function look() {
    if (!cfg) {
      return {};   // каталог ещё не загружен
    }
    var s = G.state();
    var have = owned(s);
    var out = {};
    WEAR.forEach(function (type) {
      var id = (s.box.look || {})[type];
      if (id && have[id] && byId[id]) {
        out[type] = byId[id];
      }
    });
    return out;
  }

  function wear(type, id) {
    var next = {};
    var now = look();
    WEAR.forEach(function (t) {
      var value = t === type ? id : now[t] && now[t].id;
      if (value) {
        next[t] = value;
      }
    });
    return G.server('set_look', { p_look: next }).then(function (res) {
      if (!res) {
        G.change(function (state) {
          var astro = (state.box.look || {}).astro;   // наряд космонавта (js/astronaut.js) не трогаем
          state.box.look = next;
          if (astro) {
            next.astro = astro;
          }
        });
      }
    });
  }

  var ready = Promise.all([G.ready, json('data/vehicles.json'), json('data/failures.json'), json('data/quiz.json'), json('data/alien-planets.json')]).then(function (res) {
    cfg = res[0];
    var ok = function (x) { return x.verified; };
    build(res[1].vehicles.filter(ok), res[2].failures.filter(ok), res[3].questions, res[4].planets);
  });
  ready.catch(function (error) {
    console.warn('[items] каталог не загружен:', error.message || error);
  });

  window.ROS_ITEMS = {
    ready: ready,
    list: function () { return items; },
    item: function (id) { return byId[id]; },
    owned: owned,
    balance: G.balance,
    rarity: rarity,
    packs: packs,
    open: open,
    buy: buy,
    look: look,
    wear: wear
  };
})();
