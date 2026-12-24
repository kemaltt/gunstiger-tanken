import { NextRequest, NextResponse } from "next/server";
import { checkMemoryLimit, getClientIp } from "@/lib/rate-limit";

export function tooManyRequests() {
  return NextResponse.json(
    { ok: false, message: "Too many requests" },
    { status: 429 }
  );
}

/** Returns a 429 response once a client exceeds 60 requests per minute. */
export function limitReads(req: NextRequest, name: string) {
  const allowed = checkMemoryLimit(`${name}:${getClientIp(req.headers)}`, {
    max: 60,
    windowSeconds: 60,
  });
  return allowed ? null : tooManyRequests();
}
