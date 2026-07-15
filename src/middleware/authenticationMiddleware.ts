import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import User from "../models/user";

export interface AuthUser extends JwtPayload {
  id: number;
  username: string;
  role: "admin" | "user";
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: "JWT_SECRET is not defined",
      });
    }

    const decoded = jwt.verify(token, secret);

    if (typeof decoded === "string") {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    const tokenPayload = decoded as AuthUser;

    // ENV admin bypass
    if (
      tokenPayload.id === 0 &&
      tokenPayload.role === "admin" &&
      process.env.ENABLE_ENV_ADMIN === "true"
    ) {
      req.user = {
        id: 0,
        username: tokenPayload.username,
        role: "admin",
      };

      return next();
    }

    // Normal database user check
    const user = await User.findByPk(tokenPayload.id);

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        message: "Account is inactive",
      });
    }

    req.user = {
      id: user.id as number,
      username: user.user_name,
      role: user.role,
    };

    return next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Token expired",
      });
    }

    return res.status(401).json({
      message: "Invalid token",
    });
  }
};
