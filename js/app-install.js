/*
 * Rovers of Solar System — страница «Приложение» (app.html).
 *
 * Сайт устанавливается как веб-приложение по файлу site.webmanifest.
 * Если браузер умеет показывать своё окно установки (событие beforeinstallprompt,
 * Chrome и Edge), появляется кнопка «Установить». Иначе остаются инструкции
 * для меню браузера; раздел для текущего устройства раскрывается сам.
 * Вторая строка статуса — готов ли офлайн-режим (sw.js, регистрирует js/main.js).
 */
(function () {
  'use strict';

  var status = document.getElementById('app-install-status');
  var button = document.getElementById('app-install-btn');
  if (!status || !button) {
    return;
  }
  var offlineStatus = document.getElementById('app-offline-status');
  var offlineState = '';
  var OFFLINE_TEXTS = {
    Ready: 'Офлайн-режим готов: приложение сохранено на этом устройстве и откроется без интернета.',
    Site: 'Страницы сайта сохранены на этом устройстве. Полный офлайн-режим — в установленном приложении.',
    No: 'Этот браузер не поддерживает офлайн-режим: здесь приложение работает только с интернетом.'
  };
  var deferred = null;
  var state = 'manual';
  var TEXTS = {
    manual: 'Если кнопки «Установить» нет, установите приложение через меню браузера — инструкции ниже.',
    ready: 'Браузер готов установить приложение: нажмите «Установить».',
    installed: 'Приложение установлено. Его значок появится на главном экране или в списке приложений.',
    standalone: 'Приложение уже установлено и открыто.',
    dismissed: 'Установка отменена. Её можно начать снова через меню браузера — инструкции ниже.'
  };

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t && window.ROS.t('appPage.' + key);
    return text || fallback;
  }

  function render() {
    var key = 'status' + state.charAt(0).toUpperCase() + state.slice(1);
    status.textContent = t(key, TEXTS[state]);
    status.setAttribute('data-i18n', 'appPage.' + key);
    button.hidden = !deferred;
    if (offlineStatus && offlineState) {
      offlineStatus.textContent = t('statusOffline' + offlineState, OFFLINE_TEXTS[offlineState]);
      offlineStatus.hidden = false;
    }
  }

  // ready срабатывает, когда sw.js установлен и основа сайта сохранена. Картинки, карты высот
  // и 3D-модели заранее сохраняет только установленное приложение, поэтому на сайте текст другой.
  function watchOffline() {
    if (!('serviceWorker' in navigator)) {
      offlineState = 'No';
      return;
    }
    navigator.serviceWorker.ready.then(function () {
      offlineState = isStandalone() ? 'Ready' : 'Site';
      render();
    });
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }

  function platform() {
    var ua = window.navigator.userAgent || '';
    // iPadOS представляется как Mac, но у него есть сенсорный экран.
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1)) {
      return 'ios';
    }
    return /Android/.test(ua) ? 'android' : 'desktop';
  }

  var howto = document.querySelector('.app-howto[data-platform="' + platform() + '"]');
  if (howto) {
    howto.open = true;
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferred = event;
    state = 'ready';
    render();
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    state = 'installed';
    render();
  });

  button.addEventListener('click', function () {
    if (!deferred) {
      return;
    }
    var prompt = deferred;
    prompt.prompt();
    prompt.userChoice.then(function (choice) {
      // Окно установки можно показать только один раз.
      deferred = null;
      state = choice && choice.outcome === 'accepted' ? 'installed' : 'dismissed';
      render();
    }).catch(function () {
      deferred = null;
      state = 'manual';
      render();
    });
  });

  document.addEventListener('ros:langchange', render);

  watchOffline();
  if (isStandalone()) {
    state = 'standalone';
  }
  render();
}());
