// ═══════════════════════════════════════
// STORAGE LAYER
// All localStorage read/write in one place
// ═══════════════════════════════════════

var Storage = (function() {
  var KEYS = {
    places:       'italy-places-v3',
    journal:      'italy-journal-v1',
    letters:      'italy-letters-v1',
    achievements: 'italy-achievements-v1',
    capsule:      'italy-capsule-v1',
    settings:     'italy-settings-v1',
    counters:     'italy-counters-v1',
    bookings:     'italy-bookings-v1'
  };

  // Default settings shape — fields all optional, stored only in localStorage
  var DEFAULT_SETTINGS = {
    userName: '',
    partnerName: '',
    petName: '',
    weddingDate: '',
    hometown: '',
    departureAirport: '',
    couplePhoto: ''
  };

  var DEFAULT_COUNTERS = {
    gelato: 0, pasta: 0, pizza: 0, espresso: 0, cappuccino: 0, wine: 0,
    history: []
  };

  // ── Helpers ──
  function read(key) {
    try {
      var data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Storage read error:', key, e);
      return null;
    }
  }

  function write(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('Storage write error:', key, e);
    }
  }

  // ── Places ──
  // Stored shape (same key): { starred: ['r1', ...] } — user state only.
  // Content always merges fresh from DEFAULT_PLACES so edits reach devices
  // that starred (the old full-snapshot froze all 89 places at star time).
  // A legacy array snapshot migrates on first read; ids missing from
  // DEFAULT_PLACES are dropped (removed-place residue, e.g. old Verona).
  function getPlaces() {
    var raw = read(KEYS.places);
    if (Array.isArray(raw)) {
      var ids = {};
      DEFAULT_PLACES.forEach(function(p) { ids[p.id] = true; });
      raw = { starred: raw.filter(function(p) { return p && p.saved && ids[p.id]; })
                         .map(function(p) { return p.id; }) };
      write(KEYS.places, raw);
    }
    var starred = (raw && raw.starred) || [];
    return DEFAULT_PLACES.map(function(p) {
      return Object.assign({}, p, { saved: starred.indexOf(p.id) !== -1 });
    });
  }

  function savePlaces(places) {
    write(KEYS.places, {
      starred: places.filter(function(p) { return p.saved; })
                     .map(function(p) { return p.id; })
    });
  }

  function resetPlaces() {
    localStorage.removeItem(KEYS.places);
  }

  // ── Journal ──
  function getJournal() {
    return read(KEYS.journal) || [];
  }

  function saveJournalEntry(entry) {
    var journal = getJournal();
    // Add id and timestamp if not present
    if (!entry.id) entry.id = 'j-' + Date.now();
    if (!entry.timestamp) entry.timestamp = Date.now();
    journal.push(entry);
    write(KEYS.journal, journal);
    return entry;
  }

  function deleteJournalEntry(id) {
    var journal = getJournal().filter(function(e) { return e.id !== id; });
    write(KEYS.journal, journal);
  }

  // ── Letters ──
  function getLetters() {
    return read(KEYS.letters) || [];
  }

  function saveLetter(letter) {
    var letters = getLetters();
    if (!letter.id) letter.id = 'letter-' + Date.now();
    if (!letter.createdAt) letter.createdAt = Date.now();
    // Base64 encode the text as a gentle seal
    if (letter.text && !letter.sealed) {
      letter.sealedText = btoa(unescape(encodeURIComponent(letter.text)));
      delete letter.text;
      letter.sealed = true;
    }
    letters.push(letter);
    write(KEYS.letters, letters);
    return letter;
  }

  function unsealLetter(id) {
    var letters = getLetters();
    var letter = letters.find(function(l) { return l.id === id; });
    if (letter && letter.sealed && letter.sealedText) {
      letter.text = decodeURIComponent(escape(atob(letter.sealedText)));
      letter.isRead = true;
    }
    write(KEYS.letters, letters);
    return letter;
  }

  // Has the phone's own calendar reached a stored date? Letters and the capsule
  // store a bare 'YYYY-MM-DD', a calendar day, so compare calendar days as text.
  // `new Date('2027-06-27')` is midnight in UTC: east of Greenwich that instant is
  // still ahead at local midnight, so everything opened a day late in Italy
  // (pinned in tests/unlock-day.test.mjs). Anything that isn't a bare date keeps
  // the old instant comparison.
  function hasDateArrived(dateValue) {
    var now = new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      var today = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0');
      return today >= dateValue;
    }
    now.setHours(0, 0, 0, 0);
    return now >= new Date(dateValue);
  }

  function isLetterUnlocked(letter) {
    if (!letter.unlockDate) return true;
    return hasDateArrived(letter.unlockDate);
  }

  // ── Achievements ──
  function getAchievements() {
    return read(KEYS.achievements) || {};
  }

  function unlockAchievement(id) {
    var state = getAchievements();
    state[id] = { unlocked: true, unlockedAt: Date.now() };
    write(KEYS.achievements, state);
    return state[id];
  }

  function isAchievementUnlocked(id) {
    var state = getAchievements();
    return state[id] && state[id].unlocked;
  }

  function getAchievementCount() {
    var state = getAchievements();
    var unlocked = 0;
    for (var key in state) {
      if (state[key] && state[key].unlocked) unlocked++;
    }
    return { unlocked: unlocked, total: ACHIEVEMENTS.length };
  }

  // ── Time Capsule ──
  function getCapsule() {
    return read(KEYS.capsule) || {
      locked: false,
      lockUntil: null,
      snapshot: null
    };
  }

  function sealCapsule(data) {
    var capsule = Object.assign({}, data, {
      locked: true,
      lockUntil: (typeof CONFIG !== 'undefined' ? CONFIG.ANNIVERSARY_DATE : '2027-06-27'),
      sealedAt: Date.now(),
      snapshot: {
        journal: getJournal(),
        achievements: getAchievements()
      }
    });
    write(KEYS.capsule, capsule);
    return capsule;
  }

  function isCapsuleUnlocked() {
    var capsule = getCapsule();
    if (!capsule.locked) return false; // not sealed yet
    return hasDateArrived(capsule.lockUntil);
  }

  // ── Settings ──
  function getSettings() {
    var saved = read(KEYS.settings) || {};
    return Object.assign({}, DEFAULT_SETTINGS, saved);
  }

  function saveSettings(settings) {
    var merged = Object.assign({}, getSettings(), settings);
    write(KEYS.settings, merged);
    return merged;
  }

  // ── Counters (gelato, pasta, pizza, espresso, cappuccino, wine) ──
  function getCounters() {
    var saved = read(KEYS.counters) || {};
    return Object.assign({}, DEFAULT_COUNTERS, saved, {
      history: (saved && saved.history) || []
    });
  }

  function incrementCounter(type, city) {
    var counters = getCounters();
    if (typeof counters[type] !== 'number') return counters;
    counters[type] = counters[type] + 1;
    counters.history = counters.history.concat([{
      type: type, ts: Date.now(), city: city || ''
    }]);
    write(KEYS.counters, counters);

    // Auto-unlock achievements at thresholds (defined in data-achievements.js)
    if (typeof COUNTER_ACHIEVEMENTS !== 'undefined' && COUNTER_ACHIEVEMENTS[type]) {
      COUNTER_ACHIEVEMENTS[type].forEach(function(rule) {
        if (counters[type] >= rule.threshold && !isAchievementUnlocked(rule.id)) {
          unlockAchievement(rule.id);
          // Defer visual celebration to next tick so callers can batch UI updates
          if (typeof fireConfetti === 'function') setTimeout(fireConfetti, 50);
          if (typeof showToast === 'function') {
            var ach = (typeof ACHIEVEMENTS !== 'undefined') &&
              ACHIEVEMENTS.find(function(a) { return a.id === rule.id; });
            setTimeout(function() {
              showToast('🎉 ' + (ach ? ach.title : 'Achievement') + ' unlocked!');
            }, 100);
          }
        }
      });
    }
    return counters;
  }

  // Step a counter down by one (undo a tap / remove a mis-click). Floors at 0
  // and removes the most-recent matching history entry so By-City stats stay
  // consistent. Does NOT revoke achievements — once earned, they're kept.
  function decrementCounter(type) {
    var counters = getCounters();
    if (typeof counters[type] !== 'number' || counters[type] <= 0) return counters;
    counters[type] = counters[type] - 1;
    for (var i = counters.history.length - 1; i >= 0; i--) {
      if (counters.history[i].type === type) { counters.history.splice(i, 1); break; }
    }
    write(KEYS.counters, counters);
    return counters;
  }

  function resetCounters() {
    localStorage.removeItem(KEYS.counters);
  }

  // ── Bookings (checklist state — { [bookingId]: true } ) ──
  function getBookings() {
    return read(KEYS.bookings) || {};
  }

  function saveBookings(state) {
    write(KEYS.bookings, state);
  }

  // ── Reset All ──
  function resetAll() {
    Object.values(KEYS).forEach(function(key) {
      localStorage.removeItem(key);
    });
  }

  // ── Keepsake copies (save/restore in keepsakes.js) ──
  // Every key this app owns → its parsed value, or null if never written.
  // A value that won't parse is kept as its raw string: a copy never drops
  // bytes just because it can't read them.
  function readAllKeys() {
    var values = {};
    Object.values(KEYS).forEach(function(key) {
      var raw = localStorage.getItem(key);
      if (raw === null) { values[key] = null; return; }
      try { values[key] = JSON.parse(raw); } catch (e) { values[key] = raw; }
    });
    return values;
  }

  // Write several keys as one unit. Unlike write() above, a failure is not
  // swallowed: if any key won't fit (a full phone), every key goes back to
  // what it held before and the error is rethrown, so a restore lands whole
  // or not at all. The rollback removes every touched key first, then puts
  // the old values back: they all fit before, so with the space freed they
  // fit again (a write may have shrunk a key, so order matters).
  function writeKeys(values) {
    var before = {};
    Object.keys(values).forEach(function(key) { before[key] = localStorage.getItem(key); });
    try {
      Object.keys(values).forEach(function(key) {
        localStorage.setItem(key, JSON.stringify(values[key]));
      });
    } catch (e) {
      Object.keys(before).forEach(function(key) { localStorage.removeItem(key); });
      Object.keys(before).forEach(function(key) {
        if (before[key] !== null) localStorage.setItem(key, before[key]);
      });
      throw e;
    }
  }

  // ── Public API ──
  return {
    // Read-only copy of the key names (keepsakes.js labels each one)
    KEYS: Object.freeze(Object.assign({}, KEYS)),

    getPlaces: getPlaces,
    savePlaces: savePlaces,
    resetPlaces: resetPlaces,

    getJournal: getJournal,
    saveJournalEntry: saveJournalEntry,
    deleteJournalEntry: deleteJournalEntry,

    getLetters: getLetters,
    saveLetter: saveLetter,
    unsealLetter: unsealLetter,
    isLetterUnlocked: isLetterUnlocked,

    getAchievements: getAchievements,
    unlockAchievement: unlockAchievement,
    isAchievementUnlocked: isAchievementUnlocked,
    getAchievementCount: getAchievementCount,

    getCapsule: getCapsule,
    sealCapsule: sealCapsule,
    isCapsuleUnlocked: isCapsuleUnlocked,

    getSettings: getSettings,
    saveSettings: saveSettings,

    getCounters: getCounters,
    incrementCounter: incrementCounter,
    decrementCounter: decrementCounter,
    resetCounters: resetCounters,

    getBookings: getBookings,
    saveBookings: saveBookings,

    resetAll: resetAll,

    readAllKeys: readAllKeys,
    writeKeys: writeKeys
  };
})();
