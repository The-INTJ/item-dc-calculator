# Contest Feature

This is the active product area.

## Hosting a Gingerbread Birthday

In **Admin → Create New Contest**, give the party a name, choose its **Scoring mode**, and pick
**Gingerbread Birthday** under **Contest Template**. Open the birthday party and copy its link. Guests enter a name on
their own phone. Everyone can judge. Guests who want to enter a build also tap **Be a Baker**.

The four categories are **Cookie Construction**, **Icing Artistry**, **Candy Creativity** and
**Story & Theme**. Each has a 0–10 slider and a judging tip. The scorecard averages the four
values. A baker's own submission gets the maximum in each category.

### Simultaneous judging

Choose **Simultaneous** to put every build on one table. Bakers can name their builds as soon
as they register. A host can also add a contestant and enter the build name in **Participants**.
Choose **Open judging** when the table is ready. Guests pick builds in any order and submit a
separate scorecard for each. They can edit a saved card until judging closes. New guests can
join while judging is open. A voter can become a baker and keep their earlier scores.

Open **Display mode** on the TV to see builds and scorecard counts arrive live. Choose **Close
judging and reveal results** to end entries and show the awards. **Reopen judging** accepts
corrections and keeps all existing scorecards.

### Bracketed judging

Add three rounds for eight builds or four for nine or ten. Once the bakers have joined,
seed the first round. Bakers name their builds on their phones. Select **Judging** on a
matchup to open both scorecards. Guests can change a ballot until judging closes.

Select **Awarded** to advance the leading build, or choose a winner to settle a tie. Seed
each following round as it starts. Builds keep their names and descriptions and begin each
round with a fresh score. Open **Display mode** on the party TV to watch the bracket.

### Awards and sound

Phones and the TV reveal one winner per category, then count down from third place to the
overall champion. The TV can pause, resume or replay the reveal. Each category uses its
average across all submitted scorecards, including all bracket rounds. A build can win
multiple awards. Category ties go to the higher overall average, then the greater number
of scorecards, then a repeatable draw so every screen agrees.

Simultaneous judging uses overall average, then scorecard count and the same draw rule.
Builds without scores are excluded. In bracketed judging the final decides first and second.
Third goes to the remaining scored build that reached the latest round, using overall
average to break a tie.

Adjusting sliders and saving ballots plays soft notes. The TV chimes for arrivals, judging,
votes and awards. Use **Mute sounds** on a ballot or the TV to save that preference in the
browser. Tap **Enable sounds** if the browser needs a gesture to start audio.

## Folder map

- `components/`: UI grouped by area
- `contexts/`: React state providers
- `lib/backend/`: provider interfaces and provider factory
- `lib/domain/`: pure contest logic and validation
- `lib/presentation/`: UI-facing derived models
- `lib/firebase/`: Firebase-backed provider implementations
- `lib/hooks/`: contest hooks
- `styles/`: contest tokens, mixins, and feature styles

## Conventions

- Import contest code through `@/contest/*`.
- Keep browser CRUD flows inside `lib/api/*`.
- Keep route-handler logic shared and documented, but do not treat it as the live client path unless that migration is completed.
- Keep pure derivation helpers in `lib/domain/` or `lib/presentation/`.
- Keep display/bracket models render-focused and testable.
- See the "Current vs target approach" section in the root `ARCHITECTURE.md` for the agreed runtime path and vote-aggregation model.
