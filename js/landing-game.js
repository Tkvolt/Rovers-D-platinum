/*
 * Rovers of Solar System — игра «Семь минут ужаса» (game.html; аварии — failures.html).
 *
 * Игрок — бортовой компьютер аппарата вроде Perseverance: сигнал до Земли идёт около 11 минут,
 * поэтому решения на спуске аппарат принимает сам. На каждом из 8 этапов — время, высота,
 * скорость и 2–3 варианта действия. Ошибка — авария с объяснением; если похожая беда случилась
 * с настоящим аппаратом, есть ссылка на его расследование на этой же странице.
 *
 * Этапы и числа — по пресс-киту JPL о посадке Perseverance (2021). Ситуации со сбоем датчиков
 * (этапы 5 и 6) придуманы для игры и помечены так; их последствия описаны по расследованиям аварий
 * из data/failures.json. Игра пошаговая, без таймера: управлять можно с клавиатуры.
 * Мягкая посадка ставит ros-landing-game = '1' (значок «Мягкая посадка», js/progress.js).
 */
(function () {
  'use strict';

  var root = document.getElementById('landing-game-app');
  if (!root) {
    return;
  }

  var STORE_KEY = 'ros-landing-game';
  function T(ru, kk, en) { return { ru: ru, kk: kk, en: en }; }

  var UI = {
    start: T('Начать спуск', 'Түсуді бастау', 'Start the descent'),
    again: T('Попробовать снова', 'Қайта байқап көру', 'Try again'),
    stage: T('Этап {n} из {total}', '{total} кезеңнің {n}-і', 'Stage {n} of {total}'),
    time: T('Время', 'Уақыт', 'Time'),
    altitude: T('Высота', 'Биіктік', 'Altitude'),
    speed: T('Скорость', 'Жылдамдық', 'Speed'),
    choose: T('Что делаешь?', 'Не істейсің?', 'What do you do?'),
    correct: T('Верно!', 'Дұрыс!', 'Correct!'),
    next: T('Дальше', 'Әрі қарай', 'Next'),
    crash: T('Авария', 'Апат', 'Crash'),
    real: T('Так было на самом деле:', 'Шын мәнінде былай болған:', 'This really happened:'),
    openCase: T('открыть расследование', 'тергеуді ашу', 'open the investigation'),
    gameSituation: T('Игровая ситуация', 'Ойын жағдайы', 'Game situation'),
    winTitle: T('Мягкая посадка!', 'Жұмсақ қону!', 'Soft landing!'),
    winText: T('Колёса на грунте, тросы перерезаны, платформа улетела в сторону. Примерно так 18 февраля 2021 года сел Perseverance — и всё это время на Земле ещё ничего не знали: сигнал шёл около 11 минут.',
      'Дөңгелектер топырақта, арқандар кесілді, платформа шетке ұшып кетті. Perseverance 2021 жылғы 18 ақпанда шамамен осылай қонды — ал Жерде бұл кезде әлі ештеңе білмеді: сигнал шамамен 11 минут жүрді.',
      'Wheels on the ground, cables cut, the platform flew off. That is roughly how Perseverance landed on 18 February 2021 — and Earth did not know yet: the signal took about 11 minutes.'),
    badge: T('Значок «Мягкая посадка» засчитан — он виден в «Профиле».', '«Жұмсақ қону» белгісі есептелді — ол «Профильде» көрінеді.', 'The “Soft landing” badge is yours — see it in your Profile.')
  };

  // correct — индекс верного варианта; варианты перемешиваются при каждом показе.
  var STAGES = [
    {
      time: T('за 10 мин до входа', 'кіруге 10 мин қалғанда', '10 min before entry'), alt: null, speed: null,
      text: T('До атмосферы Марса 10 минут. Перелётная ступень довезла тебя от Земли. Что с ней сделать?',
        'Марс атмосферасына 10 минут қалды. Ұшу сатысы сені Жерден жеткізді. Онымен не істеу керек?',
        'Ten minutes to the Martian atmosphere. The cruise stage brought you from Earth. What do you do with it?'),
      options: [
        T('Отделить ступень: дальше летит только капсула', 'Сатыны бөлу: әрі қарай тек капсула ұшады', 'Separate it: only the capsule flies on'),
        T('Оставить ступень: её панели пригодятся внизу', 'Сатыны қалдыру: оның панельдері төменде керек', 'Keep it: its panels will help below')
      ],
      correct: 0,
      fail: T('По плану JPL перелётную ступень сбрасывают за 10 минут до входа в атмосферу. Игра засчитывает аварию.',
        'JPL жоспары бойынша ұшу сатысы атмосфераға кіруге 10 минут қалғанда тасталады. Ойын апат деп санайды.',
        'In JPL’s plan the cruise stage is dropped 10 minutes before entry. The game counts this as a crash.')
    },
    {
      time: T('вход в атмосферу', 'атмосфераға кіру', 'atmospheric entry'), alt: null, speed: T('≈ 19 500 км/ч', '≈ 19 500 км/сағ', '≈ 19,500 km/h'),
      text: T('Капсула врезается в верхние слои атмосферы. Через ~75 секунд будет пик нагрева: поверхность экрана раскалится примерно до 1300 °C. Как держать капсулу?',
        'Капсула атмосфераның жоғарғы қабаттарына кірді. ~75 секундтан кейін қызу шыңы болады: экран беті шамамен 1300 °C-қа дейін қызады. Капсуланы қалай ұстау керек?',
        'The capsule slams into the upper atmosphere. Peak heating comes in ~75 seconds: the shield surface will reach about 1,300 °C. How do you hold the capsule?'),
      options: [
        T('Теплозащитным экраном вперёд, по расчётной траектории', 'Жылу қорғаныс экранымен алға, есептік траекториямен', 'Heat shield first, on the planned path'),
        T('Развернуть боком и войти круче, чтобы быстрее тормозить', 'Бүйірімен бұрып, тезірек тежеу үшін тік кіру', 'Turn sideways and dive steeper to brake faster')
      ],
      correct: 0,
      fail: T('Слишком крутой вход — и парашют уже не спасёт.', 'Тым тік кіру — енді парашют құтқармайды.', 'Too steep an entry — the parachute can no longer save you.'),
      real: { id: 'mars-2', name: T('«Марс-2» (1971)', '«Марс-2» (1971)', 'Mars 2 (1971)'),
        text: T('программа развернула аппарат неправильно, вход вышел слишком крутым, и парашют не раскрылся.',
          'бағдарлама аппаратты дұрыс бұрмады, кіру тым тік болды, парашют ашылмады.',
          'the software turned the lander the wrong way, the entry was too steep and the parachute did not open.') }
    },
    {
      time: T('≈ 240 с после входа', 'кіргеннен кейін ≈ 240 с', '≈ 240 s after entry'), alt: T('≈ 11 км', '≈ 11 км', '≈ 11 km'), speed: T('≈ 1500 км/ч', '≈ 1500 км/сағ', '≈ 1,500 km/h'),
      text: T('Атмосфера уже погасила бо́льшую часть скорости. Когда раскрыть парашют?', 'Атмосфера жылдамдықтың көп бөлігін сөндірді. Парашютті қашан ашу керек?', 'The atmosphere has taken off most of your speed. When do you open the parachute?'),
      options: [
        T('Сейчас: высота около 11 км, скорость около 1500 км/ч', 'Қазір: биіктік шамамен 11 км, жылдамдық шамамен 1500 км/сағ', 'Now: about 11 km up, about 1,500 km/h'),
        T('Позже, на высоте 1 км, чтобы не снесло ветром', 'Кейін, 1 км биіктікте, жел ұшырмас үшін', 'Later, at 1 km, so the wind does not blow you away'),
        T('Раньше, сразу при входе, на полной скорости', 'Ертерек, кірген бойда, толық жылдамдықта', 'Earlier, right at entry, at full speed')
      ],
      correct: 0,
      fail: T('По плану JPL парашют раскрывается примерно через 240 секунд после входа, на высоте около 11 км и скорости около 1500 км/ч. Слишком рано или слишком поздно — игра засчитывает аварию.',
        'JPL жоспары бойынша парашют кіргеннен кейін шамамен 240 секундта, шамамен 11 км биіктікте және шамамен 1500 км/сағ жылдамдықта ашылады. Тым ерте не тым кеш — ойын апат деп санайды.',
        'In JPL’s plan the parachute opens about 240 seconds after entry, at about 11 km and about 1,500 km/h. Too early or too late — the game counts a crash.')
    },
    {
      time: T('через 20 с после парашюта', 'парашюттан 20 с кейін', '20 s after the parachute'), alt: T('≈ 7–8 км', '≈ 7–8 км', '≈ 7–8 km'), speed: null,
      text: T('Парашют раскрыт. Под тобой всё ещё теплозащитный экран. Что дальше?', 'Парашют ашылды. Астыңда әлі жылу қорғаныс экраны тұр. Әрі қарай не?', 'The parachute is open. The heat shield is still under you. What next?'),
      options: [
        T('Сбросить экран, чтобы радар начал мерить высоту', 'Радар биіктікті өлшей бастауы үшін экранды тастау', 'Drop the shield so the radar can measure altitude'),
        T('Оставить экран до самой земли: он защитит от камней', 'Экранды жерге дейін қалдыру: ол тастардан қорғайды', 'Keep the shield to the ground: it protects from rocks')
      ],
      correct: 0,
      fail: T('По плану JPL экран сбрасывают через 20 секунд после раскрытия парашюта, и радар работает с этого момента до самой посадки. Без радара ты не знаешь высоту — авария.',
        'JPL жоспары бойынша экран парашют ашылғаннан 20 секундтан кейін тасталады, ал радар осы сәттен қонуға дейін жұмыс істейді. Радарсыз биіктікті білмейсің — апат.',
        'In JPL’s plan the shield drops 20 seconds after the parachute opens, and the radar works from then to touchdown. Without radar you do not know your altitude — crash.')
    },
    {
      game: true,
      time: T('спуск на парашюте', 'парашютпен түсу', 'parachute descent'), alt: T('радар: ≈ 3,7 км', 'радар: ≈ 3,7 км', 'radar: ≈ 3.7 km'), speed: null,
      text: T('Капсулу сильно раскачивает. Датчик вращения на миг выдал невозможное значение, и расчёт ориентации говорит: «ты уже под поверхностью». Радар показывает около 3,7 км.',
        'Капсула қатты тербеледі. Айналу датчигі бір сәтке мүмкін емес мән берді, ал бағдар есебі: «сен беттің астындасың» дейді. Радар шамамен 3,7 км көрсетеді.',
        'The capsule swings hard. The rotation sensor briefly gave an impossible value, and the attitude estimate says “you are below the surface”. The radar shows about 3.7 km.'),
      options: [
        T('Сверить с радаром: высота 3,7 км, продолжать спуск', 'Радармен салыстыру: биіктік 3,7 км, түсуді жалғастыру', 'Check against the radar: 3.7 km up, keep descending'),
        T('Поверить расчёту: отстрелить парашют и сесть', 'Есепке сену: парашютті атып, қону', 'Trust the estimate: cut the parachute and land')
      ],
      correct: 0,
      fail: T('Ты выключил всё на высоте нескольких километров и упал.', 'Сен бәрін бірнеше шақырым биіктікте өшіріп, құладың.', 'You shut everything down kilometres up and fell.'),
      real: { id: 'schiaparelli', name: T('Schiaparelli (2016)', 'Schiaparelli (2016)', 'Schiaparelli (2016)'),
        text: T('после раскрытия парашюта датчик вращения ненадолго зашкалил, программа решила, что аппарат ниже поверхности, отстрелила парашют, и он упал примерно с 3,7 км.',
          'парашют ашылғаннан кейін айналу датчигі біраз уақыт шегінен асты, бағдарлама аппарат беттен төмен деп шешіп, парашютті атты, ол шамамен 3,7 км-ден құлады.',
          'after the parachute opened, the rotation sensor briefly saturated, the software decided it was below the surface, released the parachute, and it fell from about 3.7 km.') }
    },
    {
      game: true,
      time: T('навигация по рельефу', 'жер бедері бойынша навигация', 'terrain-relative navigation'), alt: T('≈ 3 км', '≈ 3 км', '≈ 3 km'), speed: null,
      text: T('Камера сверяет снимки с картой и ищет безопасную площадку. Под тобой край кратера: радар вдруг показал, что до земли стало на несколько километров больше.',
        'Камера суреттерді картамен салыстырып, қауіпсіз алаң іздейді. Астыңда кратер шеті: радар кенет жерге дейін бірнеше шақырым көбейгенін көрсетті.',
        'The camera matches images to a map to find a safe spot. Below you is a crater rim: the radar suddenly shows several more kilometres to the ground.'),
      options: [
        T('Поверить радару: это рельеф, обрыв у края кратера', 'Радарға сену: бұл жер бедері, кратер шетіндегі жар', 'Trust the radar: it is terrain, a cliff at the crater rim'),
        T('Отбросить скачок как ошибку и считать по старой высоте', 'Секіруді қате деп тастап, ескі биіктікпен есептеу', 'Discard the jump as an error and use the old altitude')
      ],
      correct: 0,
      fail: T('Ты считал, что уже у земли, и сжёг топливо раньше времени.', 'Сен жерге жеттім деп ойлап, отынды мерзімінен бұрын жағып алдың.', 'You thought you were near the ground and burned your fuel too early.'),
      real: { id: 'hakuto-r-m1', name: T('HAKUTO-R Mission 1 (2023)', 'HAKUTO-R Mission 1 (2023)', 'HAKUTO-R Mission 1 (2023)'),
        text: T('над обрывом на краю кратера программа приняла настоящий скачок высоты за ошибку датчика; аппарат снижался, пока не кончилось топливо, и упал.',
          'кратер шетіндегі жар үстінде бағдарлама биіктіктің нақты секіруін датчик қатесі деп қабылдады; аппарат отын таусылғанша түсіп, құлады.',
          'over a cliff at a crater rim the software took a real altitude jump for a sensor error; the lander descended until its fuel ran out and fell.') }
    },
    {
      time: T('отделение от парашюта', 'парашюттан бөліну', 'leaving the parachute'), alt: T('≈ 2,1 км', '≈ 2,1 км', '≈ 2.1 km'), speed: T('≈ 306 км/ч', '≈ 306 км/сағ', '≈ 306 km/h'),
      text: T('На парашюте ты всё ещё летишь около 300 км/ч. Как тормозить дальше?', 'Парашютпен әлі шамамен 300 км/сағ ұшып келесің. Әрі қарай қалай тежеу керек?', 'On the parachute you are still doing about 300 km/h. How do you brake from here?'),
      options: [
        T('Отделиться от парашюта и включить тормозные двигатели', 'Парашюттан бөлініп, тежегіш қозғалтқыштарды қосу', 'Leave the parachute and fire the braking engines'),
        T('Висеть на парашюте до земли и не включать двигатели', 'Жерге дейін парашютте ілініп, қозғалтқыштарды қоспау', 'Stay on the parachute to the ground, engines off')
      ],
      correct: 0,
      fail: T('Атмосфера Марса очень разрежённая, и одного парашюта мало. По плану JPL на высоте около 2,1 км аппарат отделяется от задней оболочки с парашютом и тормозит двигателями.',
        'Марс атмосферасы өте сирек, бір парашют жеткіліксіз. JPL жоспары бойынша шамамен 2,1 км биіктікте аппарат парашюты бар артқы қабықтан бөлініп, қозғалтқыштармен тежейді.',
        'The Martian atmosphere is very thin, and a parachute alone is not enough. In JPL’s plan, at about 2.1 km the lander leaves the backshell and parachute and brakes with engines.')
    },
    {
      time: T('«небесный кран»', '«аспан краны»', 'sky crane'), alt: T('≈ 20 м', '≈ 20 м', '≈ 20 m'), speed: T('≈ 2,7 км/ч', '≈ 2,7 км/сағ', '≈ 2.7 km/h'),
      text: T('Платформа с двигателями почти зависла над площадкой. Как поставить ровер на грунт?', 'Қозғалтқышы бар платформа алаң үстінде қалықтап тұр. Роверді топыраққа қалай қою керек?', 'The engine platform is almost hovering over the site. How do you put the rover on the ground?'),
      options: [
        T('Опустить на тросах на 7,6 м, после касания перерезать', 'Арқанмен 7,6 м түсіріп, жанасқаннан кейін кесу', 'Lower it 7.6 m on cables, cut them after touchdown'),
        T('Перерезать тросы сразу, прямо с высоты 20 метров', 'Арқандарды бірден, тура 20 метр биіктіктен кесу', 'Cut the cables right away, straight from 20 m up'),
        T('Посадить платформу на грунт вместе с ровером', 'Платформаны ровермен бірге топыраққа қондыру', 'Land the platform on the ground with the rover')
      ],
      correct: 0,
      fail: T('По плану JPL платформа на высоте около 20 м опускает ровер на тросах на 7,6 м, тросы перерезаются только после касания, а платформа улетает и падает в стороне.',
        'JPL жоспары бойынша платформа шамамен 20 м биіктікте роверді арқанмен 7,6 м түсіреді, арқандар тек жанасудан кейін кесіледі, ал платформа ұшып кетіп, шетке құлайды.',
        'In JPL’s plan the platform, at about 20 m, lowers the rover 7.6 m on cables; the cables are cut only after touchdown, and the platform flies off to crash at a distance.')
    }
  ];

  var state = { phase: 'intro', stage: 0, order: null, answered: null };

  function lang() {
    return document.documentElement.lang || 'ru';
  }
  function L(field) {
    return field ? field[lang()] || field.ru : '';
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) {
      n.className = cls;
    }
    if (text) {
      n.textContent = text;
    }
    return n;
  }
  function fill(s, map) {
    return s.replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }

  function shuffle(n) {
    var a = [];
    for (var i = 0; i < n; i += 1) {
      a.push(i);
    }
    for (var j = a.length - 1; j > 0; j -= 1) {
      var k = Math.floor(Math.random() * (j + 1));
      var x = a[j]; a[j] = a[k]; a[k] = x;
    }
    return a;
  }

  function telemetry(stage) {
    var dl = el('dl', 'lg-telemetry');
    [['time', stage.time], ['altitude', stage.alt], ['speed', stage.speed]].forEach(function (row) {
      var div = el('div');
      div.appendChild(el('dt', '', L(UI[row[0]])));
      div.appendChild(el('dd', '', row[1] ? L(row[1]) : '—'));
      dl.appendChild(div);
    });
    return dl;
  }

  function button(text, cls, onClick) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function startGame() {
    state = { phase: 'play', stage: 0, order: shuffle(STAGES[0].options.length), answered: null };
    render(true);
  }

  function choose(index) {
    var stage = STAGES[state.stage];
    state.answered = index;
    state.phase = index === stage.correct ? 'right' : 'crash';
    render(true);
  }

  function nextStage() {
    if (state.stage + 1 >= STAGES.length) {
      state.phase = 'win';
      try {
        window.localStorage.setItem(STORE_KEY, '1');
      } catch (error) {
        /* хранилище недоступно — значок просто не сохранится */
      }
      document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'soft_landing' } }));
    } else {
      state.stage += 1;
      state.phase = 'play';
      state.answered = null;
      state.order = shuffle(STAGES[state.stage].options.length);
    }
    render(true);
  }

  function render(moveFocus) {
    root.innerHTML = '';
    var focusTarget = null;

    if (state.phase === 'intro') {
      var startBtn = button(L(UI.start), 'btn btn-primary', startGame);
      root.appendChild(startBtn);
      return;
    }

    if (state.phase === 'win') {
      var win = el('div', 'lg-result lg-win');
      var h = el('h3', '', L(UI.winTitle));
      h.tabIndex = -1;
      win.appendChild(h);
      win.appendChild(el('p', '', L(UI.winText)));
      win.appendChild(el('p', 'lg-badge', L(UI.badge)));
      win.appendChild(button(L(UI.again), 'btn btn-ghost', startGame));
      root.appendChild(win);
      if (moveFocus) {
        h.focus();
      }
      return;
    }

    var stage = STAGES[state.stage];
    var progress = el('p', 'lg-progress', fill(L(UI.stage), { n: state.stage + 1, total: STAGES.length }));
    root.appendChild(progress);
    var bar = el('progress', 'lg-bar');
    bar.max = STAGES.length;
    bar.value = state.stage + (state.phase === 'play' ? 0 : 1);
    bar.setAttribute('aria-hidden', 'true');
    root.appendChild(bar);
    root.appendChild(telemetry(stage));
    if (stage.game) {
      root.appendChild(el('p', 'badge lg-game-tag', L(UI.gameSituation)));
    }
    var situation = el('p', 'lg-situation', L(stage.text));
    situation.tabIndex = -1;
    root.appendChild(situation);
    focusTarget = situation;

    var group = el('div', 'lg-options');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', L(UI.choose));
    state.order.forEach(function (i) {
      var b = button(L(stage.options[i]), 'btn lg-option', function () { choose(i); });
      if (state.phase !== 'play') {
        b.disabled = true;
        if (i === stage.correct) {
          b.classList.add('is-right');
        } else if (i === state.answered) {
          b.classList.add('is-wrong');
        }
      }
      group.appendChild(b);
    });
    root.appendChild(group);

    if (state.phase === 'right') {
      var ok = el('div', 'lg-result lg-ok');
      ok.setAttribute('role', 'status');
      var okTitle = el('p', 'lg-result-title', '✓ ' + L(UI.correct));
      ok.appendChild(okTitle);
      var nextBtn = button(L(UI.next), 'btn btn-primary', nextStage);
      ok.appendChild(nextBtn);
      root.appendChild(ok);
      focusTarget = nextBtn;
    } else if (state.phase === 'crash') {
      var bad = el('div', 'lg-result lg-crash');
      var badTitle = el('h3', '', '✕ ' + L(UI.crash));
      badTitle.tabIndex = -1;
      bad.appendChild(badTitle);
      bad.appendChild(el('p', '', L(stage.fail)));
      if (stage.real) {
        var p = el('p', 'lg-real');
        p.appendChild(el('strong', '', L(UI.real) + ' '));
        p.appendChild(document.createTextNode(L(stage.real.name) + ' — ' + L(stage.real.text) + ' '));
        var a = el('a', '', L(UI.openCase));
        a.href = 'failures.html#failure-' + stage.real.id;
        p.appendChild(a);
        bad.appendChild(p);
      }
      bad.appendChild(button(L(UI.again), 'btn btn-primary', startGame));
      root.appendChild(bad);
      focusTarget = badTitle;
    }
    if (moveFocus && focusTarget) {
      focusTarget.focus();
    }
  }

  document.addEventListener('ros:langchange', function () { render(false); });
  render(false);
})();
