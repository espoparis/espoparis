import { NextRequest, NextResponse } from "next/server";
import { getAuthEnv } from "@/lib/env";
import { SESSION_COOKIE_NAME } from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const env = getAuthEnv();
  const origin = env?.AUTH_BASE_URL || request.nextUrl.origin;
  const response = NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0,
  });
  return response;
}
