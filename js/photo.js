/*
 * Rovers of Solar System — фото с подписью из поля photos в data/vehicles.json и data/failures.json.
 *
 * window.ROS_PHOTO.figure(photo, className) возвращает <figure>: изображение (loading="lazy")
 * и подпись. Под снимком видна одна строка — вид снимка и правообладатель («Снимок с орбиты · NASA/…»);
 * по нажатию (<details>) раскрываются подпись на языке сайта, ссылка на страницу источника и лицензия.
 * window.ROS_PHOTO.caption(kind, holder, text, credit) — та же подпись для других изображений (js/rovers.js).
 * window.ROS_PHOTO.main(record) — главное фото записи (фото аппарата, если есть, иначе первое).
 */
(function () {
  'use strict';

  function t(key, fallback) {
    return (window.ROS && window.ROS.t(key)) || fallback || '';
  }

  function local(value) {
    if (!value || typeof value !== 'object') {
      return value || '';
    }
    var lang = document.documentElement.lang || 'ru';
    return value[lang] || value.ru || '';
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

  function link(text, url) {
    var a = element('a', 'ext-link');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(document.createTextNode(text));
    a.appendChild(element('span', 'visually-hidden', t('common.newTab', ' (откроется в новой вкладке)')));
    return a;
  }

  var KIND = {
    photo: ['photo.kind.photo', 'Фотография'],
    orbital: ['photo.kind.orbital', 'Снимок с орбиты'],
    illustration: ['photo.kind.illustration', 'Иллюстрация']
  };

  function figure(photo, className) {
    var fig = element('figure', 'ros-photo' + (className ? ' ' + className : ''));
    var img = document.createElement('img');
    // Уменьшенная копия (640 px) для карточек; имя — то же, в папке img/photos/small/.
    if (photo.width > 640) {
      img.sizes = '(max-width: 48em) 6.5rem, (max-width: 64em) 45vw, 24rem';
      img.srcset = photo.file.replace('img/photos/', 'img/photos/small/') + ' 640w, ' + photo.file + ' ' + photo.width + 'w';
    }
    img.src = photo.file;
    img.width = photo.width;
    img.height = photo.height;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = local(photo.alt);
    fig.appendChild(img);

    var kind = KIND[photo.kind] || KIND.photo;
    var credit = element('span', 'image-credit', t('photo.credit', 'Источник:') + ' ' + photo.credit + ', ');
    credit.appendChild(link(photo.source.title, photo.source.url));
    credit.appendChild(document.createTextNode('. ' + t('photo.license', 'Условия использования:') + ' '));
    credit.appendChild(link(photo.license, photo.license_url));
    credit.appendChild(document.createTextNode('.'));
    fig.appendChild(caption(t(kind[0], kind[1]), photo.credit, local(photo.caption), credit));
    return fig;
  }

  // Короткая строка (вид · правообладатель) и полная атрибуция под <details>.
  function caption(kindText, holder, text, credit) {
    var figcaption = document.createElement('figcaption');
    var details = element('details', 'photo-attr');
    var summary = document.createElement('summary');
    summary.appendChild(element('span', 'badge badge-image', kindText));
    summary.appendChild(element('span', 'photo-holder', holder || t('photo.holderUnknown', 'автор уточняется')));
    summary.appendChild(element('span', 'visually-hidden', t('photo.more', '— подпись, источник и лицензия')));
    details.appendChild(summary);
    var body = element('div', 'photo-attr-body');
    if (text) {
      body.appendChild(element('span', 'photo-caption', text));
    }
    body.appendChild(credit);
    details.appendChild(body);
    figcaption.appendChild(details);
    return figcaption;
  }

  function main(record) {
    var list = (record && record.photos) || [];
    return list.filter(function (p) { return p.role === 'vehicle'; })[0] || list[0] || null;
  }

  window.ROS_PHOTO = { figure: figure, main: main, caption: caption };
})();
