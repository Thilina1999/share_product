import { Router } from "express";
import { login, logout, me } from "../controllers/authenticationController";

import { authMiddleware } from "../middleware/authenticationMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, authorizeRoles("admin", "user"), me);

export default router;
