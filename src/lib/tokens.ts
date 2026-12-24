import { createHash } from "crypto";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";

const TOKEN_LIFETIME_MS = 3600 * 1000; // 1 hour

/** Only this hash is stored; the raw token exists solely in the email link. */
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export const generateVerificationToken = async (email: string) => {
  const token = uuidv4();
  const expires = new Date(Date.now() + TOKEN_LIFETIME_MS);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { email } }),
    prisma.verificationToken.create({
      data: { email, token: hashToken(token), expires },
    }),
  ]);

  return { email, token };
};

export const generatePasswordResetToken = async (email: string) => {
  const token = uuidv4();
  const expires = new Date(Date.now() + TOKEN_LIFETIME_MS);

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { email } }),
    prisma.passwordResetToken.create({
      data: { email, token: hashToken(token), expires },
    }),
  ]);

  return { email, token };
};
