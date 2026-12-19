/*
 * Rovers of Solar System — страница аппарата rovers/<id> (собирает tools/build-pages.py).
 * Текст, фото и источники уже есть в HTML. Скрипт добавляет видео из data/videos.js
 * и отмечает аппарат изученным (js/gamification.js). Глобус — js/place-globe.js.
 */
(function () {
  'use strict';

  var page = document.querySelector('[data-vehicle-page]');
  if (!page) {
    return;
  }

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function currentLang() {
    return document.documentElement.lang || 'ru';
  }

  /* ---------- Видео ---------- */

  var videos = Array.isArray(window.ROS_VIDEOS) ? window.ROS_VIDEOS : [];

  function localized(field) {
    if (!field) {
      return '';
    }
    if (typeof field === 'string') {
      return field;
    }
    return field[currentLang()] || field.ru || field.en || '';
  }

  function youtubeId(url) {
    var match = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/.exec(url || '');
    return match ? match[1] : null;
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  // Обложка ролика: своя (poster) или изображение со страницы аппарата,
  // чтобы до запуска вместо чёрного кадра было видно, о каком аппарате видео.
  function posterOf(video) {
    if (video.poster) {
      return video.poster;
    }
    var img = document.querySelector('.detail-photo img, .vehicle-gallery img');
    return img ? img.getAttribute('src') : '';
  }

  var WATCHED_KEY = 'ros-videos-watched';

  function markWatched(id) {
    try {
      var list = JSON.parse(window.localStorage.getItem(WATCHED_KEY)) || [];
      if (Array.isArray(list) && list.indexOf(id) === -1) {
        list.push(id);
        window.localStorage.setItem(WATCHED_KEY, JSON.stringify(list));
        // Аккаунт (js/cloud.js) отправит обновлённый прогресс в облако.
        document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'cinephile', video: id } }));
      }
    } catch (error) {
      /* хранилище недоступно — значок просто не засчитается */
    }
  }

  /*
   * Хостинг, который не отдаёт файл по частям (Cloudflare, проверено 13.12.2026): браузер не может
   * перематывать ролик, а Safari может его не запустить. Тогда файл скачивается целиком (до ~6 МБ)
   * и проигрывается из памяти. На GitHub Pages перемотка работает сама, лишнего скачивания нет.
   */
  var savedVideo = null;   // { src, url } — последний скачанный ролик

  function wholeVideo(src) {
    if (savedVideo && savedVideo.src === src) {
      return Promise.resolve(savedVideo.url);
    }
    return fetch(src).then(function (response) {
      if (!response.ok) {
        throw new Error(src + ': ' + response.status);
      }
      return response.blob();
    }).then(function (blob) {
      if (savedVideo) {
        URL.revokeObjectURL(savedVideo.url);
      }
      savedVideo = { src: src, url: URL.createObjectURL(blob) };
      return savedVideo.url;
    });
  }

  function canSeek(player) {
    var ranges = player.seekable;
    return ranges.length > 0 && ranges.end(ranges.length - 1) >= player.duration - 1;
  }

  // onFail — ролик не открылся ни по адресу, ни целиком.
  function makeSeekable(player, src, onFail) {
    var requested = false;

    function replace() {
      requested = true;
      return wholeVideo(src).then(function (url) {
        var time = player.currentTime;
        var playing = !player.paused;
        player.addEventListener('loadedmetadata', function () {
          player.currentTime = time;
          if (playing) {
            player.play().catch(function () { /* браузер ждёт ещё одного нажатия */ });
          }
        }, { once: true });
        player.src = url;
      });
    }

    player.addEventListener('play', function () {
      if (!requested && player.readyState > 0 && !canSeek(player)) {
        replace().catch(function () { /* ролик играет и так, только без перемотки */ });
      }
    });
    player.addEventListener('error', function () {
      if (requested) {
        onFail();
      } else {
        replace().catch(onFail);
      }
    });
  }

  function videoCard(video) {
    var figure = element('figure', 'video-card');
    var frame = element('div', 'video-frame');
    var title = localized(video.title);
    var poster = posterOf(video);

    if (video.type === 'youtube') {
      var id = youtubeId(video.src);
      if (!id) {
        frame.appendChild(element('p', 'video-error', t('roversPage.videos.error')));
      } else {
        // Видео YouTube загружается только по нажатию (без сторонних запросов заранее).
        var play = element('button', 'video-play');
        play.type = 'button';
        if (poster) {
          var posterImg = document.createElement('img');
          posterImg.src = poster;
          posterImg.alt = '';
          posterImg.loading = 'lazy';
          play.appendChild(posterImg);
        }
        play.appendChild(element('span', 'video-play-icon'));
        play.appendChild(element('span', 'video-play-label', t('roversPage.videos.play') + ': ' + title));
        play.addEventListener('click', function () {
          var iframe = document.createElement('iframe');
          iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
          iframe.title = title;
          iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
          iframe.allowFullscreen = true;
          iframe.loading = 'lazy';
          frame.innerHTML = '';
          frame.appendChild(iframe);
          iframe.focus();
        });
        frame.appendChild(play);
      }
    } else if (video.type === 'mp4') {
      var player = document.createElement('video');
      player.controls = true;
      player.preload = 'metadata';
      player.playsInline = true;
      if (poster) {
        player.poster = poster;
      }
      player.src = video.src;
      player.setAttribute('aria-label', title);
      if (video.captions) {
        var track = document.createElement('track');
        track.kind = 'captions';
        track.src = video.captions;
        track.srclang = currentLang();
        track.label = title;
        player.appendChild(track);
      }
      // Значок «Киноман» (js/progress.js): ролик считается просмотренным с 90 % длительности.
      player.addEventListener('timeupdate', function () {
        if (player.duration && player.currentTime / player.duration >= 0.9) {
          markWatched(video.id);
        }
      });
      makeSeekable(player, video.src, function () {
        frame.innerHTML = '';
        frame.appendChild(element('p', 'video-error', t('roversPage.videos.error')));
      });
      frame.appendChild(player);
    } else {
      frame.appendChild(element('p', 'video-error', t('roversPage.videos.error')));
    }

    figure.appendChild(frame);
    var caption = element('figcaption');
    caption.appendChild(element('strong', 'video-title', title));
    var description = localized(video.description);
    if (description) {
      caption.appendChild(element('span', 'video-description', description));
    }
    var captionText = localized(video.caption);
    if (captionText) {
      caption.appendChild(element('span', 'video-caption', captionText));
    }
    if (video.source) {
      var source = element('span', 'video-source', t('roversPage.videos.source') + ' ');
      if (video.sourceUrl) {
        var link = element('a', 'ext-link', video.source);
        link.href = video.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        source.appendChild(link);
      } else {
        source.appendChild(document.createTextNode(video.source));
      }
      caption.appendChild(source);
    }
    figure.appendChild(caption);
    return figure;
  }

  var slot = page.querySelector('.video-slot');
  if (slot) {
    var related = videos.filter(function (video) { return video.vehicle === slot.getAttribute('data-vehicle'); });
    slot.hidden = !related.length;
    window.ROS.whenNear(slot, function () {
      related.forEach(function (video) { slot.querySelector('.video-list').appendChild(videoCard(video)); });
    });
  }

  // После load все скрипты страницы уже готовы принять событие.
  window.addEventListener('load', function () {
    document.dispatchEvent(new CustomEvent('ros:vehicle-studied', { detail: { id: page.getAttribute('data-vehicle-page') } }));
  });
})();
