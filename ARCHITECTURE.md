# Architecture

## What this repo is

This is a Next.js App Router application with several product/demo areas, including:

- Contest app: active feature set for contest creation, judging, scoring, and display mode
- Nutrition: private agent and browser food diary with historical reporting
- Plant tracker: lightweight personal tracker for plant care, notes, and appearance logs
- Pilates Mentors: static design preview of the redesigned pilatesmentors.com homepage, built for client feedback
- DC calculator: legacy calculator preserved inside the same shell
- Grass Manager: weather-aware lawn planning with a local yard model and care log
- Tracer: an online two-player board game played by sharing a link

The contest app is the active area. The DC calculator is intentionally stable and should only receive targeted changes.

## Route structure

- `/`: experiments portal
- `/contests`: contest landing page
- `/contests?join=gingerbread` resolves the reusable invitation against the current parties on every scan.
- `/contest/[id]`: live contest page
- `/contest/[id]/display`: display mode
- `/account`: account/session
- `/admin`: admin dashboard
- `/admin/contest-setup`: create contest
- `/onboard`: guest/Google onboarding
- `/pilates-mentors`: Pilates Mentors design preview (noindex, single static page)
- `/moriah`: Moriah Primitive Baptist Church design preview (noindex; `?page=` selects the body)
- `/moriah-2`: Moriah "Portico" preview — the same church, redrawn as its own porch (noindex; `?page=` selects the body)
- `/sound-to-note`: Alex Ferré / Sound To Note resume-site mock (noindex; `?page=` selects the body, `&type=` filters Work, `&service=` pre-checks booking services)
- `/plants`: plant tracker
- `/nutrition`: private diary and reporting
- `/api/nutrition` and `/api/nutrition/check-in`: versioned diary operations and current totals
- `/api/nutrition/openapi.json`: public contract without diary data
- `/dc-calculator`: legacy calculator
- `/grass-manager`: weather-aware lawn care and clickable yard model
- `/tracer`: Tracer lobby (new game, recent games, rules)
- `/tracer/[gameId]`: a live Tracer game — players, guests and spectators share the same link
- `/tracer/local/[localId]`: a Tracer game played on one device (both sides), stored in the browser only

Route groups:

- `app/(contest)/`: contest layouts and pages
- `app/(pilates-mentors)/`: standalone Pilates Mentors design-preview layout and page
- `app/(moriah)/`: both Moriah previews; `moriah-2/layout.tsx` adds the Caslon faces the Portico sets in
- `app/(sound-to-note)/`: Sound To Note mock; metadata only — its fonts load through `next/font` inside the feature
- `app/(dc-calculator)/`: legacy calculator layout and page
- `app/(tracer)/`: Tracer lobby and game pages; the layout mounts `TracerRoot` (design tokens). The lobby and online game pages add `TracerAuth` (the contest `AuthProvider`); local games deliberately do not

## Provider and shell structure

Root layout:

1. `app/layout.tsx`
2. route group layout, when a route group defines one
3. route children

Active global providers:

- None at the root layout

Contest routes load contest feature SCSS and providers through `app/(contest)/layout.tsx` and `ContestShell`.
The Pilates Mentors route loads Fraunces and Inter through `app/(pilates-mentors)/layout.tsx` and renders a fully static server component with zero client JS; its design tokens live as CSS custom properties in the feature's SCSS module. Photography ships from `public/pilates-mentors/`. Feature context and constraints live in `src/features/pilates-mentors/README.md`.
The two Moriah previews share one audited copy file, `src/features/moriah/content.ts`; the Portico's own components, scroll driver and copy live under `src/features/moriah/portico/`. The copy rule — nothing on either preview is invented prose about the church — is in `src/features/moriah/README.md`, and the Portico's design notes in `src/features/moriah/portico/README.md`.
The Sound To Note mock is built from Alex Ferré's Claude Design system; its tokens are scoped to the site wrapper and its light/dark theme is a `data-theme` attribute owned by a boot script and the toggle, never React state. Placeholder rules and the design-system source are in `src/features/sound-to-note/README.md`.

## Nutrition data path

The browser and local agent use the same owner-only API. Firebase Admin reads and writes `nutrition/owner`, its `days` subcollection and idempotency receipts. A transaction applies only the affected dates' differences to the stored lifetime and signed energy balances. The owner document stores dated calorie plans so goal changes need no rewrite of past logs. The portal card requests today alone. The diary pages through dates in order to calculate progress and recovery before filtering reports. Days can store a `cheatDay` flag independently of food and burn. The diary derives the actual and carryover-adjusted grades without adding carryover to the ledger a second time. The [feature guide](src/features/nutrition/README.md) covers authentication, goals, energy credit and agent examples.

