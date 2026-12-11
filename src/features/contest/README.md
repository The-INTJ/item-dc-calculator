# Contest Feature

This is the active product area.

## Hosting a Gingerbread Birthday

In **Admin → Create New Contest**, give the party a name, choose its **Scoring mode**, and pick
**Gingerbread Birthday** under **Contest Template**. Open the birthday party and copy its link. Guests enter a name on
their own phone. Everyone can judge. Guests with a house also tap **Be a Baker**.

### Simultaneous judging

Choose **Simultaneous** to put every house on one table. Bakers can name their houses as soon
as they register. A host can also add a contestant and enter the house name in **Participants**.
Choose **Open judging** when the table is ready. Guests pick houses in any order and submit a
separate scorecard for each. They can edit a saved card until judging closes. Submitting their own
house records the category maximums. A late baker can join while judging is open.

Open **Display mode** on the TV to see houses and scorecard counts arrive live. Choose **Close
judging and reveal results** to rank the houses by average. Ties share a place and houses with
no scores are unranked. **Reopen judging** accepts corrections and keeps all existing scorecards.

### Bracketed judging

Add three rounds for eight houses or four for nine or ten. Once the bakers have joined,
seed the first round. Bakers name their houses on their phones. Select **Judging** on a
matchup to open both scorecards. Each of the four categories is worth 0–10 points. The
scoreboard shows the average out of 10. A baker's own house receives the existing automatic
maximum. Guests can change a ballot until judging closes.

Select **Awarded** to advance the leading house, or choose a winner to settle a tie. Seed
each following round as it starts. Houses keep their names and descriptions and begin each
round with a fresh score. Open **Display mode** on the party TV to watch the bracket and winner.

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
