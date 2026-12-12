import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PATCH } from './route';
import { PATCH as amendMatchup } from './matchups/[matchupId]/route';

const getContest = vi.fn();
const requireAdmin = vi.fn();
const update = vi.fn();
const listByRound = vi.fn();
const updateMatchup = vi.fn();

vi.mock('@/contest/lib/backend/serverProvider', () => ({ getContestByParam: () => getContest() }));
vi.mock('../../_lib/requireAdmin', () => ({ requireAdmin: () => requireAdmin() }));

const params = { params: Promise.resolve({ id: 'party', matchupId: 'last' }) };
const request = (body: unknown) => new Request('http://localhost/api/contest/contests/party', {
  method: 'PATCH', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
});

beforeEach(() => {
  vi.resetAllMocks();
  requireAdmin.mockResolvedValue(null);
  getContest.mockResolvedValue({
    contest: { id: 'party', rounds: [{ id: 'final' }], promptedAdvance: true, awardStep: 2 },
    provider: { contests: { update }, matchups: { listByRound, update: updateMatchup } },
  });
  update.mockResolvedValue({ success: true, data: { id: 'party' } });
  updateMatchup.mockResolvedValue({ success: true, data: { id: 'last' } });
});

describe('admin award requests', () => {
  it('rejects guests before reading or writing the contest', async () => {
    requireAdmin.mockResolvedValue(Response.json({}, { status: 403 }));
    expect((await PATCH(request({ awardStep: 3 }), params)).status).toBe(403);
    expect((await PATCH(request({ promptedAdvance: false }), params)).status).toBe(403);
    expect(getContest).not.toHaveBeenCalled();
  });

  it('rejects bad step values and requires a resolved bracket final', async () => {
    expect((await PATCH(request({ awardStep: -1 }), params)).status).toBe(400);
    listByRound.mockResolvedValueOnce({ success: true, data: [{ phase: 'shake' }] });
    expect((await PATCH(request({ awardStep: 3 }), params)).status).toBe(409);
    expect(update).not.toHaveBeenCalled();
    listByRound.mockResolvedValueOnce({ success: true, data: [{ phase: 'scored', winnerEntryId: 'build' }] });
    expect((await PATCH(request({ awardStep: 3 }), params)).status).toBe(200);
    expect(update).toHaveBeenCalledWith('party', { awardStep: 3 });
  });

  it('starts from the beginning after a bracket correction', async () => {
    const response = await amendMatchup(request({ phase: 'shake', winnerEntryId: null }), params);
    expect(response.status).toBe(200);
    expect(update).toHaveBeenCalledWith('party', { awardStep: 0 });
    expect(updateMatchup).toHaveBeenCalledWith('party', 'last', { phase: 'shake', winnerEntryId: null });
  });
});
