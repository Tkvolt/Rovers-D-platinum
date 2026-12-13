/*
 * Rovers of Solar System — упрощённая физическая модель конструктора миссий.
 *
 * ЭТО МОДЕЛЬ, А НЕ ТОЧНЫЙ РАСЧЁТ NASA. Она нужна, чтобы показать, как решения
 * (источник энергии, масса, место посадки) влияют на результат.
 *
 * Два вида чисел:
 *  1. Константы тел — из справочных страниц NASA NSSDCA (ссылки ниже).
 *  2. Коэффициенты модели (MODEL) — подобраны командой для правдоподобного результата.
 *     Это не измерения; их можно менять. Описание — docs/constructor.md, раздел «Модель».
 *
 * Вместо 'moon' или 'mars' функции принимают и объект планеты — так считает Alien Planet Challenge
 * (js/alien.js, вымышленные планеты из data/alien-planets.json). Поля объекта: gravity (м/с²),
 * pressureMbar, molarMass (кг/моль), temperatureC (средняя), dayC и nightC, dayHours, irradiance (Вт/м²), dusty.
 *
 * Все функции чистые: результат зависит только от аргументов.
 * Подключается обычным скриптом: window.ROS_PHYSICS.
 */
(function (root) {
  'use strict';

  /* ---------- 1. Константы тел (NSSDCA) ---------- */

  // Mars Fact Sheet, NASA NSSDCA, обновлено 19 May 2025:
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
  // Moon Fact Sheet, NASA NSSDCA, обновлено 11 January 2024:
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
  var BODIES = {
    mars: {
      gravity: 3.73,              // Surface gravity (mean), м/с²
      pressureMbar: 6.36,         // Surface pressure, мбар, у среднего радиуса (4,0–8,7 по сезонам)
      dayHours: 24.6597,          // Length of day, ч (солнечные сутки — сол)
      irradiance: 586.2,          // Solar irradiance, Вт/м²
      semimajorAxisKm: 227.956e6, // Semimajor axis, 10^6 км → км
      radiusKm: 3389.5            // Volumetric mean radius, км
    },
    moon: {
      gravity: 1.62,              // Surface gravity, м/с²
      pressureMbar: 3e-12,        // Surface pressure (night): 3·10⁻¹⁵ бар = 3·10⁻¹² мбар
      dayHours: 29.53 * 24,       // Synodic period 29,53 сут — длина лунных суток (день + ночь)
      irradiance: 1361.0,         // Solar irradiance, Вт/м²
      distanceFromEarthKm: 0.3844e6, // Semimajor axis орбиты вокруг Земли, 10^6 км → км
      radiusKm: 1737.4              // Volumetric mean radius, км
    }
  };

  var EARTH = {
    irradiance: 1361.0,           // Solar irradiance Земли, Вт/м² (те же страницы NSSDCA)
    semimajorAxisKm: 149.598e6    // Semimajor axis Земли, 10^6 км (Mars Fact Sheet)
  };

  // Скорость света — точное значение по определению метра в Международной системе единиц (СИ).
  var LIGHT_SPEED_KM_S = 299792.458;

  /* ---------- 2. Коэффициенты модели (MODEL, подобраны командой) ---------- */

  var MODEL = {
    landingBase: { mars: 0.9, moon: 0.92 },  // базовый шанс посадки без штрафов
    marsElevationPenaltyPerKm: 0.04,         // Марс: −4 % за каждый км высоты выше −2 км (меньше атмосферы для торможения)
    marsElevationReferenceKm: -2,
    slopePenaltyPerDeg: 0.02,                // −2 % за градус уклона
    massPenaltyPerKg: 0.0008,                // −8 % за каждые 100 кг сверх 120 кг
    massReferenceKg: 120,
    dustPerSol: 0.0006,                      // Марс: доля пыли на панелях растёт за сол (калибровка: Spirit и Opportunity ≥ 1 года, тесты tests/physics.html)
    dustMax: 0.8,
    rtgDeclinePerYear: 0.093,                // РИТЭГ: доля мощности, теряемая за год (калибровка: ALSEP, 70 → 63,5 Вт за год)
    marsNightNeedsHeaterAndBattery: true,
    lifetimeCapDays: { mars: 3650, moon: 3650 }, // верхняя граница расчёта, земных суток
    planetCapDays: 3650,                     // то же для планеты-объекта
    batteryNightHours: 24,                   // ночь длиннее этого батареи не переживают
    coldLimitC: -40,                         // ночью холоднее — нужен обогрев
    hotLimitC: 60,                           // днём жарче — нужна теплозащита
    chuteDrag: 0.7,                          // коэффициент сопротивления парашюта
    craftDrag: 1.2,                          // и самого аппарата без парашюта
    craftAreaM2: 4,
    approachSpeed: 200                       // скорость в начале последнего участка спуска, м/с
  };

  /* ---------- Вспомогательное ---------- */

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function body(name) {
    if (name && typeof name === 'object') {
      return name;
    }
    var b = BODIES[name];
    if (!b) {
      throw new Error('Неизвестное тело: ' + name);
    }
    return b;
  }

  // Что на этом теле мешает работать. Для Луны и Марса — правила конструктора, для планеты-объекта —
  // из её температуры, длины ночи и пыли.
  function conditions(name) {
    if (typeof name === 'string') {
      return { longNight: name === 'moon', cold: true, hot: false, dusty: name === 'mars',
        needsBattery: MODEL.marsNightNeedsHeaterAndBattery, cap: MODEL.lifetimeCapDays[name] };
    }
    return { longNight: name.dayHours / 2 > MODEL.batteryNightHours, cold: name.nightC < MODEL.coldLimitC,
      hot: name.dayC > MODEL.hotLimitC, dusty: !!name.dusty, needsBattery: true, cap: MODEL.planetCapDays };
  }

  /* ---------- 3. Функции модели ---------- */

  /**
   * Отношение солнечного потока у тела к земному (= (1 а. е. / r)²).
   */
  function irradianceRatio(bodyName) {
    return body(bodyName).irradiance / EARTH.irradiance;
  }

  /**
   * Пиковая мощность солнечной панели в полдень, Вт.
   * P = P_Земля × (1 а. е. / r)² × cos(широта) × (1 − доля пыли)
   * ratedWattsAtEarth — мощность той же панели у Земли (паспортное значение детали).
   */
  function solarPeakPower(ratedWattsAtEarth, bodyName, latitudeDeg, dustFraction) {
    var cosLat = Math.max(0, Math.cos(latitudeDeg * Math.PI / 180));
    return ratedWattsAtEarth * irradianceRatio(bodyName) * cosLat * (1 - clamp(dustFraction || 0, 0, 1));
  }

  /**
   * Средняя за полные сутки мощность солнечной панели, Вт.
   * Модель: солнце светит половину суток, мощность меняется по синусоиде → среднее = P_пик / π.
   */
  function solarAveragePower(ratedWattsAtEarth, bodyName, latitudeDeg, dustFraction) {
    return solarPeakPower(ratedWattsAtEarth, bodyName, latitudeDeg, dustFraction) / Math.PI;
  }

  /**
   * Мощность РИТЭГ через years лет, Вт. Модель: постоянная доля потерь в год.
   */
  function rtgPower(initialWatts, years) {
    return initialWatts * Math.pow(1 - MODEL.rtgDeclinePerYear, Math.max(0, years));
  }

  /**
   * Энергобаланс за сутки тела, Вт·ч: выработка минус потребление.
   * consumptionWatts — средняя мощность всех потребителей (приборы, связь, обогрев).
   */
  function dailyEnergyBalance(averageGenerationWatts, consumptionWatts, bodyName) {
    var hours = body(bodyName).dayHours;
    return (averageGenerationWatts - consumptionWatts) * hours;
  }

  /**
   * Шанс успешной посадки (0–1).
   * На Марсе снижается с высотой места: выше — тоньше атмосфера для торможения.
   * Снижается с уклоном и массой аппарата.
   */
  function landingChance(params) {
    var chance = MODEL.landingBase[params.body];
    if (params.body === 'mars' && typeof params.elevationKm === 'number') {
      chance -= Math.max(0, params.elevationKm - MODEL.marsElevationReferenceKm) * MODEL.marsElevationPenaltyPerKm;
    }
    chance -= Math.max(0, params.slopeDeg || 0) * MODEL.slopePenaltyPerDeg;
    chance -= Math.max(0, (params.massKg || 0) - MODEL.massReferenceKg) * MODEL.massPenaltyPerKg;
    return clamp(chance, 0.05, 0.98);
  }

  /**
   * Задержка связи в одну сторону, секунды. Для Марса — диапазон:
   * от ближайшего до самого дальнего положения (модель круговых орбит).
   */
  function commDelaySeconds(bodyName) {
    if (bodyName === 'moon') {
      var d = BODIES.moon.distanceFromEarthKm / LIGHT_SPEED_KM_S;
      return { min: d, max: d };
    }
    var near = BODIES.mars.semimajorAxisKm - EARTH.semimajorAxisKm;
    var far = BODIES.mars.semimajorAxisKm + EARTH.semimajorAxisKm;
    return { min: near / LIGHT_SPEED_KM_S, max: far / LIGHT_SPEED_KM_S };
  }

  /**
   * Срок работы миссии.
   * config: { body, power: 'solar'|'rtg', solarRatedWatts, rtgWatts, consumptionWatts,
   *           latitudeDeg, heater: 'none'|'electric'|'rhu', hasBattery }
   * Возвращает { days (земные сутки), localDays (солы или лунные сутки), reason }.
   * heater: 'shield' — теплозащита, она нужна только на жаркой планете-объекте.
   * reason: 'energy' | 'dust' | 'night' | 'cold' | 'heat' | 'cap'.
   */
  function missionLifetime(config) {
    var b = body(config.body);
    var dayFactor = b.dayHours / 24;          // сколько земных суток в одних сутках тела
    var limits = conditions(config.body);
    var cap = limits.cap;
    var consumption = Math.max(0, config.consumptionWatts || 0);

    function result(days, reason) {
      var d = clamp(days, 0, cap);
      return { days: d, localDays: d / dayFactor, reason: d >= cap ? 'cap' : reason };
    }

    if (limits.hot && config.heater !== 'shield') {
      return result(dayFactor / 2, 'heat');
    }
    // Без обогрева аппарат на солнечных панелях не переживает холодную ночь (модель).
    // РИТЭГ сам выделяет тепло, поэтому в модели ему отдельный обогрев не нужен.
    if (limits.cold && (config.heater === 'none' || config.heater === 'shield') && config.power !== 'rtg') {
      return result(limits.longNight ? dayFactor / 2 : dayFactor, 'cold');
    }

    if (config.power === 'rtg') {
      var initial = config.rtgWatts || 0;
      if (initial <= consumption) {
        return result(0, 'energy');
      }
      var years = Math.log(consumption / initial) / Math.log(1 - MODEL.rtgDeclinePerYear);
      return result(years * 365.25, 'energy');
    }

    // Солнечные панели
    if (limits.longNight) {
      // Лунная ночь длится около половины синодического периода (~14,8 земных суток).
      // Модель: батареи конструктора её не переживают — работа ограничена одним лунным днём.
      var average = solarAveragePower(config.solarRatedWatts || 0, config.body, config.latitudeDeg || 0, 0) * 2; // днём
      if (average <= consumption) {
        return result(0, 'energy');
      }
      return result(dayFactor / 2, 'night');
    }

    if (limits.needsBattery && !config.hasBattery) {
      return result(dayFactor / 2, 'night');
    }
    var p0 = solarAveragePower(config.solarRatedWatts || 0, config.body, config.latitudeDeg || 0, 0);
    if (p0 <= consumption) {
      return result(0, 'energy');
    }
    if (!limits.dusty) {
      return result(cap, 'cap');
    }
    // Марс: пыль постепенно покрывает панели.
    // P(t) = p0 × (1 − k·t) ≥ consumption → t ≤ (1 − consumption / p0) / k
    var dustLimit = MODEL.dustMax;
    var needed = 1 - consumption / p0;
    if (needed >= dustLimit) {
      return result(cap, 'cap');
    }
    var sols = needed / MODEL.dustPerSol;
    return result(sols * dayFactor, 'dust');
  }

  /**
   * Плотность воздуха у поверхности, кг/м³ — уравнение состояния идеального газа: ρ = p·M / (R·T).
   * Проверка по NSSDCA: Земля 1,217, Марс около 0,016 (tests/physics.html).
   */
  function airDensity(planet) {
    var R = 8.314462618;   // универсальная газовая постоянная, Дж/(моль·К), СИ
    return planet.pressureMbar * 100 * planet.molarMass / (R * (planet.temperatureC + 273.15));
  }

  /**
   * Установившаяся скорость снижения, м/с: сила тяжести равна сопротивлению воздуха,
   * v = √(2·m·g / (ρ·C·S)). Без воздуха — бесконечность.
   */
  function descentSpeed(massKg, planet, areaM2, drag) {
    var density = airDensity(planet);
    return density > 0 ? Math.sqrt(2 * massKg * planet.gravity / (density * drag * areaM2)) : Infinity;
  }

  /**
   * Последний участок спуска. craft: { massKg, chuteM2 (0 — нет парашюта), thrustN, deltaV (запас торможения
   * двигателей, м/с) }. Сначала тормозит воздух, потом двигатели: если они тормозят с ускорением a = F/m,
   * а тяжесть g тянет вниз, из запаса на торможение идёт доля (a − g) / a.
   * Возвращает { before — скорость перед двигателями, touchdown — скорость касания, lift — тяга / вес }.
   */
  function finalDescent(planet, craft) {
    var air = craft.chuteM2 ? descentSpeed(craft.massKg, planet, craft.chuteM2, MODEL.chuteDrag)
      : descentSpeed(craft.massKg, planet, MODEL.craftAreaM2, MODEL.craftDrag);
    var before = Math.min(MODEL.approachSpeed, air);
    var a = (craft.thrustN || 0) / craft.massKg;
    var useful = a > planet.gravity ? (craft.deltaV || 0) * (a - planet.gravity) / a : 0;
    return { before: before, touchdown: Math.max(0, before - useful), lift: a / planet.gravity };
  }

  /**
   * Научные очки: сумма полезности приборов для цели × доля проработанного времени.
   * relevance — { instrumentId: вес 0–3 } для выбранной цели (из components.json).
   */
  function sciencePoints(instrumentIds, relevance, lifetimeDays, capDays) {
    var base = instrumentIds.reduce(function (sum, id) {
      return sum + (relevance && relevance[id] ? relevance[id] : 0);
    }, 0);
    var timeFactor = Math.sqrt(clamp(lifetimeDays / (capDays || 365), 0, 1));
    return Math.round(base * 10 * (0.3 + 0.7 * timeFactor));
  }

  /**
   * Расстояние по поверхности тела между двумя точками, км (тело — шар среднего радиуса).
   */
  function surfaceDistanceKm(bodyName, lat1, lon1, lat2, lon2) {
    var r = body(bodyName).radiusKm;
    var toRad = Math.PI / 180;
    var dLat = (lat2 - lat1) * toRad;
    var dLon = (lon2 - lon1) * toRad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  /**
   * Детерминированное «случайное» число 0–1 по строке: одна и та же миссия
   * (те же параметры в ссылке) всегда даёт один и тот же исход посадки.
   */
  function seededRandom(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 100000) / 100000;
  }

  root.ROS_PHYSICS = {
    BODIES: BODIES,
    EARTH: EARTH,
    MODEL: MODEL,
    LIGHT_SPEED_KM_S: LIGHT_SPEED_KM_S,
    irradianceRatio: irradianceRatio,
    solarPeakPower: solarPeakPower,
    solarAveragePower: solarAveragePower,
    rtgPower: rtgPower,
    dailyEnergyBalance: dailyEnergyBalance,
    landingChance: landingChance,
    commDelaySeconds: commDelaySeconds,
    missionLifetime: missionLifetime,
    airDensity: airDensity,
    descentSpeed: descentSpeed,
    finalDescent: finalDescent,
    sciencePoints: sciencePoints,
    surfaceDistanceKm: surfaceDistanceKm,
    seededRandom: seededRandom
  };
})(typeof window !== 'undefined' ? window : this);
