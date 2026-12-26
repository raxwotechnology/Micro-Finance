import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import type { UserRole } from "@/models/User";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "SECURITY WARNING: JWT_SECRET is not set. Using a key derived from MONGODB_URI. Set JWT_SECRET in your hosting environment variables."
    );
  }
  // Never fall back to a key that is written in the source code: anyone who can
  // read the code could then sign an admin token.
  if (!process.env.MONGODB_URI) {
    throw new Error("Set JWT_SECRET (or MONGODB_URI) before signing in users");
  }
  return createHash("sha256")
    .update(`jwt:${process.env.MONGODB_URI}`)
    .digest("hex");
}

export interface TokenPayload {
  userId: string;
  role: UserRole;
  name: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as TokenPayload;
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }
  return null;
}

export function requireAuth(req: NextRequest, allowedRoles?: UserRole[]): TokenPayload | null {
  const token = getTokenFromRequest(req);
  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  if (!payload) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(payload.role)) {
    return null;
  }

  return payload;
}

export function requireAdmin(req: NextRequest): TokenPayload | null {
  return requireAuth(req, ["admin"]);
}

export function authErrorResponse(message: string = "Authentication required", status: number = 401): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
