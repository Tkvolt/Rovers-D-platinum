/*
 * Rovers of Solar System — картинка «Поделиться результатом» (профиль и итог викторины).
 *
 * window.ROS_SHARE.button(getCard) возвращает кнопку и строку статуса. getCard() вызывается
 * по нажатию и отдаёт { eyebrow, big, title, lines: [] }: что написать на картинке.
 * Картинка 1080×1080 рисуется на <canvas>. Где браузер умеет делиться файлами (обычно телефон),
 * открывается системное меню «Поделиться»; иначе PNG скачивается.
 * На картинке нет никнейма и других личных данных — только результат и адрес сайта.
 */
(function () {
  'use strict';

  var SIZE = 1080;

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function siteUrl() {
    var path = window.location.pathname.replace(/[^/]*$/, '');
    return window.location.host + path;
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

    // Условная «планета» в углу — декоративный круг, не снимок.
    var planet = ctx.createRadialGradient(930, 170, 20, 960, 200, 260);
    planet.addColorStop(0, '#ffb366');
    planet.addColorStop(1, 'rgba(193, 68, 14, 0)');
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(960, 200, 260, 0, Math.PI * 2);
    ctx.fill();

    var x = 90;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffb366';
    ctx.font = '600 40px ' + font;
    ctx.fillText('Rovers of Solar System', x, 140);

    ctx.fillStyle = '#9aa7c7';
    ctx.font = '500 36px ' + font;
    ctx.fillText(card.eyebrow || '', x, 260);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 220px ' + font;
    ctx.fillText(card.big || '', x - 8, 480);

    ctx.font = '700 58px ' + font;
    var y = 590;
    wrap(ctx, card.title || '', SIZE - 2 * x, 2).forEach(function (line) {
      ctx.fillText(line, x, y);
      y += 70;
    });

    ctx.fillStyle = '#d7deef';
    ctx.font = '400 40px ' + font;
    y += 20;
    (card.lines || []).slice(0, 4).forEach(function (text) {
      wrap(ctx, '• ' + text, SIZE - 2 * x, 1).forEach(function (line) {
        ctx.fillText(line, x, y);
        y += 56;
      });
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

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  function button(getCard) {
    var wrapEl = document.createElement('div');
    wrapEl.className = 'share-card';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost share-card-btn';
    btn.textContent = t('share.button', 'Поделиться картинкой');
    var status = document.createElement('p');
    status.className = 'hint share-card-status';
    status.setAttribute('role', 'status');
    btn.addEventListener('click', function () {
      var card = getCard();
      status.textContent = '';
      var canvas;
      try {
        canvas = draw(card);
      } catch (error) {
        status.textContent = t('share.error', 'Не получилось сделать картинку в этом браузере.');
        return;
      }
      toBlob(canvas).then(function (blob) {
        var name = 'rovers-of-solar-system.png';
        var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file], title: 'Rovers of Solar System', text: (card.title || '') + ' — ' + siteUrl() })
            .then(function () {
              status.textContent = t('share.shared', 'Готово!');
            }, function (error) {
              // Отмена в меню «Поделиться» — не ошибка; иначе просто скачиваем.
              if (!error || error.name !== 'AbortError') {
                download(blob, name);
                status.textContent = t('share.downloaded', 'Картинка сохранена — отправь её друзьям.');
              }
            });
        }
        download(blob, name);
        status.textContent = t('share.downloaded', 'Картинка сохранена — отправь её друзьям.');
      }).catch(function () {
        status.textContent = t('share.error', 'Не получилось сделать картинку в этом браузере.');
      });
    });
    wrapEl.appendChild(btn);
    wrapEl.appendChild(status);
    return wrapEl;
  }

  window.ROS_SHARE = { button: button, draw: draw };
})();
