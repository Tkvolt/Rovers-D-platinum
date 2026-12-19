/* Переводы интерфейса: английский (en).
 * Хранятся в JS, а не в JSON, чтобы сайт работал и при открытии index.html
 * как локального файла: браузеры запрещают fetch() для file://. */
window.ROS_I18N = window.ROS_I18N || {};
window.ROS_I18N.en = {
  "feedbackPage": {
    "meta": {
      "title": "Feedback — Rovers of Solar System",
      "description": "Write to the Rovers of Solar System team: what you liked, where something is broken, which inaccuracy in the science data you noticed and what to add."
    },
    "eyebrow": "Feedback",
    "title": "Leave feedback",
    "lead": "What did you like, what was unclear, where is something broken? The project team reads every message. If you noticed an inaccuracy in the science data, tell us the page and the spacecraft or failure — we will check the fact against the source.",
    "privacy": "Only the project team sees your feedback; it is not published in the app. Do not write your name, surname, email, phone number or school: we do not need them.",
    "formTitle": "Feedback form",
    "ratingLegend": "Rate the app (optional)",
    "rating": {
      "1": "1 — did not like it at all",
      "2": "2 — mostly did not like it",
      "3": "3 — it is okay",
      "4": "4 — liked it",
      "5": "5 — loved it"
    },
    "topicLabel": "What is it about",
    "topic": {
      "general": "General impression",
      "bug": "Something does not work",
      "science": "Inaccuracy in the science data",
      "idea": "Idea: what to add",
      "other": "Other"
    },
    "messageLabel": "Your feedback",
    "messageHint": "From 10 to 2000 characters.",
    "counter": "{n} of 2000",
    "send": "Send feedback",
    "sending": "Sending…",
    "sent": "Thank you! Your feedback was sent to the project team.",
    "errLength": "Write from 10 to 2000 characters.",
    "errRate": "Too many messages in the last hour. Please try later.",
    "errCooldown": "Your feedback has been sent. You can send another one in a minute.",
    "errNotInstalled": "Feedback is not switched on yet. Please try later.",
    "errNetwork": "Could not send your feedback. Check your connection and try again.",
    "off": "Sending feedback is not set up in this app yet.",
    "noscript": "The feedback form needs JavaScript: turn it on to send feedback.",
    "spam": "Do not fill in this field"
  },
  "meta": {
    "title": "Some made it. Others crashed. Find out why. — Rovers of Solar System",
    "description": "Real crashes and landings on the Moon and Mars: investigate the causes using space agency documents, land a spacecraft yourself and build your own mission."
  },
  "a11y": {
    "skip": "Skip to main content"
  },
  "glossary": {
    "source": "Source:",
    "what": "what is this?"
  },
  "landingGame": {
    "title": "Seven minutes of terror",
    "lead": "That is what engineers call landing on Mars: from atmospheric entry to stopping on the ground takes about seven minutes. A signal takes about 11 minutes to reach Earth, so nobody on Earth can help in time — the spacecraft decides everything itself. Try being its onboard computer.",
    "note": "This is a simplified game, not an exact model. Stages and numbers follow JPL’s Perseverance landing press kit (2021). Situations with faulty sensors are marked as game situations; their outcomes follow the investigations of real failures on the Failures page.",
    "eyebrow": "Game",
    "appTitle": "Landing on Mars",
    "meta": {
      "title": "“Seven minutes of terror” game — Rovers of Solar System",
      "description": "Be the on-board computer of a Mars lander and guide it through atmospheric entry, the parachute and touchdown. Stages and numbers follow the NASA JPL press kit."
    },
    "sources": "Sources",
    "noscript": "The game needs JavaScript: turn it on to try the landing.",
    "shortNote": "A simplified game based on the JPL press kit, not an exact model",
    "loadError": "The game could not be loaded."
  },
  "share": {
    "button": "Share",
    "shared": "Done!",
    "downloaded": "Picture saved — send it to your friends.",
    "error": "Could not make the picture in this browser.",
    "profileEyebrow": "My level",
    "rankLine": "Level: {level}. Achievements: {n} of {total}",
    "solved": "Failures solved: {n} of {total}",
    "quizBest": "Best quiz score: {n} of 10",
    "landings": "Successful constructor landings: {n}",
    "quizEyebrow": "Space quiz",
    "quizCall": "Can you beat it? Test yourself!",
    "download": "Download image",
    "copy": "Copy link",
    "copied": "Link copied.",
    "copyManual": "Copy the link manually: {url}",
    "useButtons": "Could not open the share menu — download the image or copy the link.",
    "player": "Player: {name}",
    "ctorEyebrow": "Mission builder · science points",
    "ctorLanded": "Landing succeeded: {body}",
    "ctorCrashed": "Landing failed: {body}",
    "ctorModel": "Simplified model, not a NASA calculation",
    "astro": "Show my astronaut on the picture"
  },
  "nav": {
    "label": "Main navigation",
    "menu": "Menu",
    "home": "Home",
    "failures": "Failures",
    "rovers": "Rovers",
    "constructor": "Mission builder",
    "quiz": "Quiz",
    "game": "Game",
    "sources": "Sources",
    "about": "About",
    "feedback": "Feedback",
    "account": "Profile",
    "app": "App",
    "you": "You on the Moon and Mars",
    "ar": "Rover in your room",
    "collection": "Collection",
    "alien": "Alien Planet Challenge",
    "ranking": "Ranking and teams",
    "wardrobe": "Astronaut wardrobe",
    "privacy": "Privacy Policy",
    "terms": "Terms of Use"
  },
  "common": {
    "confirmYes": "Yes",
    "confirmNo": "Cancel",
    "soon": "soon",
    "inProgress": "Section in progress",
    "newTab": " (opens in a new tab)",
    "moreInfo": "How it works and where the data comes from",
    "moreLink": "details",
    "badgeModel": "Model",
    "badgeGame": "Game",
    "reload": "Reload"
  },
  "lang": {
    "label": "App language",
    "changed": "App language: English"
  },
  "hero": {
    "eyebrow": "The Moon and Mars: landings and failures",
    "lead": "Investigate real failures using space agency documents, land a spacecraft yourself and build your own mission.",
    "title": "Some made it. Others crashed. Find out why.",
    "ctaGame": "Land a spacecraft on Mars",
    "ctaFailures": "Investigate a failure",
    "ctaConstructor": "Build your own mission"
  },
  "sections": {
    "title": "What you can do",
    "failures": {
      "title": "Failures: missions that went wrong",
      "text": "Failed missions to the Moon and Mars: find the cause from the timeline and the clues, then compare your explanation with the review board."
    },
    "rovers": {
      "title": "Rovers and exploration vehicles",
      "text": "How robotic vehicles are built, what tasks they perform and what scientists have learned thanks to their work."
    },
    "constructor": {
      "title": "Mission builder",
      "text": "Build your own lander for the Moon or Mars, pick a landing site and see the result from a simplified model."
    },
    "quiz": {
      "title": "Quiz",
      "text": "Test your knowledge of the app's materials and read an explanation for every answer."
    },
    "game": {
      "title": "“Seven minutes of terror” game",
      "text": "Guide a spacecraft through atmospheric entry, the parachute and landing on Mars. Make a mistake and find out which real mission crashed the same way."
    },
    "account": {
      "title": "Profile",
      "text": "Your level, daily tasks and achievements: the quiz, solved failures, the game, the time machine and missions from the builder."
    },
    "sources": {
      "title": "Scientific sources",
      "text": "The NSSDCA archive, the papers actually used, and image credits."
    },
    "feedback": {
      "title": "Leave feedback",
      "text": "Found a bug, an inaccuracy in the science data, or have an idea? Write to the project team."
    },
    "about": {
      "title": "About the project",
      "text": "Why the app exists, who it is for, and how information is chosen."
    },
    "alien": {
      "text": "Land a craft on one of six fictional planets: each has its own gravity, air, day length and temperature."
    },
    "collection": {
      "text": "Cards of spacecraft, failures and missions open as you learn and play. Profile decorations come in Space Packs."
    },
    "openAlien": "Choose a planet",
    "openFailures": "Open the failure analysis",
    "openRovers": "Open the rovers section",
    "openConstructor": "Open the builder",
    "openQuiz": "Open the quiz",
    "openGame": "Open the game",
    "openAccount": "Open your profile",
    "openSources": "Open the sources",
    "openFeedback": "Write feedback",
    "openAbout": "Open the about page",
    "you": {
      "title": "You on the Moon and Mars",
      "text": "Find out what scales would show on the Moon and Mars, how high you would jump there and how old you are in Mars years."
    },
    "openYou": "Open the calculator"
  },
  "science": {
    "title": "Scientific reliability",
    "lead": "Every scientific statement in this app rests on a reliable source: first official materials from space agencies and the companies that own the missions, then accident investigation reports, scientific papers, university materials and authoritative encyclopaedias.",
    "nssdca": {
      "title": "The NASA NSSDCA archive",
      "text": "The project's primary source is the NASA Space Science Data Coordinated Archive (NSSDCA). It holds information about celestial bodies, space missions and spacecraft, as well as the results of scientific observations.",
      "link": "Visit the NSSDCA website"
    },
    "articles": {
      "title": "Other verifiable sources",
      "text": "Besides the NASA archive, we use official materials from ESA, Roscosmos, CNSA, ISRO, JAXA and the companies that own the missions, accident investigation reports, scientific papers, materials from universities and research institutes, and authoritative encyclopaedias and popular-science publications. Blogs, forums, social media and sites without an author do not count as sources. From Wikipedia we take only facts with a reference, and the app cites that original source."
    },
    "labels": "We clearly mark where real measurements are shown and where you are looking at models, diagrams or artistic illustrations.",
    "exception": "InSight coordinates come from Golombek et al. (2020) because the NSSDCA record does not give those numbers. Ingenuity's flight 72 endpoint comes from the NASA flight-path file and is labeled as a route reconstruction, not as an orbital survey."
  },
  "about": {
    "title": "About the project",
    "text": "Rovers of Solar System was created as part of the international NASA Space Apps Challenge and is now presented at the World Space Olympiad: Inventors. Our goal is to make space exploration accessible, engaging and scientifically accurate for school students and teenagers."
  },
  "footer": {
    "navLabel": "Footer navigation",
    "science": "Scientific reliability",
    "about": "About the project",
    "sources": "Sources",
    "note": "Rovers of Solar System is an educational project created for the NASA Space Apps Challenge and presented at the World Space Olympiad: Inventors."
  },
  "missionsPage": {
    "type": {
      "crewedLander": "Crewed lunar module",
      "sciencePackage": "Science instrument package",
      "rover": "Rover",
      "lander": "Lander",
      "helicopter": "Helicopter"
    },
    "label": {
      "landing": "Landing",
      "deployed": "Start of surface operations",
      "firstFlight": "First flight",
      "lastContact": "Last contact",
      "contactLost": "Contact lost",
      "shutdown": "Instruments shut down",
      "lastFlight": "Last flight"
    },
    "sourceKind": {
      "craft": "Vehicle record",
      "mission": "Mission record",
      "lrvAll": "General page on the LRVs of Apollo 15, 16 and 17",
      "program": "Programme page",
      "project": "Project page"
    }
  },
  "failuresPage": {
    "meta": {
      "title": "Failures: missions that went wrong — Rovers of Solar System",
      "description": "Failed missions to the Moon and Mars: timelines, clues and the findings of official review boards. Try to find the cause yourself."
    },
    "eyebrow": "Failure analysis",
    "title": "Failures: missions that went wrong",
    "lead": "After a failure, engineers rebuild the sequence of events from telemetry — the data the spacecraft sent to Earth — find the cause and change the design or the way they operate. In this way the mistakes of one mission help the next ones reach their target and land.",
    "howTo": "In the investigation, study the timeline and the clues, choose an explanation and compare it with the official review board's conclusion.",
    "catalogTitle": "Failure catalogue",
    "dataNote": "Failure causes come from materials of space agencies and the companies that own the missions, review board reports, scientific papers and NASA's history \"Beyond Earth\". When sources disagree, the value from the more official and more recent source is used and the other is recorded in the data. If a cause has not been officially established, the card says so.",
    "noscript": "The failure catalogue is built by a script from data/failures.json. Turn on JavaScript to see the cards and investigations. The project's sources are listed on the Sources page.",
    "loadError": "The failure data could not be loaded. Please reload the page. If the app is opened as a file from disk, run it through a web server (see docs/PUBLISH.md).",
    "filters": {
      "title": "Filters",
      "body": "Celestial body",
      "all": "All",
      "country": "Country",
      "allCountries": "All countries",
      "phase": "Failure phase",
      "allPhases": "All phases",
      "decade": "Decade",
      "allDecades": "All years",
      "decadeLabel": "{decade}s",
      "reset": "Reset filters",
      "more": "More filters: country, phase, decade"
    },
    "results": {
      "count": "Showing {shown} of {total} failures",
      "empty": "No failures match the selected filters. Change the options or reset the filters."
    },
    "body": {
      "moon": "Moon",
      "mars": "Mars"
    },
    "phase": {
      "launch": "Launch",
      "cruise": "Cruise",
      "orbit_insertion": "Orbit insertion",
      "orbit": "In orbit",
      "landing": "Landing",
      "surface": "Surface operations"
    },
    "outcome": {
      "crash": "Crashed",
      "lost_contact": "Contact lost",
      "missed": "Missed orbit or flew past",
      "partial": "Partial success",
      "crew_return": "Crew returned safely",
      "objective_failed": "Science objective not met",
      "stranded": "Stranded in Earth orbit",
      "aborted": "Mission aborted in flight",
      "unknown": "Outcome to be confirmed"
    },
    "label": {
      "body": "Body",
      "country": "Country",
      "year": "Year",
      "phase": "Phase"
    },
    "pending": "to be confirmed",
    "notVerified": "Details in preparation: the team is checking the cause against the official report.",
    "investigate": "Investigate",
    "details": "Details",
    "close": "Close",
    "solved": "Solved",
    "timeline": "Timeline of events",
    "clues": "Clues",
    "question": "Which explanation is correct?",
    "check": "Check",
    "reveal": "Show answer",
    "chooseFirst": "Choose one of the explanations first.",
    "right": "Correct! Your explanation matches the review board's conclusion.",
    "wrong": "Not quite. Compare your explanation with the review board's conclusion.",
    "revealed": "Answer shown. This investigation does not count as solved.",
    "correctMark": "correct explanation",
    "yourMark": "your choice",
    "conclusion": "Official conclusion",
    "cause": "What went wrong",
    "lesson": "Lesson for engineers",
    "lessonProject": "Project team's conclusion based on the official cause",
    "sources": "Sources",
    "noPhoto": "No photo",
    "leadShort": "Not every flight to the Moon or Mars ends well. Pick a failure and try to find its cause yourself.",
    "leadMore": "How failures are investigated",
    "toCatalog": "To the failure catalog"
  },
  "preview": {
    "banner": "Preview mode: unverified data are shown",
    "note": "This is a view for the team. Progress and badges are not saved in this mode.",
    "unverified": "Not verified",
    "draft": "Draft"
  },
  "timeMachine": {
    "title": "Time machine",
    "play": "Play",
    "pause": "Pause",
    "moon": "Moon",
    "mars": "Mars",
    "loadError": "The time machine data could not be loaded. Please reload the page or run the app through a web server (see docs/PUBLISH.md).",
    "noscript": "The time machine needs JavaScript: turn it on to move the slider and see failure sites on the 3D model.",
    "approx": "approximate location",
    "approxKm": "approximate location, the error may be {km} km or more",
    "failureMarker": "Failure",
    "disclaimer": "The model surfaces are global mosaics of NASA images. The Moon's relief is exaggerated for clarity, Earth's clouds are not shown, and the sizes of and distances between the bodies are not to scale. The starry background is decorative.",
    "collectionTitleFailures": "Failure collection",
    "collectionHintFailures": "Solved failures show their names; unsolved ones are grey silhouettes. Select a failure to open its investigation card.",
    "dataNoteFailures": "Failure years and coordinates come from data/failures.json; every record links to its sources. If a spacecraft never left Earth and fell back, the site is shown on Earth. If there is no point on any surface (contact lost in flight or in orbit), a symbolic marker sits on the dashed ring.",
    "markerNoteFailures": "A marker shows the impact or landing site given by the record’s source. Exceptions are labelled: Apollo 13 never landed, so the marker shows where the rocket’s third stage, the S-IVB, hit the Moon; Mars 96 is the approximate centre of the NSSDCA crash oval (no debris was found); Phobos-Grunt is the point of atmospheric entry at 80 km altitude. Peregrine re-entered over the South Pacific, but Astrobotic did not publish coordinates, so it sits on the ring rather than on the surface.",
    "legendLabel": "3D model markers",
    "legendSolved": "Solved failure: you found its cause in the investigation",
    "legendUnsolved": "Unsolved failure: the cause has not been found yet",
    "failureUnsolved": "Unsolved failure",
    "openInvestigation": "open the investigation card",
    "placeUnknown": "location unknown",
    "awaitingReview": "awaiting review",
    "pendingFailures": "For the team: {n} of {total} failures await review (verified in data/failures.json) — until then they are not on the scale or the 3D model.",
    "counterSolved": "Solved {n} of {total}",
    "earth": "Earth",
    "ringNote": "The dashed ring around Earth, the Moon or Mars stands for space near it. Markers on it are symbolic: these failures have no point on the surface (contact was lost in flight or in orbit), and the position on the ring means nothing.",
    "ringMarker": {
      "mars": "symbolic marker near Mars, no exact location",
      "earth": "symbolic marker near Earth, no exact location",
      "moon": "symbolic marker near the Moon, no exact location"
    },
    "onBody": {
      "earth": "fell to Earth — shown on Earth"
    },
    "sceneHint": "Pick Earth, the Moon or Mars to see the failure sites. Rotate the model with the mouse, a finger or the arrow keys; zoom with the wheel, a pinch or the “+” and “−” keys. Click a failure marker to see details.",
    "solvedFailure": "Solved failure",
    "openCard": "Open the investigation",
    "unsolvedTitle": "What happened here?",
    "overviewNote": "Select Earth, the Moon or Mars — on the model or with the buttons above it — to see the failure sites.",
    "sliderLabel": "Time machine: year",
    "sliderHint": "Move the slider: only failures that happened by the selected year stay on the Earth, the Moon and Mars."
  },
  "constructorPage": {
    "meta": {
      "title": "Mission builder — Rovers of Solar System",
      "description": "Design your own mission to the Moon or Mars, choose a landing site and see the result from a simplified physical model."
    },
    "eyebrow": "Build it yourself",
    "title": "Mission builder",
    "lead": "Design your own mission to the Moon or Mars: pick a goal, build a spacecraft, name the mission and choose a landing site. Every decision changes the result, and the “Why?” button explains how.",
    "modelNotice": "This is a simplified model, not an exact NASA calculation. The Moon and Mars constants come from the NASA NSSDCA archive; part masses and model coefficients are conventional values chosen by the team.",
    "loadError": "The builder data could not be loaded. Please reload the page or run the app through a web server (see docs/PUBLISH.md).",
    "noscript": "The mission builder needs JavaScript: turn it on to build a mission and get the calculation.",
    "stepsLabel": "Builder steps",
    "stepOf": "Step {n} of {total}",
    "steps": {
      "goal": "Goal",
      "body": "Moon or Mars",
      "build": "Build",
      "name": "Name",
      "site": "Landing site",
      "result": "Result"
    },
    "nav": {
      "back": "Back",
      "next": "Next",
      "calculate": "Calculate",
      "edit": "Change parameters",
      "restart": "Build a new mission"
    },
    "goal": {
      "title": "What is the mission's goal?",
      "hint": "The goal decides which instruments earn more science points.",
      "legend": "Mission goal"
    },
    "bodyName": {
      "moon": "Moon",
      "mars": "Mars"
    },
    "public": {
      "title": "Missions by other participants",
      "lead": "Missions that participants marked “Show to everyone”. The results come from the builder's simplified model, not real flights. Authors' nicknames are not shown.",
      "landed": "landed · {days} Earth days · {points} points",
      "crashed": "landing failed",
      "open": "Open in the builder",
      "mine": "This is your mission",
      "report": "Report",
      "reportLabel": "Report mission “{name}”",
      "reportConfirm": "Report mission “{name}”? After several reports it is hidden and the team reviews it.",
      "reported": "Thank you, your report has been sent. The mission is hidden on your page.",
      "reportGone": "This mission can no longer be reported: it was hidden or made private.",
      "reportError": "Could not send the report. Check your internet connection and try again.",
      "loginToReport": "To report a mission, sign in:",
      "empty": "Nobody has shared a mission yet. Save yours and tick “Show to everyone” in your Profile.",
      "loadError": "Could not load missions by other participants. Check your internet connection."
    },
    "body": {
      "title": "Where are we going?",
      "hint": "The Moon and Mars have different conditions, and they affect power, landing and communications.",
      "legend": "Celestial body",
      "gravity": "Surface gravity: {g} m/s²",
      "pressureMars": "Surface pressure: {p} mbar — a thin atmosphere",
      "pressureMoon": "Surface pressure: almost a vacuum (3·10⁻¹⁵ bar at night)",
      "dayMars": "Day (sol): {h} h",
      "dayMoon": "Day: {d} Earth days, about half of it night",
      "sun": "Sunlight: {pct} % of Earth's",
      "delayMars": "Signal delay to Earth: {min} to {max} min",
      "delayMoon": "Signal delay to Earth: about {s} s",
      "delayMarsShort": "{min}–{max} min",
      "delayMoonShort": "≈ {s} s",
      "budget": "Spacecraft mass budget (model): {kg} kg",
      "source": "Source of the constants: NASA NSSDCA fact sheets (Mars Fact Sheet, Moon Fact Sheet). The mass budget is a conventional model value."
    },
    "build": {
      "title": "Build the spacecraft",
      "hint": "Watch the mass: a rocket can only carry a limited payload. All part values are conventional model values.",
      "mass": "Mass: {used} of {budget} kg",
      "over": "{over} kg over",
      "consumption": "Power use: {w} W on average",
      "massLabel": "{m} kg",
      "ratedLabel": "{w} W at Earth",
      "rtgLabel": "gives {w} W",
      "powerLabel": "uses {w} W",
      "relevance": "Value for the goal: {n} of 3",
      "example": "Found on a real spacecraft: {names}"
    },
    "name": {
      "title": "Name your mission",
      "label": "Mission name",
      "hint": "{min} to {max} characters: letters, digits, spaces and hyphens."
    },
    "site": {
      "title": "Choose a landing site",
      "hint": "Enter latitude and longitude. North latitude and east longitude are positive; south and west are negative.",
      "lat": "Latitude, ° (−90…90)",
      "lon": "Longitude, ° (−180…180)",
      "latEffect": "At {lat}° latitude a solar panel at noon gives {pct} % of the power it would give at the equator.",
      "nearest": "Nearest real spacecraft: {name}, about {km} km away.",
      "nearestNone": "There are no spacecraft with known coordinates nearby.",
      "elevationPending": "The elevation map is loading: the site elevation and slope will appear in a few seconds.",
      "elevationFailed": "The elevation map did not load, so the site elevation and slope are not included in the calculation.",
      "loadingMap": "Loading the elevation map…",
      "globeLabel": "3D globe for choosing a landing site. A click or tap chooses a point; arrow keys rotate the globe. You can also type the coordinates in the fields next to it.",
      "globeHint": "Click the globe to choose a point, or type the coordinates. Stars are your saved missions; the crosshair is the chosen point.",
      "noWebgl": "The 3D globe is not available on this device: type the coordinates as numbers.",
      "layers": "Globe layer",
      "layer": {
        "surface": "Surface images",
        "height": "Elevation",
        "light": "Sunlight"
      },
      "heightLegend": "Elevation layer: blue is low ground, white is high peaks ({lo} to {hi} m).",
      "lightLegend": "Sunlight layer: the lighter it is, the more power a solar panel gives at noon (model: cosine of latitude).",
      "mapSource": "Elevation map: {name}, NASA PDS Geosciences Node.",
      "mapName": {
        "mars": "MGS MOLA MEGDR, 4 pixels per degree",
        "moon": "LRO LOLA LDEM_4, 4 pixels per degree"
      },
      "ref": {
        "mars": "the areoid (the level taken as “zero” on Mars)",
        "moon": "a sphere of radius 1,737.4 km"
      },
      "elevation": "Elevation: {m} m relative to {ref}.",
      "slope": "Average slope (over ~{km} km): {deg}°.",
      "markerVehicle": "{name} — a real spacecraft",
      "markerMine": "{name} — your mission",
      "markerPick": "Chosen point"
    },
    "errors": {
      "goal": "Choose a mission goal.",
      "body": "Choose the Moon or Mars.",
      "chooseOne": "Choose an option in “{group}”.",
      "instruments": "Choose at least one science instrument.",
      "mass": "The spacecraft is {over} kg over budget: remove some parts.",
      "coords": "Enter a latitude from −90 to 90 and a longitude from −180 to 180.",
      "name": {
        "length": "The name must be 3 to 40 characters long.",
        "chars": "Use only letters, digits, spaces and hyphens.",
        "blocked": "This name cannot be used. Try another one."
      }
    },
    "result": {
      "title": "Result",
      "titleNamed": "Result of the “{name}” mission",
      "modelNotice": "This is a simplified model, not an exact NASA calculation. It shows how decisions affect the outcome but does not predict what would happen to a real mission.",
      "landing": "Landing",
      "landed": "Successful",
      "crashed": "Failed",
      "crashedShort": "landing failed",
      "chance": "model chance {pct} %",
      "lifetime": "Lifetime",
      "lifetimeValue": "{local} {unit} (≈ {days} Earth days)",
      "endReason": "Why the mission ended",
      "science": "Science points",
      "delay": "Signal delay",
      "why": "Why?",
      "compareTitle": "Comparison with real spacecraft",
      "compareNote": "The table lists spacecraft on the same body that have checked data in this app. Real lifetime runs from landing to the last contact or last event in the NSSDCA record. Your mission's lifetime is a model result.",
      "yourMission": "“{name}” (model)",
      "col": {
        "name": "Spacecraft",
        "type": "Type",
        "power": "Power",
        "mass": "Mass",
        "worked": "Worked"
      },
      "save": "Save mission",
      "saved": "Mission saved: it appears on the globe in the “Landing site” step and in “My missions”.",
      "alreadySaved": "This mission is already saved.",
      "badLink": "The mission link is damaged or out of date — build the mission again."
    },
    "reason": {
      "energy": "Not enough power",
      "rtg": "RTG power fell below demand",
      "dust": "Dust covered the solar panels",
      "night": "Did not survive the lunar night",
      "cold": "The electronics did not survive the night cold",
      "cap": "Works for more than 10 years — the model's limit"
    },
    "why": {
      "landing": "The model's landing chance is {pct} %. It starts at {base} % and drops by {perHundred} % for every 100 kg above {ref} kg; your spacecraft has a mass of {mass} kg. The outcome depends only on the mission parameters, so the same build always gives the same result.",
      "landingFail": "This time the landing failed. A chance is not a guarantee: even with a high chance, a landing can fail. Change the landing site or the spacecraft parts and the outcome is recalculated. Real failures are analysed on the Failures page.",
      "failuresLink": "See the analysis of real failures",
      "lifetime": {
        "energy": "The power source gives {gen} W on average, but the spacecraft uses {use} W. There is not enough power even for the first day: remove some instruments or choose a stronger source.",
        "dust": "At first the panels give {gen} W on average against a demand of {use} W. In the model, dust takes away a little power every sol; when it fell below the demand, the mission ended.",
        "night": "A lunar day lasts 29.53 Earth days, and about half of it is night. In the model a solar-powered spacecraft does not survive it, so it works for one lunar daytime only.",
        "cold": "Without heating, the solar-powered spacecraft did not survive the first night: in the model the electronics fail from the cold.",
        "rtg": "In the model, RTG power drops by 9.3 % a year. When it fell below the demand ({use} W), the mission ended.",
        "cap": "The model calculates lifetime for 10 years at most: there would be enough power for longer."
      },
      "solarExample": "A real example: the Spirit and Opportunity rovers also ran on solar power — their lifetimes are in the table below.",
      "rtgExample": "A real example: the Apollo 12 ALSEP package was powered by a SNAP-27 radioisotope generator — about 70 W, 63.5 W a year later — and worked from 1969 to 1977.",
      "science": "Points = the value of each instrument for the goal “{goal}” (0–3) × 10 × a lifetime factor. For this goal your most useful instrument is “{best}”.",
      "delay": "The signal travels at the speed of light. The Moon is about 384,400 km away — roughly 1.3 seconds. The distance to Mars changes, so the delay is 4.4 to 21 minutes one way.",
      "elevation": "The landing site elevation on the MOLA map is {km} km. On Mars the model lowers the chance by 4 % for every kilometre above −2 km: the higher the site, the thinner the atmosphere for braking.",
      "slope": "The site's average slope on the elevation map is {deg}°. The model lowers the chance by 2 % for each degree.",
      "noGrid": "Site elevation and slope were not taken into account: the elevation map is not connected.",
      "tooSteep": "The {deg}° slope is steeper than the chosen wheels can handle ({max}°): in the model the rover can hardly drive, so the points are halved."
    },
    "saved": {
      "title": "My missions",
      "hint": "Missions are saved on this device and, once you sign in, in your account.",
      "landed": "landed, worked {days} Earth days, {points} points",
      "open": "Open",
      "delete": "Delete",
      "confirmDelete": "Delete the mission “{name}”?"
    },
    "vtype": {
      "rover": "Rover",
      "lander": "Lander",
      "crewed": "Crewed mission",
      "sample_return": "Sample return",
      "helicopter": "Helicopter"
    },
    "powerKind": {
      "solar": "Solar panels",
      "rtg": "RTG",
      "battery": "Batteries",
      "fuel_cell": "Fuel cells"
    },
    "units": {
      "kg": "kg",
      "days": "days",
      "sols": "sols",
      "lunarDays": "lunar days"
    },
    "shortNote": "A simplified model, not a NASA calculation"
  },
  "accountPage": {
    "groups": {
      "title": "Leaderboard with friends",
      "intro": "Create a group and send the code to your friends. Group members see each other’s nicknames, astronauts, best quiz score and number of solved failures — nothing else.",
      "guest": "The leaderboard works only with an account: sign in or sign up.",
      "nameLabel": "Name of the new group",
      "create": "Create",
      "codeLabel": "Group code from a friend",
      "join": "Join",
      "loading": "Loading…",
      "empty": "You are not in any group yet.",
      "meta": "Code: {code} · members: {n}",
      "copy": "Copy code",
      "copied": "Code {code} copied.",
      "leave": "Leave group",
      "leaveConfirm": "Leave the group “{name}”?",
      "left": "You left the group “{name}”.",
      "created": "Group created. Code for your friends: {code}",
      "joined": "You are in the group “{name}”.",
      "tableCaption": "Leaderboard of the group “{name}”",
      "you": "(you)",
      "col": {
        "place": "Place",
        "nickname": "Nickname",
        "quiz": "Quiz",
        "solved": "Failures"
      },
      "err": {
        "notFound": "There is no group with this code. Check the code.",
        "tooMany": "You can be in at most 10 groups.",
        "full": "The group already has 50 people — that is the maximum.",
        "badCode": "A code is 6 Latin letters and digits, for example K7M2QX.",
        "notInstalled": "The leaderboard is not enabled in the app database yet: the team needs to run the new supabase/schema.sql."
      }
    },
    "meta": {
      "title": "Profile — Rovers of Solar System",
      "description": "Your level, achievements, tasks and missions: progress in the quiz, failure investigations, the game and the mission builder."
    },
    "eyebrow": "Your progress",
    "title": "Profile",
    "lead": "Your level, tasks and achievements are visible right away. Log in to keep your progress in an account and to open statistics, the ranking with friends and your missions.",
    "noscript": "The profile needs JavaScript: turn it on to see your level, achievements and missions.",
    "statsTitle": "Statistics",
    "missionsTitle": "My missions",
    "missionsEmpty": "No saved missions yet.",
    "toConstructor": "Build a mission in the mission builder",
    "accountTitle": "Sign in or sign up",
    "auth": {
      "off": "Logging in is not available right now. Your level, tasks and all other sections work as usual.",
      "loading": "Checking sign-in…",
      "guestLead": "Log in or sign up to keep your progress in an account. Everything you have already done in the app on this device will move there.",
      "switchLabel": "Sign in or sign up",
      "tabLogin": "Sign in",
      "tabSignup": "Sign up",
      "email": "Email",
      "password": "Password",
      "newPassword": "New password",
      "passwordHint": "At least 8 characters.",
      "nickname": "Nickname",
      "nicknameHint": "3–40 characters: letters, digits, space and hyphen. Do not use your real name. Your nickname is seen by members of your groups and team, by players in the game’s high score table and, if you turn it on, by everyone in the public ranking.",
      "privacy": "We keep only your nickname, your sign-in email, your progress, your astronaut’s outfit and your missions. Age, school, phone and surname are not needed. You can delete your account and all data at any time. Site administrators see nicknames, public missions and ranking results, but not your email.",
      "loginSubmit": "Sign in",
      "signupSubmit": "Create account",
      "forgot": "Forgot password?",
      "forgotLead": "Enter your account email and we will send a link to set a new password.",
      "forgotSubmit": "Send link",
      "backToLogin": "Back to sign in",
      "recoveryLead": "Choose a new password for your account.",
      "recoverySubmit": "Save password",
      "logout": "Sign out",
      "deleteTitle": "Delete my account and data",
      "deleteText": "Your account, nickname, progress and missions, including public ones, will be deleted. This cannot be undone.",
      "deleteSubmit": "Delete account permanently",
      "deleteConfirm": "Delete your account and all data in the cloud? This cannot be undone.",
      "deleted": "Your account and cloud data have been deleted.",
      "working": "Just a moment…",
      "checkingEmail": "Checking the email address…",
      "emailHint": "Use a real email address: we will send a link to it. You cannot sign in until you open that link.",
      "hello": "You are signed in as {nickname} ({email}).",
      "syncing": "Checking your progress against the cloud…",
      "syncOk": "Progress saved in the cloud.",
      "syncFirst": "Progress and missions from this browser have been moved to your account.",
      "syncSwitched": "This browser held another account's progress: it stays in that account, and this account's data is shown here.",
      "syncError": "Could not reach the cloud. Your progress is saved in this browser and will be sent next time you sign in.",
      "loggedIn": "Signed in.",
      "loggedOut": "You have signed out. Your progress stays in this browser.",
      "confirmed": "Email confirmed, you are signed in.",
      "checkEmail": "Almost done: open the email sent to {email} and click the confirmation link. If it is not there, check your spam folder.",
      "resetSent": "If there is an account with {email}, we have sent it a link to set a new password.",
      "passwordChanged": "New password saved.",
      "public": "Show to everyone",
      "madePublic": "Mission “{name}” is now visible to everyone on the Mission builder page (without your nickname).",
      "madePrivate": "Mission “{name}” is visible only to you again.",
      "err": {
        "off": "Sign-in is not set up yet.",
        "invalidLogin": "Wrong email or password.",
        "notConfirmed": "Your email is not confirmed yet. Open the email and click the confirmation link.",
        "exists": "An account with this email already exists. Sign in or use “Forgot password?”.",
        "weakPassword": "The password is too simple or too short: use at least 8 characters.",
        "samePassword": "The new password is the same as the old one. Choose a different one.",
        "badEmail": "Check the email address: it seems to contain a mistake.",
        "noDomain": "This email does not exist: check the part after “@” (for example, gmail.com or outlook.com).",
        "noMail": "Email cannot be delivered to this address: the domain after “@” does not accept mail. Check the address.",
        "emailRate": "Too many emails have been sent. Wait an hour and try again.",
        "rate": "Too many attempts in a row. Wait a little and try again.",
        "signupDisabled": "Sign-up is currently turned off by the app team.",
        "linkExpired": "The link in the email has expired or was already used. Request a new email.",
        "nicknameRejected": "This nickname cannot be used. Use 3–40 characters: letters, digits, space and hyphen.",
        "nick_length": "The nickname must be 3 to 40 characters long.",
        "nick_chars": "A nickname may contain only letters, digits, space and hyphen.",
        "nick_blocked": "This nickname cannot be used: it contains a disallowed word.",
        "notReportable": "This action is not available right now.",
        "network": "No connection to the server. Check your internet connection and try again.",
        "unknown": "Something went wrong. Please try again a bit later.",
        "blocked": "This account is blocked: you cannot make a mission public or change the nickname."
      },
      "agreeStart": "By signing up, you agree to the",
      "agreeTerms": "Terms of Use",
      "agreeAnd": "and the",
      "agreePrivacy": "Privacy Policy",
      "agreeEnd": "."
    },
    "resetConfirmCloud": "Delete progress and missions from your account? This cannot be undone.",
    "resetDoneCloud": "Progress has been deleted from your account. You can start again.",
    "resetTitle": "Start over",
    "resetHint": "Deletes XP, achievements, quiz results, solved failures and saved missions from your account. The account stays. This cannot be undone.",
    "reset": "Reset progress",
    "stat": {
      "quizAttempts": "Quiz attempts",
      "quizBest": "Best quiz score (any topic)",
      "bestMixed": "Topic “Mixed”",
      "bestVehicle": "Topic “Spacecraft”",
      "bestFailure": "Topic “Failures”",
      "solved": "Failures solved",
      "missions": "Missions saved",
      "landings": "Successful landings",
      "historian": "Time machine watched",
      "noFullAttempt": "no full attempt yet",
      "ofTen": "{n} of 10",
      "ofTotal": "{n} of {total}",
      "yes": "yes",
      "no": "no"
    },
    "missionLanded": "landed · {days} Earth days · {points} points",
    "missionCrashed": "landing failed",
    "showOnGlobe": "Show on globe",
    "openInConstructor": "Open in the builder",
    "globeLabel": "3D globe with your missions. Arrow keys rotate it.",
    "globeCaption": "{body}: your missions are marked with stars; the globe is turned to “{name}”.",
    "noWebgl": "The 3D globe is not available on this device.",
    "body": {
      "moon": "Moon",
      "mars": "Mars"
    },
    "accountTitleUser": "Account",
    "leadUser": "Here are your level, tasks, achievements, statistics, ranking with friends and saved missions. Your progress is kept in the account, so you can see it on any device.",
    "offline": "No internet. Signing in, signing up and cloud progress will work when your device is back online. Everything you do offline is saved on this device.",
    "rankingText": "XP ranking and teams of up to 6 with shared tasks.",
    "rankingLink": "Open ranking and teams"
  },
  "date": {
    "pattern": "{d} {month} {y}",
    "months": [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December"
    ]
  },
  "roversPage": {
    "scale": {
      "title": "Spacecraft next to a person",
      "hint": "Heights are drawn to the same scale. This is a diagram: each bar shows only height, not the shape of the spacecraft. Each one says what exactly was measured.",
      "sources": "Sources of the dimensions",
      "note": "Pragyan’s height is the smallest dimension in the ISRO table; the table does not say in which configuration it was measured. Separate dimensions for Lunokhod 1 and Yutu-2 were not found in the sources, so they are not on the diagram.",
      "item": {
        "human": {
          "name": "Person",
          "value": "1.7 m",
          "what": "a typical height, for comparison"
        },
        "sojourner": {
          "name": "Sojourner",
          "value": "0.3 m",
          "what": "standing height"
        },
        "lrv": {
          "name": "LRV rover",
          "value": "1.14 m",
          "what": "height; length 3.1 m"
        },
        "mer": {
          "name": "Spirit and Opportunity",
          "value": "1.4 m",
          "what": "camera mast above the wheel base"
        },
        "curiosity": {
          "name": "Curiosity",
          "value": "≈ 2.1 m",
          "what": "7 feet tall, 10 feet (≈ 3 m) long"
        },
        "perseverance": {
          "name": "Perseverance",
          "value": "2.2 m",
          "what": "height; length 3 m"
        },
        "pragyan": {
          "name": "Pragyan",
          "value": "0.4 m",
          "what": "size from the ISRO table: 917 × 750 × 397 mm"
        },
        "lunokhod2": {
          "name": "Lunokhod 2",
          "value": "1.35 m",
          "what": "height; 1.7 m long, 1.6 m wide"
        },
        "yutu": {
          "name": "Yutu",
          "value": "≈ 1.5 m",
          "what": "including the camera and antenna mast"
        },
        "zhurong": {
          "name": "Zhurong",
          "value": "1.85 m",
          "what": "height"
        },
        "surveyor3": {
          "name": "Surveyor 3",
          "value": "≈ 3 m",
          "what": "height of the lander"
        }
      }
    },
    "m": {
      "surveyor3": "A robotic mission of the Surveyor programme, which prepared the way for the crewed Apollo landings: its spacecraft tested how firm the lunar soil is.",
      "apollo11": "The first crewed landing on the Moon. Neil Armstrong and Edwin Aldrin descended to the surface in the lunar module Eagle.",
      "apollo12": "The second crewed landing on the Moon. Charles Conrad and Alan Bean landed in Oceanus Procellarum, about 180 m from the Surveyor 3 spacecraft.",
      "apollo15": "A crewed landing at the foot of the Apennine mountains in the Mare Imbrium region. David Scott and James Irwin made three moonwalks and collected 77.31 kg of samples.",
      "apollo16": "A crewed landing in the Descartes highlands. John Young and Charles Duke made three moonwalks lasting 20 h 14 min in total.",
      "apollo17": "The last landing of the Apollo programme. Eugene Cernan and Harrison Schmitt worked on the south-eastern rim of Mare Serenitatis and collected 110.52 kg of samples.",
      "viking1": "A mission to Mars made up of an orbiter and a lander. The lander separated from the orbiter and touched down in Chryse Planitia.",
      "pathfinder": "This Discovery programme mission was designed to show that landing on Mars and exploring its surface can be done at low cost. It consisted of a stationary lander and a rover and landed in the Ares Vallis region.",
      "insight": "The goal of this Discovery programme mission was to study the interior of Mars to understand how rocky planets formed and evolved, and to measure the present-day tectonic activity of Mars and the rate of meteorite impacts.",
      "mars2020": "The mission delivered the Perseverance rover and the Ingenuity helicopter to Jezero Crater. For now, only Ingenuity is included in the catalogue.",
      "merA": "A Mars Exploration Rover programme mission that delivered the Spirit rover to Mars. Its goals were to find out whether life ever arose on Mars, study the planet's climate and geology, and prepare for future human exploration.",
      "merB": "A Mars Exploration Rover programme mission that delivered the Opportunity rover to Mars. Its goals were to find out whether life ever arose on Mars, study the planet's climate and geology, and prepare for future human exploration."
    },
    "meta": {
      "title": "Rovers and exploration vehicles — Rovers of Solar System",
      "description": "Vehicles that worked on the Moon and Mars: design, specifications, instruments and results from the NASA NSSDCA archive."
    },
    "eyebrow": "Vehicles",
    "title": "Rovers and exploration vehicles",
    "lead": "Choose Earth, the Moon or Mars on the 3D model, find the vehicle markers and learn how they were built and what they achieved.",
    "dataNote": "All specifications and results come from the NASA NSSDCA archive. Anything not found in the archive is left out.",
    "scene": {
      "title": "Earth, the Moon and Mars in 3D",
      "hint": "Choose a celestial body. Rotate the model with the mouse, a finger or the arrow keys; zoom with the wheel, a pinch or the “+” and “−” keys.",
      "bodies": "Celestial body",
      "overview": "Overview",
      "loading": "Loading the 3D model…",
      "fallback": "The 3D model is not available on this device or browser. Landing-site diagrams and the vehicle list are shown below.",
      "canvasLabel": "Interactive 3D model. Arrow keys rotate it, “+” and “−” zoom.",
      "zoomIn": "Zoom in",
      "zoomOut": "Zoom out",
      "reset": "Reset view",
      "pause": "Stop rotation",
      "play": "Start rotation",
      "markers": "Show vehicle markers",
      "legend": "Vehicles on the model",
      "legendHint": "Select a name to turn the model to the landing site.",
      "noCoords": "NSSDCA gives no landing-site coordinates, so there is no marker",
      "ingenuityNoNumbers": "flight 72 endpoint from the NASA flight-path file, a route reconstruction",
      "earthNote": "There are no vehicles from this catalogue on Earth: every mission set out from here. Launch sites are not marked on the model.",
      "overviewNote": "Select the Moon or Mars to see the vehicle markers.",
      "disclaimer": "The model surfaces are global mosaics of NASA images. The Moon's relief is exaggerated for clarity, Earth's clouds are not shown, and the sizes of and distances between the bodies are not to scale. The starry background is decorative.",
      "markerNote": "Markers use landing-site coordinates from NSSDCA. For the LRVs and ALSEP the marker shows where their mission's lunar module landed; Surveyor 3 and ALSEP are 180 m apart and share one marker. InSight coordinates come from Golombek et al. (2020), Nature Communications, not from NSSDCA. The Ingenuity marker is the flight 72 endpoint from the NASA flight-path file, rounded to 0.0001°.",
      "credits": "Textures:",
      "loadError": "A texture could not be loaded. The model is shown without it.",
      "fallbackFailures": "The 3D model is not available on this device or browser. All failures are listed in the collection below.",
      "markersFailures": "Show failure markers",
      "hintTouch": "Rotate with one finger, zoom with two."
    },
    "body": {
      "moon": "Moon",
      "mars": "Mars",
      "earth": "Earth"
    },
    "filters": {
      "title": "Search and filters",
      "search": "Search by vehicle or mission name",
      "searchHint": "Names use their official spelling, for example Spirit, LRV, Apollo.",
      "type": "Vehicle type",
      "allTypes": "All types",
      "reset": "Reset filters"
    },
    "results": {
      "count": "Showing {shown} of {total} vehicles",
      "empty": "No vehicles match the selected filters. Change the conditions or reset the filters."
    },
    "map": {
      "title": "Landing sites",
      "note": "The diagram uses landing-site coordinates from NSSDCA. The surface is not shown; the grid shows latitude and longitude in degrees.",
      "moonExtent": "The area shown spans 40° W to 40° E and 30° S to 30° N.",
      "marsExtent": "The whole surface is shown, from 180° W to 180° E.",
      "siteNote": "For the LRVs and ALSEP, the map shows where their mission's lunar module landed.",
      "noCoords": "Checked NASA materials do not give numbers for the final position of:",
      "ingenuityNote": "Point 6 is the end of Ingenuity flight 72 from the NASA flight-path file, not the first airfield. The coordinates are rounded and are a route reconstruction.",
      "labelMoon": "Diagram of vehicle landing sites on the Moon",
      "labelMars": "Diagram of vehicle landing sites on Mars",
      "show": "Map of landing sites"
    },
    "list": {
      "title": "Vehicles"
    },
    "time": {
      "label": "Time machine: year",
      "play": "Play",
      "pause": "Pause",
      "hint": "Move the slider: only vehicles that landed by the selected year stay on the Moon and Mars."
    },
    "dataCard": {
      "body": "Body",
      "country": "Country",
      "launchDate": "Launch date",
      "landingDate": "Landing date",
      "site": "Landing site",
      "coords": "Coordinates (latitude, longitude)",
      "planned": "Planned lifetime",
      "lifetime": "Worked for",
      "end": "End of mission",
      "kg": "{n} kg",
      "massLanding": "{n} kg at landing",
      "massApprox": "about {n} kg",
      "km": "{n} km"
    },
    "card": {
      "mission": "Mission:",
      "more": "Details",
      "compare": "Compare",
      "noImage": "Image not added yet"
    },
    "panel": {
      "close": "Close",
      "dates": "Dates",
      "design": "Design",
      "specs": "Specifications",
      "instruments": "Science instruments and equipment",
      "tasks": "Goals",
      "results": "Results",
      "sources": "NSSDCA sources",
      "missionAbout": "About the mission",
      "gallery": "Images",
      "coords": "Landing-site coordinates",
      "coordsNote": "From NSSDCA. For the LRVs and ALSEP, the landing site of the mission's lunar module.",
      "noCoords": "NSSDCA does not give the landing-site coordinates.",
      "facts": "Key facts",
      "sourcesAll": "Sources"
    },
    "image": {
      "photo": "Photograph",
      "credit": "Source:",
      "diagram": "Diagram",
      "creditTeam": "file provided by the project team; authorship to be confirmed",
      "license": "Licence:",
      "filePage": "file on Wikimedia Commons",
      "exhibit": "Museum exhibit",
      "illustration": "Illustration"
    },
    "compare": {
      "title": "Compare vehicles",
      "hint": "Tick “Compare” on two vehicles — you can mix vehicles from the Moon and Mars.",
      "selected": "Selected for comparison: {n} of 2",
      "limit": "Only two vehicles can be compared. Untick one of the selected vehicles.",
      "clear": "Clear comparison",
      "param": "Specification",
      "noData": "Not given in the NSSDCA records used",
      "caption": "Comparison of the selected vehicles' specifications from NSSDCA data",
      "body": "Celestial body",
      "type": "Vehicle type",
      "mission": "Mission"
    },
    "spec": {
      "mass": "Mass",
      "power": "Power",
      "mobility": "Mobility and support",
      "size": "Size",
      "engines": "Engines",
      "speed": "Speed",
      "distance": "Distance travelled",
      "flights": "Flights",
      "control": "Control"
    },
    "instruments": {
      "none": "The NSSDCA records do not list the rover's instruments separately."
    },
    "info": {
      "close": "Close",
      "details": "Full details",
      "inList": "Show in the list",
      "site": "Landing site:",
      "shared": "Two vehicles at this point:"
    },
    "status": {
      "label": "Status:",
      "ended": "operations ended"
    },
    "videos": {
      "play": "Play video",
      "source": "Source:",
      "error": "The video could not be loaded.",
      "related": "Video"
    },
    "v": {
      "surveyor3": {
        "short": "A robotic lander that studied the lunar soil ahead of the crewed flights.",
        "design": "A three-legged lander about 3 m tall. A solar array supplied power and silver-zinc batteries covered peak loads. For launch, the legs folded up inside the rocket's nose shroud.",
        "s": {
          "mass": "296 kg at landing (1026 kg at launch)",
          "power": "Solar array up to 85 W and silver-zinc batteries",
          "mobility": "Three landing legs; stationary",
          "size": "About 3 m tall"
        },
        "i1": "Survey TV camera",
        "i2": "Surface sampler: a scoop on an extendable arm",
        "i3": "Soil mechanics experiments",
        "i4": "Temperature and radar reflectivity sensors",
        "tasks": "To return post-landing pictures and data on the lunar soil's bearing strength, radar reflectivity and thermal properties, in preparation for the crewed Apollo landings.",
        "results": "It returned 6,326 pictures and dug trenches with its scoop. In November 1969 the Apollo 12 crew removed about 10 kg of its parts, including the TV camera.",
        "img1": {
          "alt": "An astronaut in a spacesuit examines Surveyor 3 on the Moon; a lunar module is visible on the horizon.",
          "caption": "An Apollo 12 astronaut beside Surveyor 3; a lunar module on the horizon."
        },
        "coords": "3.02° S, 23.42° W"
      },
      "eagle": {
        "short": "The lunar module in which two astronauts made the first landing on the Moon.",
        "design": "A crewed lunar module with two stages: a descent stage with a throttleable engine and an ascent stage that returned the crew to lunar orbit.",
        "s": {
          "mass": "15,103 kg with propellant (both stages)",
          "size": "Ascent stage about 2.8 m high; descent stage 4.2 m across",
          "engines": "Descent engine up to about 45,000 N; ascent engine about 15,000 N",
          "control": "A crew of two astronauts"
        },
        "i1": "Passive seismometer (EASEP package)",
        "i2": "Lunar dust detector (EASEP package)",
        "i3": "LRRR laser ranging retroreflector, set up separately from the EASEP unit",
        "tasks": "To carry two astronauts from lunar orbit to the surface of the Moon and back.",
        "results": "The first crewed vehicle to land on the Moon. The EASEP instruments sent data until 3 August 1969, when night fell at the landing site.",
        "img1": {
          "alt": "The lunar module Eagle on the lunar surface with an astronaut in a spacesuit beside it.",
          "caption": "The lunar module Eagle on the surface of the Moon."
        },
        "coords": "0.67° N, 23.47° E"
      },
      "alsep": {
        "short": "A set of six instruments that sent data from the lunar surface for years.",
        "design": "A set of instruments cabled to a central station. The 25 kg station was powered by a SNAP-27 radioisotope generator and sent the data to Earth.",
        "s": {
          "mass": "Central station 25 kg, generator 17 kg",
          "power": "SNAP-27 radioisotope generator: about 70 W (63.5 W after one year)",
          "mobility": "Stationary package set up by the astronauts"
        },
        "i1": "Passive seismometer: seismic activity and the structure of the lunar crust and interior",
        "i2": "Suprathermal ion detector: flux, composition and energy of low-energy ions",
        "i3": "Cold cathode ion gauge: the Moon's thin atmosphere",
        "i4": "Lunar dust detector: dust accumulation and temperature",
        "i5": "Lunar surface magnetometer: the magnetic field at the surface",
        "i6": "Solar wind spectrometer: electrons and protons from the Sun",
        "tasks": "To measure seismic activity, the magnetic field, the solar wind, the thin atmosphere and dust at the lunar surface over a long period.",
        "results": "The central station was switched on on 19 November 1969. The ALSEP stations were shut down on 30 September 1977.",
        "img1": {
          "alt": "The Apollo 12 lunar module flying above the cratered lunar surface.",
          "caption": "The Apollo 12 lunar module Intrepid above the Moon. ALSEP itself is not visible in this picture."
        },
        "coords": "3.01° S, 23.42° W"
      },
      "lrv1": {
        "short": "The first lunar roving vehicle: the astronauts drove it 27.8 km.",
        "design": "An electric car with a 3.1 m frame and a 2.3 m wheelbase. Its 81.8 cm wheels had woven steel-strand tyres with titanium chevrons, and each wheel had its own electric motor. A directional gyro and an odometer recorded heading and distance.",
        "s": {
          "mass": "210 kg, plus up to 490 kg of payload",
          "power": "Two non-rechargeable 36-volt silver-zinc batteries",
          "mobility": "An electric motor on each wheel; both sets of wheels could steer",
          "size": "3.1 m long, 2.3 m wheelbase, up to 1.14 m high",
          "control": "Driven by the astronauts",
          "distance": "27.8 km in 3 h 2 min of driving"
        },
        "i1": "A mesh dish antenna on a mast",
        "i2": "A directional gyro and odometer for navigation",
        "i3": "A 36-volt outlet for the communications relay unit or the TV camera",
        "tasks": "To extend how far the astronauts could travel from the lunar module during their moonwalks.",
        "results": "The first use of such a vehicle. Three traverses, the longest 12.5 km; the farthest it went from the lunar module was 5.0 km.",
        "img1": {
          "alt": "A lunar module on a plain at the foot of mountains; wheel tracks are visible on the ground.",
          "caption": "The Apollo 15 landing site (according to the file name): the lunar module and wheel tracks. The rover itself is not visible."
        },
        "coords": "26.13° N, 3.63° E"
      },
      "lrv2": {
        "short": "The Apollo 16 rover: 26.7 km over three traverses.",
        "design": "An electric car with a 3.1 m frame and a 2.3 m wheelbase. Its 81.8 cm wheels had woven steel-strand tyres with titanium chevrons, and each wheel had its own electric motor. A directional gyro and an odometer recorded heading and distance.",
        "s": {
          "mass": "210 kg, plus up to 490 kg of payload",
          "power": "Two non-rechargeable 36-volt silver-zinc batteries",
          "mobility": "An electric motor on each wheel; both sets of wheels could steer",
          "size": "3.1 m long, 2.3 m wheelbase, up to 1.14 m high",
          "control": "Driven by the astronauts",
          "distance": "26.7 km in 3 h 26 min of driving"
        },
        "i1": "A mesh dish antenna on a mast",
        "i2": "A directional gyro and odometer for navigation",
        "i3": "A 36-volt outlet for the communications relay unit or the TV camera",
        "tasks": "To extend how far the astronauts could travel from the lunar module during their moonwalks.",
        "results": "Three traverses, the longest 11.6 km; the farthest it went from the lunar module was 4.5 km.",
        "img1": {
          "alt": "An astronaut jumping beside the US flag on the Moon; the lunar module and the LRV are on the left.",
          "caption": "The LRV next to the Apollo 16 lunar module; an astronaut by the flag in the foreground."
        },
        "coords": "8.97° S, 15.50° E"
      },
      "lrv3": {
        "short": "The Apollo 17 rover: 35.9 km, more than the other two LRVs.",
        "design": "An electric car with a 3.1 m frame and a 2.3 m wheelbase. Its 81.8 cm wheels had woven steel-strand tyres with titanium chevrons, and each wheel had its own electric motor. A directional gyro and an odometer recorded heading and distance.",
        "s": {
          "mass": "210 kg, plus up to 490 kg of payload",
          "power": "Two non-rechargeable 36-volt silver-zinc batteries",
          "mobility": "An electric motor on each wheel; both sets of wheels could steer",
          "size": "3.1 m long, 2.3 m wheelbase, up to 1.14 m high",
          "control": "Driven by the astronauts",
          "distance": "35.9 km in 4 h 26 min of driving"
        },
        "i1": "A mesh dish antenna on a mast",
        "i2": "A directional gyro and odometer for navigation",
        "i3": "A 36-volt outlet for the communications relay unit or the TV camera",
        "tasks": "To extend how far the astronauts could travel from the lunar module during their moonwalks.",
        "results": "Three traverses, the longest 20.1 km; the farthest it went from the lunar module was 7.6 km — the largest values of the three LRVs.",
        "img1": {
          "alt": "An astronaut saluting beside the US flag; the lunar module on the left and the LRV on the right.",
          "caption": "The LRV and the lunar module at the Apollo 17 landing site (according to the file name)."
        },
        "coords": "20.19° N, 30.77° E"
      },
      "viking1Lander": {
        "short": "A lander with biology and chemistry instruments that worked on Mars for more than six years.",
        "design": "A six-sided aluminium base on three legs. Two radioisotope generators supplied power and nickel-cadmium batteries covered peak loads. Three throttleable hydrazine engines were used for the soft landing.",
        "s": {
          "mass": "572 kg",
          "power": "Two 30 W radioisotope generators; nominal power 70 W",
          "mobility": "Three landing legs; stationary",
          "engines": "Three landing engines, throttleable from 276 to 2667 N"
        },
        "i1": "Two 360-degree cylindrical scan cameras",
        "i2": "Sampler arm with a temperature sensor and magnet",
        "i3": "Meteorology boom: temperature, wind direction and wind speed",
        "i4": "Seismometer",
        "i5": "Biology experiment",
        "i6": "Gas chromatograph mass spectrometer",
        "i7": "X-ray fluorescence spectrometer",
        "i8": "Pressure sensor",
        "results": "All experiments worked normally except the seismometer, which failed to uncage. In January 1981 the lander was named the Thomas Mutch Memorial Station.",
        "img1": {
          "alt": "A labelled drawing of the Viking orbiter: solar panels, tanks, antennas and cameras.",
          "caption": "A diagram of the Viking orbiter. The Viking 1 mission included an orbiter and a lander; the lander is not shown."
        },
        "coords": "22.27° N, 47.95° W"
      },
      "sojourner": {
        "short": "A six-wheeled 10.5 kg rover driven from Earth.",
        "design": "A six-wheeled 10.5 kg rover. During the flight it was stowed against one of the lander's petals, and after landing it rolled onto the surface. It communicated with Earth through the lander.",
        "s": {
          "mass": "10.5 kg",
          "mobility": "Six wheels",
          "control": "Operators on Earth, using images from the rover and lander; a signal delay of about 10 minutes required some autonomous control"
        },
        "tasks": "The mission's main goal was to show that landing on Mars and exploring its surface can be done at low cost.",
        "results": "Two days after landing it rolled off the lander with all six wheels on the martian soil. The lander relayed its data to Earth.",
        "img1": {
          "alt": "A small six-wheeled rover with a flat solar panel on reddish rocky ground; parts of the lander in the foreground.",
          "caption": "The Sojourner rover on the surface of Mars next to the lander."
        },
        "coords": "19.33° N, 33.55° W"
      },
      "spirit": {
        "short": "A rover that worked in Gusev Crater and drove 7.73 km.",
        "design": "A six-wheeled 185 kg rover. Solar arrays produced up to 140 W in full sunlight, stored in two rechargeable batteries. The panoramic camera sits on a mast about 1.4 m above the base of the wheels.",
        "s": {
          "mass": "185 kg",
          "power": "Solar arrays up to 140 W and two batteries",
          "mobility": "Six wheels",
          "size": "Camera mast about 1.4 m above the base of the wheels",
          "speed": "Top speed about 3.75 cm/s",
          "distance": "7.73 km"
        },
        "i1": "Pancam panoramic camera",
        "i2": "Mini-TES miniature thermal emission spectrometer",
        "i3": "APXS alpha particle X-ray spectrometer",
        "i4": "MB Mössbauer spectrometer",
        "i5": "MI microscopic imager",
        "i6": "RAT rock abrasion tool",
        "i7": "Navigation cameras and hazard avoidance cameras (two front, two rear)",
        "i8": "Magnet array",
        "tasks": "To gather data on whether life ever arose on Mars, study its climate and geology, and prepare for human exploration. Six instruments, from Pancam to RAT, make up the Athena science package.",
        "results": "It worked in Gusev Crater and lost the use of one of its six wheels. In April 2009 it became stuck in sand and from May 2009 could no longer move. Over 6 years and 2 months it drove 7.73 km.",
        "img1": {
          "alt": "Infographic titled Spirit and Opportunity by the numbers: Spirit is labeled on the left, Opportunity on the right, and a six-wheeled rover model is in the center.",
          "caption": "The project file Spirit and Opportunity by the numbers. Spirit is labeled on the left and Opportunity on the right. This is not a separate photograph of the Spirit rover alone."
        },
        "coords": "14.57° S, 175.48° E"
      },
      "opportunity": {
        "short": "A rover that explored the Meridiani region for more than 14 years.",
        "design": "A six-wheeled 185 kg rover. Solar arrays produced up to 140 W in full sunlight, stored in two rechargeable batteries. The panoramic camera sits on a mast about 1.4 m above the base of the wheels.",
        "s": {
          "mass": "185 kg",
          "power": "Solar arrays up to 140 W and two batteries",
          "mobility": "Six wheels",
          "size": "Camera mast about 1.4 m above the base of the wheels",
          "speed": "Top speed about 3.75 cm/s"
        },
        "i1": "Pancam panoramic camera",
        "i2": "Mini-TES miniature thermal emission spectrometer",
        "i3": "APXS alpha particle X-ray spectrometer",
        "i4": "MB Mössbauer spectrometer",
        "i5": "MI microscopic imager",
        "i6": "RAT rock abrasion tool",
        "i7": "Navigation cameras and hazard avoidance cameras (two front, two rear)",
        "i8": "Magnet array",
        "tasks": "To gather data on whether life ever arose on Mars, study its climate and geology, and prepare for human exploration. Six instruments, from Pancam to RAT, make up the Athena science package.",
        "results": "At its landing site it found signs of coarse-grained hematite, a mineral that usually forms in water. It explored the Meridiani region for more than 14 years.",
        "img1": {
          "alt": "A top-down view of the rover: dust-covered solar panels and the camera mast over reddish ground.",
          "caption": "The Opportunity rover on Mars: a top-down view of its solar panels (a mosaic of several images)."
        },
        "coords": "1.95° S, 5.53° W"
      },
      "insightLander": {
        "short": "A stationary station with a seismometer and heat probe to study the interior of Mars.",
        "design": "A 1.56 m platform on three legs, about 108 cm above the ground. Two disc-shaped 2.2 m solar arrays charged the batteries. The IDA robotic arm placed the seismometer and heat probe on the surface.",
        "s": {
          "mass": "360 kg (landed mass)",
          "power": "Two 2.2 m solar arrays and batteries",
          "mobility": "Three legs; stationary",
          "size": "About 6 m across including the solar arrays; 1.56 m platform"
        },
        "i1": "SEIS seismometer",
        "i2": "HP3 heat probe: a self-penetrating array of temperature sensors",
        "i3": "RISE: tracks the planet's motion using the X-band radio system",
        "i4": "TWINS temperature and wind sensors",
        "i5": "Atmospheric pressure sensor and magnetometer",
        "i6": "Two cameras",
        "i7": "Infrared radiometer",
        "i8": "Passive laser retroreflector",
        "tasks": "To determine the size and state of Mars's core, the thickness of its crust and the composition of its mantle, and to measure present-day tectonic activity and the meteorite impact rate.",
        "results": "It made surface observations from November 2018 to December 2022. The primary mission was due to end on 24 November 2020 but was extended to December 2022.",
        "img1": {
          "alt": "Technicians in protective suits work on the InSight lander with its round solar arrays deployed in a clean room.",
          "caption": "The InSight lander during assembly and testing on Earth."
        },
        "coords": "4.502384° N, 135.623447° E",
        "coordsNote": "Published cartographic coordinates, planetocentric IAU 2000. Elevation −2,613.426 m relative to the MOLA geoid. The NSSDCA record does not give these numbers.",
        "coordsCite": "Golombek et al., 2020, Nature Communications"
      },
      "ingenuity": {
        "short": "An experimental helicopter of about 1.8 kg that made 72 flights on Mars. It is not a rover.",
        "coords": "18.4973° N, 77.3225° E",
        "positionNote": "This is an experimental helicopter, not a rover. The marker shows the end of flight 72 on 18 January 2024 at Airfield Chi. The numbers come from the NASA flight-path file and are rounded to 0.0001°: the file lists 18.49726866° N, 77.32253449° E and an elevation of −2,398.77 m relative to the geoid. This is a route reconstruction, not a separate orbital survey of the accident site. Wright Brothers Field in the same file is different: 18.4449° N, 77.4510° E. A NASA Science page gives the area the unofficial name Valinor Hills.",
        "waypointLink": "NASA flight-path file, flight 72",
        "logLink": "NASA flight log, flight 72",
        "finalLink": "NASA Science: final airfield",
        "design": "A helicopter of about 1.8 kg with twin counter-rotating blades turning at almost 3000 rpm. A solar panel above the rotors charged lithium-ion batteries, and a heater helped it survive the night. It stood on four landing legs.",
        "s": {
          "mass": "About 1.8 kg",
          "power": "Solar panel and lithium-ion batteries",
          "mobility": "Two counter-rotating rotors (almost 3000 rpm), four legs",
          "flights": "72 flights, more than 2 hours in the air"
        },
        "i1": "There are no science instruments on board: it is a technology experiment.",
        "tasks": "To show that autonomous, controlled flight is possible in the thin martian atmosphere.",
        "results": "Its first flight lasted 39.1 seconds, hovering at 3 m for 30 seconds. Over almost three years it made 72 flights. During a flight on 18 January 2024 it damaged its rotor blades on landing and could no longer fly.",
        "img1": {
          "alt": "A small helicopter with two rotors and four thin legs standing on the rocky reddish ground of Mars.",
          "caption": "The Ingenuity helicopter on the surface of Mars."
        }
      }
    },
    "anchors": {
      "label": "Page sections",
      "scene": "3D scene",
      "catalog": "Catalog",
      "time": "Time machine",
      "compare": "Comparison",
      "scale": "Next to a person"
    },
    "switch": {
      "title": "Vehicle catalog",
      "both": "Moon and Mars"
    },
    "toCatalog": "To the vehicle catalog"
  },
  "quiz": {
    "metaTitle": "Moon and Mars quiz — Rovers of Solar System",
    "metaDescription": "A quiz on the topic you choose — spacecraft, failures or mixed — about exploring the Moon and Mars, with explanations and links to the app's materials.",
    "eyebrow": "Check yourself",
    "title": "Quiz",
    "lead": "Choose a topic: spacecraft, failures or mixed (five plus five). An attempt has up to ten random questions; every answer comes with an explanation and a link to the details.",
    "transitional": "The question bank is growing: while the team checks the questions about failures and spacecraft, some questions come from the general set.",
    "loadError": "The questions could not be loaded. Please reload the page or run the app through a web server (see docs/PUBLISH.md).",
    "noscript": "The quiz needs JavaScript: the questions are loaded from data/quiz.json. Turn on JavaScript to take it.",
    "empty": "The quiz questions are still being prepared. Come back later.",
    "progressMode": "{mode} · question {current} of {total}",
    "chooseTitle": "Choose a topic",
    "chooseLead": "Choose what the questions will be about. You can change the topic after every attempt.",
    "mode": {
      "mixed": {
        "title": "Mixed",
        "desc": "Five questions about failures and five about spacecraft."
      },
      "vehicle": {
        "title": "Spacecraft",
        "desc": "Ten questions about rovers and landers on the Moon and Mars."
      },
      "failure": {
        "title": "Failures",
        "desc": "Ten questions about missions that went wrong."
      }
    },
    "modeDefault": "Default.",
    "modeReady": "10 questions.",
    "modeFewer": "{count} of 10 questions are ready.",
    "modeEmpty": "Questions on this topic are still being prepared.",
    "modeMixedFill": "For now some questions come from the general set.",
    "shortAttempt": "Only {count} of 10 questions on “{mode}” are ready so far, so this attempt is shorter. It does not count towards your rank or the topic's best score.",
    "transitionalResult": "This attempt included general questions, so it does not count towards your rank or the topic's best score.",
    "resultMode": "Topic: {mode}",
    "changeMode": "Change topic",
    "check": "Check",
    "next": "Next",
    "results": "See result",
    "restart": "Try again",
    "correct": "Correct.",
    "wrong": "Not yet.",
    "correctMark": "correct answer",
    "yourMark": "your answer",
    "more": "Read more",
    "source": "Source:",
    "resultTitle": "Result",
    "resultText": "Correct answers: {score} of {total}.",
    "byCategory": "{cat}: {score} of {total}",
    "mistakesTitle": "Mistakes",
    "noMistakes": "No mistakes — every answer is correct.",
    "rightAnswer": "Correct answer:",
    "level": {
      "easy": "Easier",
      "medium": "Medium",
      "hard": "Harder"
    },
    "cat": {
      "failure": "Failures",
      "vehicle": "Spacecraft",
      "general": "General questions"
    }
  },
  "sourcesPage": {
    "metaTitle": "Sources — Rovers of Solar System",
    "metaDescription": "The NASA NSSDCA archive, the InSight landing-site paper, NASA materials on Ingenuity, and image credits.",
    "eyebrow": "Checkability",
    "title": "Scientific sources",
    "lead": "Only materials the app actually uses are listed. A journal quartile is stated only when it has been checked.",
    "methodTitle": "How information is chosen",
    "method": "Sources are ranked by how official they are: 1) space agencies (NASA, ESA, Roscosmos, CNSA, ISRO, JAXA); 2) the companies that own the missions; 3) accident investigation reports; 4) scientific papers; 5) universities and research institutes; 6) authoritative encyclopaedias and popular-science publications. When sources disagree, the value from the more official and more recent source is used and the other one is recorded with the entry. A number without a source is not added.",
    "archiveTitle": "NASA NSSDCA archive",
    "archiveLead": "Mission and vehicle cards link to these pages.",
    "papersTitle": "Scientific papers",
    "papersLead": "The paper is used for InSight's coordinates and elevation. The quartile of Nature Communications for a specific ranking year was not re-checked in Scimago for this update, so no quartile is stated here.",
    "paper1": "Golombek, M. et al. (2020). Geology of the InSight landing site on Mars. Nature Communications, 11, 1014.",
    "insightNumbers": "Indexing: Scopus and Web of Science. The app gives 4.502384° N, 135.623447° E and an elevation of −2,613.426 m relative to the MOLA geoid, planetocentric IAU 2000. These numbers are not attributed to NSSDCA.",
    "ctorTitle": "Mission builder: constants and elevation maps",
    "ctorLead": "The Moon and Mars constants for the simplified model come from the NASA NSSDCA fact sheets. The elevation maps are original NASA PDS products (section 2.6 of the project rules) and are not labelled as NSSDCA data. Part masses and model coefficients are conventional values chosen by the team and have no source.",
    "ctorMars": "NASA NSSDCA, Mars Fact Sheet (updated 19 May 2025): surface gravity, surface pressure, length of day, solar irradiance, orbital semimajor axis.",
    "ctorMoon": "NASA NSSDCA, Moon Fact Sheet (updated 11 January 2024): surface gravity, surface pressure, synodic period, solar irradiance, distance from Earth.",
    "ctorMola": "Mars: MGS MOLA MEGDR, 4 pixels per degree (MGS-M-MOLA-5-MEGDR-L3-V1.0, product MEGT90N000CB.IMG), NASA PDS Geosciences Node. Elevations in metres relative to the areoid.",
    "ctorLola": "Moon: LRO LOLA LDEM_4, 4 pixels per degree (LRO-L-LOLA-4-GDR-V1.0, product LDEM_4), NASA PDS Geosciences Node. Elevations relative to a sphere of radius 1,737.4 km.",
    "nasaTitle": "NASA materials on Ingenuity's position",
    "nasaLead": "The latitude and longitude of the flight 72 endpoint come from the NASA flight-path file. The flight log and the NASA Science page confirm Airfield Chi, the date and the rotor damage, but they do not themselves print the latitude and longitude.",
    "waypoint": "NASA Mars 2020, MMGIS layer m20_heli_waypoints.json. Flight 72 point, 18 January 2024, Airfield Chi: 18.49726866° N, 77.32253449° E, elevation −2,398.77 m (Elev_Geoid). The app rounds this to 0.0001°. It is the end of the published route, not a separate HiRISE survey and not Wright Brothers Field.",
    "nasa1": "Mars Helicopter flight log: flight 72, 18 January 2024, Airfield Chi, horizontal distance 0 m.",
    "nasa2": "NASA Science: Perseverance photographs Ingenuity at its final airfield. The team's unofficial name is Valinor Hills. Rotor blades were damaged on 18 January 2024.",
    "nasa3": "NSSDCA record Mars 2020 (2020-052A): Jezero crater, 72 flights, rotor damage on 18 January 2024. No coordinates.",
    "topTitle": "Main sources",
    "topLead": "The materials that the most failure and vehicle records rely on. The list is built automatically from the app data.",
    "usedIn": "records: {n}",
    "failuresTitle": "Failures: sources for each record",
    "failuresLead": "The timelines, clues, causes and lessons of the 24 failures rest on materials from agencies and the companies that own the missions, review board reports and NASA's history \"Beyond Earth\". Where a cause has not been officially established, the failure card says so. Open a record to see its sources.",
    "vehiclesTitle": "Vehicles: sources for each record",
    "vehiclesLead": "Information on all 24 vehicles on the Moon and Mars. The numbers match the Rovers page. Where sources disagreed, the value from the more official and more recent source was used and the other one is recorded in the data.",
    "recordCount": "sources: {n}",
    "dataError": "The source lists could not be loaded. They are also in the cards on the Failures and Rovers pages.",
    "noscript": "The lists are built with JavaScript. Each record's sources are also shown in the cards on the Failures and Rovers pages.",
    "visualTitle": "Images and textures",
    "visualLead": "The 3D textures are credited under the scene on the vehicles page.",
    "tex1": "Earth: NASA/Goddard Space Flight Center Scientific Visualization Studio; Blue Marble Next Generation, Reto Stöckli.",
    "tex2": "Moon: NASA Scientific Visualization Studio, CGI Moon Kit (LRO LROC WAC, LOLA).",
    "tex3": "Mars: NASA/JPL-Caltech, Viking images processed by the USGS.",
    "photo": "Photographs in the catalogue are captioned as follows: if a file has not yet been matched to an NSSDCA publication, the credit says the file was provided by the project team and authorship is still being checked. Images without a known origin were not added.",
    "apod": "Photo of the day on the home page: NASA, Astronomy Picture of the Day (APOD). The author is named under each picture."
  },
  "aboutPage": {
    "metaTitle": "About — Rovers of Solar System",
    "metaDescription": "An educational project about Moon and Mars missions, created for the NASA Space Apps Challenge and presented at the World Space Olympiad: Inventors.",
    "eyebrow": "NASA Space Apps Challenge · World Space Olympiad: Inventors",
    "title": "About the project",
    "goalTitle": "Goal",
    "goal": "Rovers of Solar System helps school students and teenagers see how robotic vehicles study the Moon and Mars, and check the facts against primary sources.",
    "audienceTitle": "Who it is for",
    "audience": "School students, teenagers and anyone starting astronomy without specialist training. A difficult term is explained briefly the first time it appears.",
    "valueTitle": "Why it is useful",
    "value": "You can compare vehicles, see landing sites on a model and on a chart, follow events in time and test yourself in the quiz. A fact sits next to a link that opens its source.",
    "sectionsTitle": "Sections",
    "sections": "Home introduces the project. Failures analyses missions to the Moon and Mars that went wrong. Rovers holds vehicle cards and 3D models of Earth, the Moon and Mars. The quiz checks facts already published in the app. Sources gathers the archive, the paper and image credits.",
    "modelsTitle": "3D models",
    "models": "The scene uses Three.js. The surfaces are global NASA mosaics. Body sizes and the distances between them are schematic, and the star field is decorative. Markers appear only where published coordinates exist.",
    "techTitle": "Technology",
    "tech": "Static HTML pages, one stylesheet and a few scripts. The interface languages are Russian, Kazakh and English. Two libraries are used, both stored in the project: Three.js for the 3D models and supabase-js for optional sign-in.",
    "methodTitle": "Method",
    "method": "Scientific statements rest on reliable sources: space agencies, the companies that own the missions, accident investigation reports, scientific papers, university materials and authoritative encyclopaedias. Disagreements between sources are recorded. A number that is not in a source is not filled in.",
    "limitsTitle": "Limits",
    "limits": "The catalogue has 24 lunar and martian vehicles; details for 12 of them are still being prepared from NSSDCA records. A general catalogue of Solar System bodies and a map of the whole system are outside this project. Authorship is still being checked for some photographs. The Ingenuity marker is the flight 72 endpoint from the NASA flight-path file, rounded, not an orbital survey of the accident site.",
    "teamTitle": "Team",
    "teamName": "D-Platinum Team",
    "schoolLabel": "School",
    "school": "Nazarbayev Intellectual School, Almaty Medeu",
    "gradeLabel": "Grade",
    "grade": "9th Grade",
    "logoAlt": "D-Platinum Team logo",
    "logoMissing": "The original logo has not been added yet. Place the file at img/team-logo.png.",
    "m1": "Sanzhar Batyrbek",
    "m1role": "Team Leader",
    "m3": "Akhmet Kurmankeldi",
    "m3role": "Analyst",
    "m4": "Aissultan Seyitbattal",
    "m4role": "Designer",
    "m6": "Nurdaulet Faizolda",
    "m6role": "Analyst"
  },
  "home": {
    "dataLink": "Where our data comes from →",
    "globe": {
      "vehicle": "spacecraft on the surface",
      "failure": "failure site",
      "stop": "Stop rotation",
      "start": "Start rotation",
      "label": "Globe of Mars with spacecraft and failure markers. Arrow keys rotate the globe.",
      "staticAlt": "Mars: a still picture from the Viking image mosaic",
      "moreTitle": "What the globe shows",
      "more": "The surface is a global mosaic of Viking images (NASA/JPL-Caltech, processed by USGS). Markers use the coordinates from the app records: a circle is a landing site, a diamond is a failure site. For Mars 2, Mars 6 and Mars Polar Lander it is the approximate landing area; for Beagle 2 and Schiaparelli it is where the spacecraft lies. Failures with no place on the surface (launch, cruise, orbit) are not marked."
    },
    "try": {
      "title": "Try this",
      "lead": "Three random facts about failures and spacecraft. Pick one that interests you to open its card with details.",
      "more": "Show others",
      "failure": "Failure",
      "vehicle": "Spacecraft"
    }
  },
  "photo": {
    "kind": {
      "photo": "Photograph",
      "orbital": "Image from orbit",
      "illustration": "Illustration"
    },
    "credit": "Source:",
    "license": "Terms of use:",
    "holderUnknown": "author to be confirmed",
    "more": "— caption, source and licence"
  },
  "gameBoard": {
    "title": "Leaderboard",
    "period": "Period",
    "week": "Best this week",
    "all": "Best of all time",
    "note": "One best result per player. Only the nickname and astronaut are shown — email is never displayed.",
    "hiddenName": "Player",
    "me": "(you)",
    "points": "{n} pts",
    "landed": "landed",
    "mode": {
      "normal": "25 s timer",
      "hard": "12 s timer",
      "off": "no timer"
    },
    "empty": "Nothing here yet — be the first!",
    "loading": "Loading the leaderboard…",
    "error": "The leaderboard is not available right now.",
    "yourResult": "Your result: {n} pts",
    "signIn": "Sign in to your profile",
    "signInWhy": "— then you can send your result to the leaderboard under your nickname.",
    "submit": "Send to the leaderboard",
    "sending": "Sending…",
    "sent": "Done! Your result is on the board.",
    "rate": "Too many results in an hour. Try again later.",
    "sendError": "Could not send the result.",
    "noviceNote": "This was a Beginner game: only results without the backup system go to the leaderboard.",
    "offline": "No internet. The leaderboard will appear when your device is back online.",
    "sendOffline": "No internet. Send your result when your device is back online."
  },
  "daily": {
    "title": "Today in the app",
    "questionSection": "Question of the day",
    "failureTitle": "Failure of the day",
    "failureOpen": "Open the investigation",
    "failureNote": "Open the failure of the day and it counts as solved. A new one comes tomorrow.",
    "questionTitle": "Question of the day",
    "right": "Correct!",
    "wrong": "Not quite.",
    "more": "Learn more",
    "source": "Source:",
    "tomorrow": "A new question comes tomorrow.",
    "factTitle": "Fact of the day",
    "streakTitle": "Your streak",
    "streakDays": "Days in a row:",
    "streakDone": "Today counts. Come back tomorrow!",
    "streakTodo": "Answer the question of the day or open the failure of the day, and today will count.",
    "weekdays": "Su,Mo,Tu,We,Th,Fr,Sa",
    "dayDone": "done",
    "dayMissed": "not done",
    "streakLogin": "Sign in to keep your streak in your account"
  },
  "appPage": {
    "metaTitle": "App — Rovers of Solar System",
    "metaDescription": "How to install the Rovers of Solar System app on a phone or computer.",
    "eyebrow": "For phone and computer",
    "title": "Install the app",
    "lead": "You can install Rovers of Solar System on a phone or computer. An icon appears, and the app opens in its own window without an address bar. After the first launch with internet it also works offline.",
    "installTitle": "Install",
    "installButton": "Install",
    "statusManual": "If there is no “Install” button, install the app from the browser menu — see the instructions below.",
    "statusReady": "Your browser can install the app: press “Install”.",
    "statusInstalled": "The app is installed. Its icon will appear on the home screen or in the app list.",
    "statusStandalone": "The app is already installed and open.",
    "statusDismissed": "Installation was cancelled. You can start it again from the browser menu — see the instructions below.",
    "howTitle": "How to install manually",
    "androidTitle": "Android (Chrome)",
    "android1": "Open the app in Chrome.",
    "android2": "Tap the ⋮ menu in the top right corner.",
    "android3": "Choose “Install app” or “Add to Home screen” — the name depends on the Chrome version.",
    "iosTitle": "iPhone and iPad (Safari)",
    "ios1": "Open the app in Safari.",
    "ios2": "Tap the Share button (a square with an arrow pointing up).",
    "ios3": "Choose “Add to Home Screen” and tap “Add”.",
    "desktopTitle": "Computer (Chrome or Edge)",
    "desktop1": "Open the app in Chrome or Microsoft Edge.",
    "desktop2": "Click the install icon on the right of the address bar, or open the browser menu.",
    "desktop3": "Choose the item for installing the app — its name depends on the browser and version.",
    "knowTitle": "Good to know",
    "know1": "It is the same app you open in the browser, not an app-store program: updates arrive on their own.",
    "know3": "On some devices, such as the iPhone, the installed app has its own storage, and progress from the browser is not carried over. To keep the same progress everywhere, sign in to your profile.",
    "know4": "You remove it the same way as any other app on that device.",
    "accountLink": "Go to profile",
    "statusOfflineReady": "Offline mode is ready: the app is saved on this device and will open without the internet.",
    "statusOfflineNo": "This browser does not support offline mode: here the app works only online.",
    "offlineTitle": "Without the internet",
    "offlineLead": "On its first launch the installed app saves everything except the videos on your device — about 27 MB. Give it a minute or two online, and after that you can open it offline. The website in a browser saves your data: it keeps only the pages and the pictures you have already opened.",
    "offlineWorksTitle": "Works offline in the app",
    "offlineWorks1": "All pages: failures and investigations, rovers, the constructor, the quiz and the game.",
    "offlineWorks2": "The 3D models of Earth, the Moon and Mars, and the time machine.",
    "offlineWorks3": "All photos and pictures.",
    "offlineWorks4": "Progress, level and achievements — they are stored on the device anyway.",
    "offlineNeedsTitle": "Needs the internet",
    "offlineNeeds1": "Videos — they are too large to save in advance.",
    "offlineNeeds2": "Signing in and syncing progress to the cloud, feedback, the game leaderboard and public missions in the constructor.",
    "offlineNeeds3": "App updates: they will download when you are back online.",
    "arTitle": "A rover in your room",
    "arText": "Place Curiosity full size in your room through your phone camera — only in the app.",
    "arHow": "Install the app, tap the AR icon on the bottom bar, pick a spacecraft and tap “Place in my room”. Works on Android phones that support ARCore and on iPhone and iPad.",
    "arInstall": "Install the app",
    "arView": "See the models in 3D",
    "arCaption": "Curiosity 3D model from NASA 3D Resources — the same one you place in your room. This is a picture of the model, not a photo or an AR screenshot.",
    "diffTitle": "How the app differs from the website",
    "diffOffline": "Works offline: pages, data, photos and 3D models are saved on your device.",
    "diffTabs": "Its own bottom bar: every section and AR — right under your thumb, without the website menu.",
    "diffAr": "A rover in your room: NASA spacecraft at full size through the camera — the website has only the 3D view.",
    "diffGame": "In the “Seven minutes of terror” game the descent fills the whole screen.",
    "statusOfflineSite": "The website pages are saved on this device. Full offline mode is available in the installed app."
  },
  "header": {
    "login": "Sign in",
    "signup": "Sign up",
    "profile": "Profile"
  },
  "app": {
    "tabsLabel": "App sections",
    "more": {
      "title": "More",
      "sources": "Where the facts come from",
      "about": "Who we are and why",
      "feedback": "Write to the team",
      "collection": "Cards and Space Packs",
      "ranking": "XP this week and all time",
      "wardrobe": "Dress your astronaut",
      "privacy": "What data we store",
      "terms": "What is and is not allowed"
    }
  },
  "youPage": {
    "meta": {
      "title": "You on the Moon and Mars — Rovers of Solar System",
      "description": "How much you would weigh on the Moon and Mars, how high you would jump, how old you are in Mars years and how long a car trip to Mars would take. Calculated from NASA NSSDCA data, only on your device."
    },
    "eyebrow": "Calculator",
    "title": "You on the Moon and Mars",
    "lead": "Enter your mass and age to find out what scales would show on the Moon and Mars, how high you would jump, how old you are in Mars years and how long a car trip to Mars would take.",
    "form": {
      "title": "Your numbers",
      "mass": "Body mass, kg",
      "massHint": "From 10 to 300 kg — what ordinary scales show.",
      "age": "Age, years",
      "ageHint": "Whole years, from 1 to 120.",
      "jump": "Jump height on Earth, cm (optional)",
      "jumpHint": "How high you rise when you jump straight up. If you do not know, leave 40 cm.",
      "submit": "Calculate",
      "privacy": "Your numbers are not sent anywhere and are not saved: everything is calculated only on your device. Close the page and they are gone.",
      "error": "Check the numbers: mass from 10 to 300 kg, age from 1 to 120 years, jump from 1 to 150 cm."
    },
    "noscript": "The calculator needs JavaScript: turn it on to see the results.",
    "body": {
      "earth": "Earth",
      "moon": "Moon",
      "mars": "Mars"
    },
    "weight": {
      "title": "How much you weigh",
      "lead": "Mass is how much matter you are made of, and it is the same everywhere. What changes is weight: the force with which a planet or the Moon pulls on you. Ordinary scales on Earth measure this force and turn it into kilograms, assuming Earth's gravity. The Moon pulls more weakly, so the same scales would show less, even though you have not lost any mass.",
      "scales": "shown by scales set up on Earth",
      "mass": "Mass",
      "force": "Weight (force of gravity)",
      "g": "Gravitational acceleration",
      "why": "Why the scales get it wrong: they divide the measured force by Earth's gravitational acceleration (9.82 m/s²). Weight in newtons (N) is your mass multiplied by the gravitational acceleration where you stand."
    },
    "model": "Simplified model",
    "jump": {
      "title": "How high you would jump",
      "lead": "We assume you push off as hard as on Earth. Then your jump gets as many times higher as gravity is weaker. Air, a spacesuit and uneven ground are ignored, so a real jump in a spacesuit would be lower."
    },
    "age": {
      "title": "How old you are on Mars",
      "lead": "Mars goes around the Sun in 686.98 Earth days, almost two of our years. A Martian day, called a sol, lasts 24 hours 39.6 minutes. We count from whole years, so the result is approximate.",
      "years": "Mars years",
      "sols": "Sols lived"
    },
    "trip": {
      "title": "How long the drive and the signal take",
      "lead": "Imagine a road to the Moon and Mars, and you drive non-stop at 100 km/h. A radio signal travels at the speed of light, almost 300,000 km per second. The distance to Mars keeps changing because both planets move around the Sun at different speeds.",
      "moon": "Moon — on average",
      "marsMin": "Mars — closest",
      "marsMax": "Mars — farthest",
      "distance": "Distance",
      "car": "By car at 100 km/h",
      "signal": "Signal",
      "moonNote": "The Moon's orbit is stretched, so the distance changes from about 363,300 to 405,500 km.",
      "marsNote": "The NASA NSSDCA fact sheet gives no average Earth–Mars distance, so we show the closest and the farthest. Real spacecraft do not fly in a straight line and are much faster than a car: Perseverance took about seven months to reach Mars."
    },
    "share": {
      "mine": "Show my numbers on the picture (scale reading and age on Mars)",
      "mineTitle": "on scales on the Moon",
      "mineMars": "On Mars:",
      "title": "of your Earth weight is what scales on the Moon would show",
      "mars": "On Mars: ×0.38 of your Earth weight",
      "call": "How much do you weigh? Find out!"
    },
    "sources": {
      "title": "Where the numbers come from",
      "earth": "Gravitational acceleration on Earth: 9.820 m/s² (mean); length of the year: 365.242 days:",
      "moon": "Gravitational acceleration on the Moon: 1.62 m/s²; mean distance (semi-major axis of the orbit): 384,400 km; closest and farthest points of the orbit: 363,300 and 405,500 km:",
      "mars": "Gravitational acceleration on Mars: 3.73 m/s² (mean); year: 686.980 Earth days; solar day (sol): 24.6597 h; distance from Earth: 54.6 to 401.4 million km:",
      "c": "Speed of light in vacuum: 299,792,458 m/s (exact):",
      "note": "Perseverance's travel time of about seven months (launch 30 July 2020, landing 18 February 2021) is from its card in the Rovers section."
    },
    "unit": {
      "h": "h",
      "days": "days",
      "years": "years",
      "s": "s",
      "min": "min",
      "km": "km",
      "mkm": "million km",
      "m": "m",
      "cm": "cm",
      "kg": "kg",
      "n": "N",
      "ms2": "m/s²"
    }
  },
  "arPage": {
    "meta": {
      "title": "A rover in your room — Rovers of Solar System",
      "description": "NASA 3D models of Curiosity, Perseverance and Ingenuity. In the app you can place them full size in your room through your phone camera."
    },
    "eyebrow": "App only",
    "title": "A rover in your room",
    "lead": "Pick a spacecraft and look at it from every side. In the app you can place it full size in your room through your phone camera.",
    "siteNote": "On the website only the 3D view works. To place the spacecraft in your room, use the app —",
    "siteNoteLink": "how to install the app",
    "viewTitle": "3D view",
    "pick": "Spacecraft",
    "hint": "Rotate the model with a finger or the mouse; zoom with two fingers or the wheel.",
    "modelNote": "The model is simplified: not every detail of the real spacecraft is there.",
    "credit": "3D model:",
    "placeTitle": "Place in your room",
    "placeText": "Tap the button and your phone will ask for camera permission. It is needed to draw the spacecraft over what the camera sees. Our app does not take or save photos or videos. Point the camera at the floor and move the phone slowly until the spacecraft stands on the floor.",
    "start": "Place in my room",
    "alt": "3D model of",
    "size": "Size:",
    "length": "length",
    "width": "width",
    "height": "height",
    "rotorSpan": "blade span",
    "loadError": "The model could not be loaded. Check your internet connection or pick another spacecraft.",
    "unsupported": "AR is not available on this device. Explore the model in the 3D view — rotate it with your finger.",
    "starting": "Starting the camera…",
    "started": "Point the camera at the floor and move the phone slowly.",
    "failed": "AR could not start: camera permission may be missing or the phone may not support AR. The 3D view still works."
  },
  "gameTerms": {
    "xp": "XP",
    "coins": "Space Coins",
    "pack": "Space Pack",
    "packs": "Space Packs",
    "basic": "Basic Space Pack",
    "advanced": "Advanced Space Pack",
    "legendary": "Legendary Space Pack",
    "mission": "Mission Pack",
    "rover": "Rover Pack",
    "discovery": "Discovery Pack",
    "event": "Event Pack",
    "mystery": "Mystery Space Pack",
    "alien": "Alien Planet Challenge",
    "alienShort": "Alien Planet"
  },
  "apod": {
    "title": "Photo of the day",
    "emptyTitle": "A space picture from NASA",
    "loading": "Loading the photo…",
    "noImage": "The picture does not open right now.",
    "video": "This is a video — open it",
    "limit": "The NASA request limit is used up for now. A new photo will appear later.",
    "offline": "No internet: a new photo will appear when the device is back online.",
    "error": "The NASA server is not responding right now. Check back later.",
    "old": "This is the last saved photo.",
    "site": "Open the APOD website",
    "english": "Original in English",
    "more": "Read in full",
    "less": "Show less",
    "original": "Original on the APOD website",
    "date": "{d} {month} {y}",
    "months": "January,February,March,April,May,June,July,August,September,October,November,December"
  },
  "xp": {
    "title": "Level",
    "levelLine": "Level {n} of {total}",
    "toNext": "{n} XP to “{name}”",
    "max": "This is the highest level.",
    "total": "Total: {n} XP",
    "ranksTitle": "Milestones",
    "rankAt": "{name} — level {n}",
    "done": "done",
    "notYet": "not yet",
    "historyTitle": "Latest rewards",
    "historyEmpty": "Rewards for quizzes, failures, the game and tasks will appear here.",
    "levelUp": "New level: {name}",
    "tasksTitle": "Tasks",
    "daily": "Today",
    "weekly": "This week",
    "tasksNote": "Tasks are the same for everyone. Daily tasks change at midnight, weekly tasks on Monday.",
    "progress": "{have} of {need}",
    "go": "Go",
    "achTitle": "Achievements",
    "achCount": "{n} of {total} earned",
    "guest": "Your XP, achievements and tasks are stored only in this browser for now.",
    "guestLogin": "Log in to keep them in your account",
    "pending": "Some rewards are not confirmed yet: they will be checked with your account when there is a connection.",
    "openProfile": "Open profile",
    "homeTitle": "Level and daily tasks"
  },
  "collection": {
    "meta": {
      "title": "Collection — Rovers of Solar System",
      "description": "Cards of 24 spacecraft, 24 failures and missions, profile decorations and Space Packs. Everything opens by learning and playing, with no real money."
    },
    "eyebrow": "Your progress",
    "title": "Collection",
    "lead": "Study spacecraft, solve failures and answer questions, and the cards open by themselves. Decorations can be found in Space Packs.",
    "free": "You earn Space Coins for tasks, achievements and levels. They cannot be bought with real money. Decorations only change how things look: they do not affect XP, the game or rankings.",
    "loading": "Loading the collection…",
    "noscript": "The collection needs JavaScript: turn it on to see the cards.",
    "summaryTitle": "Your collection",
    "total": "{n} of {total} collected",
    "ofTotal": "{n} of {total}",
    "guest": "Without an account the collection is kept on this device only. After you log in, cards opened by learning and the Space Coins you earned move to your account. Items from packs do not, but the coins spent on them come back.",
    "packsTitle": "Space Packs",
    "packsLead": "The odds are shown before you open a pack. A duplicate turns into Space Coins.",
    "packItems": "Items in a pack: {n}. Still to collect: {left} of {total}.",
    "event": "Open now: landing anniversary of {name}, {date}.",
    "odds": "Odds and guarantee",
    "guarantee": "The odds are for each item. If nothing new comes up, a new item is guaranteed no later than opening no. {n} in a row. Openings until the guarantee: {sure}.",
    "openFor": "Open for {price}",
    "itemsTitle": "Items",
    "tabsLabel": "Type of items",
    "error": {
      "no_coins": "Not enough Space Coins yet: complete the tasks in your Profile.",
      "pack_closed": "Closed now: there is no landing anniversary nearby.",
      "pack_complete": "You already have everything from this pack.",
      "net": "That did not work. With an account, packs and purchases need the internet: check your connection and try again.",
      "load": "The collection did not load. Refresh the page."
    },
    "how": {
      "card_vehicle": "Opens when you study the spacecraft, or from a pack.",
      "card_failure": "Opens when you solve the failure, or from a pack.",
      "card_mission": "Opens for a correct quiz answer about its spacecraft, or from a pack.",
      "card_planet": "Opens when you land a craft there."
    },
    "go": {
      "card_vehicle": "Go to the spacecraft",
      "card_failure": "Go to the investigation",
      "card_mission": "Go to the quiz",
      "card_planet": "Go to the planet"
    },
    "more": "Details",
    "open": "Collected",
    "locked": "Not yet",
    "noPhoto": "No photo",
    "inspired": "Drawn by our team, inspired by {name}. Not an official patch.",
    "putOn": "Use",
    "takeOff": "Take off",
    "on": "In use: {name}",
    "off": "Taken off: {name}",
    "buy": "Get for {price}",
    "confirmBuy": "Get “{name}” for {price}?",
    "confirmYes": "Get it",
    "bought": "Yours now: {name}",
    "fresh": "New item!",
    "duplicate": "Already yours. Returned: {refund}",
    "skip": "Skip",
    "close": "Done",
    "profileText": "Cards, decorations and Space Packs.",
    "profileLink": "Open the collection",
    "types": {
      "card_vehicle": "Spacecraft",
      "card_failure": "Failures",
      "card_mission": "Missions",
      "avatar": "Avatars",
      "frame": "Frames",
      "patch": "Patches",
      "badge": "Badges",
      "skin": "Craft skins",
      "card_planet": "Fictional planets"
    },
    "type": {
      "card_vehicle": "Spacecraft card",
      "card_failure": "Failure card",
      "card_mission": "Mission card",
      "avatar": "Avatar",
      "frame": "Frame",
      "patch": "Patch",
      "badge": "Badge",
      "skin": "Craft skin",
      "card_planet": "Fictional planet card"
    }
  },
  "alien": {
    "meta": {
      "title": "Alien Planet Challenge: a mission to a fictional planet — Rovers of Solar System",
      "description": "Build a craft for a fictional planet: think about gravity, air, day length and temperature. The planets are made up, the formulas are real."
    },
    "eyebrow": "Game",
    "lead": "Every planet behaves in its own way. Build a craft that lands softly and works for at least {days} Earth days.",
    "mark": "Fictional planet",
    "note": "These planets do not exist: our team made them up. The formulas are the same as in the mission builder; the parts and numbers of the craft are made up too.",
    "loading": "Loading the planets…",
    "error": "The planets did not load. Refresh the page.",
    "noscript": "The challenge needs JavaScript: turn it on to build a craft.",
    "pickTitle": "1. Choose a planet",
    "done": "Landed",
    "dataTitle": "2. Study the conditions: {name}",
    "tableCaption": "Conditions on the fictional planet, Earth, Mars and the Moon",
    "col": {
      "what": "Condition",
      "earth": "Earth",
      "mars": "Mars",
      "moon": "Moon"
    },
    "row": {
      "gravity": "Gravity, m/s²",
      "pressure": "Air pressure, mbar",
      "day": "Day length, h",
      "sun": "Starlight, % of Earth’s",
      "temp": "Temperature, °C",
      "dust": "Dust storms"
    },
    "yes": "yes",
    "no": "no",
    "none0": "almost 0",
    "source": "Earth, Mars and the Moon: NASA NSSDCA fact sheets:",
    "sourceNote": "Temperature: Earth is a daily average, Mars is the Viking 1 landing site, the Moon is its equator (95–390 K there).",
    "buildTitle": "3. Build the craft",
    "part": {
      "chute": "Parachute",
      "engine": "Landing engines",
      "power": "Power",
      "battery": "Battery for the night",
      "thermal": "Cold and heat protection"
    },
    "opt": {
      "chute": {
        "none": "No parachute",
        "small": "Small, 50 m²",
        "big": "Large, 200 m²"
      },
      "engine": {
        "none": "No engines",
        "light": "Light, thrust 2500 N",
        "heavy": "Powerful, thrust 12,000 N"
      },
      "power": {
        "solar": "Solar panels",
        "rtg": "RTG — power from the heat of plutonium"
      },
      "battery": {
        "none": "No battery",
        "yes": "With a battery"
      },
      "thermal": {
        "none": "None",
        "heater": "Heater, uses 40 W",
        "shield": "Heat shield against hot days"
      }
    },
    "kg": "{n} kg",
    "mass": "Craft mass: {n} kg of {max} kg",
    "over": "Too heavy. Remove something: {n} kg over the limit.",
    "go": "Send the craft",
    "resultTitle": "4. What happened",
    "win": "It worked! The craft has landed and is running.",
    "fail": "Not this time. See what went wrong and try again.",
    "landing": "Landing",
    "work": "Operation",
    "air": {
      "chute": "Air and the parachute slowed the craft to {v} m/s.",
      "none": "There is no air for the parachute to work in: the speed stayed at {v} m/s.",
      "body": "Without a parachute the craft came in at {v} m/s.",
      "thin": "The air is too thin: even with the parachute the speed is {v} m/s."
    },
    "eng": {
      "none": "There are no engines to finish the braking.",
      "notNeeded": "Engines were not needed.",
      "weak": "The craft weighs more than the engines can push, so they could not brake.",
      "ok": "The engines slowed it to {v} m/s: their thrust is {lift} times the weight."
    },
    "touch": {
      "ok": "A soft touchdown: {v} m/s, with {max} m/s allowed.",
      "bad": "A crash: {v} m/s, and the craft can take only {max} m/s."
    },
    "notRun": "The craft crashed, so it could not work. After a soft landing the model gives {days} days.",
    "days": "It worked for {days} Earth days; {goal} are needed.",
    "why": {
      "energy": "Not enough energy: the source gives less than the instruments and heater use, or it weakens over time.",
      "dust": "Dust slowly covers the panels until there is too little light.",
      "night": "Panels do not work at night, and the stored energy ran out before morning.",
      "cold": "The cold night stopped the craft: it needs a heater, or an RTG, which makes its own heat.",
      "heat": "The daytime heat stopped the craft: it needs a heat shield.",
      "cap": "There is enough energy for a long time; the model stops counting at ten years."
    },
    "sameTitle": "What if the same craft went to real worlds?",
    "sameCaption": "Speed of this craft before the engines and at touchdown",
    "sameWhere": "Where",
    "sameBefore": "After the air, m/s",
    "sameTouch": "Touchdown, m/s",
    "sameLead": "The stronger the gravity and the thinner the air, the faster the craft falls. On Mars a parachute alone is not enough, and on the Moon it is useless.",
    "formulaTitle": "How this is calculated",
    "formula": "Air density comes from the ideal gas law. Parachute speed is reached when air resistance equals weight. Engines brake only if their thrust is greater than the weight. Operating time uses the same function as the mission builder: light, dust, night length and power use. This is a simplified model: wind, terrain and the shape of the craft are left out, and the team chose the coefficients.",
    "fromGame": "Like landing? Try fictional planets in the Alien Planet Challenge →",
    "limit": "Only {n} landings count per day. Repeat this one tomorrow to open the planet’s card."
  },
  "ranking": {
    "meta": {
      "title": "Ranking and teams — Rovers of Solar System",
      "description": "XP ranking for the week and all time, and teams of up to 6 with shared tasks. Only nicknames and astronauts are shown."
    },
    "eyebrow": "Together",
    "title": "Ranking and teams",
    "lead": "Compare XP and complete shared tasks with your team. Other people see only your nickname, astronaut, level and XP.",
    "privacy": "Do not put your real name, school, class, city or phone number in a nickname or team name.",
    "guest": "Ranking and teams need an account. Levels, tasks and the collection work without one.",
    "login": "Log in or sign up",
    "off": "Ranking and teams are not switched on yet. Everything else works as usual.",
    "offline": "No internet: ranking and teams will appear when you are back online.",
    "noscript": "Ranking and teams need JavaScript: please turn it on.",
    "loading": "Loading…",
    "teamTitle": "My team",
    "teamLead": "Up to 6 people. Members see each other’s nicknames, astronauts and XP for the week.",
    "nameLabel": "Make up a team name",
    "create": "Create a team",
    "codeLabel": "Invite code from a friend",
    "join": "Join",
    "code": "Invite code: {code}. Share it only with people you know.",
    "copy": "Copy the code",
    "copied": "Code copied.",
    "members": "Members: {n} of {max}",
    "membersCaption": "Team members’ XP this week",
    "tasksTitle": "Team tasks this week",
    "tasksNote": "Everyone’s contribution adds up. Each member who helped gets the reward.",
    "leave": "Leave the team",
    "delete": "Delete the team",
    "leaveConfirm": "Leave the team “{name}”?",
    "deleteConfirm": "Delete the team “{name}” for all members? This cannot be undone.",
    "deleteYes": "Delete",
    "leaveYes": "Leave",
    "left": "You are no longer in the team.",
    "deleted": "The team has been deleted.",
    "peopleTitle": "XP ranking",
    "week": "This week",
    "all": "All time",
    "period": "Ranking period",
    "show": "Show my nickname and XP in the public ranking",
    "showHint": "Off by default. You can always see your own place.",
    "showOn": "Your nickname is now shown in the ranking.",
    "showOff": "Your nickname has been removed from the ranking.",
    "teamsTitle": "Team ranking this week",
    "teamsCaption": "Teams by members’ total XP since Monday",
    "place": "Place",
    "nick": "Nickname",
    "level": "Level",
    "team": "Team",
    "people": "People",
    "you": "(you)",
    "yours": "(yours)",
    "hidden": "Player",
    "hiddenTeam": "Team",
    "empty": "Nothing here yet. Earn XP and be the first!",
    "err": {
      "net": "That did not work. Check your connection and try again.",
      "bad_name": "That name does not work: use 3–40 characters, only letters, digits, spaces and hyphens, with no rude words.",
      "name_taken": "That team already exists. Think of another name.",
      "in_team": "You are already in a team. Leave it first.",
      "team_not_found": "There is no team with that code. Check it.",
      "team_full": "The team already has 6 people.",
      "too_many": "Too many attempts. Try again tomorrow."
    },
    "adminNote": "Administrators do not take part in rankings.",
    "blockedNote": "This account is blocked: it is not shown in rankings and its missions cannot be public. If this is a mistake, write to us through Feedback."
  },
  "wardrobe": {
    "meta": {
      "title": "Astronaut wardrobe — Rovers of Solar System",
      "description": "Build your own astronaut: suits, helmets, visors, backpacks, pets and backgrounds for Space Coins. No luck and no real money."
    },
    "eyebrow": "Your astronaut",
    "title": "Wardrobe",
    "lead": "Try an item on and it appears on your astronaut at once. If you like it, buy it for Space Coins or unlock it with an achievement.",
    "rules": "Space Coins come from tasks, achievements and levels; they cannot be bought with real money. Items change only the look. The project team drew every picture, and there are no official emblems here. Your astronaut is shown next to your nickname in rankings and on the high score table.",
    "loading": "Opening the wardrobe…",
    "loadError": "Could not load the wardrobe. Refresh the page.",
    "noscript": "The wardrobe needs JavaScript: turn it on to dress your astronaut.",
    "previewTitle": "Astronaut",
    "balance": "You have:",
    "tryHint": "Press an item: yours are put on, the others can be tried on.",
    "trying": "Trying on: {name}",
    "tryingNow": "Trying on",
    "opensFor": "Not for sale. Unlocked by the “{name}” achievement.",
    "poor": "Price: {price}. You need {left} more.",
    "toTasks": "Go to tasks",
    "buy": "Buy for {price}",
    "cancel": "Stop trying on",
    "confirm": "Buy “{name}” for {price}?",
    "confirmYes": "Buy",
    "buying": "Buying…",
    "bought": "Bought and put on: {name}",
    "putOn": "Put on: {name}",
    "tookOff": "Taken off: {name}",
    "on": "Wearing",
    "have": "Yours",
    "award": "“{name}” achievement",
    "skin": "Skin tone {n} of {total}",
    "free": "Free",
    "chosen": "Chosen",
    "guest": "Without an account your purchases stay only on this device. They move to your account the first time you sign in.",
    "tabsLabel": "What to change",
    "itemsTitle": "Items",
    "alt": "Your astronaut: {list}",
    "altFace": "face: {name}",
    "open": "Open the wardrobe",
    "patchNote": "You can sew the emblems onto your astronaut’s suit in the wardrobe.",
    "slots": {
      "body": "Appearance",
      "suit": "Suits",
      "helmet": "Helmets",
      "visor": "Visors",
      "patch": "Patches",
      "pack": "Backpacks and jetpacks",
      "acc": "Accessories",
      "pet": "Pets",
      "bg": "Backgrounds"
    },
    "error": {
      "no_coins": "Not enough Space Coins: complete tasks on the Profile page.",
      "not_open": "This item is unlocked only by an achievement.",
      "not_ready": "Purchases for accounts are not switched on yet. No coins were taken.",
      "signin": "To spend your account’s coins, sign in first.",
      "net": "That did not work. With an account, purchases need the internet: check your connection and try again."
    }
  },
  "admin": {
    "meta": {
      "title": "Admin panel — Rovers of Solar System",
      "description": "A page for site administrators."
    },
    "title": "Admin panel",
    "eyebrow": "For the team",
    "checking": "Checking access…",
    "denied": "No access",
    "noscript": "The admin panel needs JavaScript: please turn it on.",
    "login": "Log in",
    "link": "Admin panel",
    "tabs": "Admin sections",
    "tab": {
      "reports": "Reports and missions",
      "nicks": "Nicknames",
      "blocks": "Blocks",
      "ratings": "Rankings",
      "stats": "Statistics",
      "coins": "My coins",
      "log": "Action log"
    },
    "loading": "Loading…",
    "retry": "Try again",
    "missionsFilter": "Which missions to show",
    "onlyReported": "Reported and hidden",
    "allPublic": "All public",
    "reportsEmpty": "No reports.",
    "missionsEmpty": "No public missions yet.",
    "body": {
      "moon": "Moon",
      "mars": "Mars"
    },
    "reports": "reports: {n}",
    "stateHidden": "hidden",
    "stateShown": "visible to everyone",
    "author": "Author: {name}",
    "authorActions": "Actions for the author",
    "missionOpen": "View",
    "missionHide": "Hide",
    "missionReturn": "Put back on the site",
    "missionKeep": "Keep and clear reports",
    "missionHideConfirm": "Hide the mission “{name}”? Nobody but the author will see it.",
    "missionReturnConfirm": "Show the mission “{name}” to everyone? Its reports will be deleted and cannot be restored.",
    "missionHidden": "The mission “{name}” is hidden.",
    "missionReturned": "The mission “{name}” is visible to everyone; its reports are cleared.",
    "nickLabel": "Nickname or part of it",
    "find": "Search",
    "badNicks": "Nicknames that failed the check. To find another one, type it above.",
    "badNicksEmpty": "There are none.",
    "found": "Found for “{q}”: {n}. At most 50 are shown.",
    "foundEmpty": "Nobody found.",
    "isAdmin": "Administrator",
    "isBlocked": "blocked",
    "badNick": "Failed the name check",
    "since": "Since {date}",
    "nickReset": "Reset nickname",
    "nickConfirm": "Replace the nickname “{name}” with “Космонавт-1234” and a random number? The old one cannot be restored.",
    "nickDone": "New nickname: {name}.",
    "block": "Block",
    "unblock": "Unblock",
    "blockConfirm": "Block “{name}”? Their public missions and ranking places will disappear, and they will not be able to change the nickname.",
    "unblockConfirm": "Unblock “{name}”?",
    "blockDone": "“{name}” is blocked.",
    "unblockDone": "“{name}” is unblocked.",
    "blocksHint": "A blocked user cannot publish missions, appear in rankings or change the nickname. They can still learn and play.",
    "blocksEmpty": "Nobody is blocked.",
    "period": "Period",
    "week": "This week",
    "all": "All time",
    "scoresTitle": "Game high scores",
    "points": "{n} points",
    "scoreDelete": "Delete result",
    "scoreConfirm": "Delete the result of “{name}”: {n} points? It cannot be restored.",
    "scoreDone": "The result is deleted.",
    "xpTitle": "XP ranking",
    "xpHint": "Only people who turned on their ranking visibility are listed.",
    "xpDelete": "Remove from ranking",
    "xpConfirm": "Reset the result of “{name}” in rankings? Their own XP, level and coins stay, but the ranking count starts from zero. This cannot be undone.",
    "xpDone": "The ranking result of “{name}” is reset.",
    "ratingEmpty": "Nothing here yet.",
    "statsHint": "Totals only, no names.",
    "stat": {
      "users": "Users",
      "blocked": "Blocked",
      "missions": "Saved missions",
      "public_missions": "Missions on the site",
      "teams": "Teams",
      "quiz_avg": "Average best quiz score (out of 10)",
      "solved_avg": "Average failures solved (out of 24)",
      "xp_avg": "Average XP",
      "score_avg": "Average best game score"
    },
    "daysTitle": "Activity over 14 days",
    "dayCol": "Day",
    "joined": "New",
    "active": "Active",
    "actions": "Actions",
    "coinsHint": "You can give coins only to yourself. XP, levels, items and high scores cannot be given. Every grant is logged.",
    "balance": "Balance: {n} Space Coins",
    "amount": "How many Space Coins to give (1 to {max})",
    "grant": "Give to myself",
    "grantConfirm": "Give yourself {n} Space Coins? This cannot be undone and stays in the log.",
    "grantDone": "Given: {n} Space Coins. You now have {balance}.",
    "historyTitle": "My grants",
    "historyEmpty": "No grants yet.",
    "whenCol": "When",
    "sumCol": "Amount",
    "beforeCol": "Before",
    "afterCol": "After",
    "whoCol": "Who",
    "whatCol": "What was done",
    "more": "Show more",
    "logEmpty": "The log is empty.",
    "deletedUser": "deleted account",
    "coinsEvent": "Administrator coins",
    "done": {
      "mission_hide": "Hid the mission “{name}”",
      "mission_return": "Put back the mission “{name}” and cleared reports",
      "nickname_reset": "Replaced the nickname “{name}” with “{fresh}”",
      "block": "Blocked “{name}”",
      "unblock": "Unblocked “{name}”",
      "score_delete": "Deleted the high score of “{name}”: {n} points",
      "xp_rank_reset": "Reset the ranking result of “{name}”",
      "coins": "Gave themself {n} Space Coins: {before} before, {after} after"
    },
    "err": {
      "net": "That did not work. Check your connection and try again.",
      "mission_not_found": "This mission is gone or its author made it private.",
      "user_not_found": "This account no longer exists.",
      "score_not_found": "This result no longer exists.",
      "target_is_admin": "Another administrator cannot be blocked here.",
      "bad_amount": "Enter a whole number from 1 to 10,000."
    },
    "stateBlocked": "not visible: the author is blocked"
  },
  "privacy": {
    "meta": {
      "title": "Privacy Policy — Rovers of Solar System",
      "description": "What data Rovers of Solar System stores, why it is needed, who sees it and how to delete your account. Includes a section for parents."
    },
    "eyebrow": "Your data",
    "title": "Privacy Policy",
    "short": "In short: we only ask for an email and a nickname, we sell nothing and show no ads. If you don’t sign up, your data stays in your browser.",
    "whatTitle": "What data we store",
    "guest": "Without an account. Progress, settings and missions are kept only in your browser’s memory (localStorage). They are not sent to our server. The one exception is feedback: if you write it yourself, it goes to the team.",
    "accountLead": "With an account, the server stores:",
    "li1": "your email and nickname;",
    "li2": "your password, scrambled so that nobody can read it, not even us;",
    "li3": "progress: XP, achievements, quiz results, solved failures and day streaks;",
    "li4": "Space Coins, your collection and your astronaut’s items;",
    "li5": "constructor missions, game high scores, your team and friend groups;",
    "li6": "reports on other people’s missions and feedback you have sent.",
    "notAsked": "We do not ask for your real name, age, school, address or phone number. Please don’t put them in your nickname, titles or feedback.",
    "whyTitle": "Why we need it",
    "why1": "email — to log in, confirm your account and reset your password; we send no newsletters;",
    "why2": "progress — so that it is the same on your phone and computer;",
    "why3": "nickname and results — for high score tables, teams and groups.",
    "seeTitle": "Who sees what",
    "see1": "Other players see your nickname, astronaut and results in the high score table, your team and your groups. You appear in the overall XP ranking only if you turn it on yourself.",
    "see2": "A mission is visible to everyone only if you turn on “Show to everyone”. Your nickname is not shown next to it.",
    "see3": "Site administrators see nicknames, public missions and results, but not emails or passwords.",
    "see4": "Only the project owner from our team can open the database itself, where emails are stored. This is needed to keep the site running.",
    "whereTitle": "Where the data is stored",
    "where": "Account data is stored in the Supabase cloud service, in a data centre in Frankfurt, Germany.",
    "sell": "We do not sell data, do not give it to other people or companies for their own purposes, and do not use it for advertising. There are no ads on the site.",
    "helpersLead": "The site runs with the help of a few services. Like any site on the internet, they technically see your connection address (IP):",
    "h1": "Supabase — login, database and account emails, which a mail service delivers;",
    "h2": "Cloudflare — delivers the pages, counts visits and, when you sign up, checks that the mail service exists. Only the part of the address after “@” is sent for this;",
    "h3": "NASA — sends the Picture of the Day to the home page;",
    "h4": "YouTube — only if you press play on a video hosted there.",
    "statsTitle": "Visit statistics",
    "stats": "To learn which pages are read most, we use Cloudflare Web Analytics. It counts visits without cookies, stores nothing in your browser and does not identify individual people. We only see totals.",
    "deleteTitle": "How long data is kept and how to delete it",
    "keep": "Data is kept for as long as the account exists.",
    "del": "To delete everything, open your Profile and press “Delete my account and data”. Your email, nickname, progress, coins, items, missions and high scores are deleted at once. They cannot be restored.",
    "delLeft": "Only the text of your feedback stays, no longer linked to you. Data saved in the browser itself is erased with the “Reset progress” button in your Profile or by clearing site data in the browser settings.",
    "toProfile": "Open Profile",
    "parentsTitle": "For parents",
    "par1": "On this site your child reads about missions to the Moon and Mars, takes quizzes, builds a spacecraft and plays games. All of this works without signing up. There is no messaging between users, no advertising and nothing to buy with money. Other players may see your child’s nickname and results.",
    "par2": "An account is needed to save progress and take part in rankings. Please create it together with your child: you can use your own email, and the nickname should not contain a real name.",
    "par3": "To delete your child’s account, log in to it and press “Delete my account and data” in the Profile. If the password is forgotten, it can be changed by email: “Sign in” → “Forgot password?”.",
    "contactTitle": "How to contact us",
    "contact": "Write to the team using the Feedback form and choose the topic “Other”. The form does not ask for an email. If you need a reply, write in the message how to reach you — only the team will see it.",
    "toFeedback": "Write to the team",
    "date": "Updated on 19 December 2026. If the rules change, we will update this text and the date.",
    "notLegal": "This document was prepared by the project team and is not legal advice."
  },
  "terms": {
    "meta": {
      "title": "Terms of Use — Rovers of Solar System",
      "description": "What is and is not allowed on Rovers of Solar System, what happens if you break the rules and why Space Coins are not worth real money."
    },
    "eyebrow": "Play fair",
    "title": "Terms of Use",
    "short": "In short: respect others, play fair and remember that this is an educational project by a school team.",
    "useTitle": "How you can use the site",
    "use": "The site is free. You can read, take quizzes and play without an account. An account is needed for rankings, teams and saving progress. If you are under 18, tell your parents that you are signing up.",
    "banTitle": "What is not allowed",
    "ban1": "insulting people;",
    "ban2": "using indecent nicknames or names of missions, teams and groups;",
    "ban3": "cheating to get XP, coins or high scores;",
    "ban4": "pretending to be an administrator or the project team;",
    "ban5": "trying to hack the site, someone else’s account or the database;",
    "ban6": "posting other people’s personal data: name, phone, address or school.",
    "resultTitle": "What happens if you break the rules",
    "resultLead": "Administrators can:",
    "res1": "replace the nickname with a neutral one;",
    "res2": "hide a mission;",
    "res3": "remove an unfair result from the rankings;",
    "res4": "block the account: it disappears from the rankings and can no longer publish missions or change its nickname.",
    "appeal": "If you see a mission that breaks the rules, press “Report” under it. If you think you were blocked by mistake, write to us through Feedback.",
    "toFeedback": "Write to the team",
    "nasaTitle": "We are not NASA",
    "nasa": "Rovers of Solar System is an independent educational project by the school team D-Platinum. It is not an official site of NASA or any other space agency, and no agency has reviewed or endorsed it.",
    "coinsTitle": "Space Coins and items",
    "coins": "Space Coins and astronaut items are part of the game. They have no monetary value: they cannot be bought or sold for real money, exchanged or cashed out.",
    "scienceTitle": "Scientific data",
    "science": "Facts on the site have links to their sources. Models, calculations and reconstructions are labelled, and fictional planets are marked separately. We can make mistakes: if you notice one, tell us through Feedback.",
    "toSources": "Open the sources",
    "siteTitle": "How the site works",
    "site": "We try to keep the site running all the time but cannot promise it: the project is made by school students. Sometimes login or rankings may be unavailable.",
    "privacyNote": "What data we store and how to delete it is explained in the Privacy Policy.",
    "toPrivacy": "Open the Privacy Policy",
    "date": "Updated on 19 December 2026. If the rules change, we will update this text and the date."
  },
  "detailPage": {
    "answer": "Show the official conclusion and the lesson",
    "place": "Place on the globe",
    "globeNote": "The globe is a 3D model based on a mosaic of NASA images. It loads when you scroll to it.",
    "updated": "Data updated:",
    "moreFailures": "Other accidents",
    "moreVehicles": "Other spacecraft",
    "vehicleTitle": "{name}: facts, photos and mission story",
    "vehicleDescription": "Landing site, specifications, photos and sources.",
    "failureDescription": "Timeline, clues, official conclusion and sources.",
    "failureTitle": {
      "crash": "{name}: why the mission crashed",
      "lost_contact": "{name}: why contact was lost",
      "missed": "{name}: why the mission missed its target",
      "partial": "{name}: what went wrong at landing",
      "crew_return": "{name}: what happened and how the crew returned",
      "objective_failed": "{name}: why the mission failed its objective",
      "stranded": "{name}: why the spacecraft never left for Mars",
      "aborted": "{name}: why the mission was cut short"
    }
  }
};
