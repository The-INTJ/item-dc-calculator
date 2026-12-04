import { z } from 'zod';
import { createInput, editInput, priority, repeat } from './schema';

const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const json = (schema: object) => ({ 'application/json': { schema } });
const response = (name: string) => ({ description: 'Success', content: json(ref(name)) });
const success = (name: string) => ({ 200: response(name) });
const body = (name: string) => ({ required: true, content: json(ref(name)) });
const since = [{ name: 'since', in: 'query', description: 'Include completions since this instant. Defaults to local midnight.',
  schema: { type: 'string', format: 'date-time' } }];
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };
const version = { name: 'If-Match', in: 'header', description: 'Optional quoted task version. A stale write returns 412.',
  schema: { type: 'string', example: '"1"' } };
const task = z.object({
  id: z.uuid(), title: z.string(), notes: z.string(), links: z.array(z.url()), priority, repeat,
  plannedFor: z.iso.date().nullable(), repeatFrom: z.iso.date(), dueAt: z.number().nullable(),
  createdAt: z.number(), completedAt: z.number().nullable(), nextId: z.uuid().nullable(), version: z.number(),
  attachment: z.object({ name: z.string(), size: z.number(), type: z.string() }).nullable(),
});
const tasks = { type: 'array', items: ref('Task') };
const baseFields = { date: { type: 'string', format: 'date' }, timeZone: { type: 'string' }, completed: tasks };
const object = (properties: object) => ({ type: 'object', properties, required: Object.keys(properties) });
const schema = (source: z.ZodType) => {
  const result = z.toJSONSchema(source, { io: 'input' });
  delete result.$schema;
  return result;
};

export const todoContract = {
  openapi: '3.1.0',
  info: { title: 'Drew’s To Do', version: '1.0.0',
    description: 'Plan in America/New_York. Set plan to today, backlog, or YYYY-MM-DD. High is due 24 hours after tagging. Medium is due at the end of Sunday. Timestamps are Unix milliseconds.' },
  servers: [{ url: 'https://item-dc-calculator.vercel.app/api/todo' }],
  security: [{ bearer: [] }],
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
    schemas: {
      Task: schema(task), Create: schema(createInput), Edit: schema(editInput),
      Board: object({ ...baseFields, today: tasks, everythingElse: tasks }),
      CheckIn: object({ ...baseFields, priorities: tasks, suggestions: tasks, backlogCount: { type: 'integer' } }),
    },
  },
  paths: {
    '/check-in': { get: { operationId: 'checkIn', summary: 'Get ranked open work and recent completions', parameters: since, responses: success('CheckIn') } },
    '/items': {
      get: { operationId: 'listTasks', summary: 'Read Today and Everything else', parameters: since, responses: success('Board') },
      post: { operationId: 'addTask', summary: 'Create a task, optionally supplying a UUID for retries', requestBody: body('Create'), responses: { 201: response('Task'), 409: { description: 'ID already exists. Read that task to reconcile.' } } },
    },
    '/items/{id}': { parameters: [id],
      get: { operationId: 'getTask', responses: success('Task') },
      patch: { operationId: 'editTask', parameters: [version], requestBody: body('Edit'), responses: success('Task') },
      delete: { operationId: 'deleteTask', parameters: [version], responses: { 204: { description: 'Task removed' } } },
    },
    '/items/{id}/complete': { parameters: [id], post: { operationId: 'completeTask', summary: 'Complete once and schedule the next repeat', parameters: [version], responses: success('Task') } },
    '/items/{id}/reopen': { parameters: [id], post: { operationId: 'reopenTask', summary: 'Undo completion and remove its untouched successor', parameters: [version], responses: success('Task') } },
    '/items/{id}/attachment': { parameters: [id],
      put: { operationId: 'uploadFile', summary: 'Attach or replace one file up to 512 KiB',
        parameters: [version, { name: 'name', in: 'query', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } },
        responses: success('Task') },
      get: { operationId: 'downloadFile', responses: { 200: { description: 'Attached file', content: {
        'application/octet-stream': { schema: { type: 'string', format: 'binary' } },
      } } } },
      delete: { operationId: 'removeFile', parameters: [version], responses: success('Task') },
    },
  },
};
