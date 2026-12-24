"use server";

import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

export async function newVerification(token: string) {
  if (typeof token !== "string" || !token) {
    return { success: false, error: "invalidToken" } as const;
  }

  const existingToken = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!existingToken || existingToken.expires < new Date()) {
    return { success: false, error: "invalidToken" } as const;
  }

  await prisma.$transaction([
    prisma.user.updateMany({
      where: { email: existingToken.email },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationToken.deleteMany({ where: { id: existingToken.id } }),
  ]);

  return { success: true } as const;
}
