import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import * as controller from "../controllers/dashboard.controller.js";

const router = Router();

router.use(authenticate, controller.checkOwner);

router.get("/", controller.overview);
router.get("/subjects", controller.subjects);
router.get("/activity", controller.activity);
router.get("/upcoming", controller.upcoming);

router.use(controller.handleError);

export default router;
