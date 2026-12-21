import type {
  RequestHandler,
  ErrorRequestHandler
} from "express";

import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";

import {
  taskId,
  createTaskSchema,
  patchTaskSchema,
  taskQuerySchema
} from "../validators/task.validator.js";

import { tasks, TaskSubjectNotFoundError } from "../services/task.service.js";

export const checkOwner: RequestHandler = (
  _req,
  res,
  next
) => {

  const result = taskId.safeParse(
    res.locals.userId
  );

  if (!result.success) {
    res.status(401).json({
      success: false,
      message: "Invalid session"
    });
    return;
  }

  next();
};

export const create: RequestHandler = async (
  req,
  res
) => {

  const input = createTaskSchema.parse(req.body);

  const task = await tasks.create(
    res.locals.userId,
    input
  );

  res.status(201).json({
    success: true,
    task
  });
};

export const list: RequestHandler = async (
  req,
  res
) => {

  const query = taskQuerySchema.parse(req.query);

  const result = await tasks.list(
    res.locals.userId,
    query
  );

  res.json({
    success: true,
    ...result
  });
};

export const get: RequestHandler = async (
  req,
  res
) => {

  const id = taskId.parse(req.params.id);

  const task = await tasks.get(
    res.locals.userId,
    id
  );

  res.json({
    success: true,
    task
  });
};

export const update: RequestHandler = async (
  req,
  res
) => {

  const id = taskId.parse(req.params.id);

  const input = patchTaskSchema.parse(req.body);

  const task = await tasks.update(
    res.locals.userId,
    id,
    input
  );

  res.json({
    success: true,
    task
  });
};

export const remove: RequestHandler = async (
  req,
  res
) => {

  const id = taskId.parse(req.params.id);

  await tasks.remove(
    res.locals.userId,
    id
  );

  res.status(204).end();
};

export const handleError: ErrorRequestHandler = (
  error,
  req,
  res,
  next
) => {

  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof TaskSubjectNotFoundError) {
    res.status(404).json({
      success: false,
      message: "Subject not found or unavailable"
    });
    return;
  }

  if (error instanceof ZodError) {

    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });

    return;
  }

  if (
    error instanceof
    Prisma.PrismaClientKnownRequestError
  ) {

    if (error.code === "P2025") {

      res.status(404).json({
        success: false,
        message: "Task not found"
      });

      return;
    }

    if (error.code === "P2003") {

      if (req.method === "DELETE") {

        res.status(409).json({
          success: false,
          message: "Task has linked records"
        });

      } else {

        res.status(404).json({
          success: false,
          message: "Subject not found or unavailable"
        });
      }

      return;
    }

    if (error.code === "P2034") {

      res.status(409).json({
        success: false,
        message: "Concurrent update conflict. Please retry."
      });

      return;
    }
  }

  console.error(
    "Task request failed",
    error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error instanceof Error
      ? error.name
      : "Unknown"
  );

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};
