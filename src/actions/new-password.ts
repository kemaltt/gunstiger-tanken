"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { hashToken } from "@/lib/tokens";
import { isValidPassword } from "@/lib/validation";

export async function newPassword(password: string, token: string | null) {
  if (typeof token !== "string" || !token) {
    return { success: false, error: "invalidToken" } as const;
  }
  if (!isValidPassword(password)) {
    return { success: false, error: "weakPassword" } as const;
  }

  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(`new-password:${ip}`, { max: 10, windowSeconds: 15 * 60 }))) {
    return { success: false, error: "tooManyRequests" } as const;
  }

  const existingToken = await prisma.passwordResetToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!existingToken || existingToken.expires < new Date()) {
    return { success: false, error: "invalidToken" } as const;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const updated = await prisma.$transaction(async (tx) => {
    // Deleting first makes the token single-use even for concurrent requests.
    const { count } = await tx.passwordResetToken.deleteMany({
      where: { id: existingToken.id },
    });
    if (count === 0) return false;

    const result = await tx.user.updateMany({
      where: { email: existingToken.email },
      data: { password: hashedPassword },
    });
    // The link was sent to this address, so it is confirmed as well.
    await tx.user.updateMany({
      where: { email: existingToken.email, emailVerified: null },
      data: { emailVerified: new Date() },
    });
    return result.count === 1;
  });

  return updated
    ? ({ success: true } as const)
    : ({ success: false, error: "invalidToken" } as const);
}
