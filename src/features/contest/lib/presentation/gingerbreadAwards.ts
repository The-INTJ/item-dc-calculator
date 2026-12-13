import type { Contest, Entry, Matchup, ScoreBreakdown } from '../../contexts/contest/contestTypes';
import { unnamedTableEntry } from '../domain/entryLabels';
import { buildDisplayModel } from './displayModel';
import { buildJudgingTable } from './judgingTable';
import { buildCredit } from '../domain/buildTeams';

export interface AwardBuild {
  id: string;
  name: string;
  baker: string;
  votes: number;
  overall: number;
  categories: ScoreBreakdown;
  lastRound: number;
}

export interface GingerbreadFinal {
  finalistIds: string[];
  entries: Entry[];
  roundByMatchup?: Map<string, number>;
}

/** Wait for both live streams before making any awards public. */
export function gingerbreadFinal(contest: Contest, matchups: Matchup[]): GingerbreadFinal | null {
  if (contest.config?.theme !== 'gingerbread') return null;
  if (contest.scoringMode === 'simultaneous') {
    if (contest.judgingPhase !== 'closed') return null;
    const table = buildJudgingTable(contest, matchups);
    if (!table.final) return null;
    return { finalistIds: [], entries: table.rows.map((row) => row.card!.entries[0]) };
  }

  const rounds = contest.rounds ?? [];
  if (!rounds.length || !matchups.some((m) => m.roundId === rounds.at(-1)?.id && m.phase === 'scored')) return null;
  const { champion } = buildDisplayModel(contest, matchups);
  if (!champion) return null;
  const entries = rounds.flatMap((round) => matchups
    .filter((matchup) => matchup.roundId === round.id && matchup.phase === 'scored')
    .flatMap((matchup) => matchup.entries));
  const finalistIds = [champion.contestant, champion.runnerUp].flatMap((finalist) => {
    const entry = entries.find((item) => item.id === finalist?.id);
    return entry ? [entry.contestantId] : [];
  });
  const roundByMatchup = new Map(matchups.map((card) => [card.id, rounds.findIndex((r) => r.id === card.roundId)]));
  return { finalistIds, entries, roundByMatchup };
}

// The contest and award seed a repeatable draw for an otherwise exact tie.
function draw(seed: string, id: string) {
  let hash = 2166136261;
  for (const character of seed + ':' + id) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return hash >>> 0;
}

function compareBuilds(contestId: string, category?: string) {
  const seed = contestId + ':' + (category ?? 'overall');
  return (a: AwardBuild, b: AwardBuild) => {
    const difference = category ? b.categories[category] - a.categories[category] : 0;
    return difference || b.overall - a.overall || b.votes - a.votes ||
      draw(seed, a.id) - draw(seed, b.id) || (a.id < b.id ? -1 : Number(a.id > b.id));
  };
}

function collectBuilds(contest: Contest, final: GingerbreadFinal, historical: Map<string, ScoreBreakdown>) {
  const builds = new Map<string, AwardBuild>();
  const bakers = new Map(contest.contestants.map((baker) => [baker.id, buildCredit(contest, baker)]));
  for (const entry of final.entries) {
    const baker = bakers.get(entry.contestantId);
    if (!baker) continue;
    const build = builds.get(entry.contestantId) ?? {
      id: entry.contestantId, name: unnamedTableEntry(baker, contest.config), baker,
      votes: 0, overall: 0, categories: {} as ScoreBreakdown, lastRound: 0,
    };
    build.lastRound = final.roundByMatchup?.get(entry.matchupId) ?? 0;
    if (entry.name.trim()) build.name = entry.name.trim();
    build.votes += entry.voteCount ?? 0;
    build.overall += entry.sumScore ?? 0;
    for (const [id, points] of Object.entries(entry.categoryTotals ?? historical.get(entry.id) ?? {})) {
      build.categories[id] = (build.categories[id] ?? 0) + points;
    }
    builds.set(build.id, build);
  }
  for (const build of builds.values()) {
    if (!build.votes) continue;
    build.overall /= build.votes;
    for (const id of Object.keys(build.categories)) build.categories[id] /= build.votes;
  }
  return Array.from(builds.values());
}

export function buildGingerbreadAwards(contest: Contest, final: GingerbreadFinal, historical = new Map<string, ScoreBreakdown>()) {
  const builds = collectBuilds(contest, final, historical);
  const scored = builds.filter((build) => build.votes > 0);
  const categories = (contest.config?.attributes ?? []).flatMap((category) => {
    const candidates = scored.filter((build) => Number.isFinite(build.categories[category.id]));
    const winner = candidates.sort(compareBuilds(contest.id, category.id))[0];
    return winner ? [{ category, winner }] : [];
  });
  const overall = compareBuilds(contest.id);
  const podium = final.finalistIds.flatMap((id) => builds.filter((build) => build.id === id));
  const others = scored.filter((build) => !final.finalistIds.includes(build.id));
  others.sort((a, b) => b.lastRound - a.lastRound || overall(a, b));
  return { categories, podium: [...podium, ...others].slice(0, 3) };
}

export type GingerbreadAwards = ReturnType<typeof buildGingerbreadAwards>;

export const podiumLabels = ['Overall champion', 'Second place', 'Third place'];

/** Host and audience share a pause between each announcement and its winner. */
export function awardPrompts({ categories, podium }: GingerbreadAwards) {
  const categoriesFirst = categories.map(({ category }) => category.label);
  const countdown = podiumLabels.slice(0, podium.length).reverse();
  const prompts = [...categoriesFirst, ...countdown].flatMap((title, index) =>
    [title, index === categories.length + podium.length - 1 && podium.length ? 'Crown the champion' : `${title} winner`]);
  if (prompts.length) prompts.push('Awards recap');
  return prompts;
}
