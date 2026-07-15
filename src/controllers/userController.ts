import { Request, Response } from "express";
import * as userService from "../service/userService"

export const getUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const per_page = parseInt(req.query.per_page as string, 10) || 10;
    const offset = (page - 1) * per_page;

    const result = await userService.getAllUsers(per_page, offset);

    res.status(200).json({
      data: result.rows,
      pagination: {
        total: result.count,
        page,
        per_page,
        total_pages: Math.ceil(result.count / per_page),
      },
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      message: error?.message || "Failed to fetch users",
    });
  }
};

export const createUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      name,
      user_name,
      password,
      role,
      is_active,
    } = req.body;

    if (!name || !user_name || !password || !role) {
      res.status(400).json({
        message:
          "name, user_name, password and role are required",
      });
      return;
    }

    const user = await userService.createUser({
      name,
      user_name,
      password,
      role,
      is_active,
    });

    res.status(201).json({
      message: "User created successfully",
      user,
    });
  } catch (error: any) {
    const message =
      error?.message || "Failed to create user";

    if (message.includes("Username already exists")) {
      res.status(409).json({
        message,
      });
      return;
    }

    res.status(500).json({
      message,
    });
  }
};

export const updateUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      current_user_name,
      name,
      user_name,
      password,
      role,
      is_active,
    } = req.body;

    if (!current_user_name) {
      res.status(400).json({
        message: "current_user_name is required",
      });
      return;
    }

    const result = await userService.updateUserByUsername({
      current_user_name,
      name,
      user_name,
      password,
      role,
      is_active,
    });

    res.status(200).json({
      message: "User updated successfully",
      data: result,
    });
  } catch (error: any) {
    const message = error?.message || "Failed to update user";

    if (message.includes("User not found")) {
      res.status(404).json({ message });
      return;
    }

    if (message.includes("Username already exists")) {
      res.status(400).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};