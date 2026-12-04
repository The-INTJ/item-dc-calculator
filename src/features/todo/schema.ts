import { z } from 'zod';

export const priority = z.enum(['none', 'medium', 'high']);
export const repeat = z.enum(['none', 'daily', 'weekly']);
export const plan = z.union([z.enum(['today', 'backlog']), z.iso.date()]);
const fields = {
  title: z.string().trim().min(1).max(240),
  notes: z.string().max(16000),
  links: z.array(z.url({ protocol: /^https?$/ }).max(2048)).max(12),
  priority, repeat, plan,
};
export const createInput = z.strictObject({
  ...fields, notes: fields.notes.default(''), links: fields.links.default([]),
  priority: priority.default('none'), repeat: repeat.default('none'), plan: plan.default('backlog'),
  id: z.uuid().optional(),
});
export const editInput = z.strictObject(fields).partial().refine(input => Object.keys(input).length > 0);
export type CreateInput = z.infer<typeof createInput>;
export type EditInput = z.infer<typeof editInput>;
