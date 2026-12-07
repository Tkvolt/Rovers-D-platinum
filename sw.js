/*
 * Rovers of Solar System — офлайн-режим (service worker).
 *
 * Регистрируется из js/main.js как sw.js?v=<штамп версии>; новый штамп — новая версия.
 * При установке сохраняет на устройстве весь сайт, кроме видео (около 13 МБ):
 * - «ядро» (кэш ros-core-<штамп>, около 5 МБ): все страницы, стили, скрипты и переводы,
 *   на которые они ссылаются, данные (data/*.json), текстуры глобусов и иконки;
 * - картинки (кэш ros-media, около 8 МБ): все img/… из HTML страниц и из data/*.json
 *   (фото аварий и аппаратов). Этот кэш не стирается при смене штампа: уже сохранённые
 *   картинки повторно не скачиваются. Если какая-то картинка не скачалась, остальное работает.
 * Видео (video/*.mp4, более 200 МБ) не сохраняются: без сети их не посмотреть.
 * Запросы к другим сайтам (Supabase и т. п.) не перехватываются.
 *
 * Стратегия:
 * - файлы со штампом ?v= не меняются — сначала из сохранённого, потом из сети;
 * - всё остальное (страницы, данные, картинки) — сначала из сети, без сети — сохранённая копия.
 */
'use strict';

var VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
var CORE = 'ros-core-' + VERSION;
var RUNTIME = 'ros-runtime';
var MEDIA = 'ros-media';
var DATA_WITH_IMAGES = ['data/vehicles.json', 'data/failures.json', 'data/quiz.json'];

var PAGES = [
  './', 'index.html', 'failures.html', 'rovers.html', 'constructor.html', 'quiz.html',
  'game.html', 'feedback.html', 'sources.html', 'about.html', 'account.html', 'app.html'
];
var EXTRA = [
  'site.webmanifest', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'data/failures.json', 'data/vehicles.json', 'data/quiz.json', 'data/components.json',
  'data/eras.json', 'data/blocked-words.json',
  'img/textures/earth-bluemarble-2048.jpg', 'img/textures/mars-viking-1440.jpg',
  'img/textures/moon-lola-elevation-1k.jpg', 'img/textures/moon-lroc-color-2k.jpg'
];
// Ссылки на стили, скрипты и переводы в HTML страниц (вместе со штампом ?v=).
var ASSET_LINK = /(?:src|href)="((?:css|js|i18n|data)\/[^"#]+)"/g;

// Картинки в HTML страниц: <img src="img/…">.
var IMAGE_LINK = /(?:src|href)="(img\/[^"?#]+)"/g;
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

self.addEventListener('install', function (event) {
  var pageImages = [];
  event.waitUntil(caches.open(CORE).then(function (cache) {
    return Promise.all(PAGES.map(function (page) {
      return fetch(page, { cache: 'reload' }).then(function (response) {
        if (!response.ok) {
          throw new Error(page + ': ' + response.status);
        }
        return response.clone().text().then(function (html) {
          pageImages = pageImages.concat(imagesOf(html));
          return cache.put(page, response).then(function () { return assetsOf(html); });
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
      return cache.addAll(all).then(function () {
        return Promise.all(DATA_WITH_IMAGES.map(function (file) {
          return cache.match(file).then(function (response) {
            return response ? response.json() : null;
          }).then(function (data) {
            return imagesInData(data, []);
          }).catch(function () {
            return [];
          });
        }));
      }).then(function (lists) {
        var images = [];
        pageImages.concat.apply(pageImages, lists).forEach(function (url) {
          if (images.indexOf(url) === -1) {
            images.push(url);
          }
        });
        return saveImages(images);
      });
    });
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.indexOf('ros-core-') === 0 && key !== CORE;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    return self.clients.claim();
  }));
});

function fromCache(request) {
  return caches.match(request).then(function (hit) {
    // Данные иногда запрашиваются с параметрами (data/failures.json?…) — тогда подойдёт копия без них.
    return hit || caches.match(request, { ignoreSearch: true });
  });
}

function saveCopy(request, response) {
  if (response && response.ok && response.type === 'basic') {
    var copy = response.clone();
    caches.open(RUNTIME).then(function (cache) {
      return cache.put(request, copy);
    }).catch(function () {
      /* места на устройстве нет — сайт просто работает через сеть */
    });
  }
  return response;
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
  if (url.searchParams.has('v')) {
    event.respondWith(caches.match(request).then(function (hit) {
      return hit || fetch(request).then(function (response) { return saveCopy(request, response); });
    }));
    return;
  }
  event.respondWith(fetch(request).then(function (response) {
    return saveCopy(request, response);
  }).catch(function () {
    return fromCache(request).then(function (hit) {
      if (hit) {
        return hit;
      }
      if (request.mode === 'navigate') {
        return caches.match('index.html');
      }
      return Response.error();
    });
  }));
});
