import { createHash } from "crypto"
import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { parseEmail } from "@/lib/validation"

// The code reaches the client as `result.code` of signIn().
class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified"
}

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited"
}

/** Changes with the password, so that sessions from before a change can be recognised. */
const passwordMark = (passwordHash: string) =>
  createHash("sha256").update(passwordHash).digest("hex").slice(0, 16)

const LOGIN_WINDOW_SECONDS = 15 * 60

// Compared against when the account does not exist, to keep response times equal.
const dummyHash = bcrypt.hash("no-such-account", 10)

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  // AUTH_SECRET is read from the environment; without it Auth.js refuses to work.
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const email = parseEmail(credentials?.email)
        const password = credentials?.password
        if (!email || typeof password !== "string" || !password) {
          return null
        }

        const ip = getClientIp(request.headers)
        const allowed =
          (await checkRateLimit(`login:ip:${ip}`, {
            max: 30,
            windowSeconds: LOGIN_WINDOW_SECONDS,
          })) &&
          (await checkRateLimit(`login:${ip}:${email.toLowerCase()}`, {
            max: 10,
            windowSeconds: LOGIN_WINDOW_SECONDS,
          })) &&
          (await checkRateLimit(`login:email:${email.toLowerCase()}`, {
            max: 50,
            windowSeconds: LOGIN_WINDOW_SECONDS,
          }))
        if (!allowed) {
          throw new RateLimitedError()
        }

        const user = await prisma.user.findUnique({
          where: {
            email,
          },
        })

        const isPasswordValid = await bcrypt.compare(
          password,
          user?.password ?? (await dummyHash)
        )

        if (!user?.password || !isPasswordValid) {
          return null
        }

        // Only revealed to someone who knows the correct password.
        if (!user.emailVerified) {
          throw new EmailNotVerifiedError()
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          emailVerified: user.emailVerified,
          passwordMark: passwordMark(user.password),
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      // Check if email is verified - this is the right place to block login
      const userWithEmail = user as { emailVerified?: Date | null };
      if (!userWithEmail.emailVerified) {
        return false // This will prevent the login
      }
      return true
    },
    async session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub
      }
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.passwordMark = (user as { passwordMark?: string }).passwordMark
        return token
      }
      if (!token.sub) return null

      let current: { password: string | null } | null
      try {
        current = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { password: true },
        })
      } catch (error) {
        // A database failure must not sign everyone out.
        console.error("Checking the session failed:", error)
        return token
      }
      // Null ends the session: the password was changed or the account is gone.
      return current?.password && passwordMark(current.password) === token.passwordMark
        ? token
        : null
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
})
