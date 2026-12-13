/*
 * Rovers of Solar System — проверка названий миссий и никнеймов.
 * window.ROS_NAME_FILTER.check(text, blockedWords) → { ok, reason, value }
 * reason: 'length' | 'chars' | 'blocked' | null.
 * Список слов — data/blocked-words.json (заполняет команда). Слово с «=» в начале запрещено, только если стоит
 * отдельно: «=сука» не мешает «Барсуки». То же правило в базе — game_name_ok (supabase/update-gamification.sql).
 */
(function (root) {
  'use strict';

  var MIN_LENGTH = 3;
  var MAX_LENGTH = 40;
  // Буквы любых алфавитов, цифры, пробел, дефис.
  var ALLOWED = /^[\p{L}\p{N} -]+$/u;
  // Похожие латинские буквы приводим к кириллическим, чтобы «oбход» латиницей не срабатывал.
  var HOMOGLYPHS = { a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н', '0': 'о', '3': 'з', '6': 'б' };

  function normalize(text) {
    return String(text || '').toLowerCase().replace(/ё/g, 'е').replace(/[aceopxykmtbh036]/g, function (ch) {
      return HOMOGLYPHS[ch] || ch;
    }).replace(/[\s-]+/g, '');
  }

  function check(text, blockedWords) {
    var value = String(text || '').replace(/\s+/g, ' ').trim();
    if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) {
      return { ok: false, reason: 'length', value: value };
    }
    if (!ALLOWED.test(value)) {
      return { ok: false, reason: 'chars', value: value };
    }
    var flat = normalize(value);
    // Отдельные слова и всё название целиком, ещё и без цифр по краям: «слово123» — то же слово.
    var parts = {};
    value.split(/[\s-]+/).concat(value).forEach(function (part) {
      parts[normalize(part)] = true;
      parts[normalize(part.replace(/^\d+|\d+$/g, ''))] = true;
    });
    var words = Array.isArray(blockedWords) ? blockedWords : [];
    for (var i = 0; i < words.length; i += 1) {
      var whole = String(words[i]).charAt(0) === '=';
      var word = normalize(whole ? words[i].slice(1) : words[i]);
      if (word && (whole ? parts[word] === true : flat.indexOf(word) !== -1)) {
        return { ok: false, reason: 'blocked', value: value };
      }
    }
    return { ok: true, reason: null, value: value };
  }

  root.ROS_NAME_FILTER = { check: check, normalize: normalize, MIN_LENGTH: MIN_LENGTH, MAX_LENGTH: MAX_LENGTH };
})(typeof window !== 'undefined' ? window : this);
