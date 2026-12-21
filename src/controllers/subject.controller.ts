import type { RequestHandler, ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { createSchema, patchSchema, subjectId } from "../validators/subject.validator.js";
import { subjects } from "../services/subject.service.js";

export const checkOwner: RequestHandler = (_req, res, next) => {
  const result = subjectId.safeParse(res.locals.userId);
  if (!result.success) {
    res.status(401).json({ success: false, message: "Invalid session" });
    return;
  }
  next();
};

export const create: RequestHandler = async (req, res) => {
  const subject = await subjects.create(res.locals.userId, createSchema.parse(req.body));
  res.status(201).json({ success: true, subject });
};
export const list: RequestHandler = async (_req, res) => {
  const rows = await subjects.list(res.locals.userId);
  res.json({ success: true, subjects: rows });
};
export const get: RequestHandler = async (req, res) => {
  const subject = await subjects.get(res.locals.userId, subjectId.parse(req.params.id));
  res.json({ success: true, subject });
};
export const update: RequestHandler = async (req, res) => {
  const subject = await subjects.update(res.locals.userId,
    subjectId.parse(req.params.id), patchSchema.parse(req.body));
  res.json({ success: true, subject });
};
export const remove: RequestHandler = async (req, res) => {
  await subjects.remove(res.locals.userId, subjectId.parse(req.params.id));
  res.status(204).end();
};

export const handleError: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    res.status(400).json({ success: false, message: "Validation failed",
      errors: error.issues.map(i => ({ field: i.path.join("."), message: i.message })) });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      res.status(404).json({ success: false, message: "Subject not found" });
      return;
    }
    if (error.code === "P2003" && req.method === "DELETE") {
      res.status(409).json({ success: false, message: "Move or remove linked tasks first" });
      return;
    }
  }
  console.error("Subject request failed", error instanceof Error ? error.name : "Unknown");
  res.status(500).json({ success: false, message: "Internal server error" });
};
