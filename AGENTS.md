# Repo Guide

## Drew's To Do list

For personal task check-ins run `node scripts/todo.mjs` from this repository.
It authenticates automatically on Drew's machine. Read the current board before
planning or reporting progress. Use the Eastern date from the check-in when
resolving requests such as “Thursday.” The agent API, scheduling semantics, and
write examples are in `src/features/todo/README.md`.

## Priorities

- Treat the contest app as the active product area.
- Treat `src/features/dc-calculator/` and `app/(dc-calculator)/` as frozen unless a task explicitly targets them.
- Prefer fixing architecture and docs drift over adding more one-off guidance files.

## Canonical paths

- Contest feature code: `src/features/contest/`
- Shared shell/UI: `src/components/`
- API handlers: `app/api/contest/`
- Durable repo docs: root `ARCHITECTURE.md`, `DEV_STANDARDS.md`, `CONTRIBUTING.md`

## Import rules

- Prefer `@/contest/*` for contest feature imports.
- Prefer `@/components/*` for shared UI.
- Do not add new `@/src/*` imports.

## File length

- Soft review at 100 / deliberate review at 160 / fail at 200+ logical lines; functions warn at 60 and fail above 80.
- The pre-commit gate checks eligible staged JS/TS files. Touching a file with an existing violation requires fixing it.
- Fixtures, knowledge/content data, conventional type-only files, tests, generated files, and the frozen DC calculator are exempt.
- Do not bypass the gate with `--no-verify`; run `npm run lint:length -- <file>` to reproduce a failure.
- Split by concept, never into `utils`/`helpers` dumps. Full rules: `DEV_STANDARDS.md`.

## Data path rules

- Live contest CRUD currently goes through the browser Firebase-backed provider in `src/features/contest/lib/api/`.
- Direct Firebase usage outside that client layer should stay limited to auth and live subscriptions.
- `app/api/contest/openapi.json` documents the HTTP contract for route handlers, but the browser app is not fully migrated to that path yet.
- Do not move a browser flow onto route handlers unless the server-side auth and provider story moves with it.
- Voting reads should prefer cached entry aggregates (`sumScore`, `voteCount`) over recounting the votes collection.

## Dev server

- Check for a running server before starting one: `netstat -ano | grep LISTENING | grep :3000`.
- Port 3000 already serving this app? Reuse it. Nothing running? Start one on 3000.
- Never run a second `next dev` against the same checkout — they share `.next` and deadlock on Windows.

## Required checks

- `npm run lint`
- `npm run type-check`
- `npm run test`
- `npm run docs:validate`

## Documentation rules

- Update root docs when route structure, workflow, or architecture changes.
- Prefer folder README files over adding new top-level one-off notes.
- Keep historical notes out of the main repo flow unless they are still actively maintained.

