import { createInput } from '@/features/todo/schema';
import { handle, jsonBody } from '@/features/todo/server/http';
import { readBoard } from '@/features/todo/server/boardRequest';
import { addItem } from '@/features/todo/server/store';

export const GET = (request: Request) => handle(request, () => readBoard(request, Date.now()));
export const POST = (request: Request) => handle(request, async () => addItem(createInput.parse(await jsonBody(request))), 201);
