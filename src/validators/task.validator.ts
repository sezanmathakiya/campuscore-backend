import { z } from "zod";

export const taskId = z.uuid();

export const taskStatus = z.enum([
  "pending",
  "in-progress",
  "completed"
]);

export const taskPriority = z.enum([
  "low",
  "medium",
  "high"
]);

const taskFields = z.object({
  subject_id: z.uuid(),

  title: z.string()
    .trim()
    .min(1)
    .max(200),

  description: z.string()
    .trim()
    .max(5000)
    .nullable()
    .optional(),

  due_date: z.iso.datetime({
    offset: true
  }).nullable().optional(),

  status: taskStatus.optional(),

  priority: taskPriority.optional()
}).strict();

export const createTaskSchema = taskFields;

export const patchTaskSchema = taskFields
  .partial()
  .refine(
    data => Object.keys(data).length > 0,
    {
      message: "At least one field is required"
    }
  );

export const taskQuerySchema = z.object({
  subject_id: z.uuid().optional(),

  status: taskStatus.optional(),

  priority: taskPriority.optional(),

  search: z.string()
    .trim()
    .min(1)
    .max(200)
    .optional(),

  page: z.coerce.number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(20),

  sortBy: z.enum([
    "created_at",
    "updated_at",
    "due_date",
    "title"
  ]).default("created_at"),

  sortOrder: z.enum([
    "asc",
    "desc"
  ]).default("desc")
}).strict();

export type CreateTaskInput =
  z.infer<typeof createTaskSchema>;

export type PatchTaskInput =
  z.infer<typeof patchTaskSchema>;

export type TaskQueryInput =
  z.infer<typeof taskQuerySchema>;
