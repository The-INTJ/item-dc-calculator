import { beforeEach, describe, expect, it, vi } from 'vitest';
import { gingerbreadBirthday } from '@/contest/lib/domain/gingerbreadBirthday';
import { POST as join } from './route';
import { POST as score } from '../scores/route';
import { POST as ballot } from '../matchups/[matchupId]/ballot/route';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), lookup: vi.fn(), setTeam: vi.fn(), submit: vi.fn(), submitBallot: vi.fn(),
}));
vi.mock('../../../_lib/requireAuth', () => ({ requireAuth: mocks.auth }));
vi.mock('@/contest/lib/backend/serverProvider', () => ({ getContestByParam: mocks.lookup }));

const params = Promise.resolve({ id: 'party', matchupId: 'table-a' });
const entry = { entryId: 'entry-a', breakdown: { construction: 10, icing: 10, candy: 10, story: 10 } };
function request(body: object) {
  return new Request('https://example.org/api/contest/contests/party/team', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { uid: 'guest', role: 'voter', displayName: 'Guest' }, response: null });
  mocks.setTeam.mockResolvedValue({ success: true });
  mocks.lookup.mockResolvedValue({
    contest: {
      id: 'party', scoringMode: 'simultaneous', judgingPhase: 'open', outsideJudgesOnly: true,
      config: gingerbreadBirthday, contestants: [{ id: 'a', userId: 'owner' }], voters: [{ id: 'guest', teamId: 'a' }],
    },
    provider: {
      contestants: { setTeam: mocks.setTeam },
      matchups: { getById: async () => ({ success: true, data: {
        phase: 'shake', entries: [{ id: entry.entryId, contestantId: 'a' }],
      } }) },
      scores: { submit: mocks.submit, submitBallot: mocks.submitBallot },
    },
  });
});

describe('team eligibility on the server', () => {
  it.each(['owner', 'guest'])('blocks both submission paths for %s, regardless of supplied role', async uid => {
    mocks.auth.mockResolvedValue({ user: { uid, role: 'voter' }, response: null });
    const single = await score(request({ ...entry, matchupId: 'table-a', userRole: 'admin' }), { params });
    const all = await ballot(request({ scores: [entry], userRole: 'admin' }), { params });
    expect([single.status, all.status]).toEqual([403, 403]);
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(mocks.submitBallot).not.toHaveBeenCalled();
  });

  it('allows a guest to declare only their own team using their authenticated identity', async () => {
    expect((await join(request({ teamId: 'a', judgeId: 'another' }), { params })).status).toBe(403);
    expect((await join(request({ teamId: 'a', userRole: 'admin' }), { params })).status).toBe(400);
    expect(mocks.setTeam).not.toHaveBeenCalled();
    expect((await join(request({ teamId: 'a' }), { params })).status).toBe(200);
    expect(mocks.setTeam).toHaveBeenCalledWith('party', 'guest', 'a', 'Guest', false);
  });

  it('allows a host to release a helper and reports a concurrent close', async () => {
    mocks.auth.mockResolvedValue({ user: { uid: 'admin', role: 'admin' }, response: null });
    mocks.setTeam.mockResolvedValue({ success: false, error: 'Judging is closed.' });
    const res = await join(request({ teamId: null, judgeId: 'guest' }), { params });
    expect(mocks.setTeam).toHaveBeenCalledWith('party', 'guest', null, 'Guest', true);
    expect(res.status).toBe(409);
  });
});
