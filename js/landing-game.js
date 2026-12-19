/*
 * Rovers of Solar System — игра «Семь минут ужаса» (game.html; аварии — failures.html).
 *
 * Игрок — бортовой компьютер аппарата вроде Perseverance: сигнал до Земли идёт около 11 минут,
 * поэтому решения на спуске аппарат принимает сам. На каждом этапе — время, высота,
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
 * Каждая игра — новый набор: 6 обязательных этапов (CORE) + EXTRA_PER_RUN случайных аварийных ситуаций
 * из POOL (по мотивам аварий из data/failures.json, все помечены «Игровая ситуация»).
 * Очки: 100 за верное решение + 10 за каждую оставшуюся секунду; рекорд по режимам — ros-landing-best.
 * Мягкая посадка ставит ros-landing-game = '1' (значок «Мягкая посадка», js/progress.js).
 * Неверные варианты — типичные ошибки (по плану спуска JPL) или то, что случилось с настоящими
 * аппаратами; после такой аварии показывается «Это случилось с …» и ссылка на расследование.
 * В конце игры (посадка или авария) — разбор полёта: выбор на каждом этапе и верный вариант.
 * Режим «Новичок» (декабрь 2026): одна «резервная система» на игру. Первая ошибка (или истёкшее время)
 * не заканчивает спуск: в журнал пишется предупреждение, снимается BACKUP_PENALTY очков
 * (если очков пока меньше, остаток штрафа вычитается из следующих верных решений).
 * Игры в режиме «Новичок» не идут в таблицу рекордов (js/game-board.js) и в рекорд браузера;
 * значок «Мягкая посадка» засчитывается, только если резервная система не понадобилась.
 */
