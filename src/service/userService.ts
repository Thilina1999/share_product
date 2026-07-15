import User from "../models/user";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

type CreateUserInput = {
  name: string;
  user_name: string;
  password: string;
  role: string;
  is_active?: boolean;
};

type UpdateUserInput = {
  current_user_name: string;
  name?: string;
  user_name?: string;
  password?: string;
  role?: "admin" | "user";
  is_active?: boolean;
};

export const getUserByUsername = async (
  username: string
) => {
  return await User.findOne({
    where: {
      user_name: username,
    },
  });
};

export const getAllUsers = async (
  limit: number,
  offset: number,
) => {
  return await User.findAndCountAll({
    limit,
    offset,
    attributes: {
      exclude: ["password"],
    },
  });
};

export const createUser = async (
  data: CreateUserInput
) => {
  const existingUser =
    await getUserByUsername(
      data.user_name
    );

  if (existingUser) {
    throw new Error(
      "Username already exists"
    );
  }

  const hashedPassword =
    await bcrypt.hash(
      data.password,
      Number(process.env.PASSWORD_SALT)
    );

  return await User.create({
    name: data.name,
    user_name: data.user_name,
    password: hashedPassword,
    role: data.role,
    is_active: data.is_active ?? true,
  });
};

export const updateUserByUsername = async (data: UpdateUserInput) => {
  const user = await getUserByUsername(data.current_user_name);

  if (!user) {
    throw new Error("User not found");
  }

  if (data.user_name !== undefined) {
    const trimmedUsername = data.user_name.trim();

    if (!trimmedUsername) {
      throw new Error("Username is required");
    }

    if (trimmedUsername !== user.user_name) {
      const existingUser = await getUserByUsername(trimmedUsername);

      if (existingUser) {
        throw new Error("Username already exists");
      }
    }

    user.user_name = trimmedUsername;
  }

  if (data.name !== undefined) {
    user.name = data.name.trim();
  }

  if (data.role !== undefined) {
    user.role = data.role;
  }

  if (data.is_active !== undefined) {
    user.is_active = data.is_active;
  }

  if (data.password !== undefined && data.password.trim() !== "") {
    user.password = await bcrypt.hash(
      data.password,
      Number(process.env.PASSWORD_SALT),
    );
  }

  await user.save();

  return await User.findOne({
    where: {
      user_name: user.user_name,
    },
    attributes: {
      exclude: ["password"],
    },
  });
};