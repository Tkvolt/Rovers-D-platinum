/*
 * Rovers of Solar System — офлайн-режим и быстрый запуск (service worker).
 *
 * Регистрируется из js/main.js как sw.js?v=<штамп версии>; новый штамп — новая версия.
 * Что сохраняется на устройстве:
 * - везде — «ядро» (кэш ros-core-<штамп>): общие страницы на русском, стили, скрипты и переводы, на которые они
 *   ссылаются, и данные (data/*.json). Скачивается при установке новой версии;
 * - если выбран казахский или английский — общие страницы этого языка (сообщение «cache-pages»);
 *   в приложении — страницы на всех языках, включая страницы аппаратов и аварий;
 * - на сайте в браузере — ещё только те картинки, карты высот и 3D-модели, которые человек
 *   действительно открыл (кэш ros-media). Заранее сайт их не качает;
 * - в установленном приложении (is-app) — всё, кроме видео: когда страница загрузилась, js/main.js
 *   присылает сообщение «cache-media», и в ros-media докачиваются все картинки из HTML и data/*.json,
 *   текстуры глобусов, карты высот data/elevation/ и 3D-модели models/.
 * Кэш ros-media при смене штампа не стирается.
 * Видео (video/*.mp4) и запросы к другим сайтам (Supabase и т. п.) не перехватываются.
 *
 * Стратегия (почему так — docs/SPEC.md, 4.16):
 * - файлы со штампом ?v= и библиотеки js/vendor/ не меняются — из сохранённого, если нет — из сети;
 * - картинки (img/…, иконки) — из сохранённого, если нет — из сети (файл с тем же именем
 *   не обновится: новую картинку кладите под новым именем);
 * - данные (data/*.json, в том числе со штампом) — сразу сохранённая копия, а свежая скачивается
 *   в фоне к следующему открытию;
 * - страницы — из сети (с navigation preload), но если сеть не ответила за 3 с,
 *   показывается сохранённая копия; без сети — сохранённая копия.
 */
'use strict';

var VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
var CORE = 'ros-core-' + VERSION;
var RUNTIME = 'ros-runtime';
var MEDIA = 'ros-media';
var DATA_WITH_IMAGES = ['data/vehicles.json', 'data/failures.json', 'data/quiz.json'];

var PAGES = [
  './', 'index.html', 'failures.html', 'rovers.html', 'constructor.html', 'quiz.html',
  'game.html', 'feedback.html', 'sources.html', 'about.html', 'account.html', 'app.html', 'you.html', 'ar.html', 'collection.html',
  'alien.html', 'ranking.html', 'wardrobe.html', 'privacy.html', 'terms.html'
];
// Страницы аппаратов и аварий (rovers/<id>.html, failures/<id>.html): список вписывает tools/build-pages.py.
var RECORD_PAGES = ["rovers/surveyor-3.html", "rovers/apollo-11.html", "rovers/apollo-12.html", "rovers/apollo-15.html", "rovers/apollo-16.html", "rovers/apollo-17.html", "rovers/luna-9.html", "rovers/lunokhod-1.html", "rovers/lunokhod-2.html", "rovers/yutu.html", "rovers/yutu-2.html", "rovers/pragyan.html", "rovers/viking-1.html", "rovers/sojourner.html", "rovers/spirit.html", "rovers/opportunity.html", "rovers/insight.html", "rovers/ingenuity.html", "rovers/mars-3.html", "rovers/viking-2.html", "rovers/phoenix.html", "rovers/curiosity.html", "rovers/perseverance.html", "rovers/zhurong.html", "failures/ranger-6.html", "failures/surveyor-2.html", "failures/luna-15.html", "failures/apollo-13.html", "failures/beresheet.html", "failures/chandrayaan-2-vikram.html", "failures/hakuto-r-m1.html", "failures/luna-25.html", "failures/peregrine.html", "failures/im-1-odysseus.html", "failures/im-2-athena.html", "failures/hakuto-r-m2.html", "failures/mars-2.html", "failures/mars-6.html", "failures/phobos-1.html", "failures/phobos-2.html", "failures/mars-observer.html", "failures/mars-96.html", "failures/mars-climate-orbiter.html", "failures/mars-polar-lander.html", "failures/nozomi.html", "failures/beagle-2.html", "failures/phobos-grunt.html", "failures/schiaparelli.html"];
var LANG_PREFIX = { ru: '', kk: 'kk/', en: 'en/' };
var EXTRA = [
  'site.webmanifest', 'js/vendor/three.classic.min.js', 'js/vendor/supabase-2.119.2.min.js',
  'js/vendor/draco-1.5.6/draco_wasm_wrapper.js', 'js/vendor/draco-1.5.6/draco_decoder.wasm',
  'data/failures.json', 'data/vehicles.json', 'data/quiz.json', 'data/components.json',
  'data/eras.json', 'data/blocked-words.json', 'data/gamification.json', 'data/alien-planets.json', 'data/wardrobe.json'
];
// Картинки, которые не упомянуты в HTML и данных: иконки и текстуры глобусов.
var MEDIA_EXTRA = [
  'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'img/textures/earth-bluemarble-2048.jpg', 'img/textures/mars-viking-1440.webp', 'img/textures/mars-viking-960.webp',
  'img/textures/moon-lola-elevation-1k.jpg', 'img/textures/moon-lroc-color-2k.webp',
  // Карты высот для конструктора (по 2 МБ): без них нельзя выбрать место посадки без сети.
  'data/elevation/mars-mola-megdr-4ppd.img', 'data/elevation/moon-lola-ldem-4ppd.img'
];
// 3D-модели для «Ровера в комнате» (около 9 МБ) и их превью, указанные только в js/ar.js.
var APP_MODELS = ['models/curiosity.glb', 'models/perseverance.glb', 'models/ingenuity.glb',
  'img/models/perseverance-render.webp', 'img/models/ingenuity-render.webp'];
