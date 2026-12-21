import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

import type {
  CreateTaskInput,
  PatchTaskInput,
  TaskQueryInput
} from "../validators/task.validator.js";

const taskSelect = {
  id: true,
  subject_id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  due_date: true,
  completed_at: true,
  reminder_sent: true,
  reminder_sent_at: true,
  created_at: true,
  updated_at: true
} satisfies Prisma.tasksSelect;

function owned(owner: string, id: string) {
  return {
    owner_id_id: {
      owner_id: owner,
      id
    }
  };
}


export class TaskSubjectNotFoundError extends Error {
  constructor() {
    super("Subject not found or unavailable");
    this.name = "TaskSubjectNotFoundError";
  }
}
export const tasks = {

  async create(owner: string, input: CreateTaskInput) {

    const status = input.status ?? "pending";

    return prisma.tasks.create({
      data: {
        owner_id: owner,
        subject_id: input.subject_id,
        title: input.title,
        description: input.description ?? null,
        status,
        priority: input.priority ?? "medium",
        due_date: input.due_date
          ? new Date(input.due_date)
          : null,
        completed_at: status === "completed"
          ? new Date()
          : null
      },
      select: taskSelect
    });
  },

  async list(owner: string, query: TaskQueryInput) {

    const where: Prisma.tasksWhereInput = {
      owner_id: owner
    };

    if (query.subject_id) {
      where.subject_id = query.subject_id;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.search) {
      where.OR = [
        {
          title: {
            contains: query.search,
            mode: "insensitive"
          }
        },
        {
          description: {
            contains: query.search,
            mode: "insensitive"
          }
        }
      ];
    }

    const orderBy: Prisma.tasksOrderByWithRelationInput = {
      [query.sortBy]: query.sortOrder
    };

    const [rows, total] = await prisma.$transaction([
      prisma.tasks.findMany({
        where,
        select: taskSelect,
        orderBy: [
          orderBy,
          { id: "asc" }
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),

      prisma.tasks.count({ where })
    ], {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead
    });

    return {
      tasks: rows,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  },

  async get(owner: string, id: string) {

    return prisma.tasks.findUniqueOrThrow({
      where: owned(owner, id),
      select: taskSelect
    });
  },

  async update(
    owner: string,
    id: string,
    input: PatchTaskInput
  ) {

    if (input.subject_id !== undefined) {

      const subject = await prisma.personal_subjects.findUnique({
        where: {
          owner_id_id: {
            owner_id: owner,
            id: input.subject_id
          }
        },
        select: { id: true }
      });

      if (!subject) {
        throw new TaskSubjectNotFoundError();
      }
    }

    return prisma.$transaction(async tx => {

      const current = await tx.tasks.findUniqueOrThrow({
        where: owned(owner, id),
        select: {
          status: true,
          completed_at: true,
          due_date: true
        }
      });

      const data: Prisma.tasksUncheckedUpdateInput = {
        updated_at: new Date()
      };

      if (input.title !== undefined) {
        data.title = input.title;
      }

      if (input.description !== undefined) {
        data.description = input.description;
      }

      if (input.subject_id !== undefined) {


        data.subject_id = input.subject_id;
      }

      if (input.priority !== undefined) {
        data.priority = input.priority;
      }

      if (input.due_date !== undefined) {

        const nextDueDate = input.due_date
          ? new Date(input.due_date)
          : null;

        data.due_date = nextDueDate;

        if (
          nextDueDate?.getTime() !==
          current.due_date?.getTime()
        ) {
          data.reminder_sent = false;
          data.reminder_sent_at = null;
        }
      }

      if (input.status !== undefined) {

        data.status = input.status;

        if (input.status === "completed") {

          data.completed_at =
            current.status === "completed"
              ? current.completed_at ?? new Date()
              : new Date();

        } else {

          data.completed_at = null;

          if (current.status === "completed") {
            data.reminder_sent = false;
            data.reminder_sent_at = null;
          }
        }
      }

      return tx.tasks.update({
        where: owned(owner, id),
        data,
        select: taskSelect
      });

    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10000,
      timeout: 30000
    });
  },

  async remove(owner: string, id: string) {

    return prisma.tasks.delete({
      where: owned(owner, id),
      select: {
        id: true
      }
    });
  }
};
