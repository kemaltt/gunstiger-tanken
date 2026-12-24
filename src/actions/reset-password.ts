"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { generatePasswordResetToken } from "@/lib/tokens";
import { sendPasswordResetEmail } from "@/lib/mail";
import { checkMailLimit } from "@/lib/rate-limit";
import { parseEmail } from "@/lib/validation";

export async function resetPassword(rawEmail: string) {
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
      if (!user) return;

      const { token } = await generatePasswordResetToken(email);
      await sendPasswordResetEmail(email, token);
    } catch (error) {
      console.error("Sending password reset email failed:", error);
    }
  });

  return { success: true } as const;
}