var PAGE_TIMEOUT = 3000;
// Ссылки на стили, скрипты и переводы в HTML страниц (вместе со штампом ?v=).
var ASSET_LINK = /(?:src|href)="((?:css|js|i18n|data)\/[^"#]+)"/g;

// Картинки в HTML страниц: <img src="img/…">.
var IMAGE_LINK = /(?:src|href)="(img\/[^"?#]+)"/g;
// Запросы, которые идут «сначала из сохранённого»: картинки, иконки и карты высот.
var MEDIA_PATH = /\/(?:img\/.+|models\/.+\.glb|data\/elevation\/.+|favicon\.(?:svg|ico)|apple-touch-icon\.png|icon-\d+\.png)$/i;
// Картинки в данных: любые строки вида "img/….webp" (поля photos[].file, image.src и т. п.).
var IMAGE_PATH = /^img\/[^?#]+\.(?:webp|jpe?g|png|avif|svg)$/i;

function imagesOf(html) {
  var found = [];
  var match;
  IMAGE_LINK.lastIndex = 0;
  while ((match = IMAGE_LINK.exec(html))) {
    found.push(match[1]);
  }
  return found;
}

function imagesInData(value, found) {
  if (typeof value === 'string') {
    if (IMAGE_PATH.test(value)) {
      found.push(value);
      // У фото с подписью есть уменьшенная копия для карточек.
      if (value.indexOf('img/photos/') === 0) {
        found.push(value.replace('img/photos/', 'img/photos/small/'));
      }
    }
  } else if (Array.isArray(value)) {
    value.forEach(function (item) { imagesInData(item, found); });
  } else if (value && typeof value === 'object') {
    Object.keys(value).forEach(function (key) { imagesInData(value[key], found); });
  }
  return found;
}

// Скачивает картинки, которых ещё нет в ros-media, по 4 одновременно; ошибки пропускает.
function saveImages(list) {
  return caches.open(MEDIA).then(function (cache) {
    var queue = list.slice();
    function next() {
      var url = queue.shift();
      if (!url) {
        return Promise.resolve();
      }
      return cache.match(url).then(function (hit) {
        return hit || fetch(url).then(function (response) {
          return response.ok ? cache.put(url, response) : null;
        });
      }).catch(function () {
        return null;
      }).then(next);
    }
    return Promise.all([next(), next(), next(), next()]);
  });
}

function assetsOf(html) {
  var found = [];
  var match;
  ASSET_LINK.lastIndex = 0;
  while ((match = ASSET_LINK.exec(html))) {
    found.push(match[1].replace(/&amp;/g, '&'));
  }
  return found;
}

// Cloudflare открывает you.html по адресу /you через перенаправление. Ответ с пометкой
// «перенаправлен» браузер не принимает как страницу, поэтому сохраняем его копию без пометки.
function withoutRedirect(response) {
  if (!response.redirected) {
    return Promise.resolve(response);
  }
  return response.blob().then(function (body) {
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CORE).then(function (cache) {
    return Promise.all(PAGES.map(function (page) {
      return fetch(page, { cache: 'reload' }).then(function (response) {
        if (!response.ok) {
          throw new Error(page + ': ' + response.status);
        }
        return Promise.all([response.clone().text(), withoutRedirect(response)]).then(function (copy) {
          var html = copy[0];
          return cache.put(page, copy[1]).then(function () { return assetsOf(html); });
        });
      });
    })).then(function (lists) {
      var all = EXTRA.slice();
      lists.forEach(function (list) {
        list.forEach(function (url) {
          if (all.indexOf(url) === -1) {
            all.push(url);
          }
        });
      });
      // Мимо HTTP-кэша браузера: иначе в новую версию может попасть старая копия данных.
      return cache.addAll(all.map(function (url) { return new Request(url, { cache: 'reload' }); }));
    });
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    // Старые версии ядра и фоновые копии прошлой версии больше не нужны.
    return Promise.all(keys.filter(function (key) {
      return (key.indexOf('ros-core-') === 0 && key !== CORE) || key === RUNTIME;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    // Navigation preload: запрос страницы уходит в сеть, пока service worker ещё запускается.
    if (self.registration.navigationPreload) {
      return self.registration.navigationPreload.enable().catch(function () { return null; });
    }
    return null;
  }).then(function () {
    return self.clients.claim();
  }));
});

// Список всех картинок сайта: из сохранённых страниц и данных ядра.
function allImages() {
  return caches.open(CORE).then(function (cache) {
    var pages = Promise.all(PAGES.map(function (page) {
      return cache.match(page).then(function (response) {
        return response ? response.text().then(imagesOf) : [];
      }).catch(function () { return []; });
    }));
    var data = Promise.all(DATA_WITH_IMAGES.map(function (file) {
      return cache.match(file).then(function (response) {
        return response ? response.json() : null;
      }).then(function (value) {
        return imagesInData(value, []);
      }).catch(function () { return []; });
    }));
    return Promise.all([pages, data]);
  }).then(function (groups) {
    var images = [];
    MEDIA_EXTRA.concat.apply(MEDIA_EXTRA, groups[0].concat(groups[1])).forEach(function (url) {
      if (images.indexOf(url) === -1) {
        images.push(url);
      }
    });
    return images;
  });
}

// Страница установленного приложения загрузилась — можно докачать всё для работы без сети
// (по 4 файла, уже сохранённые пропускаются). Сообщение без app: true (сайт в браузере) не действует.
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'cache-media' && event.data.app === true) {
    event.waitUntil(allImages().then(function (images) {
      return saveImages(images.concat(APP_MODELS));
    }).catch(function () { return null; }));
  }
});

