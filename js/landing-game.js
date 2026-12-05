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
 * из data/failures.json. Управлять можно с клавиатуры.
 *
 * Таймер на решение (25 с, 12 с или без таймера — выбирается перед стартом, WCAG 2.2.1): не успел —
 * компьютер не принял решение, это авария. Пока вкладка скрыта, таймер стоит.
 * «Трансляция» — условная схема спуска (SVG), часы эфира и журнал бортового компьютера.
 * Схему рисует игра: это не видео с аппарата, и так подписано над ней. Движение отключается
 * при prefers-reduced-motion.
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
    badge: T('Значок «Мягкая посадка» засчитан — он виден в «Профиле».', '«Жұмсақ қону» белгісі есептелді — ол «Профильде» көрінеді.', 'The “Soft landing” badge is yours — see it in your Profile.'),
    live: T('ЭФИР', 'ЭФИР', 'LIVE'),
    liveNote: T('Условная трансляция: схему рисует игра, это не видео с аппарата.', 'Шартты трансляция: сызбаны ойын салады, бұл аппараттан түсірілген видео емес.', 'Simulated feed: the game draws this diagram; it is not video from the spacecraft.'),
    sceneLabel: T('Схема спуска: {time}', 'Түсу сызбасы: {time}', 'Descent diagram: {time}'),
    timerLegend: T('Таймер на решение', 'Шешім таймері', 'Decision timer'),
    timerNormal: T('Обычный — 25 секунд', 'Қалыпты — 25 секунд', 'Normal — 25 seconds'),
    timerHard: T('Сложный — 12 секунд', 'Қиын — 12 секунд', 'Hard — 12 seconds'),
    timerOff: T('Без таймера', 'Таймерсіз', 'No timer'),
    changeTimer: T('Сменить таймер', 'Таймерді ауыстыру', 'Change the timer'),
    timerHint: T('Не успел выбрать — бортовой компьютер не принял решение, и это авария. Таймер можно отключить.',
      'Таңдап үлгермесең — борттық компьютер шешім қабылдамады, бұл апат. Таймерді өшіруге болады.',
      'If you do not choose in time, the on-board computer made no decision, and that is a crash. You can turn the timer off.'),
    secondsLeft: T('Осталось {s} с', '{s} с қалды', '{s} s left'),
    hurry: T('Осталось 5 секунд!', '5 секунд қалды!', '5 seconds left!'),
    rightShown: T('Верный вариант подсвечен зелёной рамкой.', 'Дұрыс нұсқа жасыл жиекпен белгіленген.', 'The right choice is outlined in green.'),
    timeUp: T('Время вышло: бортовой компьютер не принял решение.', 'Уақыт бітті: борттық компьютер шешім қабылдамады.', 'Time is up: the on-board computer made no decision.'),
    logTitle: T('Журнал бортового компьютера', 'Борттық компьютер журналы', 'On-board computer log'),
    logStart: T('начало спуска; сигнал до Земли идёт около 11 минут', 'түсу басталды; Жерге сигнал шамамен 11 минут жүреді', 'descent started; the signal takes about 11 minutes to reach Earth'),
    logStage: T('этап {n}: {time}', '{n}-кезең: {time}', 'stage {n}: {time}'),
    logAlt: T('высота {v}', 'биіктік {v}', 'altitude {v}'),
    logSpeed: T('скорость {v}', 'жылдамдық {v}', 'speed {v}'),
    logOk: T('решение принято, этап пройден', 'шешім қабылданды, кезең өтті', 'decision made, stage passed'),
    logCrash: T('потеря сигнала', 'сигнал жоғалды', 'signal lost'),
    logTimeout: T('нет решения — время вышло', 'шешім жоқ — уақыт бітті', 'no decision — time ran out'),
    logLanded: T('касание! ровер на грунте', 'жанасу! ровер топырақта', 'touchdown! the rover is on the ground')
  };

  // Вид схемы на каждом этапе и положение аппарата по высоте (0 — верх кадра, 1 — грунт). Условно.
  var SCENES = ['cruise', 'entry', 'entry', 'shield', 'chute', 'chute', 'powered', 'crane'];
  var DEPTH = [0.1, 0.22, 0.34, 0.44, 0.52, 0.58, 0.7, 0.78];
  var TIMERS = { normal: 25, hard: 12, off: 0 };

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

  var timerMode = 'normal';
  var state = { phase: 'intro' };
  var tick = null;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  function button(text, cls, onClick) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  /* ---------- Часы эфира и журнал ---------- */

  function elapsed() {
    return Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
  }
  function clock(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return 'T+' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  // Запись журнала хранит функцию, чтобы при смене языка текст перевёлся.
  function log(text) {
    state.log.push({ t: elapsed(), text: text });
  }
  function logStage() {
    var stage = STAGES[state.stage];
    var n = state.stage + 1;
    log(function () { return fill(L(UI.logStage), { n: n, time: L(stage.time) }); });
    if (stage.alt || stage.speed) {
      log(function () {
        var parts = [];
        if (stage.alt) { parts.push(fill(L(UI.logAlt), { v: L(stage.alt) })); }
        if (stage.speed) { parts.push(fill(L(UI.logSpeed), { v: L(stage.speed) })); }
        return parts.join(' · ');
      });
    }
  }

  /* ---------- Условная схема спуска (SVG) ---------- */

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) {
      parent.appendChild(n);
    }
    return n;
  }

  function capsule(g, x, y) {
    svg('path', { d: 'M' + (x - 14) + ' ' + (y + 8) + ' L' + (x - 7) + ' ' + (y - 10) + ' L' + (x + 7) + ' ' + (y - 10) + ' L' + (x + 14) + ' ' + (y + 8) + ' Z', 'class': 'sc-body' }, g);
  }
  function shield(g, x, y, cls) {
    svg('path', { d: 'M' + (x - 17) + ' ' + y + ' Q' + x + ' ' + (y + 9) + ' ' + (x + 17) + ' ' + y + ' Z', 'class': cls || 'sc-shield' }, g);
  }
  function chute(g, x, y) {
    svg('path', { d: 'M' + (x - 34) + ' ' + (y - 40) + ' Q' + x + ' ' + (y - 78) + ' ' + (x + 34) + ' ' + (y - 40) + ' Z', 'class': 'sc-chute' }, g);
    [-34, -12, 12, 34].forEach(function (dx) {
      svg('line', { x1: x + dx, y1: y - 40, x2: x + dx / 6, y2: y - 10, 'class': 'sc-line' }, g);
    });
  }
  function flames(g, x, y, spread) {
    [-spread, spread].forEach(function (dx) {
      svg('path', { d: 'M' + (x + dx - 3) + ' ' + y + ' L' + (x + dx) + ' ' + (y + 14) + ' L' + (x + dx + 3) + ' ' + y + ' Z', 'class': 'sc-flame' }, g);
    });
  }
  function rover(g, x, y) {
    svg('rect', { x: x - 11, y: y - 9, width: 22, height: 7, rx: 1.5, 'class': 'sc-rover' }, g);
    svg('line', { x1: x + 6, y1: y - 9, x2: x + 6, y2: y - 17, 'class': 'sc-line' }, g);
    [-8, 0, 8].forEach(function (dx) { svg('circle', { cx: x + dx, cy: y, r: 2.6, 'class': 'sc-wheel' }, g); });
  }

  function scene(kind, depth, outcome) {
    var W = 320;
    var H = 180;
    var GROUND = 158;
    var root2 = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'lg-scene-svg', focusable: 'false' });
    var defs = svg('defs', {}, root2);
    var grad = svg('linearGradient', { id: 'lg-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svg('stop', { offset: '0', 'stop-color': '#05070f' }, grad);
    svg('stop', { offset: '0.55', 'stop-color': '#3a1d16' }, grad);
    svg('stop', { offset: '1', 'stop-color': '#b5603a' }, grad);
    svg('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#lg-sky)' }, root2);
    [[24, 14], [70, 30], [130, 10], [205, 24], [262, 12], [300, 40], [45, 52]].forEach(function (p) {
      svg('circle', { cx: p[0], cy: p[1], r: 0.9, 'class': 'sc-star' }, root2);
    });
    svg('path', { d: 'M0 ' + GROUND + ' Q40 148 80 154 T170 150 T250 155 T320 149 L320 180 L0 180 Z', 'class': 'sc-ground' }, root2);

    var x = 160;
    var y = 18 + depth * (GROUND - 30);
    var craft = svg('g', { 'class': 'sc-craft' + (outcome ? '' : ' is-moving') }, root2);

    if (outcome === 'crash') {
      svg('circle', { cx: x, cy: GROUND - 4, r: 18, 'class': 'sc-impact' }, root2);
      svg('circle', { cx: x, cy: GROUND - 4, r: 9, 'class': 'sc-impact-core' }, root2);
      return root2;
    }
    if (outcome === 'win') {
      rover(craft, x, GROUND - 3);
      svg('path', { d: 'M262 40 l12 -4 l0 7 Z', 'class': 'sc-body' }, root2);
      flames(root2, 268, 43, 3);
      return root2;
    }
    if (kind === 'cruise') {
      svg('rect', { x: x - 30, y: y - 22, width: 60, height: 6, rx: 2, 'class': 'sc-panel' }, craft);
      capsule(craft, x, y);
      shield(craft, x, y + 8);
    } else if (kind === 'entry') {
      svg('path', { d: 'M' + (x - 20) + ' ' + (y + 6) + ' Q' + x + ' ' + (y + 30) + ' ' + (x + 20) + ' ' + (y + 6) + ' Z', 'class': 'sc-plasma' }, craft);
      capsule(craft, x, y);
      shield(craft, x, y + 8, 'sc-shield is-hot');
    } else if (kind === 'shield') {
      chute(craft, x, y);
      capsule(craft, x, y);
      shield(craft, x - 6, y + 30);
    } else if (kind === 'chute') {
      chute(craft, x, y);
      capsule(craft, x, y);
    } else if (kind === 'powered') {
      svg('path', { d: 'M' + (x + 40) + ' ' + (y - 52) + ' q14 -14 28 0 Z', 'class': 'sc-chute is-far' }, root2);
      svg('rect', { x: x - 16, y: y - 6, width: 32, height: 8, rx: 2, 'class': 'sc-body' }, craft);
      rover(craft, x, y + 10);
      flames(craft, x, y + 2, 13);
    } else if (kind === 'crane') {
      svg('rect', { x: x - 16, y: y - 6, width: 32, height: 8, rx: 2, 'class': 'sc-body' }, craft);
      flames(craft, x, y + 2, 13);
      var ry = Math.min(GROUND - 3, y + 34);
      svg('line', { x1: x - 6, y1: y + 2, x2: x - 6, y2: ry - 9, 'class': 'sc-cable' }, craft);
      svg('line', { x1: x + 6, y1: y + 2, x2: x + 6, y2: ry - 9, 'class': 'sc-cable' }, craft);
      rover(craft, x, ry);
    }
    return root2;
  }

  function broadcast(kind, depth, outcome, timeLabel) {
    var box = el('figure', 'lg-live');
    var head = el('div', 'lg-live-head');
    var tag = el('span', 'lg-live-tag', L(UI.live));
    tag.setAttribute('aria-hidden', 'true');
    head.appendChild(tag);
    var clk = el('span', 'lg-live-clock', clock(elapsed()));
    clk.setAttribute('aria-hidden', 'true');
    head.appendChild(clk);
    box.appendChild(head);
    var pic = scene(kind, depth, outcome);
    pic.setAttribute('role', 'img');
    pic.setAttribute('aria-label', fill(L(UI.sceneLabel), { time: timeLabel }));
    box.appendChild(pic);
    box.appendChild(el('figcaption', 'lg-live-note', L(UI.liveNote)));
    return { node: box, clock: clk };
  }

  function logView() {
    var wrap = el('section', 'lg-log');
    wrap.setAttribute('aria-label', L(UI.logTitle));
    wrap.appendChild(el('p', 'lg-log-title', L(UI.logTitle)));
    var list = el('ol', 'lg-log-list');
    state.log.slice(-6).forEach(function (row) {
      var li = el('li');
      li.appendChild(el('span', 'lg-log-time', clock(row.t)));
      li.appendChild(document.createTextNode(' ' + row.text()));
      list.appendChild(li);
    });
    wrap.appendChild(list);
    return wrap;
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

  /* ---------- Таймер ---------- */

  var refs = {};

  function stopTimer() {
    if (tick) {
      window.clearInterval(tick);
      tick = null;
    }
  }

  function startTimer() {
    stopTimer();
    var total = TIMERS[timerMode];
    state.remaining = total * 1000;
    state.deadline = total ? Date.now() + state.remaining : 0;
    state.warned = false;
    tick = window.setInterval(onTick, 200);
  }

  function onTick() {
    if (refs.clock) {
      refs.clock.textContent = clock(elapsed());
    }
    if (state.phase !== 'play' || !state.deadline || document.hidden) {
      return;
    }
    var left = Math.max(0, state.deadline - Date.now());
    state.remaining = left;
    var sec = Math.ceil(left / 1000);
    if (refs.timerBar) {
      refs.timerBar.value = left / 1000;
      refs.timerText.textContent = fill(L(UI.secondsLeft), { s: sec });
      refs.timerWrap.classList.toggle('is-low', sec <= 5);
    }
    if (sec <= 5 && !state.warned && refs.timerLive) {
      state.warned = true;
      refs.timerLive.textContent = L(UI.hurry);
    }
    if (left <= 0) {
      choose(-1);
    }
  }

  // Пока вкладка скрыта, время на решение не идёт.
  document.addEventListener('visibilitychange', function () {
    if (state.phase !== 'play' || !state.deadline) {
      return;
    }
    if (document.hidden) {
      state.remaining = Math.max(0, state.deadline - Date.now());
    } else {
      state.deadline = Date.now() + state.remaining;
    }
  });

  /* ---------- Ход игры ---------- */

  function startGame() {
    state = { phase: 'play', stage: 0, order: shuffle(STAGES[0].options.length), answered: null, startedAt: Date.now(), log: [] };
    log(function () { return L(UI.logStart); });
    logStage();
    render(true);
    startTimer();
  }

  // index = -1 — время вышло.
  function choose(index) {
    var stage = STAGES[state.stage];
    stopTimer();
    state.answered = index;
    state.timedOut = index === -1;
    state.phase = index === stage.correct ? 'right' : 'crash';
    if (state.phase === 'right') {
      log(function () { return L(UI.logOk); });
    } else {
      if (state.timedOut) {
        log(function () { return L(UI.logTimeout); });
      }
      log(function () { return L(UI.logCrash); });
    }
    render(true);
    tick = window.setInterval(onTick, 1000);   // часы эфира идут и между этапами
  }

  function nextStage() {
    stopTimer();
    if (state.stage + 1 >= STAGES.length) {
      state.phase = 'win';
      log(function () { return L(UI.logLanded); });
      try {
        window.localStorage.setItem(STORE_KEY, '1');
      } catch (error) {
        /* хранилище недоступно — значок просто не сохранится */
      }
      document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'soft_landing' } }));
      render(true);
      return;
    }
    state.stage += 1;
    state.phase = 'play';
    state.answered = null;
    state.timedOut = false;
    state.order = shuffle(STAGES[state.stage].options.length);
    logStage();
    render(true);
    startTimer();
  }

  function toIntro() {
    stopTimer();
    state = { phase: 'intro' };
    render(false);
    var first = root.querySelector('input[name="lg-timer"]:checked');
    if (first) {
      first.focus();
    }
  }

  function timerChoice() {
    var fs = el('fieldset', 'lg-timer-choice');
    fs.appendChild(el('legend', '', L(UI.timerLegend)));
    [['normal', UI.timerNormal], ['hard', UI.timerHard], ['off', UI.timerOff]].forEach(function (row) {
      var label = el('label', 'lg-timer-option');
      var input = el('input');
      input.type = 'radio';
      input.name = 'lg-timer';
      input.value = row[0];
      input.checked = timerMode === row[0];
      input.addEventListener('change', function () { timerMode = row[0]; });
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + L(row[1])));
      fs.appendChild(label);
    });
    fs.appendChild(el('p', 'hint', L(UI.timerHint)));
    return fs;
  }

  function render(moveFocus) {
    root.innerHTML = '';
    refs = {};
    var focusTarget = null;

    if (state.phase === 'intro') {
      root.appendChild(timerChoice());
      root.appendChild(button(L(UI.start), 'btn btn-primary', startGame));
      return;
    }

    // Порядок в разметке: трансляция, вопрос, журнал — на телефоне вопрос сразу под схемой.
    var layout = el('div', 'lg-layout');
    var side = el('div', 'lg-side');
    var mainCol = el('div', 'lg-main');
    var logSlot = el('div', 'lg-log-slot');
    layout.appendChild(side);
    layout.appendChild(mainCol);
    layout.appendChild(logSlot);
    root.appendChild(layout);

    if (state.phase === 'win') {
      var lastStage = STAGES[STAGES.length - 1];
      var bw = broadcast('crane', 1, 'win', L(lastStage.time));
      refs.clock = bw.clock;
      side.appendChild(bw.node);
      logSlot.appendChild(logView());
      var win = el('div', 'lg-result lg-win');
      var h = el('h3', '', L(UI.winTitle));
      h.tabIndex = -1;
      win.appendChild(h);
      win.appendChild(el('p', '', L(UI.winText)));
      win.appendChild(el('p', 'lg-badge', L(UI.badge)));
      win.appendChild(button(L(UI.again), 'btn btn-ghost', startGame));
      win.appendChild(button(L(UI.changeTimer), 'btn btn-ghost', toIntro));
      mainCol.appendChild(win);
      if (moveFocus) {
        h.focus();
      }
      return;
    }

    var stage = STAGES[state.stage];
    var outcome = state.phase === 'crash' ? 'crash' : null;
    var b = broadcast(SCENES[state.stage], DEPTH[state.stage], outcome, L(stage.time));
    refs.clock = b.clock;
    side.appendChild(b.node);
    logSlot.appendChild(logView());

    mainCol.appendChild(el('p', 'lg-progress', fill(L(UI.stage), { n: state.stage + 1, total: STAGES.length })));
    var bar = el('progress', 'lg-bar');
    bar.max = STAGES.length;
    bar.value = state.stage + (state.phase === 'play' ? 0 : 1);
    bar.setAttribute('aria-hidden', 'true');
    mainCol.appendChild(bar);
    mainCol.appendChild(telemetry(stage));
    if (stage.game) {
      mainCol.appendChild(el('p', 'badge lg-game-tag', L(UI.gameSituation)));
    }
    var situation = el('p', 'lg-situation', L(stage.text));
    situation.tabIndex = -1;
    mainCol.appendChild(situation);
    focusTarget = situation;

    if (state.phase === 'play' && TIMERS[timerMode]) {
      var tw = el('div', 'lg-timer');
      var tb = el('progress', 'lg-timer-bar');
      tb.max = TIMERS[timerMode];
      tb.value = (state.remaining || TIMERS[timerMode] * 1000) / 1000;
      tb.setAttribute('aria-hidden', 'true');
      var tt = el('p', 'lg-timer-text', fill(L(UI.secondsLeft), { s: Math.ceil((state.remaining || TIMERS[timerMode] * 1000) / 1000) }));
      tt.setAttribute('aria-hidden', 'true');
      var live = el('p', 'visually-hidden');
      live.setAttribute('role', 'status');
      tw.appendChild(tb);
      tw.appendChild(tt);
      tw.appendChild(live);
      mainCol.appendChild(tw);
      refs.timerWrap = tw;
      refs.timerBar = tb;
      refs.timerText = tt;
      refs.timerLive = live;
    }

    var group = el('div', 'lg-options');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', L(UI.choose));
    state.order.forEach(function (i) {
      var opt = button(L(stage.options[i]), 'btn lg-option', function () { choose(i); });
      if (state.phase !== 'play') {
        opt.disabled = true;
        if (i === stage.correct) {
          opt.classList.add('is-right');
        } else if (i === state.answered) {
          opt.classList.add('is-wrong');
        }
      }
      group.appendChild(opt);
    });
    mainCol.appendChild(group);

    if (state.phase === 'right') {
      var ok = el('div', 'lg-result lg-ok');
      ok.setAttribute('role', 'status');
      ok.appendChild(el('p', 'lg-result-title', '✓ ' + L(UI.correct)));
      var nextBtn = button(L(UI.next), 'btn btn-primary', nextStage);
      ok.appendChild(nextBtn);
      mainCol.appendChild(ok);
      focusTarget = nextBtn;
    } else if (state.phase === 'crash') {
      var bad = el('div', 'lg-result lg-crash');
      var badTitle = el('h3', '', '✕ ' + L(UI.crash));
      badTitle.tabIndex = -1;
      bad.appendChild(badTitle);
      if (state.timedOut) {
        bad.appendChild(el('p', 'lg-timeout', L(UI.timeUp)));
        bad.appendChild(el('p', '', L(UI.rightShown)));
      } else {
        bad.appendChild(el('p', '', L(stage.fail)));
      }
      if (stage.real && !state.timedOut) {
        var p = el('p', 'lg-real');
        p.appendChild(el('strong', '', L(UI.real) + ' '));
        p.appendChild(document.createTextNode(L(stage.real.name) + ' — ' + L(stage.real.text) + ' '));
        var a = el('a', '', L(UI.openCase));
        a.href = 'failures.html#failure-' + stage.real.id;
        p.appendChild(a);
        bad.appendChild(p);
      }
      bad.appendChild(button(L(UI.again), 'btn btn-primary', startGame));
      bad.appendChild(button(L(UI.changeTimer), 'btn btn-ghost', toIntro));
      mainCol.appendChild(bad);
      focusTarget = badTitle;
    }
    if (moveFocus && focusTarget) {
      focusTarget.focus();
    }
  }

  if (reduceMotion) {
    root.classList.add('lg-still');
  }
  document.addEventListener('ros:langchange', function () { render(false); });
  render(false);
})();
