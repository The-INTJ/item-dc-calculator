import { createHash, randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLANT_TRACKER_ALLOWED_EMAILS } from '@/plants/lib/access';
import { authorized } from './authorize';
import { handle } from './http';

const verifyIdToken = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('@/contest/lib/firebase/admin', () => ({
  getFirebaseAdminAuth: () => ({ verifyIdToken }),
}));

function request(token = '') {
  return new Request('http://localhost/api/nutrition', {
    headers: token ? { authorization: 'Bearer ' + token } : {},
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  verifyIdToken.mockReset();
});

describe('private diary authorization', () => {
  it('does not run storage operations for anonymous requests', async () => {
    const operation = vi.fn();
    const response = await handle(request(), operation);
    expect(response.status).toBe(401);
    expect(operation).not.toHaveBeenCalled();
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('requires an exact dedicated token and fails closed when unconfigured', async () => {
    const token = 'nut_' + randomUUID();
    vi.stubEnv('NUTRITION_AGENT_SHA256', '');
    expect(await authorized(request(token))).toBe(false);
    vi.stubEnv('NUTRITION_AGENT_SHA256', createHash('sha256').update(token).digest('hex'));
    expect(await authorized(request(token + 'x'))).toBe(false);
    expect(await authorized(request(token))).toBe(true);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it('requires both a verified email and the owner identity, checking revocation', async () => {
    const email = PLANT_TRACKER_ALLOWED_EMAILS[0];
    verifyIdToken.mockResolvedValueOnce({ email, email_verified: false })
      .mockResolvedValueOnce({ email: 'other@example.com', email_verified: true })
      .mockRejectedValueOnce(new Error('expired'))
      .mockResolvedValueOnce({ email, email_verified: true });
    for (const allowed of [false, false, false, true]) {
      expect(await authorized(request('test'))).toBe(allowed);
    }
    expect(verifyIdToken).toHaveBeenCalledWith('test', true);
  });

  it('does not expose internal errors or cache personal API responses', async () => {
    verifyIdToken.mockResolvedValue({ email: PLANT_TRACKER_ALLOWED_EMAILS[0], email_verified: true });
    const response = await handle(request('test'), async () => { throw new Error('private details'); });
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('private details');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });
});
