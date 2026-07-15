import { Response, NextFunction } from "express";
import { AuthRequest } from "./authenticationMiddleware";

type UserRole = "admin" | "user";

export const authorizeRoles =
  (...allowedRoles: UserRole[]) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this API",
      });
    }

    return next();
  };