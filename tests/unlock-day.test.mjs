// tests/unlock-day.test.mjs — a sealed letter and the time capsule open on the
// calendar day they are dated, wherever the phone is.
//
// Run from the repo root:   node --test
//
// Why this exists (found by the Dec 9 2026 project review): the app stores these
// dates as a bare 'YYYY-MM-DD'. `new Date('2027-06-27')` is midnight in UTC, so the
// old check opened everything a day LATE east of Greenwich (in Italy, on the trip)
// and the Letters list printed the date a day EARLY west of it (in California).
// The capsule's one remaining job is to open on Jun 27 2027, so that day is pinned
// here in four time zones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

// index.html order: data before storage, helpers after
const SCRIPTS = ['js/data-trip.js', 'js/storage.js', 'js/helpers.js'];
const SOURCES = SCRIPTS.map((file) => [file, readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')]);

const ZONES = ['America/Los_Angeles', 'America/New_York', 'Europe/Rome', 'Asia/Tokyo'];

// The app's scripts over an empty in-memory localStorage, with a clock we set.
// `clock.now` is what `new Date()` and `Date.now()` return inside the app.
function phoneWithClock() {
  const clock = { now: 0 };
  class FakeDate extends Date {
    constructor(...args) { if (args.length === 0) super(clock.now); else super(...args); }
    static now() { return clock.now; }
  }
  const items = new Map();
  const localStorage = {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => { items.set(key, String(value)); },
    removeItem: (key) => { items.delete(key); },
  };
  const sandbox = createContext({ localStorage, btoa, atob, console, Date: FakeDate });
  for (const [file, source] of SOURCES) runInContext(source, sandbox, { filename: file });
  return { clock, Storage: sandbox.Storage, call: (code) => runInContext(code, sandbox) };
}

// Wall-clock time in the process's CURRENT time zone → epoch ms.
const localTime = (y, m, d, hh, mm) => new Date(y, m - 1, d, hh, mm).getTime();

// Node re-reads the zone when process.env.TZ is assigned, so one process can
// stand in for a phone in each place. Restored after each test.
function inZone(zone, body) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  try { body(); } finally {
    if (before === undefined) delete process.env.TZ; else process.env.TZ = before;
  }
}

for (const zone of ZONES) {
  test(`the capsule opens as Jun 27 2027 begins, not before, in ${zone}`, () => {
    inZone(zone, () => {
      const { clock, Storage } = phoneWithClock();
      clock.now = localTime(2026, 6, 26, 22, 0);          // sealed on the last night
      Storage.sealCapsule({ moment: 'test' });
      assert.equal(Storage.getCapsule().lockUntil, '2027-06-27');

      clock.now = localTime(2027, 6, 26, 12, 0);
      assert.equal(Storage.isCapsuleUnlocked(), false, 'noon the day before');
      clock.now = localTime(2027, 6, 26, 23, 59);
      assert.equal(Storage.isCapsuleUnlocked(), false, 'a minute before midnight');
      clock.now = localTime(2027, 6, 27, 0, 1);
      assert.equal(Storage.isCapsuleUnlocked(), true, 'a minute after midnight');
      clock.now = localTime(2027, 6, 27, 20, 0);
      assert.equal(Storage.isCapsuleUnlocked(), true, 'that evening');
    });
  });

  test(`a letter dated Jun 20 opens on Jun 20, not Jun 21, in ${zone}`, () => {
    inZone(zone, () => {
      const { clock, Storage } = phoneWithClock();
      const letter = { unlockDate: '2026-06-20' };
      clock.now = localTime(2026, 6, 19, 23, 59);
      assert.equal(Storage.isLetterUnlocked(letter), false, 'the night before');
      clock.now = localTime(2026, 6, 20, 0, 1);
      assert.equal(Storage.isLetterUnlocked(letter), true, 'as the day begins');
      clock.now = localTime(2026, 6, 20, 9, 0);
      assert.equal(Storage.isLetterUnlocked(letter), true, 'that morning');
    });
  });

  test(`the Letters list prints the day the letter is dated, in ${zone}`, () => {
    inZone(zone, () => {
      const { call } = phoneWithClock();
      assert.equal(call(`formatDateFull('2027-06-06')`), 'Jun 6, 2027');
      // a timestamp still prints as the local day of that instant
      const noon = localTime(2026, 6, 26, 12, 0);
      assert.equal(call(`formatDateFull(${noon})`), 'Jun 26, 2026');
    });
  });
}

test('a letter with no date is open, and an undated capsule is not', () => {
  const { clock, Storage } = phoneWithClock();
  clock.now = localTime(2026, 12, 9, 12, 0);
  assert.equal(Storage.isLetterUnlocked({ unlockDate: '' }), true);
  assert.equal(Storage.isCapsuleUnlocked(), false, 'nothing sealed yet');
});
