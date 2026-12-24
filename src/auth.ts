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
      }
      return token
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
})
