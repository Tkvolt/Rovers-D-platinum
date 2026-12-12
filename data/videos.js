/*
 * Rovers of Solar System — видеоматериалы.
 *
 * Чтобы добавить видео, допишите объект в массив ниже. HTML-разметку менять не нужно:
 * видео появится в разделе «Видео» на странице rovers.html и в подробной карточке аппарата.
 *
 * Поля записи:
 *   id          — уникальный идентификатор (латиница, цифры, дефис).
 *   vehicle     — id аппарата, к которому относится видео, или null для общего видео.
 *                 Для карточек из rovers.html: surveyor3, eagle, alsep, lrv1, lrv2, lrv3,
 *                 viking1Lander, sojourner, spirit, opportunity, insightLander, ingenuity;
 *                 для карточек из data/vehicles.json — id записи: luna-9, lunokhod-1, lunokhod-2,
 *                 yutu, yutu-2, pragyan, mars-3, viking-2, phoenix, curiosity, perseverance, zhurong.
 *   type        — 'youtube' или 'mp4'.
 *   src         — для 'youtube': ссылка вида https://www.youtube.com/watch?v=XXXXXXXXXXX
 *                 или https://youtu.be/XXXXXXXXXXX;
 *                 для 'mp4': относительный путь (например, 'video/sojourner.mp4') или полный адрес.
 *                 Большие ролики не храните в репозитории GitHub: разместите их на внешнем хостинге
 *                 и укажите полный адрес, а папку video/ добавьте в .gitignore.
 *   poster      — путь к превью (например, 'img/sojourner-img.webp'); необязательно.
 *   captions    — для 'mp4': путь к файлу субтитров WebVTT (.vtt); необязательно.
 *   title, description, caption — тексты на трёх языках: { ru: '…', kk: '…', en: '…' }.
 *   source      — кто автор видео (текст, например 'NASA/JPL-Caltech'), указывается как есть.
 *   sourceUrl   — ссылка на страницу-первоисточник видео.
 *
 * Указывайте только видео с проверенным источником и разрешёнными условиями использования (см. AGENTS.md).
 *
 * Пример записи (раскомментируйте и замените значения):
 *
 * {
 *   id: 'example-video',
 *   vehicle: 'sojourner',
 *   type: 'youtube',
 *   src: 'https://www.youtube.com/watch?v=XXXXXXXXXXX',
 *   poster: 'img/sojourner-img.webp',
 *   title: { ru: 'Название', kk: 'Атауы', en: 'Title' },
 *   description: { ru: 'Краткое описание.', kk: 'Қысқаша сипаттама.', en: 'Short description.' },
 *   caption: { ru: 'Подпись.', kk: 'Жазу.', en: 'Caption.' },
 *   source: 'Автор видео',
 *   sourceUrl: 'https://example.org/page'
 * }
 */
