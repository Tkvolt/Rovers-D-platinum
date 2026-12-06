/*
 * Rovers of Solar System — фото с подписью из поля photos в data/vehicles.json и data/failures.json.
 *
 * window.ROS_PHOTO.figure(photo, className) возвращает <figure>: изображение (loading="lazy"),
 * пометку вида (фотография, снимок с орбиты, иллюстрация), подпись на языке сайта,
 * правообладателя, ссылку на страницу источника и лицензию.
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
    img.src = photo.file;
    img.width = photo.width;
    img.height = photo.height;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = local(photo.alt);
    fig.appendChild(img);

    var caption = document.createElement('figcaption');
    var kind = KIND[photo.kind] || KIND.photo;
    caption.appendChild(element('span', 'badge badge-image', t(kind[0], kind[1])));
    caption.appendChild(document.createTextNode(' '));
    caption.appendChild(element('span', 'photo-caption', local(photo.caption)));
    caption.appendChild(document.createTextNode(' '));
    var credit = element('span', 'image-credit', t('photo.credit', 'Источник:') + ' ' + photo.credit + ', ');
    credit.appendChild(link(photo.source.title, photo.source.url));
    credit.appendChild(document.createTextNode('. ' + t('photo.license', 'Условия использования:') + ' '));
    credit.appendChild(link(photo.license, photo.license_url));
    credit.appendChild(document.createTextNode('.'));
    caption.appendChild(credit);
    fig.appendChild(caption);
    return fig;
  }

  function main(record) {
    var list = (record && record.photos) || [];
    return list.filter(function (p) { return p.role === 'vehicle'; })[0] || list[0] || null;
  }

  window.ROS_PHOTO = { figure: figure, main: main };
})();
