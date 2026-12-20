# Session Handoff

> Live work-in-progress state. CLAUDE.md is the stable spec; this is the
> "what's the cursor on" doc. Update it after every session — header date
> below should always reflect the last touch.

**Last updated:** 2026-12-20 (the Dec 9 review's fix and notes are in `main`; its review files are kept privately; the branch line below). Earlier: 2026-11-11 (overnight audit). Earlier: 2026-10-09 (KEEP seat — the keepsakes Save a copy / Restore button, fleet audit FA-23 a)
**Branch:** `main`. `keep/oct09` was fast-forwarded into `main` and pushed on 2026-10-12 (GitHub's `main` = `e329d62`, CACHE **v28**). As of 2026-12-20 `main` holds, beyond that: the Sep 23 audit's join of 2026-10-13 (design renders out, the old session log to `archive/`), the push-rule docs lines, the Nov 11 audit's doc fixes, and the Dec 9 review's fix and notes (CACHE **v29**; the 2026-12-09 entry below). The session that wrote this line pushes `main` right after it: `git log origin/main..main` printing nothing means that push happened. Push = deploy; who pushes: CLAUDE.md → Deployment. Checked on 2026-12-20 before the push: `validate-data.js` **0 errors, 0 warnings**; `node --test` **43/43**; browser drive **PASS** (85 checks).
**⚠️ iPhone:** never delete and re-add the home-screen app — it holds the only copy of the journal, letters and time capsule (CLAUDE.md → Deployment).

### HELD — during/post-trip work (in rough priority)

> **Closed by the Dec 9 2026 project review:** the trip ended Jun 27 2026, so items 2 to 4
> below can no longer matter and nothing in this list is waiting on anyone. The project is
> shelved (see `README.md`). What does still wait is on the phone, not in this list: save a
> copy of the keepsakes, and the capsule on Jun 27 2027. The list is kept as the record.

1. ~~**Bologna b1–b5 `source`**~~ — ✅ **DONE 2026-06-12** (`source:"Trip planning"`, Dylan's call; validator now fully clean).
2. **Antinori tasting-slot anchor (t3) — narrowed 2026-06-11.** The Jun 20 *departure* (8:30 AM, booked per Dylan's itinerary) is anchored on **t1**, so Jun 20's Up Next shows 08:30 the way Jun 16 shows 07:10. The only remaining bit: if a specific Antinori tasting slot ever gets booked, add `scheduled_date:"2026-06-20"` + `scheduled_time` to **t3** and put the time in `bk-antinori.when` (the validator WARNs the moment `when` gains a time while t3 stays unanchored).
3. **Florence hotel** HOTELS entry / **photos** per TODO-photos.md mostly unfilled.
4. **(observation, pre-existing — cosmetic)** Derived timed headlines carry a category kicker (`EXPERIENCE` etc.) which `_composePlanKicker` honors verbatim, so the Plan tile never appends `· PRE-BOOKED` for them (f9 on Jun 19, Pantheon on Jun 15). Revisit post-trip if it grates.

> `validate-data.js` (`node validate-data.js`) is the guardrail — run it after any data edit. Currently **0 errors, 0 warnings**. Date/time contradictions across places/bookings/gifts are ERRORs; new check10 WARNs on a `BOOKINGS.when` with no recognizable "Month D" and ERRORs on malformed manual `TODAY_PLAN` times / dangling ids.

---

## 2026-12-09 — Project review: letters and the capsule open on their dated day everywhere (from branch `review/dec09`; in `main` since 2026-12-20, without the review files)

Why: the review tested the one job the app still has, "the capsule opens Jun 27 2027", by running the real code against a pretend clock. It holds in California. It failed east of Greenwich.

### What was wrong
- `isLetterUnlocked` / `isCapsuleUnlocked` (`js/storage.js`) compared local midnight with `new Date('YYYY-MM-DD')`, which is midnight **UTC**. East of Greenwich local midnight comes first, so a dated letter and the capsule stayed shut all of their day and opened the next. That is what the Letters tab did in Italy on the trip. The Today screen's "a letter is ready" line (`today.js`) already compared calendar days as text, so the two screens disagreed there.
- `formatDateFull` (`js/helpers.js`) read the same bare date as UTC, so west of Greenwich the Letters list printed it a day early (a letter dated Jun 6 2027 read "Sealed until Jun 5, 2027" in California) while still opening on the right day.

### What changed (one commit)
- `js/storage.js` — `hasDateArrived(dateValue)`: a bare `YYYY-MM-DD` is compared with the phone's own calendar day as text; any other value keeps the old comparison. Both unlock checks use it. *Rejected: `new Date(value + 'T00:00:00')` in both places — it works, but two parse sites is how this drifted from `today.js` in the first place.*
- `js/helpers.js` — `formatDateFull` reads a bare date as local. `formatDateShort` / `formatDateLong` are only ever given timestamps and were left alone.
- `tests/unlock-day.test.mjs` (new, runs under `node --test`) — 13 rules: the capsule, a dated letter and the printed date, each in Los Angeles, New York, Rome and Tokyo. Before the fix 6 of 13 failed (Rome and Tokyo opened a day late; Los Angeles and New York printed a day early).
- CACHE v28 → v29.

### Verification
- `node --test` → **43/43** (30 keepsakes + 13 unlock-day). `node validate-data.js` → 0 errors, 0 warnings. `node --check` clean on the three touched files.
- The browser drive (`tests/keepsakes-drive.mjs`) was not run by the review seat, which may not start a browser; it asserts on no date label. It was run on 2026-12-20 on `main` with the fix in, before the push: **PASS** (85 checks, service worker `italy-honeymoon-v29` installed).
- Nothing is on the phone until `main` is pushed (push = deploy) and the app has been opened twice. In California the capsule already opens on the right day without this fix; the fix matters if the phone is in Europe, Africa, Asia or Australia on the day, and it corrects the printed letter dates now.

### Notes for the next session
- **Never merge or push the local branch `review/dec09`** (its folder is `../italy-rev09`). It still holds the review files that were kept out of `main` on purpose (Dylan's ruling, 2026-12-20), so joining it again would put them back and the next push would publish them. Nothing else on it is missing here: its three other commits were carried into `main` one by one (`git log --grep 'cherry picked'` lists them). Deleting the branch is Dylan's call.
- `CLAUDE.md` → Development still says `node --test` runs only `tests/keepsakes.test.mjs`; it now also runs `tests/unlock-day.test.mjs`. The review seat may not edit rule files, so that line is routed to the desk.
- **Known fault, found by the same review, NOT fixed:** when the phone's store for the app is full, `write()` in `js/storage.js` swallows the error and every caller still reports success. `sealCapsule` is the likeliest to hit it, because its `snapshot.journal` stores a second copy of every journal photo while the reveal only reads `snapshot.journal.length`: the user sees "Time capsule sealed!", then the empty form, and the typed letter is gone. Measured: the seal stops being kept at about 12 to 18 photo entries if the cap is ~2.5 million characters (27 if it is ~5 million; Safari's exact cap was not pinned). The proof scripts and their output are kept privately with the review. Left alone on purpose: the project is shelved, the fix touches four screens (journal, letters, capsule, settings photo) and the seat could not open a browser, and it only matters if the owner's phone shows the empty capsule form (the review asks him to look). If it does, the fix is: make a save that is not kept say so and keep the typed text, and store only the entry count in the snapshot (that changes the capsule's shape, so `PARTS` in `js/keepsakes.js` and its tests move with it).
- The project is shelved (see `README.md`). The full review, with what still waits on the owner, is kept privately, outside this public project (Dylan's ruling, 2026-12-20).

---

## 2026-10-09 — Keepsakes: "Save a copy" + "Restore from a copy" (KEEP seat, branch `keep/oct09`)

Why: the journal, sealed letters and time capsule (opens 2027-06-27) live only in the iPhone home-screen app's browser storage; clearing site data, losing the phone, or deleting the app loses them for good. Fleet audit FA-23, option a. Charter: meta `reports/friday-oct09/00-charter.md` §KEEP. Dylan was at work; nothing pushed.

### What shipped (on the branch)
- **`js/keepsakes.js`** (new; script tag after settings.js, in `APP_FILES`) — a `Keepsakes` module like `Storage`: builds the copy, checks a picked file, plans an add-only restore, renders the Settings card, runs the share-sheet / download save and the confirm → write restore. Design decisions and their rejected alternatives: CLAUDE.md → Key systems → **Keepsakes copy**.
- **`js/storage.js`** — `Storage.KEYS` (read-only copy), `readAllKeys()` (every owned key, parsed; unparseable bytes kept raw), `writeKeys(values)` (all-or-nothing: on a quota error every key goes back and the error is rethrown — unlike `write()`, which swallows errors).
- **`js/settings.js`** — the Keepsakes card under the settings form. **`css/pages.css`** — `.keepsakes-*` styles (card, confirm table).
- **The file**: `italy-keepsakes-YYYY-MM-DD.json`, pretty-printed, ~31 KB for the test trip (photos dominate; a real trip with many journal photos could reach a few MB). Holds all 8 keys; the capsule is base64-sealed inside it.
- **Tests (new `tests/`)**: `keepsakes.test.mjs` — 30 rules under `node --test` (every key covered; capsule sealed in the file; wiped phone restores byte for byte; newer phone + older copy changes nothing; two phones merge; refusals; damaged parts left out and named; every attack from the cold read; both full-phone rollbacks). `keepsakes-drive.mjs` — headless Chrome at 390px, 15 steps / 85 checks: seed → Save (download) → wipe → Restore → byte-identical, the pages show it all again, newer-phone no-op, refused files (a non-copy, a 21 MB video), typed `</3 <b>ciao</b> <3` round-tripping through the share sheet and showing as typed, a crafted copy carrying every attack from the cold read (nothing runs on any page it reaches), the iPhone share-sheet path under a WebKit-rules stand-in, the Reset All Data warning (Cancel erases nothing), the service worker precaching `keepsakes.js`. `keepsakes-fixture.mjs` — the shared made-up trip. Screenshots: `docs/keepsakes/`.
- **Reset All Data** (More hub) — its confirm said only "Places will be restored to defaults" while `resetAll()` erases the journal, letters and capsule too. Now it names them and points at Save a copy. Separate commit, so it can be dropped alone.
- **Markup guard** (third commit) — a background security review of the first commit flagged that a crafted copy could carry HTML into storage, which the app renders with `innerHTML`. The first guard *refused* such copies.
- **Cold read** (fourth commit) — charter rule 4's helper attacked the branch and broke it three ways: (1) that refusal made the app's OWN copy unrestorable when the journal held `</3` or `<b>` or a name held a quote; (2) a gift's `status` reached `class="…"` unchecked on four screens and ran script from a restored copy; (3) a name like `Dylan&lt;img…&gt;` passed the guard, was decoded by the letter form's unescaped `value=`, and ran on Seal It. Plus risks: a stale plan could drop a second tab's newer entry; deep junk (`{"toString":1}`) crashed pages; fixture names equal to the seed hid a real bug (a wiped phone kept the seed's names); counts and a rollback edge. Fixed: copies are cleaned instead of refused (CLAUDE.md → Keepsakes copy → "A copy is cleaned"), the name and gift-status sinks hardened at the page, seeded settings count as blank (`FIRST_RUN_SETTINGS` moved to data-trip.js; app.js seeds from it), restore re-plans at write time, ticked-only booking counts, remove-first rollback, a 20 MB file cap.
- **Cold read, round 2** (fifth commit, on the fourth) — all eight round-1 findings confirmed fixed. Three more, fixed: the seed-as-blank rule matched field by field, so a name he kept that equals the seed ("Hope" is the seed) could be overwritten — now only a phone whose Settings are *entirely* the untouched seed counts as blank; a fractional tally (`1.5`) survived — whole numbers only; an absurdly deep file overflowed the cleaner and left the button dead — now "Couldn't read that file".
- CACHE v23 → v24 (feature) → v25 (reset warning) → v26 (markup guard) → v27 (cold-read fixes) → v28 (round-2 fixes): one bump per commit that touches JS/CSS.

### Verification
- `node --test` → **30/30**. Deliberate breaks in scratch copies (capsule unsealed, copy wins, no rollback, settings overwritten, capsule replaced, no shape check, write-everything, counts drop, foreign keys written) → all caught; after the cold read: **23/23** caught (each defence off in turn: defuse, sealed-letter defuse, id/photo/type checks, built-in keys, gift status in the copy and on the page, seed-as-blank both ways, fractional counts, a deep file uncaught, stale plan, rollback order, booking count, damaged-part-blocks-all). The drive itself, run against app copies with a defence removed (no defuse; names unescaped; any gift status) → **3/3 FAIL** as they should (the foreign-key one only when both guards are removed — `parseCopy` and `planRestore` each block it alone).
- `node tests/keepsakes-drive.mjs` → **PASS, 85 checks**. It caught two things on the way: buttons measured mid pop-in animation (a test bug, fixed by finishing animations first), and a real design flaw — the first version fell back to a download when the share sheet failed, which in a home-screen app opens a preview that can strand you; now it says "try again".
- `node validate-data.js` → 0 errors, 0 warnings (before and after). `node --check` clean on every touched JS file.
- **NOT verified on a real iPhone** (no device here). Emulated: WebKit's `canShare` (any non-empty file list — read from WebKit's Navigator.cpp) and `share()` (needs the tap's own activation; AbortError on dismiss). Real-device unknowns: the share sheet listing "Save to Files" for a .json file, and the Files picker letting the copy be chosen (no `accept=` filter, so it should). One tap on the phone settles both.

### For the iPhone (pushed 2026-10-12; whether this was done is not recorded)
Open the app from the home-screen icon (not Safari — separate storage), with internet; wait ~10 s; close it from the app switcher; open it again → More → Settings → Keepsakes. The line "On this phone: N journal entries · N letters · capsule sealed" should show real numbers. Tap **Save a copy** → share sheet → **Save to Files** → **iCloud Drive** → Save. **Do not delete and re-add the app** to update it.

### Notes for the next session
- Security: the restore door is guarded (markup guard above). Text typed on the phone itself still renders unescaped, the app's long-standing pattern — fine while the phone is the only other way text gets in.
- FA-34 (archive this folder once FA-23 is done) is his call; the GitHub repo and the Netlify site must stay up until the capsule opens on 2027-06-27, and the copy's restore needs the site.

---

The dated session log (Apr to Jun 12 2026) lives in `archive/handoff-log-apr-jun-2026.md`.
