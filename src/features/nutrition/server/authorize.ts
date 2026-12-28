import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { getFirebaseAdminAuth } from '@/contest/lib/firebase/admin';
import { isPlantTrackerEmailAllowed } from '@/plants/lib/access';

export async function authorized(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return false;
  if (token.startsWith('nut_')) {
    const expected = process.env.NUTRITION_AGENT_SHA256?.trim();
    if (!expected || !/^[a-f0-9]{64}$/.test(expected)) return false;
    return timingSafeEqual(createHash('sha256').update(token).digest(), Buffer.from(expected, 'hex'));
  }
  try {
    const claims = await getFirebaseAdminAuth()?.verifyIdToken(token, true);
    return claims?.email_verified === true && isPlantTrackerEmailAllowed(claims.email);
  } catch {
    return false;
  }
}
