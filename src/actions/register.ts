"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { generateVerificationToken } from "@/lib/tokens";
import { sendAccountExistsEmail, sendVerificationEmail } from "@/lib/mail";
import { checkMailLimit } from "@/lib/rate-limit";
import { isValidPassword, parseEmail } from "@/lib/validation";

export async function registerUser(formData: FormData) {
  const rawName = formData.get("name");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const email = parseEmail(formData.get("email"));
  const password = formData.get("password");

  if (!name || name.length > 100 || !email) {
    return { success: false, error: "invalidInput" } as const;
  }
  if (!isValidPassword(password)) {
    return { success: false, error: "weakPassword" } as const;
  }

  try {
    if (!(await checkMailLimit(await headers(), email))) {
      return { success: false, error: "tooManyRequests" } as const;
    }

    // Hash before the lookup so both paths take similar time.
    const hashedPassword = await bcrypt.hash(password, 10);
    const existingUser = await prisma.user.findUnique({ where: { email } });

    // The response never reveals that the address is taken; its owner is told by mail.
    if (existingUser?.emailVerified) {
      await sendAccountExistsEmail(email);
      return { success: true } as const;
    }

    // The latest registration counts until the address is confirmed.
    if (existingUser) {
      const { count } = await prisma.user.updateMany({
        where: { id: existingUser.id, emailVerified: null },
        data: { name, password: hashedPassword },
      });
      if (count === 0) return { success: true } as const; // confirmed in the meantime
    } else {
      await prisma.user.create({
        data: { name, email, password: hashedPassword },
      });
    }

    const { token } = await generateVerificationToken(email);
    await sendVerificationEmail(email, token);

    return { success: true } as const;
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, error: "failed" } as const;
  }
}
