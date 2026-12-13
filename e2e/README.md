# End-to-end tests (Playwright)

Browser-level tests that drive the app through real user surfaces against a
real Firebase emulator. Complementary to the unit suite (`npm test`), not a
replacement.

## Running

```
npm run test:e2e:install    # one-time: install chromium binary
npm run test:e2e            # headless run
npm run test:e2e:ui         # Playwright UI mode (recommended for writing tests)
npm run test:e2e:headed     # watch the browser do its thing
npm run test:e2e:debug      # step through with the inspector
```

The `webServer` orchestration starts Firebase emulators (auth + firestore),
seeds test accounts, then launches `next dev --env-file .env.emulators`. When
Playwright stops the webServer, the whole process tree dies together.

If an orchestrated startup fails with port-in-use, kill any existing
`node`/`java`/`next` you have running on 3000/8080/9099 and retry.

## The no-drift rule

Tests must drive the app through the same surfaces a real user uses. A test
that bypasses the real UI or API path can pass while production breaks — the
exact failure mode we're trying to prevent.

**Allowed:**

- Test setup may call real admin APIs (the admin UI calls the same endpoints).
  See `e2e/fixtures/createContest.ts`.
- Emulator-level data reset between runs.
- Auth state seeding via the Firebase Auth emulator's REST sign-in endpoint
  (`e2e/global-setup.ts`) — equivalent to a human logging in, just automated.

**Not allowed:**

- Test-only API endpoints (e.g., `/api/test/seed-contest`). If the real admin
  UI can't do it, neither can a test.
- Direct provider calls from specs (e.g., importing `firestoreAdminAdapter`).
  Votes must go through clicks. Phase transitions must go through clicks.
- Mocked internals in E2E. Everything is real — real Firestore (emulator),
  real API, real React, real MUI.
- "Hidden" buttons added for tests. `data-testid` is fine on a real
  user-facing control; it is not a license to add invisible shortcuts.
- Modified copies of path-critical methods. If a helper named
  `submitVoteInUI` exists, it performs the same clicks a human performs —
  it does not call `contestApi.submitScore` under the hood.

This applies doubly for agentic automation. Any hook added to enable AI-driven
testing must mimic user surfaces (clicks, form fills, keyboard) — never invoke
path-critical methods directly.

## Auth

`e2e/global-setup.ts` signs in each seeded user (admin, voter,
voter1 through voter5) against the Firebase Auth emulator's REST endpoint, writes the
resulting auth record into IndexedDB via `page.addInitScript`, and saves the
context `storageState({ indexedDB: true })` to `e2e/.auth/<role>.json`. Specs
then load that state into `browser.newContext` via the `auth.ts` fixture.

Seeded accounts are defined in `scripts/seed-emulator.mjs`:

- `admin@test.com` / `admin123` — role `admin`
- `voter@test.com` / `voter123` — role `voter`
- `voter1@test.com` / `voter123` — role `voter`
- `voter2@test.com` / `voter123` — role `voter`
- `voter3@test.com` / `voter123` — role `voter`
- `voter4@test.com` / `voter123` — role `voter`
- `voter5@test.com` / `voter123` — role `voter`

## Fixtures

`mixology-tasting.spec.ts` covers the template picker, direct QR invitation, two
mixologists, a phone judge, live ballot counts, edits, prompted and automatic awards
and reopening. `mixology-two-round.spec.ts` exercises the themed bracket with six users.

`simultaneous-judging.spec.ts` creates simultaneous parties with 8, 9, and 10 separate guests.
It checks independent and concurrent ballots, exact persisted vote counts and sums, editing
after reload, the TV reveal, ties, and reopening with a ballot still on screen.

`gingerbread-teams.spec.ts` covers ten guests and five builds. It checks joining before and
during judging, a host correction, withdrawal of a conflicting vote, progress on the TV,
and a win for a baker who leaves without scoring anything.

