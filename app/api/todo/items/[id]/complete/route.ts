import { handle, expectedVersion, itemId, type ItemContext } from '@/features/todo/server/http';
import { completeItem } from '@/features/todo/server/store';

export const POST = (request: Request, ctx: ItemContext) => handle(request, async () =>
  completeItem(await itemId(ctx), expectedVersion(request)));
