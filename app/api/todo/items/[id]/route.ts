import { editInput } from '@/features/todo/schema';
import { handle, expectedVersion, itemId, jsonBody, type ItemContext } from '@/features/todo/server/http';
import { changeItem, fromSnapshot, itemRef, removeItem } from '@/features/todo/server/store';

export const GET = (request: Request, ctx: ItemContext) => handle(request, async () =>
  fromSnapshot(await itemRef(await itemId(ctx)).get()));

export const PATCH = (request: Request, ctx: ItemContext) => handle(request, async () =>
  changeItem(await itemId(ctx), editInput.parse(await jsonBody(request)), expectedVersion(request)));

export const DELETE = (request: Request, ctx: ItemContext) => handle(request, async () =>
  removeItem(await itemId(ctx), expectedVersion(request)), 204);