// Страницы языка lang: основные — всем, страницы аппаратов и аварий на всех языках — приложению.
function pagesFor(lang, app) {
  return (app ? Object.keys(LANG_PREFIX) : [lang]).reduce(function (all, code) {
    var prefix = LANG_PREFIX[code];
    var list = (prefix ? PAGES.slice(1) : []).concat(app ? RECORD_PAGES : []);
    return all.concat(list.map(function (page) { return prefix + page; }));
  }, []);
}

// Вместе со страницей сохраняются её скрипты и словарь. Уже сохранённое пропускается.
function savePages(list) {
  return caches.open(CORE).then(function (cache) {
    var queue = list.slice();
    function saveAsset(url) {
      return cache.match(url).then(function (hit) { return hit || cache.add(url); });
    }
    function next() {
      var page = queue.shift();
      if (!page) {
        return Promise.resolve();
      }
      return cache.match(page).then(function (hit) {
        return hit || fetch(page).then(function (response) {
          if (!response.ok) {
            return null;
          }
          return Promise.all([response.clone().text(), withoutRedirect(response)]).then(function (copy) {
            return Promise.all(assetsOf(copy[0]).map(saveAsset)).then(function () { return cache.put(page, copy[1]); });
          });
        });
      }).catch(function () {
        return null;
      }).then(next);
    }
    return Promise.all([next(), next(), next(), next()]);
  });
}