window.ROS_VIDEOS = [
  {
    id: 'surveyor3-team',
    vehicle: 'surveyor3',
    type: 'mp4',
    src: 'video/surveyor3-video.mp4',
    title: { ru: 'Surveyor 3: посадка и встреча с Apollo 12', kk: 'Surveyor 3: қону және Apollo 12-мен кездесу', en: 'Surveyor 3: landing and the Apollo 12 visit' },
    description: { ru: 'Аппарат садится на Луну в апреле 1967 года, а в ноябре 1969 года к нему подходит астронавт экспедиции Apollo 12.', kk: 'Аппарат 1967 жылғы сәуірде Айға қонады, ал 1969 жылғы қарашада оған Apollo 12 экспедициясының астронавты келеді.', en: 'The lander touches down on the Moon in April 1967, and in November 1969 an Apollo 12 astronaut walks up to it.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'apollo11-team',
    vehicle: 'eagle',
    type: 'mp4',
    src: 'video/apollo11-video.mp4',
    title: { ru: 'Apollo 11: база Спокойствия', kk: 'Apollo 11: Тыныштық базасы', en: 'Apollo 11: Tranquility Base' },
    description: { ru: 'Лунный модуль Eagle в Море Спокойствия, флаг и первые следы на Луне. В подписях — знаменитые слова экипажа после посадки и первого шага.', kk: 'Тыныштық теңізіндегі Eagle ай модулі, ту және Айдағы алғашқы іздер. Жазуларда — экипаждың қонғаннан кейінгі және алғашқы қадамдағы әйгілі сөздері.', en: 'The lunar module Eagle in the Sea of Tranquility, the flag and the first footprints on the Moon. The captions quote the crew\'s famous words after landing and at the first step.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'apollo12-team',
    vehicle: 'alsep',
    type: 'mp4',
    src: 'video/apollo12-video.mp4',
    title: { ru: 'Apollo 12: точная посадка рядом с Surveyor 3', kk: 'Apollo 12: Surveyor 3 жанына дәл қону', en: 'Apollo 12: a pinpoint landing next to Surveyor 3' },
    description: { ru: 'Лунный модуль Intrepid садится в Океане Бурь. Чарльз Конрад и Алан Бин выходят на поверхность и во второй выход доходят до аппарата Surveyor 3.', kk: 'Intrepid ай модулі Дауылдар мұхитына қонады. Чарльз Конрад пен Алан Бин бетке шығып, екінші шығуда Surveyor 3 аппаратына жетеді.', en: 'The lunar module Intrepid lands in the Ocean of Storms. Charles Conrad and Alan Bean step out and, on their second moonwalk, reach Surveyor 3.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'apollo15-team',
    vehicle: 'lrv1',
    type: 'mp4',
    src: 'video/apollo15-video.mp4',
    title: { ru: 'Apollo 15: первый луноход у борозды Хэдли', kk: 'Apollo 15: Хэдли сайындағы алғашқы ай көлігі', en: 'Apollo 15: the first rover at Hadley Rille' },
    description: { ru: 'Лунный модуль садится у борозды Хэдли в Апеннинских горах, и астронавты впервые ездят по Луне на луноходе. Счётчик в углу показывает пройденное расстояние.', kk: 'Ай модулі Апеннин тауларындағы Хэдли сайының жанына қонады, ал астронавтар Айда алғаш рет ай көлігімен жүреді. Бұрыштағы есептегіш жүрілген қашықтықты көрсетеді.', en: 'The lunar module lands by Hadley Rille in the Apennine Mountains, and astronauts drive on the Moon for the first time. The counter in the corner shows the distance covered.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'apollo16-team',
    vehicle: 'lrv2',
    type: 'mp4',
    src: 'video/apollo16-video.mp4',
    title: { ru: 'Apollo 16: поездки по нагорью Декарта', kk: 'Apollo 16: Декарт таулы ауданындағы сапарлар', en: 'Apollo 16: driving across the Descartes Highlands' },
    description: { ru: 'Лунный модуль Orion садится в нагорье Декарта. Джон Янг и Чарльз Дьюк ездят на луноходе и устанавливают у места посадки научную станцию ALSEP.', kk: 'Orion ай модулі Декарт таулы ауданына қонады. Джон Янг пен Чарльз Дьюк ай көлігімен жүріп, қону орнына ALSEP ғылыми станциясын орнатады.', en: 'The lunar module Orion lands in the Descartes Highlands. John Young and Charles Duke drive the rover and set up the ALSEP science station near the landing site.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'apollo17-team',
    vehicle: 'lrv3',
    type: 'mp4',
    src: 'video/apollo17-video.mp4',
    title: { ru: 'Apollo 17: последняя экспедиция на Луну', kk: 'Apollo 17: Айға соңғы экспедиция', en: 'Apollo 17: the last expedition to the Moon' },
    description: { ru: 'Старт ракеты, посадка лунного модуля и работа астронавтов с луноходом. Ролик заканчивается надписью «Apollo 17 · December 1972».', kk: 'Зымыранның ұшуы, ай модулінің қонуы және астронавтардың ай көлігімен жұмысы. Ролик «Apollo 17 · December 1972» жазуымен аяқталады.', en: 'Launch, the lunar module landing and the astronauts working with the rover. The video ends with the title “Apollo 17 · December 1972”.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'luna9-team',
    vehicle: 'luna-9',
    type: 'mp4',
    src: 'video/luna9-video.mp4',
    title: { ru: 'Луна-9: первая мягкая посадка на Луну', kk: 'Луна-9: Айға алғашқы жұмсақ қону', en: 'Luna 9: the first soft landing on the Moon' },
    description: { ru: 'Старт ракеты, посадка шарообразной станции и раскрытие её лепестков на поверхности Океана Бурь.', kk: 'Зымыранның ұшуы, шар тәрізді станцияның қонуы және оның Дауылдар мұхитының бетінде күлтелерін ашуы.', en: 'Launch, the landing of the ball-shaped station and its petals opening on the surface of the Ocean of Storms.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'lunokhod1-team',
    vehicle: 'lunokhod-1',
    type: 'mp4',
    src: 'video/lunokhod1-video.mp4',
    title: { ru: 'Луноход-1: съезд на грунт и поездки', kk: 'Луноход-1: топыраққа түсу және сапарлар', en: 'Lunokhod 1: rolling off and driving' },
    description: { ru: 'Луноход съезжает по трапам с посадочной ступени станции Луна-17 и ездит по Морю Дождей.', kk: 'Луноход Луна-17 станциясының қону сатысынан трап арқылы түсіп, Жаңбырлар теңізінде жүреді.', en: 'The rover rolls down the ramps of the Luna 17 landing stage and drives across the Sea of Rains.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'lunokhod2-team',
    vehicle: 'lunokhod-2',
    type: 'mp4',
    src: 'video/lunokhod2-video.mp4',
    title: { ru: 'Луноход-2: работа у кратера Лемонье', kk: 'Луноход-2: Лемонье кратері маңындағы жұмыс', en: 'Lunokhod 2: working at Le Monnier crater' },
    description: { ru: 'Посадка станции Луна-21, съезд лунохода и поездки по лунной поверхности. Над горизонтом видна Земля.', kk: 'Луна-21 станциясының қонуы, луноходтың түсуі және Ай бетіндегі сапарлар. Көкжиектің үстінде Жер көрінеді.', en: 'The Luna 21 landing, the rover rolling off and driving on the lunar surface. Earth hangs above the horizon.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'yutu-team',
    vehicle: 'yutu',
    type: 'mp4',
    src: 'video/yutu-video.mp4',
    title: { ru: 'Юйту: посадка Чанъэ-3 и первый выезд', kk: 'Юйту: Чанъэ-3 қонуы және алғашқы сапар', en: 'Yutu: the Chang\'e 3 landing and first drive' },
    description: { ru: 'Посадочный аппарат Чанъэ-3 садится на Луну, ровер Юйту съезжает на грунт и отъезжает от него.', kk: 'Чанъэ-3 қону аппараты Айға қонады, Юйту ровері топыраққа түсіп, одан алыстайды.', en: 'The Chang\'e 3 lander touches down on the Moon, and the Yutu rover rolls onto the ground and drives away from it.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'yutu2-team',
    vehicle: 'yutu-2',
    type: 'mp4',
    src: 'video/yutu2-video.mp4',
    title: { ru: 'Юйту-2: на обратной стороне Луны', kk: 'Юйту-2: Айдың арғы жағында', en: 'Yutu-2: on the far side of the Moon' },
    description: { ru: 'Посадка Чанъэ-4 на обратной стороне Луны и поездки ровера Юйту-2, за которым остаётся колея.', kk: 'Чанъэ-4-тің Айдың арғы жағына қонуы және артында із қалдыратын Юйту-2 роверінің сапарлары.', en: 'Chang\'e 4 lands on the far side of the Moon, and the Yutu-2 rover drives off, leaving tracks behind.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'pragyan-team',
    vehicle: 'pragyan',
    type: 'mp4',
    src: 'video/pragyan-video.mp4',
    title: { ru: 'Прагьян: посадка Чандраяна-3', kk: 'Прагьян: Чандраян-3 қонуы', en: 'Pragyan: the Chandrayaan-3 landing' },
    description: { ru: 'Посадочный модуль Vikram садится в южных высоких широтах Луны, а ровер Прагьян с флагом Индии съезжает по трапу и едет по грунту.', kk: 'Vikram қону модулі Айдың оңтүстік биік ендіктеріне қонады, ал Үндістан туы бар Прагьян ровері трап арқылы түсіп, топырақ бетімен жүреді.', en: 'The Vikram lander touches down in the Moon\'s southern high latitudes, and the Pragyan rover, bearing India\'s flag, rolls down the ramp and drives off.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'viking1-team',
    vehicle: 'viking1Lander',
    type: 'mp4',
    src: 'video/viking1-video.mp4',
    title: { ru: 'Viking 1: посадка на Марс (1976)', kk: 'Viking 1: Марсқа қону (1976)', en: 'Viking 1: landing on Mars (1976)' },
    description: { ru: 'Спуск на парашюте 20 июля 1976 года и аппарат на поверхности Марса.', kk: '1976 жылғы 20 шілдедегі парашютпен түсу және Марс бетіндегі аппарат.', en: 'The parachute descent on July 20, 1976, and the lander on the surface of Mars.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'sojourner-team',
    vehicle: 'sojourner',
    type: 'mp4',
    src: 'video/sojourner-video.mp4',
    title: { ru: 'Sojourner: посадка на подушках и первый ровер на Марсе', kk: 'Sojourner: жастықтармен қону және Марстағы алғашқы ровер', en: 'Sojourner: an airbag landing and the first rover on Mars' },
    description: { ru: 'Станция Mars Pathfinder садится, подпрыгивая на надувных подушках, затем маленький ровер Sojourner съезжает по трапу и подъезжает к камням.', kk: 'Mars Pathfinder станциясы үрленетін жастықтармен секіріп қонады, содан кейін кішкентай Sojourner ровері трап арқылы түсіп, тастарға жақындайды.', en: 'Mars Pathfinder bounces down on inflated airbags, then the small Sojourner rover rolls down a ramp and drives up to the rocks.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'spirit-team',
    vehicle: 'spirit',
    type: 'mp4',
    src: 'video/spirit-video.mp4',
    title: { ru: 'Spirit: от запуска до последней связи', kk: 'Spirit: ұшырылудан соңғы байланысқа дейін', en: 'Spirit: from launch to last contact' },
    description: { ru: 'Перелёт к Марсу, работа ровера, пылевые вихри на снимках его камер и последний сеанс связи. В углу — дата и номер марсианских суток (сол).', kk: 'Марсқа ұшу, ровердің жұмысы, оның камераларының суреттеріндегі шаң құйындары және соңғы байланыс. Бұрышта — күні және марс тәулігінің (сол) нөмірі.', en: 'The cruise to Mars, the rover at work, dust devils caught by its cameras and the last contact. The corner shows the date and the Martian day (sol) number.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'opportunity-team',
    vehicle: 'opportunity',
    type: 'mp4',
    src: 'video/opportunity-video.mp4',
    title: { ru: 'Opportunity: 90 дней превратились в 15 лет', kk: 'Opportunity: 90 күн 15 жылға айналды', en: 'Opportunity: 90 days became 15 years' },
    description: { ru: 'Схема миссии: посадка в 2004 году, следы древней воды в слоях пород и работа вместо 90 запланированных дней до 2019 года.', kk: 'Миссия сызбасы: 2004 жылғы қону, тау жыныстары қабаттарындағы ежелгі су іздері және жоспарланған 90 күннің орнына 2019 жылға дейінгі жұмыс.', en: 'The mission in diagrams: landing in 2004, signs of ancient water in rock layers and work that lasted until 2019 instead of the planned 90 days.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'insight-team',
    vehicle: 'insightLander',
    type: 'mp4',
    src: 'video/insight-video.mp4',
    title: { ru: 'InSight: посадка и сейсмометр', kk: 'InSight: қону және сейсмометр', en: 'InSight: landing and the seismometer' },
    description: { ru: 'Посадка аппарата, раскрытие круглых солнечных панелей и установка сейсмометра на грунт. Круги вокруг него условно показывают сейсмические волны.', kk: 'Аппараттың қонуы, дөңгелек күн панельдерінің ашылуы және сейсмометрдің топыраққа орнатылуы. Оның айналасындағы шеңберлер сейсмикалық толқындарды шартты түрде көрсетеді.', en: 'The landing, the round solar panels unfolding and the seismometer being placed on the ground. The rings around it are a schematic picture of seismic waves.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'ingenuity-team',
    vehicle: 'ingenuity',
    type: 'mp4',
    src: 'video/ingenuity-video.mp4',
    title: { ru: 'Ingenuity: первый полёт на другой планете', kk: 'Ingenuity: басқа ғаламшардағы алғашқы ұшу', en: 'Ingenuity: the first flight on another planet' },
    description: { ru: 'Первый полёт вертолёта 19 апреля 2021 года и его работа разведчиком рядом с ровером Perseverance. Его рассчитывали на 5 полётов, а он совершил больше 70.', kk: 'Тікұшақтың 2021 жылғы 19 сәуірдегі алғашқы ұшуы және оның Perseverance роверінің жанындағы барлаушы ретіндегі жұмысы. Ол 5 ұшуға есептелген, бірақ 70-тен астам ұшу жасады.', en: 'The helicopter\'s first flight on April 19, 2021, and its work as a scout for the Perseverance rover. It was designed for 5 flights and made more than 70.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно. Подписи в ролике — на английском языке.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған. Ролик ішіндегі жазулар — ағылшын тілінде.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically. On-screen text is in English.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'mars3-team',
    vehicle: 'mars-3',
    type: 'mp4',
    src: 'video/mars3-video.mp4',
    title: { ru: 'Марс-3: спуск и посадка (1971)', kk: 'Марс-3: түсу және қону (1971)', en: 'Mars 3: descent and landing (1971)' },
    description: { ru: 'Спускаемый аппарат опускается на парашюте сквозь пыльную атмосферу и раскрывает лепестки на поверхности Марса.', kk: 'Түсу аппараты шаңды атмосфера арқылы парашютпен түсіп, Марс бетінде күлтелерін ашады.', en: 'The descent capsule parachutes through the dusty atmosphere and opens its petals on the surface of Mars.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'viking2-team',
    vehicle: 'viking-2',
    type: 'mp4',
    src: 'video/viking2-video.mp4',
    title: { ru: 'Viking 2: на равнине Утопия', kk: 'Viking 2: Утопия жазығында', en: 'Viking 2: on Utopia Planitia' },
    description: { ru: 'Спуск аппарата, работа на каменистой равнине и та же местность, покрытая белым инеем.', kk: 'Аппараттың түсуі, тасты жазықтағы жұмыс және ақ қырауға жабылған сол жер.', en: 'The descent, work on the rocky plain and the same landscape covered in white frost.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'phoenix-team',
    vehicle: 'phoenix',
    type: 'mp4',
    src: 'video/phoenix-video.mp4',
    title: { ru: 'Phoenix: посадка у северного полюса Марса', kk: 'Phoenix: Марстың солтүстік полюсі маңына қону', en: 'Phoenix: landing near the north pole of Mars' },
    description: { ru: 'Спуск на тормозных двигателях, раскрытие круглых солнечных панелей и работа ковша. Грунт вокруг расчерчен многоугольниками, как в полярных районах.', kk: 'Тежегіш қозғалтқыштармен түсу, дөңгелек күн панельдерінің ашылуы және шөміштің жұмысы. Айналадағы топырақ полярлық аймақтардағыдай көпбұрыштарға бөлінген.', en: 'The descent on braking engines, the round solar panels unfolding and the scoop at work. The ground around is divided into polygons, as in polar regions.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'curiosity-team',
    vehicle: 'curiosity',
    type: 'mp4',
    src: 'video/curiosity-video.mp4',
    title: { ru: 'Curiosity: посадка с «небесным краном»', kk: 'Curiosity: «аспан кранымен» қону', en: 'Curiosity: the sky crane landing' },
    description: { ru: 'Ровер опускается на тросах с ракетной платформы («небесный кран»), а затем едет по марсианской равнине.', kk: 'Ровер зымыранды платформадан («аспан кранынан») арқанмен түсіріледі, содан кейін марс жазығымен жүреді.', en: 'The rover is lowered on cables from a rocket-powered platform (the “sky crane”) and then drives across the Martian plain.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'perseverance-team',
    vehicle: 'perseverance',
    type: 'mp4',
    src: 'video/perseverance-video.mp4',
    title: { ru: 'Perseverance: посадка и пробирки с образцами', kk: 'Perseverance: қону және үлгілер салынған түтіктер', en: 'Perseverance: landing and sample tubes' },
    description: { ru: 'Посадка с помощью «небесного крана», вертолёт Ingenuity рядом с ровером и ряд пробирок с образцами, которые ровер оставляет на грунте.', kk: '«Аспан кранының» көмегімен қону, ровердің жанындағы Ingenuity тікұшағы және ровер топыраққа қалдыратын үлгілер салынған түтіктер қатары.', en: 'The sky crane landing, the Ingenuity helicopter beside the rover and a row of sample tubes the rover leaves on the ground.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  },
  {
    id: 'zhurong-team',
    vehicle: 'zhurong',
    type: 'mp4',
    src: 'video/zhurong-video.mp4',
    title: { ru: 'Чжужун: посадка Тяньвэнь-1 на Марс', kk: 'Чжужун: Тяньвэнь-1-дің Марсқа қонуы', en: 'Zhurong: the Tianwen-1 landing on Mars' },
    description: { ru: 'Посадочный модуль садится на тормозном двигателе, ровер Чжужун съезжает по трапу и раскрывает солнечные панели.', kk: 'Қону модулі тежегіш қозғалтқышпен қонады, Чжужун ровері трап арқылы түсіп, күн панельдерін ашады.', en: 'The lander touches down on its braking engine, and the Zhurong rover rolls down the ramp and opens its solar panels.' },
    caption: { ru: 'Анимация, а не съёмка: аппараты и местность нарисованы условно.', kk: 'Бұл түсірілім емес, анимация: аппараттар мен жер бедері шартты түрде салынған.', en: 'An animation, not real footage: the spacecraft and terrain are drawn schematically.' },
    source: 'D-Platinum Team'
  }
];
