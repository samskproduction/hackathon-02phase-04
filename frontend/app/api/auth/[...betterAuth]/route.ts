import { betterAuth } from 'better-auth';

// Simplified Better Auth configuration for frontend
// Backend handles actual authentication
export const { GET, POST } = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET || 'fallback-secret-for-development',
  emailAndPassword: {
    enabled: true,
  },
  trustedOrigins: [
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  ],
});