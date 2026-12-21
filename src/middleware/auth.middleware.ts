import type {
  Request,
  Response,
  NextFunction
} from "express";

import { verifyToken } from "../utils/jwt.js";

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authentication required"
    });
    return;
  }

  try {
    const token = authorization.slice(7).trim();
    res.locals.userId = verifyToken(token);
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
    return;
  }

  next();
}