## Contest data path

Current live path:

1. client hooks/components call `src/features/contest/lib/api/*`
2. the client API layer uses the browser Firebase-backed provider
3. provider modules talk to Firestore directly with the signed-in browser session

Separate HTTP path:

1. `app/api/contest/*` route handlers expose contest endpoints
2. those handlers share request/response/admin helpers
3. `app/api/contest/openapi.json` documents that contract

Direct Firebase usage in the client should stay limited to:

- the `lib/api/*` client layer
- authentication
- live Firestore subscriptions

Do not describe the route handlers as the canonical runtime CRUD path until a true server-side provider exists behind them.

## Current vs target approach

Current approach:

- The browser app is API-first: all data access flows through REST routes under `/api/contest/`.
- React code calls `contestApi` and `adminApi`, which use `fetchWithAuth` to call the REST API with Firebase Bearer tokens.
- API routes use the `BackendProvider` interface server-side; the client never touches Firestore directly for data operations.
- The only client-side Firestore usage is `onSnapshot` for real-time contest subscriptions (read-only).
- Firebase Auth (client SDK) handles login/register/tokens; the Admin SDK verifies tokens server-side.

Why the client/server confusion keeps happening:

- OpenAPI is just a contract for HTTP endpoints; it is not a requirement that the browser app must go through those endpoints.
- The browser already has a real auth context for Firestore.
- A Next route handler needs a different auth story: verify the Firebase ID token, use a server-side provider, and enforce permissions on the server.
- Mixing these two approaches halfway creates regressions: the browser thinks it is authenticated, but the server route may still hit Firestore without an equivalent server-side identity/permission model.

Recommended target:

- Keep the main contest app intentionally simple.
- Treat the browser Firebase-backed client as the default CRUD path for contest, entry, and vote flows.
- Treat `app/api/contest/*` as an integration/documentation surface unless and until we do a full migration to a real server-side backend.
- If we ever move the browser app to HTTP, do it end-to-end:
  1. browser sends Firebase ID token
  2. route handler verifies token
  3. route handler uses a server-side provider
  4. server enforces auth/admin rules explicitly
- Do not split one feature across both runtime paths.

Short version:

- Simple now: browser client + Firestore rules
- Optional later: full server API migration
- Avoid: hybrid half-migration

## Plant tracker data path

Current live path:

1. client components call `src/features/plants/lib/api/plantsApi.ts`
2. that API client uses REST routes under `app/api/plants/*`
3. route handlers use `src/features/plants/lib/server/plantsStore.ts`
4. the store writes through the Firebase Admin SDK to the top-level `plants` collection

The plant tracker is private even though the surrounding experiments portal is public:

- the page and homepage widget reuse the contest app's Firebase Auth provider
- the browser API client attaches the current Firebase ID token to every request
- every `app/api/plants/*` handler verifies that token (or the Firebase session cookie)
  and permits only the email allowlist in `src/features/plants/lib/access.ts`
- Firestore rules deny all direct browser access to `plants`; the guarded route handlers
  are the only supported read/write path

Each plant document stores an `events[]` history. Watering, separate fertilizer,
replanting, freeform notes, and 0-10 vibe checks are all timestamped events.
Watering events may also carry optional `weightBefore` and `weightAfter` text
values; existing watering events can be updated through the event PATCH route.
Legacy `watered_nutrition` records remain valid and count as both watering and
nutrition; new fertilizer-only actions should use `fertilized`.

## Grass Manager data path

The Grass Manager is local-first for personal yard state:

1. `src/features/grass-manager/components/useGrassState.ts` persists the lawn profile, per-area sun/condition observations, and scoped care events in browser `localStorage`. Selection is transient; the yard opens collapsed.
2. `app/api/grass-manager/locations` proxies Open-Meteo geocoding.
3. `app/api/grass-manager/weather` proxies Open-Meteo daily and hourly forecasts with seven days of recent model history. Missing data is not treated as zero rain.
4. `src/features/grass-manager/lib/watering/` evaluates five daily decisions with next-24-hour rain, recent rain, care history, shade, temperature, and treatment/seedling safeguards. The top-level decision combines all four yard areas; top actions always log to `whole-yard`.
5. `src/features/grass-manager/lib/lawnCare/` contains weed-specific removal/treatment guidance and seasonal planning. Sources, assumptions, and thresholds are documented in the [feature README](src/features/grass-manager/README.md).

