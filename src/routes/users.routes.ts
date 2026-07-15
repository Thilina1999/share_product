import { Router } from "express";
import {
  getUsers,
  createUser,
  updateUser,
} from "../controllers/userController";
import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

router.get("/", authMiddleware, authorizeRoles("admin"), getUsers);
router.post("/create", authMiddleware, authorizeRoles("admin"), createUser);
router.put("/update", authMiddleware, authorizeRoles("admin"), updateUser);

export default router;
