import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { register } from "../controllers/auth.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later."
  }
});

router.post("/register", authenticate, requireAdmin, registerLimiter, register);

export default router;
