import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/user";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

type LoginResult = {
  token: string;
  user: {
    id: number;
    username: string;
    role?: "admin" | "user";
  };
};

export const getUserByUsername = async (username: string) => {
  return await User.findOne({
    where: {
      user_name: username,
    },
  });
};

export const validateUserPassword = async (
  password: string,
  hashedPassword: string,
) => {
  return await bcrypt.compare(password, hashedPassword);
};

export const generateToken = (payload: any) => {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined");
  }
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
};

export const login = async (data: any): Promise<LoginResult> => {
  const { username, password } = data;

  const user = await getUserByUsername(username);

  if (user && !user.is_active) {
    throw new Error("Account is inactive");
  }

  if (user) {
    const isMatch = await validateUserPassword(password, user.password);

    if (!isMatch) {
      throw new Error("Invalid credentials");
    }

    const token = generateToken({
      id: user.id,
      username: user.user_name,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id as number,
        username: user.user_name,
        role: user.role,
      },
    };
  }

  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD &&
    process.env.ENABLE_ENV_ADMIN === "true"
  ) {
    const token = generateToken({
      id: 0,
      username,
      role: "admin",
    });

    return {
      token,
      user: {
        id: 0,
        username,
        role: "admin",
      },
    };
  }

  throw new Error("Invalid credentials");
};