self.addEventListener('message', function (event) {
  var data = event.data;
  if (data && data.type === 'cache-pages' && Object.prototype.hasOwnProperty.call(LANG_PREFIX, data.lang)) {
    event.waitUntil(savePages(pagesFor(data.lang, data.app === true)).catch(function () { return null; }));
  }
});

function saveCopy(cacheName, request, response) {
  if (response && response.ok && response.type === 'basic') {
    var copy = response.clone();
    caches.open(cacheName).then(function (cache) {
      return cache.put(request, copy);
    }).catch(function () {
      /* места на устройстве нет — сайт просто работает через сеть */
    });
  }
  return response;
}

// Сохранённая копия: сначала свежая фоновая (ros-runtime), потом ядро и картинки.
// Данные иногда запрашиваются с параметрами (data/failures.json?…) — тогда подойдёт копия без них.
function fromCache(request) {
  return caches.open(RUNTIME).then(function (cache) {
    return cache.match(request);
  }).then(function (hit) {
    return hit || caches.match(request);
  }).then(function (hit) {
    return hit || caches.match(request, { ignoreSearch: true });
  }).then(function (hit) {
    // Адрес страницы без .html (/you, /kk/, /rovers/luna-9) — сохранённая you.html, kk/index.html, rovers/luna-9.html.
    var path = new URL(request.url).pathname;
    if (hit || request.mode !== 'navigate' || /\.\w+$/.test(path)) {
      return hit;
    }
    return caches.match(path.slice(-1) === '/' ? path + 'index.html' : path + '.html');
  });
}

function offlineFallback(request) {
  return fromCache(request).then(function (hit) {
    if (hit) {
      return hit;
    }
    if (request.mode === 'navigate') {
      return caches.match('index.html');
    }
    return Response.error();
  });
}

// Страница: сеть (или navigation preload); если сеть молчит дольше PAGE_TIMEOUT —
// сохранённая копия, а ответ сети всё равно сохраняется к следующему разу.
function pageResponse(event) {
  var request = event.request;
  var network = Promise.resolve(event.preloadResponse).then(function (preloaded) {
    return preloaded || fetch(request);
  }).then(function (response) {
    return saveCopy(RUNTIME, request, response);
  });
  event.waitUntil(network.catch(function () { return null; }));
  var timeout = new Promise(function (resolve) {
    setTimeout(function () {
      fromCache(request).then(function (hit) {
        if (hit) {
          resolve(hit);
        }
      });
    }, PAGE_TIMEOUT);
  });
  return Promise.race([network, timeout]).catch(function () {
    return offlineFallback(request);
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) {
    return;
  }
  var url = new URL(request.url);
  if (url.origin !== self.location.origin || /\.mp4$/i.test(url.pathname) || url.pathname.endsWith('/sw.js')) {
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(pageResponse(event));
    return;
  }
  if (/\/data\/[^/]+\.json$/i.test(url.pathname)) {
    // Данные: сразу сохранённая копия, свежая — в фоне, к следующему открытию.
    var refresh = fetch(request).then(function (response) {
      return saveCopy(RUNTIME, request, response);
    });
    event.waitUntil(refresh.catch(function () { return null; }));
    event.respondWith(fromCache(request).then(function (hit) {
      return hit || refresh;
    }).catch(function () {
      return refresh;
    }));
    return;
  }
  if (url.searchParams.has('v') || MEDIA_PATH.test(url.pathname) || /\/js\/vendor\//.test(url.pathname)) {
    // Файл со штампом, библиотека или картинка: сохранённая копия, иначе — сеть.
    var target = MEDIA_PATH.test(url.pathname) ? MEDIA : RUNTIME;
    event.respondWith(caches.match(request).then(function (hit) {
      return hit || fetch(request).then(function (response) {
        return saveCopy(target, request, response);
      }).catch(function () {
        return offlineFallback(request);
      });
    }));
    return;
  }
  event.respondWith(fetch(request).then(function (response) {
    return saveCopy(RUNTIME, request, response);
  }).catch(function () {
    return offlineFallback(request);
  }));
});
