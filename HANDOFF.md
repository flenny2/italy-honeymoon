# Session Handoff

> Live work-in-progress state. CLAUDE.md is the stable spec; this is the
> "what's the cursor on" doc. Update it after every session — header date
> below should always reflect the last touch.

**Last updated:** 2026-06-12 (final pre-trip session — trip starts tomorrow)
**Branch:** `main`. `pre-trip-polish` merged + pushed as the first action (insurance: the TZ fixes ship no matter what), then **13 more commits straight on `main`**, all pushed. Netlify live. CACHE v22 → **v23**. `validate-data.js`: **0 errors, 0 warnings.** See the 2026-06-12 entry below.

### HELD — during/post-trip work (in rough priority)
1. ~~**Bologna b1–b5 `source`**~~ — ✅ **DONE 2026-06-12** (`source:"Trip planning"`, Dylan's call; validator now fully clean).
2. **Antinori tasting-slot anchor (t3) — narrowed 2026-06-11.** The Jun 20 *departure* (8:30 AM, booked per Dylan's itinerary) is anchored on **t1**, so Jun 20's Up Next shows 08:30 the way Jun 16 shows 07:10. The only remaining bit: if a specific Antinori tasting slot ever gets booked, add `scheduled_date:"2026-06-20"` + `scheduled_time` to **t3** and put the time in `bk-antinori.when` (the validator WARNs the moment `when` gains a time while t3 stays unanchored).
3. **Florence hotel** HOTELS entry / **photos** per TODO-photos.md mostly unfilled.
4. **(observation, pre-existing — cosmetic)** Derived timed headlines carry a category kicker (`EXPERIENCE` etc.) which `_composePlanKicker` honors verbatim, so the Plan tile never appends `· PRE-BOOKED` for them (f9 on Jun 19, Pantheon on Jun 15). Revisit post-trip if it grates.

> `validate-data.js` (`node validate-data.js`) is the guardrail — run it after any data edit. Currently **0 errors, 0 warnings**. Date/time contradictions across places/bookings/gifts are ERRORs; new check10 WARNs on a `BOOKINGS.when` with no recognizable "Month D" and ERRORs on malformed manual `TODAY_PLAN` times / dangling ids.

---

The dated session log (Apr to Jun 12 2026) lives in `archive/handoff-log-apr-jun-2026.md`.
