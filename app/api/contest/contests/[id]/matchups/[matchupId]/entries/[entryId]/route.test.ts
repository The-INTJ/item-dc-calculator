import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Matchup } from '@/contest/contexts/contest/contestTypes';
import { editMatchupEntry } from '@/contest/lib/firebase/matchup-doc';
import type { SetMatchupEntryNameBody } from '@/contest/lib/schemas';
import { PUT } from './route';

const getContest = vi.fn();
const requireAuth = vi.fn();
vi.mock('@/contest/lib/backend/serverProvider', () => ({
  getContestByParam: (id: string) => getContest(id),
}));
vi.mock('../../../../../../_lib/requireAuth', () => ({
  requireAuth: (req: Request) => requireAuth(req),
}));

const contest = { id: 'party', config: { theme: 'gingerbread' }, contestants: [{ id: 'baker', userId: 'owner' }] };
const build = {
  id: 'build', contestantId: 'baker', matchupId: 'table-baker', name: 'Rocket', description: 'Icing boosters',
  sumScore: 7, voteCount: 1, categoryTotals: { story: 7 },
};
const table: Matchup = {
  id: build.matchupId, contestId: 'party', roundId: 'table', slotIndex: 0, phase: 'shake', entries: [build],
};
let current: Matchup;
const matchups = {
  getById: () => ({ success: true, data: current }),
  setEntryName: vi.fn((_contestId: string, _matchupId: string, entryId: string, payload: SetMatchupEntryNameBody) => {
    current = editMatchupEntry(current, entryId, payload);
    return { success: true, data: current };
  }),
};

function put(body: unknown) {
  const params = Promise.resolve({ id: 'party', matchupId: table.id, entryId: build.id });
  return PUT(new Request('http://localhost/entries/build', { method: 'PUT', body: JSON.stringify(body) }), { params });
}

describe('editing gingerbread build progress', () => {
  beforeEach(() => {
    current = table;
    matchups.setEntryName.mockClear();
    getContest.mockResolvedValue({ contest, provider: { matchups } });
    requireAuth.mockResolvedValue({ user: { uid: 'owner', role: 'voter' }, response: null });
  });

  it('allows independent edits while preserving the name, progress, and existing scores', async () => {
    expect((await put({ buildStatus: 'done' })).status).toBe(200);
    expect(current.entries[0]).toEqual({ ...build, buildStatus: 'done' });
    expect((await put({ name: 'Starship' })).status).toBe(200);
    expect(current.entries[0]).toEqual({ ...build, name: 'Starship', buildStatus: 'done' });
    expect((await put({ buildStatus: 'in-progress' })).status).toBe(200);
    expect(current.entries[0]).toEqual({ ...build, name: 'Starship', buildStatus: 'in-progress' });
    expect(table.entries[0]).not.toHaveProperty('buildStatus');
  });

  it('allows an admin to mark an unnamed build done in setup but rejects another voter', async () => {
    current = { ...table, phase: 'set', entries: [{ ...build, name: '' }] };
    requireAuth.mockResolvedValue({ user: { uid: 'guest', role: 'voter' }, response: null });
    expect((await put({ buildStatus: 'done' })).status).toBe(403);
    expect(matchups.setEntryName).not.toHaveBeenCalled();
    requireAuth.mockResolvedValue({ user: { uid: 'host', role: 'admin' }, response: null });
    expect((await put({ buildStatus: 'done' })).status).toBe(200);
    expect(current.entries[0]).toMatchObject({ name: '', buildStatus: 'done' });
  });

  it('rejects invalid edits and keeps build progress specific to gingerbread', async () => {
    for (const body of [{}, { buildStatus: 'ready' }, { buildStatus: 'done', name: '' }, { buildStatus: 'done', voteCount: 9 }]) {
      expect((await put(body)).status).toBe(400);
    }
    getContest.mockResolvedValue({ contest: { ...contest, config: {} }, provider: { matchups } });
    expect((await put({ buildStatus: 'done' })).status).toBe(400);
    expect(matchups.setEntryName).not.toHaveBeenCalled();
    expect((await put({ name: 'Sunset' })).status).toBe(200);
  });

  it('checks closure at the route and again on the transaction snapshot', async () => {
    getContest.mockResolvedValue({ contest: { ...contest, judgingPhase: 'closed' }, provider: { matchups } });
    expect((await put({ buildStatus: 'done' })).status).toBe(409);
    expect(matchups.setEntryName).not.toHaveBeenCalled();
    const closed = { ...table, phase: 'scored' } as const;
    expect(() => editMatchupEntry(closed, build.id, { buildStatus: 'done' })).toThrow('Judging is closed');
    expect(() => editMatchupEntry(closed, build.id, { name: 'Late' })).toThrow('Judging is closed');
    expect(() => editMatchupEntry({ ...closed, roundId: 'semi' }, build.id, { buildStatus: 'done' }))
      .toThrow('Judging is closed');
  });
});
