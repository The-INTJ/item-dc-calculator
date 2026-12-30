# Nutrition

The diary is designed for voice-first logging through an agent. The owner can see closed energy balance, daily progress and recent meals in Overview. Trends, Nutrients and History support exploration and corrections. Settings holds net targets, mode and expenditure estimates. Times are Eastern wall-clock values.

## Use from an agent

On Drew’s PC, run `node "$env:USERPROFILE/.config/item-dc/nutrition.mjs"` in PowerShell for the current check-in. It reads a separate private token and only calls the production Nutrition API. Do not print the credential. Use the returned date, time and version. For a range use `GET 'from=2026-01-01&to=2026-01-07'` after the script name. For a write pass `POST -` and pipe a JSON object on stdin. The CLI adds missing request and new meal UUIDs. Use explicit stable UUIDs for repeatable ingestion.

1. Record food actually consumed. Keep plans out. Prefer reported calories and protein, then matching labels and food databases. Estimate calories toward the high end of a plausible range and other nutrients conservatively. Preserve units, uncertainty and ingredient notes. A low estimate is not a guaranteed minimum. Leave unsupported values absent.
2. Use the consumption date and time, splitting late meals over midnight as needed. Note approximate times. For historical imports with incomplete intake, set the day to `partial`. Never infer a zero-food day from missing data.
3. Include recent Apple Health readings when available and authorized. Replace daily totals, never add another copy. Use deduplicated active energy including workouts. Supply workout energy separately for credit. Avoid replacing full-day resting energy with a partial reading. If no resting reading is available, omit it and the saved baseline applies.
4. Re-read the check-in or affected dates after writing. On 409 re-read and reconcile before retrying. If an outcome is uncertain, reuse the exact request with its original UUIDs or verify the diary first.

The API does not connect to an Apple account or run a background sync. The agent or owner supplies readings. No food data or credentials belong in source control.

## HTTP contract

