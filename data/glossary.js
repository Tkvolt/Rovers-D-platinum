/*
 * Rovers of Solar System — словарь терминов для всплывающих подсказок (js/glossary.js).
 *
 * На каждой странице первое упоминание термина в тексте (абзацы, списки, описания) становится
 * кнопкой; по нажатию открывается короткое объяснение и ссылка на источник.
 *
 * Поля записи:
 *   id      — уникальный идентификатор (латиница, дефис).
 *   match   — регулярные выражения (строки) по языкам: формы слова, которые надо найти.
 *             Если у языка нет списка, термин на этом языке не подсвечивается.
 *   title, text — название и объяснение на трёх языках.
 *   source  — { title, url }: страница, которая подтверждает объяснение (AGENTS.md, раздел 2).
 * Определения проверены по источникам в декабре 2026 года.
 */
window.ROS_GLOSSARY = [
  {
    id: 'sol',
    // В казахском «сол» — обычное слово («тот», «левый»), поэтому на казахском не подсвечивается.
    match: { ru: ['сол(?:а|ы|ов|ам|ах|е)?'], en: ['sols?'] },
    title: { ru: 'Сол', kk: 'Сол', en: 'Sol' },
    text: {
      ru: 'Солнечные сутки на Марсе. Марс поворачивается вокруг оси за 24,6 часа — почти как Земля (23,9 часа). Год на Марсе длится 669,6 сола, это 687 земных суток.',
      kk: 'Марстағы күн тәулігі. Марс өз осінен 24,6 сағатта айналады — Жерге (23,9 сағат) өте жақын. Марстағы бір жыл 669,6 солға, яғни 687 жер тәулігіне тең.',
      en: 'A solar day on Mars. Mars turns once every 24.6 hours — very close to Earth (23.9 hours). A Martian year lasts 669.6 sols, or 687 Earth days.'
    },
    source: { title: 'NASA Science: Mars Facts', url: 'https://science.nasa.gov/mars/facts/' }
  },
  {
    id: 'rtg',
    match: {
      ru: ['радиоизотопн(?:ый|ого|ому|ым|ом|ые|ых|ыми) (?:термоэлектрическ(?:ий|ого|им) )?генератор(?:а|у|ом|е|ы|ов|ами|ах)?', 'РИТЭГ(?:а|ом|и|ов)?'],
      kk: ['радиоизотоптық генератор(?:ы|ын|ымен|лар)?'],
      en: ['radioisotope (?:thermoelectric )?generators?', 'RTGs?']
    },
    title: { ru: 'Радиоизотопный генератор', kk: 'Радиоизотоптық генератор', en: 'Radioisotope generator' },
    text: {
      ru: 'Источник электричества, который работает на тепле от естественного распада радиоактивного вещества (у NASA — плутония-238). Его называют «ядерной батарейкой». Лишнее тепло помогает приборам работать в сильный холод.',
      kk: 'Радиоактивті заттың табиғи ыдырауынан шыққан жылумен жұмыс істейтін электр көзі (NASA-да — плутоний-238). Оны «ядролық батарейка» деп атайды. Артық жылу аспаптарға қатты суықта жұмыс істеуге көмектеседі.',
      en: 'A source of electricity that runs on heat from the natural radioactive decay of a material (plutonium-238 at NASA). It is called a “nuclear battery”. Spare heat helps instruments work in extreme cold.'
    },
    source: { title: 'NASA Science: Radioisotope Power Systems', url: 'https://science.nasa.gov/planetary-science/programs/radioisotope-power-systems/' }
  },
  {
    id: 'lander',
    match: {
      ru: ['посадочн(?:ый|ого|ому|ым|ом|ые|ых|ыми) аппарат(?:а|у|ом|е|ы|ов|ами|ах)?'],
      kk: ['қону аппарат(?:ы|ын|ының|ымен|тары)'],
      en: ['landers?']
    },
    title: { ru: 'Посадочный аппарат', kk: 'Қону аппараты', en: 'Lander' },
    text: {
      ru: 'Аппарат, который садится на поверхность планеты или Луны и работает там достаточно долго, чтобы передать данные на Землю. Сам он обычно не ездит.',
      kk: 'Ғаламшардың немесе Айдың бетіне қонып, деректерді Жерге жіберуге жететіндей ұзақ жұмыс істейтін аппарат. Өзі әдетте жүрмейді.',
      en: 'A spacecraft that lands on the surface of a planet or the Moon and survives long enough to send data back to Earth. It usually does not drive.'
    },
    source: { title: 'NASA Science: Basics of Space Flight, Chapter 9 — Spacecraft Classification', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter9-1/' }
  },
  {
    id: 'rover',
    match: { ru: ['ровер(?:а|у|ом|е|ы|ов|ам|ами|ах)?'], kk: ['ровер(?:і|ін|інің|імен|лер|лері)?'], en: ['rovers?'] },
    title: { ru: 'Ровер', kk: 'Ровер', en: 'Rover' },
    text: {
      ru: 'Подвижный исследовательский аппарат на колёсах. Радиосигнал до Марса идёт минутами, поэтому ровер должен уметь часть решений принимать сам — он полуавтономный.',
      kk: 'Дөңгелекті жылжымалы зерттеу аппараты. Марсқа радиосигнал бірнеше минут жетеді, сондықтан ровер кейбір шешімдерді өзі қабылдай алуы керек — ол жартылай автономды.',
      en: 'A mobile exploration vehicle on wheels. Radio signals take minutes to reach Mars, so a rover has to make some decisions on its own — it is semi-autonomous.'
    },
    source: { title: 'NASA Science: Basics of Space Flight, Chapter 9 — Spacecraft Classification', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter9-1/' }
  },
  {
    id: 'orbiter',
    match: {
      ru: ['орбитальн(?:ый|ого|ому|ым|ом|ые|ых|ыми) аппарат(?:а|у|ом|е|ы|ов|ами|ах)?'],
      kk: ['орбиталық аппарат(?:ы|ын|ының|тар)?'],
      en: ['orbiters?']
    },
    title: { ru: 'Орбитальный аппарат', kk: 'Орбиталық аппарат', en: 'Orbiter' },
    text: {
      ru: 'Аппарат, который не садится, а выходит на орбиту вокруг планеты и изучает её сверху.',
      kk: 'Қонбайтын, ғаламшарды айнала орбитаға шығып, оны жоғарыдан зерттейтін аппарат.',
      en: 'A spacecraft that does not land but goes into orbit around a planet and studies it from above.'
    },
    source: { title: 'NASA Science: Basics of Space Flight, Chapter 9 — Spacecraft Classification', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter9-1/' }
  },
  {
    id: 'telemetry',
    match: { ru: ['телеметри(?:я|и|ю|ей)'], kk: ['телеметри(?:я|ясы|яны|ялық)'], en: ['telemetry'] },
    title: { ru: 'Телеметрия', kk: 'Телеметрия', en: 'Telemetry' },
    text: {
      ru: 'Данные, которые аппарат передаёт на Землю по радио: научные измерения и сведения о его собственном состоянии. Нет телеметрии — инженеры не знают, что произошло на борту.',
      kk: 'Аппараттың Жерге радио арқылы жіберетін деректері: ғылыми өлшемдер және өз жай-күйі туралы мәліметтер. Телеметрия болмаса, инженерлер бортта не болғанын білмейді.',
      en: 'Data a spacecraft sends to Earth by radio: science measurements and information about its own condition. Without telemetry, engineers cannot tell what happened on board.'
    },
    source: { title: 'NASA Science: Basics of Space Flight, Chapter 10 — Telecom', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter10-1/' }
  },
  {
    id: 'regolith',
    match: { ru: ['реголит(?:а|у|ом|е)?'], kk: ['реголит(?:і|ті|тің)?'], en: ['regolith'] },
    title: { ru: 'Реголит', kk: 'Реголит', en: 'Regolith' },
    text: {
      ru: 'Лунный «грунт»: толстый слой рыхлого материала поверх скальной породы — от мельчайшей пыли до валунов размером с дом. Он образовался из-за постоянных ударов из космоса о поверхность Луны.',
      kk: 'Ай «топырағы»: жартас үстіндегі борпылдақ материалдың қалың қабаты — ұсақ шаңнан үй көлеміндей тастарға дейін. Ол Ай бетіне ғарыштан үздіксіз соққылардан пайда болды.',
      en: 'The Moon’s “soil”: a thick layer of loose material on top of the bedrock, from tiny dust to house-sized boulders. It formed from the constant impacts from space on the lunar surface.'
    },
    source: { title: 'NASA Science: Moon Composition & Structure', url: 'https://science.nasa.gov/moon/composition/' }
  },
  {
    id: 'sky-crane',
    match: { ru: ['небесн(?:ый|ого|ому|ым|ом) кран(?:а|у|ом|е)?'], kk: ['аспан кран(?:ы|ын|ымен)?'], en: ['sky crane'] },
    title: { ru: '«Небесный кран»', kk: '«Аспан краны»', en: 'Sky crane' },
    text: {
      ru: 'Способ посадки Curiosity и Perseverance. Ракетная платформа зависает примерно в 20 м над поверхностью и опускает ровер на тросах (у Perseverance — на 7,6 м). Когда колёса касаются грунта, тросы перерезаются, а платформа улетает в сторону.',
      kk: 'Curiosity мен Perseverance қону тәсілі. Зымыранды платформа беттен шамамен 20 м биіктікте қалықтап, роверді арқанмен түсіреді (Perseverance-те — 7,6 м). Дөңгелектер топыраққа тигенде арқандар кесіледі, ал платформа шетке ұшып кетеді.',
      en: 'The way Curiosity and Perseverance landed. A rocket-powered platform hovers about 20 m above the ground and lowers the rover on cables (7.6 m for Perseverance). When the wheels touch down, the cables are cut and the platform flies away.'
    },
    source: { title: 'NASA JPL: Mars 2020 Perseverance Landing Press Kit — Mission Overview', url: 'https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/' }
  },
  {
    id: 'heat-shield',
    match: {
      ru: ['теплозащитн(?:ый|ого|ому|ым|ом) (?:экран|щит)(?:а|у|ом|е)?'],
      kk: ['жылу қорғаныс(?:ы)? (?:экраны|қалқаны)'],
      en: ['heat shields?']
    },
    title: { ru: 'Теплозащитный экран', kk: 'Жылудан қорғайтын экран', en: 'Heat shield' },
    text: {
      ru: 'Щит под капсулой, который принимает на себя жар при входе в атмосферу. У Perseverance его поверхность нагревалась примерно до 1300 °C; после раскрытия парашюта экран сбрасывают.',
      kk: 'Атмосфераға кіргенде ыстықты өзіне алатын капсула астындағы қалқан. Perseverance-те оның беті шамамен 1300 °C-қа дейін қызды; парашют ашылғаннан кейін экран тасталады.',
      en: 'The shield under the capsule that takes the heat of atmospheric entry. On Perseverance its surface reached about 1,300 °C; it is dropped after the parachute opens.'
    },
    source: { title: 'NASA JPL: Mars 2020 Perseverance Landing Press Kit — Mission Overview', url: 'https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/' }
  }
];
