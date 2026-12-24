"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { hashToken } from "@/lib/tokens";

/**
 * Confirms an email address. The link proves access to the mailbox, the password that
 * the account was registered by the same person. Without it, someone could register
 * a foreign address and wait for its owner to confirm the account.
 */
export async function newVerification(token: string | null, password: string) {
  if (typeof token !== "string" || !token) {
    return { success: false, error: "invalidToken" } as const;
  }
  if (typeof password !== "string" || !password) {
    return { success: false, error: "wrongPassword" } as const;
  }

  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(`verify:${ip}`, { max: 10, windowSeconds: 15 * 60 }))) {
    return { success: false, error: "tooManyRequests" } as const;
  }

  const existingToken = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!existingToken || existingToken.expires < new Date()) {
    return { success: false, error: "invalidToken" } as const;
  }

  const user = await prisma.user.findUnique({ where: { email: existingToken.email } });
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return { success: false, error: "wrongPassword" } as const;
  }

  const confirmed = await prisma.$transaction(async (tx) => {
    // Matches the checked password, in case a new registration has just replaced it.
    const { count } = await tx.user.updateMany({
      where: { id: user.id, password: user.password },
      data: { emailVerified: new Date() },
    });
    if (count === 1) {
      await tx.verificationToken.deleteMany({ where: { id: existingToken.id } });
    }
    return count === 1;
  });

  return confirmed
    ? ({ success: true } as const)
    : ({ success: false, error: "wrongPassword" } as const);
}
