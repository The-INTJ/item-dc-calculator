import { checkIn } from '@/features/todo/tasks';
import { handle } from '@/features/todo/server/http';
import { readBoard } from '@/features/todo/server/boardRequest';

export function GET(request: Request) {
  return handle(request, async () => {
    const now = Date.now();
    return checkIn(await readBoard(request, now), now);
  });
}