(function () {
  'use strict';

  // Запуск не зависит от того, успел ли браузер разобрать страницу: если скрипт выполнился
  // после DOMContentLoaded (или подключён без defer), игра всё равно стартует.
  // Ошибка при запуске — сообщение «Не удалось загрузить игру» и кнопка «Обновить»
  // (#lg-load-error в game.html) вместо пустого блока. Если сам скрипт не загрузился,
  // то же сообщение показывает js/main.js: у #landing-game-app нет отметки data-app-ready.
  function showLoadError(error) {
    var app = document.getElementById('landing-game-app');
    var box = document.getElementById('lg-load-error');
    if (app) {
      app.hidden = true;
    }
    if (box) {
      box.hidden = false;
    }
    if (window.console && error) {
      window.console.error(error);
    }
  }

  function start() {
    try {
      initLandingGame();
    } catch (error) {
      showLoadError(error);
    }
  }

  function initLandingGame() {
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
      happened: T('Это случилось с {name}.', 'Бұл {name} аппаратымен болған.', 'This happened to {name}.'),
      openReal: T('Открыть настоящее расследование', 'Нақты тергеуді ашу', 'Open the real investigation'),
      shareEyebrow: T('Игра «Семь минут ужаса» · очки', '«Жеті минут үрей» ойыны · ұпай', '“Seven minutes of terror” game · points'),
      shareCrash: T('Авария на этапе {n} из {total}', '{total} кезеңнің {n}-інде апат', 'Crashed at stage {n} of {total}'),
      sharePassed: T('Пройдено этапов: {n} из {total}', 'Өтілген кезеңдер: {total}-тің {n}-і', 'Stages passed: {n} of {total}'),
      toBoard: T('Таблица рекордов ↓', 'Рекордтар кестесі ↓', 'Leaderboard ↓'),
      shareCall: T('Сможешь посадить ровер? Попробуй!', 'Роверді қондыра аласың ба? Байқап көр!', 'Can you land the rover? Give it a try!'),
      reviewTitle: T('Разбор полёта', 'Ұшуды талдау', 'Flight review'),
      reviewYou: T('Твой выбор:', 'Сенің таңдауың:', 'Your choice:'),
      reviewRight: T('Верно было:', 'Дұрысы:', 'The right choice:'),
      reviewNone: T('решение не принято — время вышло', 'шешім қабылданбады — уақыт бітті', 'no decision — time ran out'),
      reviewSkipped: T('Дальше спуск не дошёл.', 'Түсу бұдан әрі жетпеді.', 'The descent did not get this far.'),
      gameSituation: T('Игровая ситуация', 'Ойын жағдайы', 'Game situation'),
      winTitle: T('Мягкая посадка!', 'Жұмсақ қону!', 'Soft landing!'),
      winText: T('Колёса на грунте, тросы перерезаны, платформа улетела в сторону. Примерно так 18 февраля 2021 года сел Perseverance — и всё это время на Земле ещё ничего не знали: сигнал шёл около 11 минут.',
        'Дөңгелектер топырақта, арқандар кесілді, платформа шетке ұшып кетті. Perseverance 2021 жылғы 18 ақпанда шамамен осылай қонды — ал Жерде бұл кезде әлі ештеңе білмеді: сигнал шамамен 11 минут жүрді.',
        'Wheels on the ground, cables cut, the platform flew off. That is roughly how Perseverance landed on 18 February 2021 — and Earth did not know yet: the signal took about 11 minutes.'),
      badge: T('Достижение «Мягкая посадка» получено — оно видно в «Профиле».', '«Жұмсақ қону» жетістігі алынды — ол «Профильде» көрінеді.', 'The “Soft landing” achievement is yours — see it in your Profile.'),
      live: T('ЭФИР', 'ЭФИР', 'LIVE'),
      liveNote: T('Условная трансляция: схему рисует игра, это не видео с аппарата.', 'Шартты трансляция: сызбаны ойын салады, бұл аппараттан түсірілген видео емес.', 'Simulated feed: the game draws this diagram; it is not video from the spacecraft.'),
      sceneLabel: T('Схема спуска: {time}', 'Түсу сызбасы: {time}', 'Descent diagram: {time}'),
      timerLegend: T('Таймер на решение', 'Шешім таймері', 'Decision timer'),
      timerNormal: T('Обычный — 25 секунд', 'Қалыпты — 25 секунд', 'Normal — 25 seconds'),
      timerHard: T('Сложный — 12 секунд', 'Қиын — 12 секунд', 'Hard — 12 seconds'),
      timerOff: T('Без таймера', 'Таймерсіз', 'No timer'),
      variety: T('В каждой игре 6 обязательных этапов посадки и 3 случайные аварийные ситуации из 10 — по мотивам настоящих аварий. Неверные варианты — типичные ошибки или то, что случилось с настоящими аппаратами. За верное решение 100 очков и бонус за каждую оставшуюся секунду.',
        'Әр ойында қонудың 6 міндетті кезеңі және 10-нан 3 кездейсоқ апаттық жағдай бар — нақты апаттар желісі бойынша. Қате нұсқалар — жиі кездесетін қателер немесе нақты аппараттармен болған оқиғалар. Дұрыс шешімге 100 ұпай және қалған әр секунд үшін бонус.',
        'Every game has 6 required landing stages and 3 random emergencies out of 10, based on real failures. Wrong options are typical mistakes or what happened to real spacecraft. A right decision gives 100 points plus a bonus for every second left.'),
      score: T('Очки: {n}', 'Ұпай: {n}', 'Points: {n}'),
      best: T('Рекорд в этом браузере —', 'Осы браузердегі рекорд —', 'Best in this browser —'),
      newRecord: T('новый рекорд!', 'жаңа рекорд!', 'new record!'),
      changeTimer: T('Сменить таймер', 'Таймерді ауыстыру', 'Change the timer'),
      exitDescent: T('Прервать спуск', 'Түсуді тоқтату', 'Stop the descent'),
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
      logLanded: T('касание! ровер на грунте', 'жанасу! ровер топырақта', 'touchdown! the rover is on the ground'),
      modeLegend: T('Режим', 'Режим', 'Mode'),
      modeNormal: T('Обычный — ошибка заканчивает спуск', 'Қалыпты — қате түсуді аяқтайды', 'Normal — a mistake ends the descent'),
      modeNovice: T('Новичок — одна резервная система', 'Жаңадан бастаушы — бір резервтік жүйе', 'Beginner — one backup system'),
      modeHint: T('Резервная система спасёт от одной ошибки за игру, но снимет 100 очков. Результаты режима «Новичок» не попадают в таблицу рекордов.',
        'Резервтік жүйе ойында бір қатеден құтқарады, бірақ 100 ұпайды алып тастайды. «Жаңадан бастаушы» режимінің нәтижелері рекордтар кестесіне түспейді.',
        'The backup system saves you from one mistake per game but takes away 100 points. Beginner results do not go to the leaderboard.'),
      backupReady: T('Резервная система: готова', 'Резервтік жүйе: дайын', 'Backup system: ready'),
      backupUsedTag: T('Резервная система: израсходована', 'Резервтік жүйе: жұмсалды', 'Backup system: used'),
      savedTitle: T('Резервная система спасла спуск', 'Резервтік жүйе түсуді құтқарды', 'The backup system saved the descent'),
      savedText: T('Без неё здесь была бы авария. Резервов больше нет: следующая ошибка закончит спуск. Снято {n} очков.',
        'Онсыз мұнда апат болар еді. Резерв енді жоқ: келесі қате түсуді аяқтайды. {n} ұпай алынды.',
        'Without it, this would have been a crash. No backups left: the next mistake ends the descent. {n} points taken away.'),
      logBackup: T('ВНИМАНИЕ: ошибка, включена резервная система; −{n} очков', 'НАЗАР: қате, резервтік жүйе қосылды; −{n} ұпай', 'WARNING: error, backup system engaged; −{n} points'),
      penaltyWord: T('штраф резервной системы', 'резервтік жүйе айыппұлы', 'backup system penalty'),
      reviewSaved: T('выручила резервная система', 'резервтік жүйе құтқарды', 'the backup system saved you'),
      noviceNote: T('Режим «Новичок»: результат не идёт в таблицу рекордов и в рекорд браузера.', '«Жаңадан бастаушы» режимі: нәтиже рекордтар кестесіне және браузер рекордына түспейді.', 'Beginner mode: the result does not go to the leaderboard or the browser best.'),
      noviceBadge: T('Достижение «Мягкая посадка» даётся за посадку без резервной системы.', '«Жұмсақ қону» жетістігі резервтік жүйесіз қонғаны үшін беріледі.', 'The “Soft landing” achievement is for a landing without the backup system.')
    };
    var BACKUP_PENALTY = 100;

    // Вид схемы на каждом этапе и положение аппарата по высоте (0 — верх кадра, 1 — грунт). Условно.
    var SLOT_SCENE = { cruise: 'cruise', chute: 'chute', powered: 'powered' };
    var EXTRA_PER_RUN = 3;
    var BEST_KEY = 'ros-landing-best';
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
          T('Не отделять пока: её двигатели ещё пригодятся для поправки курса', 'Әзірге бөлмеу: оның қозғалтқыштары бағытты түзетуге әлі керек', 'Keep it for now: its engines may still be needed for a course fix')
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
          T('Довернуть капсулу: программа заранее ждёт отклонения курса и «исправляет» его', 'Капсуланы бұру: бағдарлама бағыттың ауытқуын алдын ала күтіп, оны «түзетеді»', 'Turn the capsule: the software expects a course error in advance and “fixes” it'),
          T('Войти круче по старым расчётам: так быстрее погаснет скорость', 'Ескі есеппен тігірек кіру: жылдамдық тезірек сөнеді', 'Dive in steeper on old figures: speed will drop faster')
        ],
        correct: 0,
        realOption: 1,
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
          T('Подождать до 1 км: чем ниже раскроешь, тем меньше снесёт ветром', '1 км-ге дейін күту: неғұрлым төмен ашсаң, жел соғұрлым аз ұшырады', 'Wait until 1 km: the lower you open it, the less the wind drifts you'),
          T('Как можно раньше: чем дольше висишь на парашюте, тем лучше', 'Мүмкіндігінше ерте: парашютте ұзақ ілінсең, соғұрлым жақсы', 'As early as possible: the longer you hang on the chute, the better')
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
          T('Подержать экран ещё: пусть капсула сначала перестанет качаться', 'Экранды тағы ұстау: алдымен капсула тербелуін тоқтатсын', 'Keep the shield a bit longer: let the capsule stop swinging first')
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
          T('Остаться на парашюте ниже, чтобы сберечь топливо для посадки', 'Отынды қонуға үнемдеу үшін парашютте төменірек қалу', 'Stay on the parachute lower down to save fuel for landing')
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
          T('Перерезать тросы, как только ровер опустится на всю длину, не дожидаясь касания', 'Ровер толық ұзындыққа түскен бойда, жанасуды күтпей арқандарды кесу', 'Cut the cables as soon as the rover is fully lowered, without waiting for touchdown'),
          T('Посадить платформу на грунт вместе с ровером', 'Платформаны ровермен бірге топыраққа қондыру', 'Land the platform on the ground with the rover')
        ],
        correct: 0,
        fail: T('По плану JPL платформа на высоте около 20 м опускает ровер на тросах на 7,6 м, тросы перерезаются только после касания, а платформа улетает и падает в стороне.',
          'JPL жоспары бойынша платформа шамамен 20 м биіктікте роверді арқанмен 7,6 м түсіреді, арқандар тек жанасудан кейін кесіледі, ал платформа ұшып кетіп, шетке құлайды.',
          'In JPL’s plan the platform, at about 20 m, lowers the rover 7.6 m on cables; the cables are cut only after touchdown, and the platform flies off to crash at a distance.')
      }
    ];

    // Обязательные этапы посадки (по пресс-киту JPL) и вид схемы для каждого.
    var CORE = [0, 1, 2, 3, 6, 7].map(function (i) { return STAGES[i]; });
    ['cruise', 'entry', 'entry', 'shield', 'powered', 'crane'].forEach(function (scene, i) { CORE[i].scene = scene; });
    STAGES[4].slot = 'chute';
    STAGES[5].slot = 'chute';

    // Аварийные ситуации по мотивам настоящих аварий (data/failures.json). Все помечены как игровые:
    // аппарат в игре — марсианский, а сами аварии случались и на Луне. Блок real пересказывает
    // вывод расследования из каталога аварий; в каждой игре выбираются EXTRA_PER_RUN случайных.
    var EXTRA = [
      {
        game: true, slot: 'cruise',
        time: T('коррекция курса', 'бағытты түзету', 'course correction'), alt: null, speed: null,
        text: T('Перед входом в атмосферу нужна коррекция курса. Из трёх рулевых двигателей один не включился, и неравная тяга начинает закручивать аппарат.',
          'Атмосфераға кірер алдында бағытты түзету керек. Үш рульдік қозғалтқыштың біреуі қосылмады, ал тең емес тарту аппаратты айналдыра бастады.',
          'Before entry you need a course correction. One of the three steering engines did not start, and the uneven thrust starts to spin the spacecraft.'),
        options: [
          T('Прекратить коррекцию и погасить вращение', 'Түзетуді тоқтатып, айналуды басу', 'Stop the correction and kill the spin'),
          T('Продолжать: может, третий двигатель включится с задержкой', 'Жалғастыру: үшінші қозғалтқыш кешігіп қосылуы мүмкін', 'Keep going: the third engine may start late')
        ],
        correct: 0,
        fail: T('Неравная тяга раскрутила аппарат, и связь пропала.', 'Тең емес тарту аппаратты айналдырып жіберді, байланыс үзілді.', 'The uneven thrust spun the spacecraft up, and contact was lost.'),
        real: { id: 'surveyor-2', name: T('Surveyor-2 (1966)', 'Surveyor-2 (1966)', 'Surveyor 2 (1966)'),
          text: T('при коррекции курса не запустился верньерный двигатель № 3, аппарат закрутился примерно на 1,22 оборота в секунду, сигнал пропал, и он разбился о Луну.',
            'бағытты түзету кезінде № 3 верньерлік қозғалтқыш іске қосылмады, аппарат секундына шамамен 1,22 айналымға дейін айналды, сигнал жоғалып, ол Айға құлады.',
            'during a course correction vernier engine No. 3 did not fire, the spacecraft spun at about 1.22 revolutions per second, the signal was lost and it crashed on the Moon.') }
      },
      {
        game: true, slot: 'cruise',
        time: T('манёвр перед входом', 'кіру алдындағы маневр', 'pre-entry manoeuvre'), alt: null, speed: null,
        text: T('Двигатель включён для манёвра: по расчёту ему нужно проработать 84 секунды. Но акселерометры не включились и передают одни нули — набор скорости не измеряется.',
          'Қозғалтқыш маневр үшін қосылды: есеп бойынша ол 84 секунд жұмыс істеуі керек. Бірақ акселерометрлер қосылмай, тек нөлдер береді — жылдамдық өлшенбейді.',
          'The engine is firing for a manoeuvre: by the plan it must run for 84 seconds. But the accelerometers did not switch on and send only zeros — the speed gain is not measured.'),
        options: [
          T('Выключить двигатель по расчётному времени — через 84 секунды', 'Қозғалтқышты есептік уақыт бойынша — 84 секундтан кейін өшіру', 'Shut the engine down on the planned time — after 84 seconds'),
          T('Ждать, пока акселерометры покажут нужную скорость', 'Акселерометрлер қажетті жылдамдықты көрсеткенше күту', 'Wait until the accelerometers show the right speed')
        ],
        correct: 0,
        fail: T('Нужную скорость так и не зафиксировали: двигатель проработал слишком долго, и аппарат ушёл на неверную траекторию.',
          'Қажетті жылдамдық тіркелмеді: қозғалтқыш тым ұзақ жұмыс істеп, аппарат қате траекторияға кетті.',
          'The right speed was never registered: the engine ran too long and the spacecraft went onto the wrong path.'),
        real: { id: 'luna-25', name: T('«Луна-25» (2023)', '«Луна-25» (2023)', 'Luna 25 (2023)'),
          text: T('блок акселерометров не включился и передавал нули, двигатель выключился только по запасной уставке времени — через 127 секунд вместо 84, и станция столкнулась с Луной.',
            'акселерометрлер блогы қосылмай, нөлдер берді, қозғалтқыш тек уақыттың қосалқы шегі бойынша — 84 орнына 127 секундтан кейін сөнді, станция Аймен соқтығысты.',
            'the accelerometer unit did not switch on and sent zeros; the engine shut down only on the backup timer — after 127 seconds instead of 84 — and the probe crashed into the Moon.') }
      },
      {
        game: true, slot: 'powered',
        time: T('торможение двигателями', 'қозғалтқыштармен тежеу', 'powered braking'), alt: null, speed: null,
        text: T('Двигатели гасят скорость сильнее, чем было рассчитано: ты уже медленнее, чем нужно на этом этапе.',
          'Қозғалтқыштар жылдамдықты есептегіден көбірек басып жатыр: бұл кезеңде қажеттен баяусың.',
          'The engines are taking off more speed than planned: you are already slower than you should be at this stage.'),
        options: [
          T('Вернуться к расчётному профилю торможения', 'Есептік тежеу профиліне оралу', 'Return to the planned braking profile'),
          T('Продолжать как есть: медленнее — значит безопаснее', 'Осылай жалғастыру: баяу болса — қауіпсіз', 'Carry on as is: slower means safer')
        ],
        correct: 0,
        fail: T('Начальные условия последнего торможения вышли за расчётные пределы, и посадка получилась жёсткой.',
          'Соңғы тежеудің бастапқы шарттары есептік шектен шығып кетті, қону қатты болды.',
          'The starting conditions of the final braking went outside the planned limits, and the landing was hard.'),
        real: { id: 'chandrayaan-2-vikram', name: T('«Викрам», Chandrayaan-2 (2019)', '«Викрам», Chandrayaan-2 (2019)', 'Vikram, Chandrayaan-2 (2019)'),
          text: T('на втором этапе спуска скорость снизилась сильнее расчётной, условия точного торможения вышли за пределы, и аппарат жёстко сел в пределах 500 м от расчётной точки.',
            'түсудің екінші кезеңінде жылдамдық есептегіден көп төмендеді, дәл тежеу шарттары шектен шықты, аппарат есептік нүктеден 500 м шегінде қатты қонды.',
            'in the second descent phase the speed dropped more than planned, the conditions for fine braking went out of limits, and the lander hit hard within 500 m of the target point.') }
      },
      {
        game: true, slot: 'powered',
        time: T('торможение двигателями', 'қозғалтқыштармен тежеу', 'powered braking'), alt: null, speed: null,
        text: T('Инерциальный измерительный блок выдаёт ошибку. Есть команда перезапустить его прямо сейчас — посреди торможения главным двигателем.',
          'Инерциялық өлшеу блогы қате береді. Оны дәл қазір — бас қозғалтқышпен тежеу ортасында қайта қосу командасы бар.',
          'The inertial measurement unit reports an error. There is a command to restart it right now — in the middle of braking with the main engine.'),
        options: [
          T('Не трогать двигатель: тормозить дальше, разбираться после посадки', 'Қозғалтқышқа тиіспеу: тежеуді жалғастырып, қонғаннан кейін тексеру', 'Leave the engine alone: keep braking, sort it out after landing'),
          T('Выполнить перезапуск блока прямо сейчас', 'Блокты дәл қазір қайта қосу', 'Restart the unit right now')
        ],
        correct: 0,
        fail: T('Перезапуск запустил цепочку сбоев: главный двигатель выключился и больше не включился.',
          'Қайта қосу ақаулар тізбегін тудырды: бас қозғалтқыш сөніп, қайта қосылмады.',
          'The restart set off a chain of failures: the main engine shut down and never restarted.'),
        real: { id: 'beresheet', name: T('Beresheet (2019)', 'Beresheet (2019)', 'Beresheet (2019)'),
          text: T('по предварительному расследованию SpaceIL, команда, отправленная, чтобы исправить ошибку инерциального блока, запустила цепочку сбоев; главный двигатель выключился, и аппарат врезался в Луну.',
            'SpaceIL алдын ала тергеуі бойынша инерциялық блок қатесін түзету үшін жіберілген команда ақаулар тізбегін тудырды; бас қозғалтқыш сөніп, аппарат Айға соғылды.',
            'according to SpaceIL’s preliminary investigation, a command sent to fix an inertial unit error set off a chain of failures; the main engine shut down and the lander hit the Moon.') }
      },
      {
        game: true, slot: 'powered',
        time: T('выпуск посадочных опор', 'қону тіректерін шығару', 'landing legs deploy'), alt: null, speed: null,
        text: T('Выпускаются посадочные опоры. Датчик на опоре вдруг сообщает «касание», а радар показывает, что до грунта ещё далеко.',
          'Қону тіректері шығарылып жатыр. Тіректегі датчик кенет «жанасу» дейді, ал радар жерге дейін әлі алыс екенін көрсетеді.',
          'The landing legs are deploying. A leg sensor suddenly reports “touchdown”, while the radar shows the ground is still far away.'),
        options: [
          T('Не выключать двигатели: «касание» засчитывать только у самой земли', 'Қозғалтқыштарды өшірмеу: «жанасуды» тек жерге жеткенде есептеу', 'Keep the engines on: count “touchdown” only right at the ground'),
          T('Касание есть — выключить двигатели', 'Жанасу бар — қозғалтқыштарды өшіру', 'Touchdown detected — shut the engines off')
        ],
        correct: 0,
        fail: T('Двигатели выключились высоко над грунтом, и аппарат упал.', 'Қозғалтқыштар жерден жоғарыда сөніп, аппарат құлады.', 'The engines shut off high above the ground and the lander fell.'),
        real: { id: 'mars-polar-lander', name: T('Mars Polar Lander (1999)', 'Mars Polar Lander (1999)', 'Mars Polar Lander (1999)'),
          text: T('наиболее вероятная причина по выводу группы оценки NASA — при выпуске опор датчики дали ложный сигнал «касание», и компьютер рано выключил двигатели. Телеметрии спуска не было, поэтому это не доказано.',
            'NASA бағалау тобының қорытындысы бойынша ең ықтимал себеп — тіректер шыққанда датчиктер жалған «жанасу» сигналын берді, компьютер қозғалтқыштарды ерте өшірді. Түсу телеметриясы болмағандықтан, бұл дәлелденбеген.',
            'the most likely cause, according to NASA’s assessment team: when the legs deployed, the sensors gave a false “touchdown” signal and the computer shut the engines off early. There was no descent telemetry, so this is not proven.') }
      },
      {
        game: true, slot: 'powered',
        time: T('последние метры', 'соңғы метрлер', 'final metres'), alt: null, speed: null,
        text: T('Лазерные дальномеры молчат: точной высоты и скорости у самого грунта у тебя нет.',
          'Лазерлік қашықтық өлшегіштер үнсіз: жер бетіндегі нақты биіктік пен жылдамдық сенде жоқ.',
          'The laser rangefinders are silent: you have no precise altitude or speed right above the ground.'),
        options: [
          T('Снижаться медленнее и сверять высоту по навигационной камере', 'Баяуырақ түсіп, биіктікті навигациялық камерамен салыстыру', 'Descend more slowly and check altitude with the navigation camera'),
          T('Садиться по старому плану, как будто всё в порядке', 'Бәрі дұрыс сияқты, ескі жоспармен қону', 'Land on the old plan as if everything were fine')
        ],
        correct: 0,
        fail: T('Касание вышло слишком быстрым и с боковым сносом: опора сломалась, и аппарат лёг на бок.',
          'Жанасу тым жылдам әрі бүйірлік ығысумен болды: тірек сынып, аппарат бүйіріне жатты.',
          'The touchdown was too fast and drifting sideways: a leg broke and the lander tipped over.'),
        real: { id: 'im-1-odysseus', name: T('Odysseus, IM-1 (2024)', 'Odysseus, IM-1 (2024)', 'Odysseus, IM-1 (2024)'),
          text: T('во время спуска выяснилось, что лазерные дальномеры не работают; аппарат коснулся грунта со скоростью около 3 м/с вместо 1 м/с, сломал опору и лёг на склон, но всё же передал данные приборов.',
            'түсу кезінде лазерлік қашықтық өлшегіштердің істемейтіні анықталды; аппарат жерге 1 м/с орнына шамамен 3 м/с жылдамдықпен тиіп, тірегін сындырып, беткейге жатты, бірақ аспаптар деректерін жіберді.',
            'during descent it turned out the laser rangefinders were not working; the lander touched down at about 3 m/s instead of 1 m/s, broke a leg and came to rest on a slope, but still sent back its instrument data.') }
      },
      {
        game: true, slot: 'cruise',
        time: T('навигация перед входом', 'кіру алдындағы навигация', 'navigation before entry'), alt: null, speed: null,
        text: T('С Земли пришла поправка траектории. По ней ты войдёшь в атмосферу заметно ниже, чем рассчитывает бортовой навигатор.',
          'Жерден траектория түзетуі келді. Ол бойынша сен атмосфераға борттық навигатор есептегеннен едәуір төмен кіресің.',
          'A trajectory update arrived from Earth. With it you would enter the atmosphere noticeably lower than the on-board navigator expects.'),
        options: [
          T('Не выполнять, пока команда не сверит расчёт и единицы измерения', 'Команда есеп пен өлшем бірліктерін тексермейінше орындамау', 'Hold it until the team rechecks the numbers and units'),
          T('Выполнить: на Земле считают точнее, чем на борту', 'Орындау: Жерде бортқа қарағанда дәлірек есептейді', 'Apply it: Earth computes more precisely than the spacecraft')
        ],
        correct: 0,
        fail: T('Аппарат прошёл слишком низко и разрушился в атмосфере.', 'Аппарат тым төмен өтіп, атмосферада қирады.', 'The spacecraft passed too low and broke up in the atmosphere.'),
        real: { id: 'mars-climate-orbiter', name: T('Mars Climate Orbiter (1999)', 'Mars Climate Orbiter (1999)', 'Mars Climate Orbiter (1999)'),
          text: T('часть команд для навигации передавали в английских единицах (фунтах и футах), а не в метрических, и ошибку никто не заметил. Аппарат подошёл к Марсу на высоте около 57 км вместо 140–150 км и, по оценке, разрушился в атмосфере.',
            'навигацияға арналған командалардың бір бөлігі метрлік емес, ағылшын бірліктерімен (фунт пен фут) берілді, және қатені ешкім байқамады. Аппарат Марсқа 140–150 км орнына шамамен 57 км биіктікте жақындап, бағалау бойынша атмосферада қирады.',
            'some navigation commands were sent in English units (pounds and feet) instead of metric, and no one caught the error. The spacecraft approached Mars at about 57 km altitude instead of 140–150 km and was probably destroyed in the atmosphere.') }
      },
      {
        game: true, slot: 'powered',
        time: T('последний этап торможения', 'тежеудің соңғы кезеңі', 'final braking'), alt: null, speed: null,
        text: T('Лазерный дальномер должен был уже давать высоту, но его данные пока неустойчивые. Скорость снижения выше расчётной.',
          'Лазерлік қашықтық өлшегіш биіктікті беруі керек еді, бірақ оның деректері әлі тұрақсыз. Түсу жылдамдығы есептегіден жоғары.',
          'The laser rangefinder should already be giving altitude, but its data are still unstable. The descent speed is higher than planned.'),
        options: [
          T('Тормозить сильнее по запасным датчикам, не дожидаясь дальномера', 'Қашықтық өлшегішті күтпей, қосалқы датчиктермен қаттырақ тежеу', 'Brake harder using backup sensors, without waiting for the rangefinder'),
          T('Ждать, пока дальномер выдаст надёжную высоту, и тормозить по нему', 'Қашықтық өлшегіш сенімді биіктік бергенше күтіп, сол бойынша тежеу', 'Wait for the rangefinder to give a reliable altitude, then brake by it')
        ],
        correct: 0,
        fail: T('Надёжная высота пришла слишком поздно: затормозить не успел, посадка вышла жёсткой.', 'Сенімді биіктік тым кеш келді: тежеп үлгермедің, қону қатты болды.', 'The reliable altitude came too late: you could not slow down in time, and the landing was hard.'),
        real: { id: 'hakuto-r-m2', name: T('RESILIENCE, HAKUTO-R Mission 2 (2025)', 'RESILIENCE, HAKUTO-R Mission 2 (2025)', 'RESILIENCE, HAKUTO-R Mission 2 (2025)'),
          text: T('лазерный дальномер слишком поздно начал выдавать правильные измерения, и аппарат не успел затормозить до нужной скорости — произошла жёсткая посадка. По анализу ispace, вероятнее всего, характеристики дальномера в полёте ухудшились или изначально были ниже ожидаемых.',
            'лазерлік қашықтық өлшегіш дұрыс өлшемдерді тым кеш бере бастады, және аппарат қажетті жылдамдыққа дейін тежеп үлгермеді — қатты қону болды. ispace талдауы бойынша, ең ықтималы, қашықтық өлшегіштің сипаттамалары ұшу кезінде нашарлаған немесе бастапқыдан күтілгеннен төмен болған.',
            'the laser rangefinder started giving valid measurements too late, and the lander could not slow to the required speed, resulting in a hard landing. According to ispace’s analysis, most likely the rangefinder’s performance degraded in flight or was lower than expected from the start.') }
      }
    ];
    var POOL = [STAGES[4], STAGES[5]].concat(EXTRA);

    // Новый набор этапов на каждую игру: обязательные этапы + случайные аварийные ситуации на своих местах.
    function buildRun() {
      var order = shuffle(POOL.length).slice(0, EXTRA_PER_RUN).map(function (i) { return POOL[i]; });
      function pick(slot) {
        return order.filter(function (x) { return x.slot === slot; }).map(function (x) {
          x.scene = SLOT_SCENE[slot];
          return x;
        });
      }
      return [CORE[0]].concat(pick('cruise'), CORE[1], CORE[2], CORE[3], pick('chute'), CORE[4], pick('powered'), CORE[5]);
    }

    function readBest() {
      try {
        var v = JSON.parse(window.localStorage.getItem(BEST_KEY));
        return v && typeof v === 'object' ? v : {};
      } catch (error) {
        return {};
      }
    }
    function saveBest(mode, points) {
      var best = readBest();
      if (!(best[mode] >= points)) {
        best[mode] = points;
        try {
          window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
        } catch (error) {
          /* хранилище недоступно — рекорд не сохранится */
        }
        return true;
      }
      return false;
    }

    var timerMode = 'normal';
    var novice = false;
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
      var stage = state.stages[state.stage];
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
      var skin = window.ROS_ITEMS && window.ROS_ITEMS.look().skin;   // раскраска из коллекции: только цвета
      if (skin) {
        ['--sc-body', '--sc-trim', '--sc-chute'].forEach(function (name, i) { root2.style.setProperty(name, skin.colors[i]); });
      }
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
      var stages = buildRun();
      state = { phase: 'play', stages: stages, stage: 0, order: shuffle(stages[0].options.length), answered: null, startedAt: Date.now(), log: [], points: 0, history: [],
        novice: novice, backup: novice ? 1 : 0 };
      log(function () { return L(UI.logStart); });
      logStage();
      render(true);
      startTimer();
    }

    // index = -1 — время вышло.
    function choose(index) {
      var stage = state.stages[state.stage];
      var secondsLeft = TIMERS[timerMode] ? Math.ceil(Math.max(0, state.deadline - Date.now()) / 1000) : 0;
      stopTimer();
      state.answered = index;
      state.timedOut = index === -1;
      state.phase = index === stage.correct ? 'right' : 'crash';
      // «Новичок»: первая ошибка не заканчивает спуск — включается резервная система.
      if (state.phase === 'crash' && state.backup > 0) {
        state.backup -= 1;
        state.phase = 'saved';
        var now = Math.min(state.points, BACKUP_PENALTY);
        state.points -= now;
        state.debt = BACKUP_PENALTY - now;
        state.lost = BACKUP_PENALTY;
      }
      state.history.push({ stage: stage, answered: index, saved: state.phase === 'saved' });
      if (state.phase === 'saved') {
        var lost = state.lost;
        if (state.timedOut) {
          log(function () { return L(UI.logTimeout); });
        }
        log(function () { return fill(L(UI.logBackup), { n: lost }); });
      } else if (state.phase === 'right') {
        // 100 очков за верное решение и по 10 за каждую оставшуюся секунду таймера.
        state.gained = 100 + secondsLeft * 10;
        // Остаток штрафа резервной системы списывается из этого решения.
        state.paid = Math.min(state.debt || 0, state.gained);
        state.debt = (state.debt || 0) - state.paid;
        state.points += state.gained - state.paid;
        log(function () { return L(UI.logOk); });
      } else {
        if (state.timedOut) {
          log(function () { return L(UI.logTimeout); });
        }
        log(function () { return L(UI.logCrash); });
      }
      render(true);
      if (state.phase === 'crash') {
        gameEnd(false);
      }
      tick = window.setInterval(onTick, 1000);   // часы эфира идут и между этапами
    }

    function nextStage() {
      stopTimer();
      if (state.stage + 1 >= state.stages.length) {
        state.phase = 'win';
        // Рекорд браузера и значок — только за игру без помощи резервной системы.
        state.clean = !state.history.some(function (row) { return row.saved; });
        state.record = state.novice ? false : saveBest(timerMode, state.points);
        log(function () { return L(UI.logLanded); });
        if (state.clean) {
          try {
            window.localStorage.setItem(STORE_KEY, '1');
          } catch (error) {
            /* хранилище недоступно — значок просто не сохранится */
          }
          document.dispatchEvent(new CustomEvent('ros:badge', { detail: { id: 'soft_landing' } }));
        }
        gameEnd(true);   // до отрисовки: в итоге видно, сколько XP начислено
        render(true);
        return;
      }
      state.stage += 1;
      state.phase = 'play';
      state.answered = null;
      state.timedOut = false;
      state.order = shuffle(state.stages[state.stage].options.length);
      logStage();
      render(true);
      startTimer();
    }

    // Итог игры для таблицы рекордов (js/game-board.js): отправляет его сам игрок по кнопке.
    function gameEnd(landed) {
      var passed = state.history.filter(function (row) { return row.answered === row.stage.correct; }).length;
      document.dispatchEvent(new CustomEvent('ros:game-end', {
        detail: { score: state.points, timerMode: timerMode, passed: passed, landed: landed, novice: state.novice }
      }));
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

    // После верного решения — «Так было на самом деле», после аварии — «Это случилось с …».
    function realNote(real, crashed) {
      var p = el('p', 'lg-real');
      if (crashed) {
        p.appendChild(el('strong', '', fill(L(UI.happened), { name: L(real.name) }) + ' '));
        p.appendChild(document.createTextNode(upperFirst(L(real.text)) + ' '));
      } else {
        p.appendChild(el('strong', '', L(UI.real) + ' '));
        p.appendChild(document.createTextNode(L(real.name) + ' — ' + L(real.text) + ' '));
      }
      var a = el('a', '', crashed ? L(UI.openReal) : L(UI.openCase));
      a.href = window.ROS.url('failures.html#failure-' + real.id);
      p.appendChild(a);
      return p;
    }

    // Настоящая авария для неверного варианта: у этапа со «вторым» неверным вариантом
    // (realOption) история показывается только для него. Время вышло — истории нет.
    function crashReal(stage, answered) {
      if (!stage.real || answered === -1) {
        return null;
      }
      if (typeof stage.realOption === 'number' && stage.realOption !== answered) {
        return null;
      }
      return stage.real;
    }

    function upperFirst(text) {
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
    }

    // «Поделиться» (js/share-card.js): очки, итог и число пройденных этапов.
    function shareView(won) {
      var board = document.getElementById('lg-board');
      var frag = document.createDocumentFragment();
      if (board && !board.hidden) {
        var toBoard = el('a', 'lg-board-link', L(UI.toBoard));
        toBoard.href = window.location.pathname + '#lg-board';
        var p = el('p');
        p.appendChild(toBoard);
        frag.appendChild(p);
      }
      if (!window.ROS_SHARE) {
        return frag;
      }
      var passed = state.history.filter(function (row) { return row.answered === row.stage.correct; }).length;
      var total = state.stages.length;
      var points = state.points;
      frag.insertBefore(window.ROS_SHARE.button(function () {
        return {
          eyebrow: L(UI.shareEyebrow),
          big: String(points),
          title: won ? L(UI.winTitle) : fill(L(UI.shareCrash), { n: passed + 1, total: total }),
          lines: [fill(L(UI.sharePassed), { n: passed, total: total }), L(UI.shareCall)]
        };
      }), frag.firstChild);
      return frag;
    }

    // Разбор полёта: каждый пройденный этап, выбор игрока и верный вариант.
    function reviewView() {
      var box = el('section', 'lg-review');
      var title = el('h3', '', L(UI.reviewTitle));
      box.appendChild(title);
      var list = el('ol', 'lg-review-list');
      state.history.forEach(function (row) {
        var ok = row.answered === row.stage.correct;
        var li = el('li', ok ? 'is-ok' : row.saved ? 'is-saved' : 'is-bad');
        li.appendChild(el('strong', '', (ok ? '✓ ' : row.saved ? '⚠ ' : '✕ ') + upperFirst(L(row.stage.time)) +
          (row.saved ? ' — ' + L(UI.reviewSaved) : '')));
        var you = row.answered === -1 ? L(UI.reviewNone) : L(row.stage.options[row.answered]);
        li.appendChild(el('p', '', L(UI.reviewYou) + ' ' + you));
        if (!ok) {
          li.appendChild(el('p', '', L(UI.reviewRight) + ' ' + L(row.stage.options[row.stage.correct])));
          li.appendChild(el('p', 'hint', L(row.stage.fail)));
        }
        list.appendChild(li);
      });
      box.appendChild(list);
      if (state.history.length < state.stages.length) {
        box.appendChild(el('p', 'hint', L(UI.reviewSkipped)));
      }
      return box;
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

    function modeChoice() {
      var fs = el('fieldset', 'lg-timer-choice');
      fs.appendChild(el('legend', '', L(UI.modeLegend)));
      [[false, UI.modeNormal], [true, UI.modeNovice]].forEach(function (row) {
        var label = el('label', 'lg-timer-option');
        var input = el('input');
        input.type = 'radio';
        input.name = 'lg-mode';
        input.value = row[0] ? 'novice' : 'normal';
        input.checked = novice === row[0];
        input.addEventListener('change', function () { novice = row[0]; });
        label.appendChild(input);
        label.appendChild(document.createTextNode(' ' + L(row[1])));
        fs.appendChild(label);
      });
      fs.appendChild(el('p', 'hint', L(UI.modeHint)));
      return fs;
    }

    function render(moveFocus) {
      // В приложении во время спуска шапка и нижняя панель скрыты (css: .is-game-running).
      document.documentElement.classList.toggle('is-game-running', ['play', 'right', 'saved'].indexOf(state.phase) !== -1);
      root.innerHTML = '';
      refs = {};
      var focusTarget = null;

      if (state.phase === 'intro') {
        root.appendChild(el('p', 'lg-intro', L(UI.variety)));
        root.appendChild(modeChoice());
        root.appendChild(timerChoice());
        var best = readBest();
        var rec = [['normal', UI.timerNormal], ['hard', UI.timerHard], ['off', UI.timerOff]].filter(function (r) { return best[r[0]] > 0; })
          .map(function (r) { return L(r[1]).split(' — ')[0] + ': ' + best[r[0]]; });
        if (rec.length) {
          root.appendChild(el('p', 'lg-best', L(UI.best) + ' ' + rec.join(' · ')));
        }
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
        var lastStage = state.stages[state.stages.length - 1];
        var bw = broadcast('crane', 1, 'win', L(lastStage.time));
        refs.clock = bw.clock;
        side.appendChild(bw.node);
        logSlot.appendChild(logView());
        var win = el('div', 'lg-result lg-win');
        var h = el('h3', '', L(UI.winTitle));
        h.tabIndex = -1;
        win.appendChild(h);
        win.appendChild(el('p', '', L(UI.winText)));
        win.appendChild(el('p', 'lg-score', fill(L(UI.score), { n: state.points }) + (state.record ? ' — ' + L(UI.newRecord) : '')));
        win.appendChild(el('p', 'lg-badge', L(state.clean ? UI.badge : UI.noviceBadge)));
        if (state.novice) {
          win.appendChild(el('p', 'hint', L(UI.noviceNote)));
        }
        var gain = window.ROS_GAME && window.ROS_GAME.gainNode();
        if (gain) {
          win.appendChild(gain);
        }
        win.appendChild(button(L(UI.again), 'btn btn-ghost', startGame));
        win.appendChild(button(L(UI.changeTimer), 'btn btn-ghost', toIntro));
        mainCol.appendChild(win);
        mainCol.appendChild(shareView(true));
        mainCol.appendChild(reviewView());
        if (moveFocus) {
          h.focus();
        }
        return;
      }

      var stage = state.stages[state.stage];
      var outcome = state.phase === 'crash' ? 'crash' : null;
      var depth = 0.1 + 0.68 * state.stage / Math.max(1, state.stages.length - 1);
      var b = broadcast(stage.scene, depth, outcome, L(stage.time));
      refs.clock = b.clock;
      side.appendChild(b.node);
      logSlot.appendChild(logView());

      var progressText = fill(L(UI.stage), { n: state.stage + 1, total: state.stages.length }) + ' · ' + fill(L(UI.score), { n: state.points }) +
        (state.novice ? ' · ' + L(state.backup > 0 ? UI.backupReady : UI.backupUsedTag) : '');
      // В приложении шапка и панель на время спуска скрыты — отсюда можно вернуться в начало.
      mainCol.appendChild(button(L(UI.exitDescent), 'btn btn-ghost btn-small lg-exit', toIntro));
      mainCol.appendChild(el('p', 'lg-progress', progressText));
      var bar = el('progress', 'lg-bar');
      bar.max = state.stages.length;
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

      if (state.phase === 'saved') {
        var warn = el('div', 'lg-result lg-saved');
        var warnTitle = el('h3', '', '⚠ ' + L(UI.savedTitle));
        warnTitle.tabIndex = -1;
        warn.appendChild(warnTitle);
        if (state.timedOut) {
          warn.appendChild(el('p', 'lg-timeout', L(UI.timeUp)));
        } else {
          warn.appendChild(el('p', '', L(stage.fail)));
        }
        var savedReal = crashReal(stage, state.answered);
        if (savedReal) {
          warn.appendChild(realNote(savedReal, true));
        }
        warn.appendChild(el('p', 'lg-penalty', fill(L(UI.savedText), { n: state.lost })));
        warn.appendChild(button(L(UI.next), 'btn btn-primary', nextStage));
        mainCol.appendChild(warn);
        focusTarget = warnTitle;
      } else if (state.phase === 'right') {
        var ok = el('div', 'lg-result lg-ok');
        ok.setAttribute('role', 'status');
        ok.appendChild(el('p', 'lg-result-title', '✓ ' + L(UI.correct) + ' +' + state.gained +
          (state.paid ? ' − ' + state.paid + ' (' + L(UI.penaltyWord) + ')' : '')));
        if (stage.real) {
          ok.appendChild(realNote(stage.real, false));
        }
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
        var realCase = crashReal(stage, state.answered);
        if (realCase) {
          bad.appendChild(realNote(realCase, true));
        }
        bad.appendChild(button(L(UI.again), 'btn btn-primary', startGame));
        bad.appendChild(button(L(UI.changeTimer), 'btn btn-ghost', toIntro));
        mainCol.appendChild(bad);
        mainCol.appendChild(shareView(false));
        mainCol.appendChild(reviewView());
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
    root.setAttribute('data-app-ready', '');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
