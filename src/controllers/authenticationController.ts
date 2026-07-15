import { Request, Response } from "express";
import * as authService from "../service/authenticationService";
import { AuthRequest } from "../middleware/authenticationMiddleware";

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({
        message: "username and password are required",
      });
      return;
    }

    const result = await authService.login({
      username,
      password,
    });

    res.cookie("token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.status(200).json({
      user: result.user,
    });
  } catch (error: any) {
    res.status(401).json({
      message: error.message,
    });
  }
};

export const me = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(200).json({
    user: req.user,
  });
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  res.status(200).json({
    message: "Logged out successfully",
  });
};
