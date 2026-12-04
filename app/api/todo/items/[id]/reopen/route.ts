import { handle, itemId, expectedVersion, type ItemContext } from '@/features/todo/server/http';
import { reopenItem } from '@/features/todo/server/reopen';

export const POST = (request: Request, ctx: ItemContext) => handle(request, async () =>
  reopenItem(await itemId(ctx), expectedVersion(request)));
