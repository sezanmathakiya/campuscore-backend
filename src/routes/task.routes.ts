import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import * as controller from "../controllers/task.controller.js";

const router = Router();

router.use(authenticate, controller.checkOwner);

router.route("/")
  .get(controller.list)
  .post(controller.create);

router.route("/:id")
  .get(controller.get)
  .patch(controller.update)
  .delete(controller.remove);

router.use(controller.handleError);

export default router;