See [the live OpenAPI document](https://item-dc-calculator.vercel.app/api/nutrition/openapi.json) for the mutation union and nutrient dictionary. Every private operation requires a bearer token. A verified allowlisted Firebase ID token or a dedicated agent token works. The site uses the same two owner identities as Plant Tracker. The server stores the SHA-256 digest in `NUTRITION_AGENT_SHA256`. Use a random 256-bit secret prefixed with `nut_` in `~/.config/item-dc/nutrition-agent.token`, hash the full token and keep the original out of the project. Copy `scripts/nutrition.mjs` beside it.

- `GET /api/nutrition/check-in` returns Eastern time, version, targets, a current breakdown, recent days, lifetime, week and closed balance.
- `GET /api/nutrition` returns the latest 30 days by default. Supply inclusive `from` and `to` dates. When `nextFrom` is present, repeat with that new start and the same end date. A changed version means the pages should be reloaded. `?revision=1` returns only the version and clock for cheap refresh checks.
- `POST /api/nutrition` applies up to 100 operations in one Firestore transaction. It returns the new version and a repeated flag. Replaying a successful request with the same ID and body is safe. Only one writer can commit against a version.
- `add` creates a meal. `edit` replaces the meal identified by its ID and previousDate. `delete` takes date and id. Each meal can specify a default source and per-nutrient provenance overrides.
- `day` changes status, cheatDay, weightLb or energy. Omitted fields are preserved. A supplied energy object replaces the previous one. Send null to clear an energy or weight override. Total burn overrides are mutually exclusive with resting and active values.
- `settings` replaces the profile starting today. Send `mode` (`cut`, `maintain` or `bulk`), `targets` (positive `cut` and `bulk` net kcal), and `maintenanceBand` (default 100 kcal). Legacy `bulk` and `goals.calories` are accepted. The explicit mode and targets take precedence. Existing days retain their historical burn estimates.
- `goal` sets only the calorie goal on an Eastern date through the day before the next saved plan. For example, `{"op":"goal","from":"2026-01-03","goal":{"mode":"maintain","targets":{"cut":1800,"bulk":2450},"maintenanceBand":100}}`. No past meal or balance rewrite is required. Dates without a log use the applicable plan on a later import.
- `balance` actions are applied after meal and day changes. Set and reset start a new period today. Adjust adds a signed amount without starting a new period. Undo restores the prior period with intervening corrections reflected. The latest 50 events are shown.

Example batch for synthetic data, with IDs omitted for the CLI.

```json
{
  "version": 0,
  "changes": [
    {
      "op": "add",
      "date": "2026-01-03",
      "meal": {
        "time": "12:10",
        "name": "Soup and toast",
        "source": "estimated",
        "values": { "calories": 460, "protein": 22, "fiber": 4 },
        "provenance": { "protein": "reported" }
      }
    },
    {
      "op": "day",
      "date": "2026-01-03",
      "status": "partial",
      "energy": { "source": "health", "active": 600, "workout": 200 }
    }
  ]
}
```

## Calorie plans and calendar

The mode button opens Settings. Switching modes or changing targets takes effect today by default. To correct an earlier period, select its start in History, open Settings, and choose that day under **Starts on**. An existing diary uses its saved mode and net goal for all dates before the first switch. The diary has no earlier mode history to infer.

The calendar grades full days against their own plans. Today shows an estimate in Overview. Open and partial logs stay out of the historical calculations. A day's energy balance is food minus full burn. Its net intake is food minus credited activity. For example, 1,800 net with no activity readings, a 1,600 target and 2,100 total estimated burn is 200 over target and still a 300 kcal deficit. The check-in reports these quantities separately as `current.netMinusTarget` and `current.balanceAtFullBurn`.

| Color | Cut or Bulk | Maintain |
| --- | --- | --- |
| Green | In the intended direction and at or beyond the net goal | — |
| Orange | Still in a deficit or surplus as intended, short of the goal | Outside the band on either side, within one typical day |
| Blue | Inside the maintenance band, including its edges | Same |
| Red | Opposite direction beyond the maintenance band | More than one typical day to either side |

Blue takes priority. The band defaults to ±100 kcal around full burn. Maintain sets its net target to full burn minus credit. The weekly goal is zero in Maintain. A week with different plans uses one seventh of each day's signed weekly target.

## Cheat days and carryover

Choose **Edit day** on Overview or select a date in History, then choose **Edit day**. Toggle **Cheat day** and save. An API client can send `{"op":"day","date":"2026-01-03","cheatDay":true}` or send `false` to clear the flag. The check-in includes the flag for today and recent dates. A 🎉 replaces the calendar grade even on a day with no meals. The usual log status still decides whether a balance counts.

A large miss starts carryover when the balance goes in the wrong direction by more than one typical day and beyond the maintenance band. A smaller miss alone starts none. A cheat-day surplus during Cut or Maintain starts carryover even below these thresholds. Bulk treats a surplus as progress. Once carryover is open, each subsequent closed balance adds to it or offsets it exactly once. A preview for today leaves the closed amount intact.

The top of a split square shows the actual day. The bottom shows the result after applying the outstanding amount to that day's net and balance. A regular day that missed on its own is solid red. A cheat day always keeps its celebration. The chart bars read left to right in the same order. Exact payoff is blue. A nonzero remainder within the maintenance band is orange, and a remaining overage beyond that band is red. Once a day offsets the full amount, the next day starts fresh.

With a 2,100 kcal burn, 1,600 target and no activity credit, a 1,000 surplus followed by a 300 deficit leaves 700 to offset. A subsequent 700 deficit shows green over blue. With 300 carried in, eating 1,300 gives 1,600 adjusted net and two green halves. Eating 1,600 instead gives 1,900 adjusted net, green over orange. The diary records only actual meals and expenditure.

The typical day is the median absolute energy balance of the last 14 earlier days that hit the relevant goal before carryover. A surplus needs Cut history and a deficit needs Bulk history, including during Maintain. Without a sample the app uses the distance between break-even net and that directional goal, with a floor of the band or 1 kcal. A dashed marker estimates the first date the amount will be offset at that pace. A solid arrow marks the actual date. A mode change ends an open estimate. Corrections replay the calculation in date order, independent of the visible month or chart range.

## Accounting

The signed balance is food minus expenditure. The default fallback is 2,100 kcal total including resting energy. Workouts count once in full expenditure. Credit toward the daily net goal equals workout energy plus 90% of remaining Watch activity. Manual active readings receive full credit. Estimated baseline activity alone never earns credit.

The ledger stores contributions inclusive of today's full-day projection. Use `running` for the closed number. It removes today's contribution at read time, so midnight closes the day without scheduling a job. Only changed dates and today are read during writes. A period anchor keeps corrections from before a reset out of the active period. Partial days still contribute to lifetime intake. Weekly totals start Monday and never reset the running number.

Daily Values in the nutrient explorer use [FDA label references](https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels). Use RAE for vitamin A, DFE for folate and NE for niacin. Nutrient averages omit unknown values.

## Validation

Run `npm run test -- src/features/nutrition` and the repository checks. For a browser smoke test, use verified owner credentials in isolated Auth and Firestore emulators. Exercise add, edit across midnight, delete, reset, undo, a stale write, and a duplicate POST. Check that the public portal has no personal data while signed out.
