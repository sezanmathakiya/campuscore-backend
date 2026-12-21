import { z } from "zod";

const name = z.string().trim().min(1).max(120);
const description = z.string().trim().max(2000).nullable();
export const subjectId = z.string().uuid();
export const createSchema = z.object({
  name, description: description.optional()
}).strict();
export const patchSchema = createSchema.partial().refine(
  value => value.name !== undefined || value.description !== undefined,
  "Provide name or description"
);
export type NewSubject = z.infer<typeof createSchema>;
export type Changes = z.infer<typeof patchSchema>;
