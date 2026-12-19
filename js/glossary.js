/*
 * Rovers of Solar System — подсказки к терминам (словарь в data/glossary.js).
 *
 * Первое упоминание каждого термина в основном тексте страницы (абзацы, пункты списков,
 * описания) становится кнопкой с пунктирным подчёркиванием. По нажатию открывается
 * короткое объяснение с источником; закрывается повторным нажатием, клавишей Esc
 * или щелчком мимо. Заголовки, ссылки, кнопки и подписи не трогаются.
 * Текст на странице часто перерисовывается (смена языка, викторина, панель «Подробнее»),
 * поэтому разметка проверяется заново после изменений.
 */
(function () {
  'use strict';

  var terms = Array.isArray(window.ROS_GLOSSARY) ? window.ROS_GLOSSARY : [];
  var main = document.querySelector('main');
  if (!terms.length || !main) {
    return;
  }

  var SKIP = 'a, button, h1, h2, h3, h4, h5, h6, label, legend, summary, option, select, textarea, input, ' +
    'script, style, code, nav, th, caption, .badge, .visually-hidden, .gloss-term, .gloss-pop, [data-no-gloss], ' +
    'figcaption, .vehicle-name, .dialog-head, .image-credit, .source-links, .quiz-option, .tm-collection';
  var BLOCKS = 'p, li, dd';
  var regexCache = {};

  function lang() {
    return document.documentElement.lang || 'ru';
  }

  function t(key, fallback) {
    var text = window.ROS && window.ROS.t(key);
    return text || fallback || '';
  }

  function local(field) {
    return field ? field[lang()] || field.ru || '' : '';
  }

  function regexFor(term) {
    var key = term.id + ':' + lang();
    if (!(key in regexCache)) {
      var list = term.match && term.match[lang()];
      // Граница слова для любых алфавитов: до и после совпадения не должно быть букв.
      // Слово сразу после кавычки — обычно название вкладки («Роверы»), а не термин.
      regexCache[key] = list && list.length ? new RegExp('(?<![\\p{L}\\p{N}«“"])(?:' + list.join('|') + ')(?![\\p{L}\\p{N}])', 'iu') : null;
    }
    return regexCache[key];
  }

  /* ---------- Всплывающее объяснение ---------- */

  var pop = document.createElement('div');
  pop.className = 'gloss-pop';
  pop.id = 'gloss-pop';
  pop.setAttribute('role', 'dialog');
  pop.hidden = true;
  document.body.appendChild(pop);
  var openFor = null;

  function close() {
    if (openFor) {
      openFor.setAttribute('aria-expanded', 'false');
    }
    openFor = null;
    pop.hidden = true;
  }

  function open(button) {
    var term = terms.filter(function (x) { return x.id === button.getAttribute('data-term'); })[0];
    if (!term) {
      return;
    }
    if (openFor === button) {
      close();
      return;
    }
    close();
    pop.innerHTML = '';
    var title = document.createElement('p');
    title.className = 'gloss-pop-title';
    title.textContent = local(term.title);
    pop.appendChild(title);
    var text = document.createElement('p');
    text.textContent = local(term.text);
    pop.appendChild(text);
    var src = document.createElement('p');
    src.className = 'gloss-pop-source';
    src.appendChild(document.createTextNode(t('glossary.source', 'Источник:') + ' '));
    var a = document.createElement('a');
    a.className = 'ext-link';
    a.href = term.source.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = term.source.title;
    var hidden = document.createElement('span');
    hidden.className = 'visually-hidden';
    hidden.textContent = t('common.newTab', ' (откроется в новой вкладке)');
    a.appendChild(hidden);
    src.appendChild(a);
    pop.appendChild(src);
    pop.setAttribute('aria-label', local(term.title));
    // В модальном окне («Подробнее») всё вне окна недоступно, поэтому подсказка вставляется в само окно.
    var host = button.closest('dialog') || document.body;
    if (pop.parentNode !== host) {
      host.appendChild(pop);
    }
    pop.hidden = false;

    // Под кнопкой (или над ней, если внизу мало места), не выходя за край окна.
    var r = button.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var width = Math.min(340, vw - 16);
    pop.style.width = width + 'px';
    pop.style.left = Math.max(8, Math.min(r.left, vw - width - 8)) + 'px';
    var below = r.bottom + 6;
    var height = pop.offsetHeight;
    pop.style.top = (below + height > window.innerHeight - 8 && r.top - height - 6 > 8 ? r.top - height - 6 : below) + 'px';
    button.setAttribute('aria-expanded', 'true');
    openFor = button;
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.gloss-term');
    if (button) {
      open(button);
      return;
    }
    if (openFor && !pop.contains(event.target)) {
      close();
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && openFor) {
      var button = openFor;
      close();
      button.focus();
    }
  });
  window.addEventListener('resize', close);
  // Подсказка закреплена относительно окна: при прокрутке закрываем её, чтобы она не «отрывалась» от слова.
  document.addEventListener('scroll', function (event) {
    if (openFor && !pop.contains(event.target)) {
      close();
    }
  }, true);

  /* ---------- Разметка терминов ---------- */

  // Тексты, в которых можно отмечать термины. Список собирается один раз за проход, а не для каждого термина.
  function textNodes() {
    var walker = document.createTreeWalker(main, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          return node.nodeValue.trim() && node.parentElement.closest(BLOCKS) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
        // Скрытые блоки (свёрнутые панели, неактивные шаги) не считаются.
        return node.matches(SKIP) || node.matches('[hidden], dialog:not([open]), details:not([open])')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
      }
    });
    var list = [];
    while (walker.nextNode()) {
      list.push(walker.currentNode);
    }
    return list;
  }

  function wrapFirst(term, nodes) {
    var re = regexFor(term);
    var index = re ? nodes.findIndex(function (text) { return re.test(text.nodeValue); }) : -1;
    if (index === -1) {
      return;
    }
    var node = nodes[index];
    var match = re.exec(node.nodeValue);
    var rest = node.splitText(match.index);
    var tail = rest.splitText(match[0].length);
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'gloss-term';
    button.setAttribute('data-term', term.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'gloss-pop');
    button.textContent = rest.nodeValue;
    var hint = document.createElement('span');
    hint.className = 'visually-hidden';
    hint.textContent = ' — ' + t('glossary.what', 'что это?');
    button.appendChild(hint);
    rest.parentNode.replaceChild(button, rest);
    nodes.splice(index, 1, node, tail);
  }

  var busy = false;
  var timer = null;

  function run() {
    busy = true;
    try {
      var done = {};
      main.querySelectorAll('.gloss-term').forEach(function (button) { done[button.getAttribute('data-term')] = true; });
      var nodes = textNodes();
      terms.forEach(function (term) {
        if (!done[term.id]) {
          wrapFirst(term, nodes);
        }
      });
    } finally {
      busy = false;
    }
  }

  function schedule() {
    if (busy) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(run, 250);
  }

  // Смена языка: старые кнопки удаляются вместе с переведённым текстом, regex — для нового языка.
  document.addEventListener('ros:langchange', function () {
    close();
    main.querySelectorAll('.gloss-term').forEach(function (b) {
      b.replaceWith(document.createTextNode(b.firstChild ? b.firstChild.nodeValue : ''));
    });
    schedule();
  });
  if (typeof MutationObserver === 'function') {
    new MutationObserver(function (records) {
      if (busy) {
        return;
      }
      var ours = records.every(function (r) {
        return r.target.closest && r.target.closest('.gloss-term, .gloss-pop');
      });
      if (!ours) {
        schedule();
      }
    }).observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  }
  schedule();
})();
