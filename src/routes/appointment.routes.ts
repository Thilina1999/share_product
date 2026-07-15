import express from "express";
import { getTodayAppointmentSummary } from "../controllers/appointmentSummaryController";

import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = express.Router();

router.get("/summary/today", authMiddleware, authorizeRoles("admin"), getTodayAppointmentSummary);

export default router;