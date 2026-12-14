/*
 * Rovers of Solar System — «Поделиться результатом» (профиль, викторина, игра, конструктор).
 *
 * window.ROS_SHARE.button(getCard, options) возвращает блок с кнопками и строкой статуса.
 * getCard() вызывается по нажатию и отдаёт { eyebrow, big, title, lines: [] }: что написать на картинке.
 * options.url() — ссылка для «Скопировать ссылку» (по умолчанию — адрес страницы без ? и #).
 *
 * Картинка 1080×1080 рисуется на <canvas>: название сайта, результат, ник (если человек вошёл
 * в профиль) и дата. Кнопки:
 *  - «Поделиться» — системное меню (Web Share API), только если браузер его поддерживает;
 *  - «Скачать картинку» — PNG-файл;
 *  - «Скопировать ссылку» — адрес страницы.
 * Галочка «Показать на картинке моего космонавта» (js/astronaut.js) по умолчанию снята, выбор запоминается
 * в браузере (ros-share-astro).
 * На картинке и в ссылке нет почты и других личных данных — только ник, который человек
 * сам выбрал для публичных списков.
 */
(function () {
  'use strict';

  var SIZE = 1080;
  var FILE_NAME = 'rovers-of-solar-system.png';
  var ASTRO_KEY = 'ros-share-astro';

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function fill(text, map) {
    return String(text).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }

  function siteUrl() {
    var path = window.location.pathname.replace(/[^/]*$/, '');
    return window.location.host + path;
  }

  function pageUrl() {
    return window.location.origin + window.location.pathname;
  }

  function today() {
    // Месяцы — из словаря: не все браузеры знают казахские названия.
    var now = new Date();
    var dict = window.ROS_I18N && window.ROS_I18N[document.documentElement.lang || 'ru'];
    var format = dict && dict.date;
    if (!format || !format.months) {
      return now.toISOString().slice(0, 10);
    }
    return format.pattern
      .replace('{d}', String(now.getDate()))
      .replace('{month}', format.months[now.getMonth()])
      .replace('{y}', String(now.getFullYear()));
  }

  // Ник из профиля Supabase, если человек вошёл. Без входа или без облака — пустая строка.
  function nickname() {
    var cloud = window.ROS_CLOUD;
    if (!cloud || !cloud.configured() || !cloud.hasSession() || typeof cloud.nickname !== 'function') {
      return Promise.resolve('');
    }
    var timeout = new Promise(function (resolve) { window.setTimeout(function () { resolve(''); }, 3000); });
    return Promise.race([cloud.nickname().catch(function () { return ''; }), timeout]);
  }

  function wantsAstro() {
    try {
      return window.localStorage.getItem(ASTRO_KEY) === '1';
    } catch (error) {
      return false;
    }
  }

  // Космонавт как картинка для <canvas>. Не получилось — картинка будет без него.
  function astronaut() {
    var A = window.ROS_ASTRO;
    if (!A || !wantsAstro()) {
      return Promise.resolve(null);
    }
    return A.load().then(function () {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.svg(A.outfit()));
      });
    }).catch(function () { return null; });
  }

  // Перенос текста по словам в пределах ширины; не больше maxLines строк.
  function wrap(ctx, text, width, maxLines) {
    var words = String(text).split(/\s+/);
    var lines = [];
    var line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) {
      lines.push(line);
    }
    return lines.slice(0, maxLines);
  }

  // Условная «планета» в углу — декоративный круг, не снимок.
  function drawPlanet(ctx) {
    var planet = ctx.createRadialGradient(930, 170, 20, 960, 200, 260);
    planet.addColorStop(0, '#ffb366');
    planet.addColorStop(1, 'rgba(193, 68, 14, 0)');
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(960, 200, 260, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(card) {
    var canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    var ctx = canvas.getContext('2d');
    var font = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

    var bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(1, '#1b2347');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    if (card.astro) {
      ctx.save();
      if (ctx.roundRect) {   // в старых браузерах углы просто прямые
        ctx.beginPath();
        ctx.roundRect(720, 140, 280, 336, 32);
        ctx.clip();
      }
      ctx.drawImage(card.astro, 720, 140, 280, 336);
      ctx.restore();
    } else {
      drawPlanet(ctx);
    }

    var x = 90;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffb366';
    ctx.font = '600 40px ' + font;
    ctx.fillText('Rovers of Solar System', x, 140);

    ctx.fillStyle = '#9aa7c7';
    ctx.font = '500 36px ' + font;
    ctx.fillText(card.eyebrow || '', x, 250, card.astro ? 600 : SIZE - 2 * x);

    ctx.fillStyle = '#ffffff';
    var bigSize = 200;
    ctx.font = '800 ' + bigSize + 'px ' + font;
    while (card.astro && bigSize > 90 && ctx.measureText(card.big || '').width > 600) {
      bigSize -= 10;   // длинный текст не заходит на космонавта
      ctx.font = '800 ' + bigSize + 'px ' + font;
    }
    ctx.fillText(card.big || '', x - 8, 450);

    ctx.font = '700 54px ' + font;
    var y = 550;
    wrap(ctx, card.title || '', SIZE - 2 * x, 2).forEach(function (line) {
      ctx.fillText(line, x, y);
      y += 66;
    });

    ctx.fillStyle = '#d7deef';
    ctx.font = '400 38px ' + font;
    y += 14;
    (card.lines || []).filter(Boolean).slice(0, 4).forEach(function (text) {
      wrap(ctx, '• ' + text, SIZE - 2 * x, 1).forEach(function (line) {
        ctx.fillText(line, x, y);
        y += 52;
      });
    });

    // Подпись внизу: ник (если есть) и дата.
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 36px ' + font;
    var who = card.nickname ? fill(t('share.player', 'Игрок: {name}'), { name: card.nickname }) + ' · ' : '';
    wrap(ctx, who + today(), SIZE - 2 * x, 1).forEach(function (line) {
      ctx.fillText(line, x, SIZE - 190);
    });

    ctx.fillStyle = '#ffb366';
    ctx.fillRect(x, SIZE - 150, 120, 6);
    ctx.fillStyle = '#9aa7c7';
    ctx.font = '400 34px ' + font;
    ctx.fillText(siteUrl(), x, SIZE - 90);
    return canvas;
  }

  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('canvas'));
        }
      }, 'image/png');
    });
  }

  function download(blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  function makeButton(text, cls) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost btn-small ' + cls;
    btn.textContent = text;
    return btn;
  }

  function button(getCard, options) {
    options = options || {};
    var wrapEl = document.createElement('div');
    wrapEl.className = 'share-card';
    var actions = document.createElement('div');
    actions.className = 'share-card-actions';
    var status = document.createElement('p');
    status.className = 'hint share-card-status';
    status.setAttribute('role', 'status');

    function link() {
      return typeof options.url === 'function' ? options.url() : pageUrl();
    }

    function picture() {
      var card = getCard();
      return Promise.all([nickname(), astronaut()]).then(function (res) {
        card.nickname = res[0];
        card.astro = res[1];
        return toBlob(draw(card)).then(function (blob) { return { card: card, blob: blob }; });
      });
    }

    function fail() {
      status.textContent = t('share.error', 'Не получилось сделать картинку в этом браузере.');
    }

    if (typeof navigator.share === 'function') {
      var shareBtn = makeButton(t('share.button', 'Поделиться'), 'share-card-btn');
      shareBtn.addEventListener('click', function () {
        status.textContent = '';
        picture().then(function (result) {
          var file = typeof File === 'function' ? new File([result.blob], FILE_NAME, { type: 'image/png' }) : null;
          var data = { title: 'Rovers of Solar System', text: result.card.title || '', url: link() };
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            data.files = [file];
          }
          return navigator.share(data).then(function () {
            status.textContent = t('share.shared', 'Готово!');
          }, function (error) {
            // Отмена в меню «Поделиться» — не ошибка.
            if (!error || error.name !== 'AbortError') {
              status.textContent = t('share.useButtons', 'Не получилось открыть меню «Поделиться» — скачай картинку или скопируй ссылку.');
            }
          });
        }).catch(fail);
      });
      actions.appendChild(shareBtn);
    }

    var downloadBtn = makeButton(t('share.download', 'Скачать картинку'), 'share-card-download');
    downloadBtn.addEventListener('click', function () {
      status.textContent = '';
      picture().then(function (result) {
        download(result.blob);
        status.textContent = t('share.downloaded', 'Картинка сохранена — отправь её друзьям.');
      }).catch(fail);
    });
    actions.appendChild(downloadBtn);

    var copyBtn = makeButton(t('share.copy', 'Скопировать ссылку'), 'share-card-copy');
    copyBtn.addEventListener('click', function () {
      var url = link();
      var copied = navigator.clipboard && typeof navigator.clipboard.writeText === 'function'
        ? navigator.clipboard.writeText(url) : Promise.reject(new Error('clipboard'));
      copied.then(function () {
        status.textContent = t('share.copied', 'Ссылка скопирована.');
      }, function () {
        status.textContent = fill(t('share.copyManual', 'Скопируй ссылку вручную: {url}'), { url: url });
      });
    });
    actions.appendChild(copyBtn);

    if (window.ROS_ASTRO) {
      var choice = document.createElement('label');
      choice.className = 'share-card-astro';
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = wantsAstro();
      box.addEventListener('change', function () {
        try {
          window.localStorage.setItem(ASTRO_KEY, box.checked ? '1' : '0');
        } catch (error) {
          /* хранилище недоступно — выбор не запомнится */
        }
      });
      choice.append(box, ' ' + t('share.astro', 'Показать на картинке моего космонавта'));
      wrapEl.appendChild(choice);
    }
    wrapEl.appendChild(actions);
    wrapEl.appendChild(status);
    return wrapEl;
  }

  window.ROS_SHARE = { button: button, draw: draw };
})();
