import { z } from 'zod';
import { listBoard } from './store';

export function readBoard(request: Request, now: number) {
  const since = new URL(request.url).searchParams.get('since');
  return listBoard(now, since === null ? undefined : Date.parse(z.iso.datetime({ offset: true }).parse(since)));
}
