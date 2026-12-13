# Contest Feature

This is the active product area.

## Hosting a Mixology tasting

In **Admin → Create New Contest**, select **Mixology** and choose **Simultaneous** for
one tasting table or **Bracketed** for head-to-head rounds. Open the contest and
choose **Copy party link**, or use **Display mode → Show QR** on the TV. Both take
guests to this contest. Guests enter a name to judge. Tap **Be a Mixologist** to
enter a drink and add its name and description.

In simultaneous mode, select **Open judging** when ready. Judges can score drinks
in any order, including late arrivals. Each tasting card averages **Aroma**, **Taste**,
**Presentation**, **X Factor** and **Overall** on a 0–10 scale. Submitting your own
card records full marks. An edit replaces the previous ballot. The TV shows counts,
with the most judged drinks first, and keeps points hidden until judging closes.
Mixologists count as judges. Other guests count after their first submission.

Close judging to reveal category winners and the top three. Select **Prompted advance**
to announce each award and then reveal its winner from the host controls. Otherwise
the show plays automatically. **Reopen judging** keeps existing ballots and resets
the reveal. The TV has sound and motion controls, and ballots have a mute button.

## Hosting a Gingerbread Birthday

In **Admin → Create New Contest**, give the party a name, choose its **Scoring mode**, and pick
**Gingerbread Birthday** under **Contest Template**. Open the birthday party and copy its link. Guests enter a name on
their own phone. Everyone can judge. Guests who want to enter a build also tap **Be a Baker**.

### Reusable party invitation

On the TV, open **Display mode** and choose **Show QR**. Press Escape or the close button
to return to the board. The invitation also closes when simultaneous judging opens.

The code always opens [the gingerbread invitation](https://item-dc-calculator.vercel.app/contests?join=gingerbread).
One available Gingerbread Birthday opens directly. If there are several, guests pick by
name. The picker shows the URL slug for duplicate names. Before a party exists, guests can
tap **Check again**. If you remake the party, close the old one and scan the same code
again. The original **Copy party link** button still links to just that party.

### Scoring

The four categories are **Cookie Construction**, **Icing Artistry**, **Candy Creativity** and
**Story & Theme**. Each has a 0–10 slider and a judging tip. A sugar ballot averages the four
values. Each build's score is the average of its submitted ballots. A skipped ballot adds
neither points nor a vote. Leaving keeps a guest's submitted scores and their build in play.
A build needs at least one ballot to qualify for an award.

Under **Your build**, bakers can switch between **In progress** and **Done**. The choice
saves immediately, separately from the name and description. New and older unmarked builds
start in progress. Guests can vote either way, even while the icing is still wet.

### Simultaneous judging

Choose **Simultaneous** to put every build on one table. Bakers can name their builds as soon
as they register. A host can also add a contestant and enter the build name in **Participants**.
Choose **Open judging** when the table is ready. Guests pick builds in any order and submit a
separate sugar ballot for each. They can edit a saved ballot until judging closes. New guests can
join while judging is open. A voter can become a baker and keep their earlier scores.

For new parties, only outside judges score a build. Register one baker per build.
Other bakers tap **Helped bake? Join a team**, choose the build and tap **Join team**.
The baker and teammates can score every other build. Joining removes a previous vote
for that team, including all four category scores. The other ballots stay saved.
To correct a team before judging closes, expand the judge under **Participants**, choose
**Manage team**, select another build or **Independent judge**, and tap **Save team**.
Corrections never restore withdrawn ballots. A newly eligible judge can vote again.

Open **Display mode** on the TV to see how many builds are done. When judging opens,
the striped bar counts ballots against the number of eligible judges for each build.
Independent judges join the tally with their first ballot. A judge who leaves stays in
the target. The host can close judging at any time, even with an incomplete bar.
The TV and phones list the most voted-on builds first.
Ties keep signup order. Scores stay hidden until the awards.

Closing judging ends entries and starts the awards. **Reopen judging** accepts corrections,
keeps existing ballots and resets the reveal.

### Bracketed judging

Brackets and simultaneous parties that already started under the old rules keep their
original scoring. In those games, submitting your own entry gives it the maximum in each category.

Add three rounds for eight builds or four for nine or ten. Once the bakers have joined,
seed the first round. Bakers name their builds on their phones. Select **Judging** on a
matchup to open both entries. Guests can change a ballot until judging closes.

Select **Awarded** to advance the leading build, or choose a winner to settle a tie. Seed
each following round as it starts. Builds keep their names, descriptions and status and begin each
round with a fresh score. Open **Display mode** on the party TV to watch the bracket.

### Awards and sound

Phones and the TV reveal one winner per category, then count down from third place to the
overall champion. By default the reveal plays automatically with pause, resume and replay on the TV.

To gather everyone first, select **Prompted advance** during creation or in the host controls.
Leave the TV on **Display mode** and keep the admin page open on the host's phone. Close judging
or award the bracket final. All screens wait for the host. Tap **Next** to introduce a category,
then **Next** to reveal its winner. The same two taps introduce and reveal each podium place.
One last **Next** brings up the recap. **Restart awards** returns everyone to the waiting screen.
Reloading a page keeps the current step.

Each category uses its average across all submitted ballots, including all bracket rounds. A build can win
multiple awards. Category ties go to the higher overall average, then the greater number
of ballots, then a repeatable draw so every screen agrees.

Simultaneous judging uses overall average, then ballot count and the same draw rule.
Builds without scores are excluded. In bracketed judging the final decides first and second.
Third goes to the remaining scored build that reached the latest round, using overall
average to break a tie.

Adjusting sliders and saving ballots plays soft notes. The TV chimes for arrivals, judging,
votes and awards. Use **Mute sounds** on a ballot or the TV to save that preference in the
browser. Tap **Enable sounds** if the browser needs a gesture to start audio.
**Pause effects** stops decorative motion on the TV while keeping the live counts and
reveal controls active. The display also respects the device's reduced motion setting.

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
