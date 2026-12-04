import { todoContract } from '@/features/todo/apiContract';

export function GET() { return Response.json(todoContract); }
