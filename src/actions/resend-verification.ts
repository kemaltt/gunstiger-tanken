"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateVerificationToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mail";
import { checkMailLimit } from "@/lib/rate-limit";
import { parseEmail } from "@/lib/validation";

export async function resendVerification(rawEmail: string) {
  const email = parseEmail(rawEmail);
  if (!email) {
    return { success: false, error: "invalidInput" } as const;
  }
  if (!(await checkMailLimit(await headers(), email))) {
    return { success: false, error: "tooManyRequests" } as const;
  }

  // Runs after the response, so neither content nor timing reveals the account.
  after(async () => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.emailVerified) return;

      const { token } = await generateVerificationToken(email);
      await sendVerificationEmail(email, token);
    } catch (error) {
      console.error("Resending verification email failed:", error);
    }
  });

  return { success: true } as const;
}
