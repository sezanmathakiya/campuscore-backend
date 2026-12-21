import type {
  RequestHandler,
  ErrorRequestHandler
} from "express";

import { z } from "zod";

import { dashboard } from "../services/dashboard.service.js";

export const checkOwner: RequestHandler = (
  _req, res, next
) => {

  const result = z.uuid().safeParse(res.locals.userId);

  if (!result.success) {
    res.status(401).json({
      success: false,
      message: "Invalid session"
    });
    return;
  }

  next();
};

export const overview: RequestHandler = async (
  _req, res
) => {

  const stats = await dashboard.overview(
    res.locals.userId
  );

  res.json({ success: true, stats });
};

export const subjects: RequestHandler = async (
  _req, res
) => {

  const subjects = await dashboard.subjects(
    res.locals.userId
  );

  res.json({ success: true, subjects });
};

export const activity: RequestHandler = async (
  _req, res
) => {

  const activity = await dashboard.activity(
    res.locals.userId
  );

  res.json({
    success: true,
    timezone: "UTC",
    activity
  });
};

export const upcoming: RequestHandler = async (
  _req, res
) => {

  const tasks = await dashboard.upcoming(
    res.locals.userId
  );

  res.json({ success: true, tasks });
};

export const handleError: ErrorRequestHandler = (
  error, _req, res, next
) => {

  if (res.headersSent) {
    return next(error);
  }

  console.error(
    "Dashboard request failed",
    error instanceof Error ? error.name : "Unknown"
  );

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};
