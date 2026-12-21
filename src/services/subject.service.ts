import { prisma } from "../config/database.js";
import type { NewSubject, Changes } from "../validators/subject.validator.js";

const select = {
  id: true, name: true, description: true,
  created_at: true, updated_at: true
} as const;

function owned(owner_id: string, id: string) {
  return { owner_id_id: { owner_id, id } };
}

export const subjects = {
  create(owner_id: string, input: NewSubject) {
    return prisma.personal_subjects.create({
      data: { owner_id, name: input.name, description: input.description ?? null },
      select
    });
  },
  list(owner_id: string) {
    return prisma.personal_subjects.findMany({
      where: { owner_id }, select,
      orderBy: [{ created_at: "desc" }, { id: "asc" }]
    });
  },
  get(owner: string, id: string) {
    return prisma.personal_subjects.findUniqueOrThrow({
      where: owned(owner, id), select
    });
  },
  update(owner: string, id: string, input: Changes) {
    return prisma.personal_subjects.update({
      where: owned(owner, id),
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updated_at: new Date()
      }, select
    });
  },
  remove(owner: string, id: string) {
    // PostgreSQL enforces the tasks foreign key even during concurrent writes.
    return prisma.personal_subjects.delete({
      where: owned(owner, id), select: { id: true }
    });
  }
};
