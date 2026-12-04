# To Do

Drew’s browser and agents share one Firestore list. Open **To Do** on the experiments portal or visit `/to-do`. The browser accepts the same Drew identities used by the plant tracker. Carl and Codex use a persistent bearer credential scoped to the To Do routes.

## Agent check-ins

Run `node scripts/todo.mjs` to retrieve the current priorities and completed work. It reads the credential already provisioned on Drew’s machine at `~/.config/item-dc/todo-agent.token`. The same credential works from another runtime through `TODO_AGENT_TOKEN`. The CLI defaults to the hosted app. For local emulator work set `TODO_ORIGIN=http://localhost:3000`.

```powershell
node scripts/todo.mjs GET check-in
node scripts/todo.mjs POST items '{"title":"Clean the kitchen","plan":"2026-12-10","notes":"Counters and stove"}'
node scripts/todo.mjs GET items
node scripts/todo.mjs PATCH items/<id> '{"priority":"high"}'
node scripts/todo.mjs POST items/<id>/complete
```

The HTTP contract is served at `/api/todo/openapi.json`. Send `Authorization: Bearer <token>` to `/api/todo`. JSON writes use `Content-Type: application/json`. The CLI also accepts JSON on stdin when its third argument is `-`.

## Planning

- `plan` accepts `today`, `backlog` (default), or a calendar date in `YYYY-MM-DD` form. Resolve relative dates against the check-in’s Eastern date. A task appears in Today on its planned date. Earlier and future dates appear in Everything else. The original planned date stays available after rollover.
- Untagged tasks have no deadline. High priority expires exactly 24 hours after tagging. Medium expires as Sunday ends in New York. Replanning or editing notes preserves the deadline. Dates appear as local calendar dates and timestamp fields use Unix milliseconds.
- Check-ins rank actionable tagged items by earliest deadline and then include the remaining Today items. Future plans wait for their date unless a high deadline is within 24 hours or another deadline has passed. If there are fewer than three priorities, `suggestions` offers older untagged backlog tasks to fill those slots. Drew can choose which to move to Today.
- Both list endpoints include completions since Eastern midnight. Pass `?since=<ISO timestamp with timezone>` for a different check-in window, including overnight. The browser refreshes on return, after writes, and every 30 seconds while visible.
- Daily and weekly tasks keep one outstanding occurrence. Completing one saves its history and creates the next future occurrence on the original cadence, skipping missed intervals. Explicitly rescheduling resets the cadence. New occurrences copy the notes, links and attachment, and their deadlines start on their scheduled day. Reopening a completion removes its untouched successor. If the successor was edited, the API returns 409.
- Each task supports notes, up to 12 web links, and one uploaded file up to 512 KiB. Use a media link for larger files. Send raw bytes to `PUT /items/{id}/attachment?name=photo.jpg` with the file’s content type. GET downloads the file and DELETE removes it.
- Supply a UUID in `id` on creation when retrying matters. A duplicate ID returns 409 and can be read by ID. Completion is retry-safe. Send a quoted `version` as `If-Match` for edits, completion, reopening, deletion, or file changes. A stale write returns 412. Refresh and reapply the intended change.

Firestore stores task documents in `todoItems`, with bytes in a dedicated attachment document. The browser uses the same authenticated routes as agents. Calendar grouping happens on read, so rollover works even when the app is closed.