Tip cards start from hand-authored guidance in `src/features/grass-manager/lib/tips.ts`. The compact UI hides unmodified starter cards and exposes the latest API-authored note as a disclosure, without a card grid or tags.
`GET /api/grass-manager/tips` returns the merged cards; approved Firebase identities may
use `POST /api/grass-manager/tips` and `PATCH /api/grass-manager/tips/:id` to add or revise
cards for the current situation. The route reuses the private plant-tracker allowlist, or
accepts `x-grass-manager-key` when the server has `GRASS_MANAGER_TIPS_API_KEY` configured
for an agent or scheduled content job.

## Tracer data path

Tracer is server-authoritative multiplayer; the rules spec and module map live
in `src/features/tracer/README.md`.

1. Every write is `POST /api/tracer/games/...` (`app/api/tracer/`). Routes
   verify the caller with the contest `requireAuth` (guests are anonymous
   Firebase users), then run a pure command inside a Firestore transaction
   (`src/features/tracer/lib/server/`). The pure rules engine
   (`src/features/tracer/engine/`) re-validates every turn.
2. Every read is a live `onSnapshot` of `tracerGames/{id}` (and its `turns`
   subcollection) from the browser. `firestore.rules` allows `get` by id to
   anyone — the 20-character id is the invitation — denies `list`, and denies
   all client writes.
3. The game page server-renders from the Admin SDK (`loadGameForPage`) so
   shared links unfurl with titles like "Drew challenged you to Tracer", then
   hands over to the live listener.

Rules deploy separately from the app: `npm run deploy:rules` must ship the
`tracerGames` rules before a Tracer build reaches production.

Local games (`/tracer/local/[localId]`) never touch this path: the engine runs
in the browser and the game lives in `localStorage` (`src/features/tracer/lib/local/`).

## Contest, Round, Matchup hierarchy

Hosts select `scoringMode` during contest setup. Existing contests without this field use the
bracketed format. In simultaneous mode each contestant has a stable, single-entry scorecard in
`matchups/table-{contestantId}`. Registration creates the card in the roster transaction.
The host changes the contest's `judgingPhase` between setup, open and closed. One transaction
changes the contest and every card's phase. Individual ballots still check their card inside
the vote transaction. The TV shows participation until close. The generic display ranks scored
entries by average with shared places for ties. Gingerbread and Mixology use the awards reveal described
below. The host, guest and TV use live Firestore subscriptions.
When the stream is quiet or a device wakes up, a single contest-and-scorecards HTTP read
catches it up. The client keeps any newer subscription update that arrives during that read.

New simultaneous gingerbread tables set `outsideJudgesOnly` when judging first opens.
Reopening an older table preserves its original scoring. The baker belongs to their build
via `Contestant.userId`. Other judges can join via `POST /api/contest/contests/{id}/team`,
which stores the contestant ID on `Voter.teamId`. Only an admin can move or release a judge.
A team change and withdrawal of a conflicting vote update the roster, vote document and
entry totals in one transaction. Both score submission paths read the roster again in their
transaction so a concurrent join cannot leave a vote for the judge's own team.
Progress counts eligible voter/build pairs. Award averages use only submitted ballots.

Gingerbread entries carry an optional `buildStatus` of `in-progress` or `done`. An
absent status means in progress. A baker or admin can change it through the existing
entry endpoint. Status-only edits merge into the current entry in a transaction and
preserve its name, description and score aggregates. The next bracket round carries
the status forward. This field is advisory and never gates voting.

Themed judging tables sort open entries by ballot count, keeping signup order for ties.
For Mixology the progress target is the number of distinct judges times the number of drinks.
Gingerbread subtracts ineligible teammates. The largest observed ballot count on an entry
is a lower bound on judge count while the roster stream catches up.

The bracketed tournament model has three tiers.

- **Contest** holds the contestant roster, rounds, and scoring configuration.
- **Round** — a collection of matchups whose winners advance. Rounds carry `id`, `name`, `number`, and an optional `adminOverride`. Round status is *computed* from its matchups (see below), not stored.
- **Matchup** lives at `contests/{id}/matchups/{matchupId}` and owns its inline `entries`, slot, round, phase, and bracket advancement pointers.

The app computes bracket round status from its matchups.

- no matchups → `pending`
- `adminOverride === 'closed'` → `closed`
- `adminOverride === 'active'` → `active`
- all matchups `scored` → `closed`
- all matchups `set` → `upcoming`
- else → `active`

Round advancement is auto + admin override: once all matchups in a round reach `scored`, the next round's matchups are seeded from winners. Admin can force-close or reopen via `adminOverride`.

