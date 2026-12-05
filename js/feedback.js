/*
 * Rovers of Solar System — форма отзыва (feedback.html).
 *
 * Отзыв уходит в Supabase через ROS_CLOUD.sendFeedback (функция submit_feedback в supabase/schema.sql).
 * На сайте отзывы не публикуются: их читает команда в панели Supabase.
 * Имя, почту и другие личные данные форма не спрашивает.
 * Повторная отправка из того же браузера — не раньше чем через минуту (ros-feedback-last);
 * сервер дополнительно ограничивает частоту.
 */
(function () {
  'use strict';

  var form = document.getElementById('feedback-form');
  if (!form) {
    return;
  }
  var status = document.getElementById('feedback-status');
  var message = document.getElementById('feedback-message');
  var counter = document.getElementById('feedback-counter');
  var submit = form.querySelector('button[type="submit"]');
  var off = document.getElementById('feedback-off');
  var LAST_KEY = 'ros-feedback-last';
  var COOLDOWN_MS = 60 * 1000;
  var MIN = 10;
  var MAX = 2000;
  var cloud = window.ROS_CLOUD;

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t('feedbackPage.' + key);
    return text || fallback || '';
  }

  function say(text, kind) {
    status.textContent = text;
    status.className = 'feedback-status' + (kind ? ' is-' + kind : '');
  }

  function updateCounter() {
    counter.textContent = t('counter', '{n} из 2000').replace('{n}', String(message.value.trim().length));
  }

  function lastSent() {
    try {
      return Number(window.localStorage.getItem(LAST_KEY)) || 0;
    } catch (error) {
      return 0;
    }
  }

  function remember() {
    try {
      window.localStorage.setItem(LAST_KEY, String(Date.now()));
    } catch (error) {
      /* хранилище недоступно — остаётся серверное ограничение */
    }
  }

  function errorText(error) {
    var text = String((error && (error.message || '')) || '');
    var code = String((error && error.code) || '');
    if (code === 'PGRST202' || code === '404') {
      return t('errNotInstalled', 'Отзывы ещё не включены. Попробуй позже.');
    }
    if (text.indexOf('feedback_rate') !== -1) {
      return t('errRate', 'Слишком много отзывов за последний час. Попробуй позже.');
    }
    if (text.indexOf('feedback_length') !== -1) {
      return t('errLength', 'Напиши от 10 до 2000 символов.');
    }
    return t('errNetwork', 'Не удалось отправить отзыв. Проверь интернет и попробуй ещё раз.');
  }

  if (!cloud || !cloud.configured()) {
    off.hidden = false;
    submit.disabled = true;
  }

  message.addEventListener('input', function () {
    message.removeAttribute('aria-invalid');
    updateCounter();
  });
  document.addEventListener('ros:langchange', updateCounter);
  updateCounter();

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = message.value.trim();
    if (text.length < MIN || text.length > MAX) {
      message.setAttribute('aria-invalid', 'true');
      say(t('errLength', 'Напиши от 10 до 2000 символов.'), 'error');
      message.focus();
      return;
    }
    var wait = lastSent() + COOLDOWN_MS - Date.now();
    if (wait > 0) {
      say(t('errCooldown', 'Отзыв уже отправлен. Следующий можно отправить через минуту.'), 'error');
      return;
    }
    // Скрытое поле видят только программы-спамеры: если оно заполнено, ничего не отправляем.
    if (form.elements.website && form.elements.website.value) {
      form.reset();
      say(t('sent', 'Спасибо! Отзыв отправлен команде проекта.'), 'ok');
      return;
    }
    var checked = form.querySelector('input[name="rating"]:checked');
    var data = {
      rating: checked ? Number(checked.value) : null,
      topic: form.elements.topic.value,
      message: text,
      lang: document.documentElement.lang || 'ru'
    };
    submit.disabled = true;
    say(t('sending', 'Отправляем…'));
    cloud.sendFeedback(data).then(function () {
      remember();
      form.reset();
      updateCounter();
      say(t('sent', 'Спасибо! Отзыв отправлен команде проекта.'), 'ok');
    }, function (error) {
      say(errorText(error), 'error');
    }).then(function () {
      submit.disabled = false;
    });
  });
})();
