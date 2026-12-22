import type { Request, Response } from "express";
import { registerSchema } from "../validators/auth.validator.js";
import { registerUser } from "../services/auth.service.js";
import { Prisma } from "../generated/prisma/client.js";

export async function register(
  req: Request,
  res: Response
) {
  const result = registerSchema.safeParse(req.body);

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
    const user = await registerUser(result.data, res.locals.userId, res.locals.collegeId);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      user
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        success: false,
        message: "Email already registered"
      });
      return;
    }

    console.error("Registration failed",
      error instanceof Error ? error.name : "Unknown error"
    );

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}