## Voting and aggregation model

Current implementation:

- Entries live in `entries[]` on their matchup or simultaneous scorecard document.
- Individual votes live in `contests/{contestId}/votes/{userId}_{matchupId}_{entryId}`.
- Each vote stores the full per-attribute `breakdown` and the `matchupId` it was cast against.
- Each entry caches aggregates on its parent document.
  - `sumScore`
  - `voteCount`
  - `categoryTotals` stores the sum for each attribute ID. It is optional on older entries.

Write algorithm:

1. Read the matchup document and check that scoring is open and the entry belongs to it.
2. Read the existing vote doc for `{userId}_{matchupId}_{entryId}`.
3. Compute the old total and new total from the breakdown.
4. Calculate `delta = newTotal - oldTotal`.
5. Upsert the vote doc in the votes subcollection.
6. Apply the overall delta and each category delta in the same Firestore transaction, even
   if the new overall score equals the old one. Deletion reverses the old breakdown.
7. Increment `voteCount` only when this is a brand-new vote.

Why this is the right shape for this app:

- Scoreboards and brackets read the aggregates from each matchup's entries.
- The UI does not need an N-query recount across all votes just to show standings.
- Re-votes are naturally handled by the deterministic vote document ID and delta update.
- Per-user ballot state can still be read by querying votes for that user when needed.
- One vote per `(voter, matchup, entry)` pair — the same voter can score both sides of a matchup.

What should stay true:

- Reading aggregate standings should not require scanning all votes.
- Re-voting should be an update to one stable vote document, not a second vote row.
- The aggregation logic should live in exactly one write path.
- Scoring writes must only land while the target matchup is in `shake`.

## Contest feature layout

- `src/features/contest/components/`: UI grouped by area
- `src/features/contest/contexts/`: React state providers
- `src/features/contest/lib/backend/`: provider contracts and provider factory
- `src/features/contest/lib/domain/`: pure contest logic and validation
- `src/features/contest/lib/presentation/`: UI-facing derived models and mapping helpers
- `src/features/contest/lib/firebase/`: Firebase provider implementations and Firestore access
- `src/features/contest/lib/hooks/`: contest-specific hooks
- `src/features/contest/styles/`: contest style system and feature styles

## Live display surface registry

Display mode uses `src/features/contest/lib/presentation/displaySurface.ts` to map a contest
configuration to a presentation surface. The Gingerbread Birthday and Mixology templates set `config.theme` to
`gingerbread` or `mixology`. The invitation, ballot, display and awards use that field
even after label edits. Unthemed contests still use the existing label-based bracket
display selection and keep their original results. The configs provider fills missing
labels and updates stock tips when reading the original `mixology` seed. Contest
documents and custom scoring ranges are unchanged.

The Mixology display generates a QR code in the browser from the current origin and
contest ID. It opens the same contest as **Copy party link**. No guest data or
third-party QR service is involved.

The Gingerbread display's **Show QR** opens a native dialog. Its static SVG in
`public/contest/gingerbread/jury.svg` encodes the production join URL with no contest or
user ID. The dynamic contests page resolves it on the server before sign-in. One current
party gets a temporary redirect. Otherwise the guest can choose a party or check back
after setup. Closed tables and decided bracket finals go under past results.

The themed guest and display pages share the award model in
`lib/presentation/partyAwards.ts`. They wait for the closed scorecards or the
bracket final, then reveal one winner per category and up to three overall places.
For an older entry with votes but no category sums, only the reveal reads its saved
ballots and verifies the count before showing awards. The stock setup rubric upgrades
before a party starts. Parties already scored under the previous rubric keep their
attribute IDs. See [Hosting a Gingerbread Birthday](src/features/contest/README.md)
for the scoring and tie rules.

The optional `promptedAdvance` setting makes the contest document the source of truth
for the reveal on every device. Admin PATCH requests advance `awardStep` one step at
a time. Zero holds the opening screen. Each prize takes two steps, the announcement
and the winner, then there is a final recap. An identical step is idempotent. Restart,
reopening judging and changing the reveal mode reset the step. In automatic mode
the display still runs its local timer and replay controls.

## Style layering

- `app/globals.scss`: app-wide global entry point
- `src/styles/`: shared cross-feature style building blocks
- `src/features/contest/styles/`: contest-specific tokens, mixins, and feature styles
- `src/features/dc-calculator/assets/`: legacy calculator style forwards

## Key constraints

- Keep public route shapes stable while internals move.
- Keep `@/contest/*` as the stable import surface.
- Prefer moving guidance closer to code instead of growing top-level note files.
