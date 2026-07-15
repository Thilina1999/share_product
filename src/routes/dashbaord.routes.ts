// src/routes/dashboardRoutes.ts

import { Router } from "express";
import {
  getStats,
  getRevenueOverview,
  getCalendar,
  getNotifications,
  addCalendarSchedule,
  removeCalendarSchedule,
} from "../controllers/dashboardController";

import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

router.get("/stats", authMiddleware, authorizeRoles("admin"), getStats);
router.get("/revenue", authMiddleware, authorizeRoles("admin"), getRevenueOverview);
router.get("/calendar", authMiddleware, authorizeRoles("admin"), getCalendar);
router.get("/notifications", authMiddleware, authorizeRoles("admin", "user"), getNotifications);

router.post("/calendar", authMiddleware, authorizeRoles("admin"), addCalendarSchedule);
router.delete("/calendar/:id", authMiddleware, authorizeRoles("admin"), removeCalendarSchedule);

export default router;