import { Router } from "express";
import { sendBulkSMS } from "../controllers/smsServiceController";
import {
  createSmsTemplate,
  getSmsTemplates,
  updateSmsTemplate,
} from "../controllers/smsTemplateController";
import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

router.post("/bulk", authMiddleware, authorizeRoles("admin", "user"), sendBulkSMS);

router.get("/template", authMiddleware, authorizeRoles("admin", "user"), getSmsTemplates);
router.post("/create", authMiddleware, authorizeRoles("admin", "user"), createSmsTemplate);
router.put(`/update/:id`, authMiddleware, authorizeRoles("admin", "user"), updateSmsTemplate);

export default router;
