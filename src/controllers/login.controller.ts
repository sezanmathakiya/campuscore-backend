import type { Request, Response } from "express";
import { loginSchema } from "../validators/login.validator.js";
import { loginUser } from "../services/login.service.js";
import { prisma } from "../config/database.js";

export async function login(
  req: Request,
  res: Response
) {
  res.set("Cache-Control", "no-store");

  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
    return;
  }

  try {
    const data = await loginUser(result.data);

    if (!data) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      ...data
    });

  } catch (error) {
    console.error(
      "Login failed",
      error instanceof Error ? error.name : "Unknown error"
    );

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}

export async function getProfile(
  _req: Request,
  res: Response
) {
  res.set("Cache-Control", "no-store");

  try {
    const user = await prisma.users.findUnique({
      where: {
        id: res.locals.userId
      },
      select: {
        id: true,
        username: true,
        email: true
      }
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid session"
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: { ...user, role: res.locals.role, college_id: res.locals.collegeId }
    });

  } catch {
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}
