import { handle, itemId, expectedVersion, type ItemContext } from '@/features/todo/server/http';
import { downloadFile, replaceFile } from '@/features/todo/server/attachments';

export const GET = (request: Request, ctx: ItemContext) => handle(request, async () => downloadFile(await itemId(ctx)));
export const PUT = (request: Request, ctx: ItemContext) => handle(request, async () =>
  replaceFile(await itemId(ctx), request, expectedVersion(request)));
export const DELETE = (request: Request, ctx: ItemContext) => handle(request, async () =>
  replaceFile(await itemId(ctx), null, expectedVersion(request)));