`gingerbread-awards.spec.ts` starts eight bakers and two voters. One voter enters a build
after voting. A new guest joins and enters during judging. It verifies saved scores, the
four individual awards, the three-place countdown and replay, and phone and TV agreement.

`gingerbread-qr.spec.ts` checks the TV sign, keyboard dismissal, guest entry, rescanning
the same link for a replacement party and choosing between simultaneous invitations.

`gingerbread-construction.spec.ts` uses eight bakers and an additional voter. It tests
live build status changes inside an open ballot, voting on an unfinished build, sorting
by ballot count, progress, reduced effects, and the host-led award reveal through a reload,
the full set of prompts, restart, reopening and closing again.

`gingerbread-party.spec.ts` creates a Gingerbread Birthday through host setup, then
rehearses 8-, 9-, and 10-person parties in separate browser contexts. Guests register
concurrently, enter build names, and submit each matchup together. The spec checks exact
vote counts and sums, edits after reload, automatic byes, build status through advancement,
both reveal modes, and the TV winner.
`mobile-gingerbread.spec.ts` covers the party link, judging guide, keyboard-accessible
ballot, mute and re-enable controls, reduced motion, and the return trip from display mode.

- `fixtures/auth.ts` — extends Playwright's `test` with `adminPage`,
  `voterPage`, and `voter1Page` through `voter5Page` — each a fresh `Page` in its own
  pre-authenticated `BrowserContext`.
- `fixtures/createContest.ts` — admin-authenticated contest + entries factory.
  Call from `beforeEach` or top-of-test setup.
- `fixtures/waitForTally.ts` — `expect.poll` wrapper for reading an entry's
  displayed aggregate score. Use instead of `page.waitForTimeout` — the
  onSnapshot listener is paced at 300ms.
- `fixtures/tracer.ts` — Tracer helpers that act like a player: create a game
  in the lobby, read the invite link off the page, tap board squares (real
  buttons named by square, e.g. `e4, White Warden`), chart a path, submit.

## Tracer specs

`tracer-invite-play` (two players by link, live turns), `tracer-guest-join`
(signed-out guest joins by name; signed-out spectator watches — covers the
public-read rule), `tracer-endings` (draw offers, rematch, resign),
`tracer-local` (both sides on one device with zero server calls, signed out
and signed in; reload and undo), and `mobile-tracer` (Pixel 7 layout). Game page `<title>`s repeat result text, so assert results with
`getByText(..., { exact: true })`.

## Common failure modes

**"signIn failed: 400 EMAIL_NOT_FOUND" in global-setup** — the seed didn't
run, or emulators were restarted without re-seeding. Restart the test run;
`scripts/dev.mjs` re-seeds on each start.

**Tally never matches expected** — the 300ms pacing means the first poll
often misses. `waitForEntryScore` polls for 15s by default. If it times out,
check the emulator UI (http://127.0.0.1:4000) to see whether the vote
actually landed in Firestore.

**"Target closed" / "Execution context was destroyed"** — a page was
navigated or a context was closed mid-assertion. Usually a sign of an await
missing on a previous step.

**Flaky first click after navigation** — React hydration hasn't finished.
Prefer a deterministic gate (wait for the dialog to open after clicking)
over `waitForTimeout`.

## Trace viewer

Failed runs produce a zip under `test-results/`. Open it with:

```
npx playwright show-trace test-results/<spec>/trace.zip
```

The trace shows every action with before/after screenshots, console logs,
and network calls — almost always enough to diagnose without re-running.

## Adding a spec

1. Put the file under `e2e/specs/`.
2. Import `test, expect` from `../fixtures/auth`.
3. Use `createContest` in setup to get an isolated contest per spec.
4. Drive the app through `page.getByRole`/`getByText` — no MUI class
   selectors, no direct provider calls.
5. Keep specs under ~150 lines. Split related flows into separate files.
   (This is the spec-specific guidance — specs are otherwise exempt from the
   repo file-length caps in `DEV_STANDARDS.md`.)
