import { Router } from "express";
import {
  createPatientWithAppointment,
  getPatients,
  getNextAppointmentNumber,
  updateNextAppointment,
  addPatientCharges,
  getPatientByNationalIdPost,
  getNextRegistrationNumber,
  getTodayPatients,
  updatePatient,
  updateAppointmentStatus,
  getPatientsForSMS,
  getTodayUnattendNewPatients,
} from "../controllers/patientController";

import { deleteAppointmentChargesByDateController } from "../controllers/appointmentCharge";

import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

router.post(
  "/createPatients",
  authMiddleware,
  authorizeRoles("admin", "user"),
  createPatientWithAppointment,
);
router.get(
  "/getPatients",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getPatients,
);
router.get(
  "/nextAppointmentNumber",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getNextAppointmentNumber,
);
router.post(
  "/updateNextAppointment",
  authMiddleware,
  authorizeRoles("admin"),
  updateNextAppointment,
);
router.post(
  "/addCharges",
  authMiddleware,
  authorizeRoles("admin"),
  addPatientCharges,
);
router.post(
  "/getPatientByregistrationId",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getPatientByNationalIdPost,
);
router.get(
  "/nextRegistrationNumber",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getNextRegistrationNumber,
);
router.get(
  "/today-patients",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getTodayPatients,
);
router.post("/edit", authMiddleware, authorizeRoles("admin"), updatePatient);
router.patch(
  "/appointment/status",
  authMiddleware,
  authorizeRoles("admin", "user"),
  updateAppointmentStatus,
);
router.get(
  "/sms-patients",
  authMiddleware,
  authorizeRoles("admin", "user"),
  getPatientsForSMS,
);

router.delete(
  "/chargeDate",
  authMiddleware,
  authorizeRoles("admin"),
  deleteAppointmentChargesByDateController,
);

router.get("/unattend-new", getTodayUnattendNewPatients);

export default router;
