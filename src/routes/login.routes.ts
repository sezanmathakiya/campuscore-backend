import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  login,
  getProfile
} from "../controllers/login.controller.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later."
  }
});

router.post("/login", loginLimiter, login);

router.get("/me", authenticate, getProfile);

export default router;
