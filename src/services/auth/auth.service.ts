import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import prisma from "../../db/client.js";
import type { UserRole } from "@prisma/client";
import { duplicateEmail, invalidCredentials, validationError } from "../../errors/app-error.js";

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthPayload {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = "24h";

export async function register(
  name: string,
  email: string,
  password: string,
  role: UserRole
): Promise<AuthPayload> {
  if (!name.trim()) throw validationError("Name is required");
  if (!email.trim()) throw validationError("Email is required");
  if (!password || password.length < 6) {
    throw validationError("Password must be at least 6 characters");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw duplicateEmail(email);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
    },
  });

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function login(email: string, password: string): Promise<AuthPayload> {
  if (!email.trim()) throw validationError("Email is required");
  if (!password) throw validationError("Password is required");

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });

  if (!user) throw invalidCredentials();

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw invalidCredentials();

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

function generateToken(user: { id: string; email: string; role: UserRole }): string {
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, config.jwtSecret, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
