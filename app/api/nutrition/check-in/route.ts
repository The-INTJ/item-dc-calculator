import { checkIn } from '@/features/nutrition/checkIn';
import { handle } from '@/features/nutrition/server/http';
import { snapshot } from '@/features/nutrition/server/store';
import { eastern, offset } from '@/features/nutrition/calendar';

export function GET(request: Request) {
  return handle(request, async now => {
    const from = offset(eastern(now).today, -7);
    return checkIn(await snapshot(new URLSearchParams({ from }), now));
  });
}
