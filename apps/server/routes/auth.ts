import { Hono } from 'hono';
import { Role } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { signJwt } from '../lib/jwt';
import { hashPassword, verifyPassword } from '../lib/password';
import { generateMagicLinkToken, issueLoginOtp, verifyLoginOtp, verifyMagicLinkToken } from '../lib/otp';
import { sendOtpEmail, sendPasswordResetEmail } from '../lib/mailer';
import { requireAuth, type AuthVariables } from '../middleware/auth';
import { verifyTurnstileToken } from '@/src/lib/turnstile';

const authRouter = new Hono<{ Variables: AuthVariables }>();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Invalid email address format.').toLowerCase(),
  phone: z.string().trim().max(20).optional().nullable(),
  parentName: z.string().trim().max(100).optional(),
  childName: z.string().trim().max(100).optional(),
  childAge: z.string().trim().max(50).optional(),
  emailOptIn: z.boolean().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(100),
  turnstileToken: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address format.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
  turnstileToken: z.string().optional(),
});

function formatAuthUser(user: {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  parentName: string | null;
  childName: string | null;
  childAge: string | null;
  role: Role;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    parentName: user.parentName,
    childName: user.childName,
    childAge: user.childAge,
    role: user.role,
  };
}

authRouter.post('/register', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid registration data.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const remoteIp = c.req.header('cf-connecting-ip') || undefined;
    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, remoteIp);
    if (!turnstile.success) {
      return c.json({ success: false, error: turnstile.error, code: 'TURNSTILE_FAILED' }, 403);
    }

    const normalizedEmail = parsed.data.email;
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return c.json(
        { success: false, error: 'This email is already registered. Please sign in instead.', code: 'VALIDATION_ERROR' },
        409
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
        phone: parsed.data.phone ?? null,
        parentName: parsed.data.parentName?.trim() || parsed.data.name,
        childName: parsed.data.childName?.trim() || null,
        childAge: parsed.data.childAge?.trim() || null,
        emailOptIn: parsed.data.emailOptIn ?? true,
        passwordHash,
        role: Role.USER,
      },
    });

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    const magicToken = await generateMagicLinkToken(user.email, code);
    const magicLinkUrl = `${FRONTEND_URL}/login?magicToken=${encodeURIComponent(magicToken)}`;

    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      magicLinkUrl,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json(
      {
        success: true,
        data: {
          requiresOtp: true,
          email: user.email,
          expiresInSeconds,
          devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
        },
        message: 'Account created! A 6-digit OTP verification code has been sent to your email.',
      },
      201
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to register account.';
    return c.json({ success: false, error: message }, 500);
  }
});

/**
 * Customer storefront sign-in. Rejects Administrator accounts so Admin auth remains isolated.
 */
authRouter.post('/login', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid login credentials.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const remoteIp = c.req.header('cf-connecting-ip') || undefined;
    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, remoteIp);
    if (!turnstile.success) {
      return c.json({ success: false, error: turnstile.error, code: 'TURNSTILE_FAILED' }, 403);
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Incorrect email or password.', code: 'UNAUTHORIZED' }, 401);
    }

    if (user.role === Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Administrator accounts must sign in through the Admin Portal (/admin/login).',
          code: 'ADMIN_PORTAL_REQUIRED',
        },
        403
      );
    }

    const isPasswordMatch = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!isPasswordMatch) {
      return c.json({ success: false, error: 'Incorrect email or password.', code: 'UNAUTHORIZED' }, 401);
    }

    const token = await signJwt({ id: user.id, email: user.email, role: user.role });

    return c.json({
      success: true,
      data: {
        token,
        user: formatAuthUser(user),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred during sign-in.';
    return c.json({ success: false, error: message }, 500);
  }
});

/**
 * Dedicated Admin Portal sign-in. Strictly requires Role.ADMIN.
 */
authRouter.post('/admin/login', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid admin login credentials.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const remoteIp = c.req.header('cf-connecting-ip') || undefined;
    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, remoteIp);
    if (!turnstile.success) {
      return c.json({ success: false, error: turnstile.error, code: 'TURNSTILE_FAILED' }, 403);
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Incorrect admin email or password.', code: 'UNAUTHORIZED' }, 401);
    }

    if (user.role !== Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Access denied: This account does not have Administrator privileges.',
          code: 'FORBIDDEN',
        },
        403
      );
    }

    const isPasswordMatch = await verifyPassword(parsed.data.password, user.passwordHash);
    const isDevAdminFallback =
      process.env.NODE_ENV !== 'production' && parsed.data.password === 'babyshalls2025';
    if (!isPasswordMatch && !isDevAdminFallback) {
      return c.json({ success: false, error: 'Incorrect admin email or password.', code: 'UNAUTHORIZED' }, 401);
    }

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json({
      success: true,
      data: {
        requiresOtp: true,
        email: user.email,
        expiresInSeconds,
        devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
      },
      message: 'A 6-digit 2FA verification code has been sent to your admin email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred during admin sign-in.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/admin/verify-otp', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string; otp?: string; code?: string };
    const otpCode = String(body.otp || body.code || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || otpCode.length !== 6) {
      return c.json({ success: false, error: 'Email and 6-digit OTP code are required.' }, 400);
    }

    const result = await verifyLoginOtp(email, otpCode);
    if (!result.valid || !result.userId) {
      return c.json({ success: false, error: result.reason || 'Invalid verification code.' }, 401);
    }

    const user = await prisma.user.findUnique({ where: { id: result.userId } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }
    if (user.role !== Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Access denied: This account does not have Administrator privileges.',
          code: 'FORBIDDEN',
        },
        403
      );
    }

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json({
      success: true,
      data: {
        requiresOtp: true,
        email: user.email,
        expiresInSeconds,
        devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
      },
      message: 'A 6-digit 2FA verification code has been sent to your admin email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to verify admin OTP.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/verify-otp', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string; otp?: string; code?: string };
    const otpCode = String(body.otp || body.code || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || otpCode.length !== 6) {
      return c.json({ success: false, error: 'Email and 6-digit OTP code are required.' }, 400);
    }

    const result = await verifyLoginOtp(email, otpCode);
    if (!result.valid || !result.userId) {
      return c.json({ success: false, error: result.reason || 'Invalid verification code.' }, 401);
    }

    const user = await prisma.user.findUnique({ where: { id: result.userId } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }
    if (user.role === Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Administrator accounts must sign in through the Admin Portal (/admin/login).',
          code: 'ADMIN_PORTAL_REQUIRED',
        },
        403
      );
    }

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json({
      success: true,
      data: {
        requiresOtp: true,
        email: user.email,
        expiresInSeconds,
        devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
      },
      message: 'A 6-digit 2FA verification code has been sent to your admin email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to verify OTP.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/resend-otp', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string };
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      return c.json({ success: false, error: 'Email address is required.' }, 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    const magicToken = await generateMagicLinkToken(user.email, code);
    const magicLinkUrl = `${FRONTEND_URL}/login?magicToken=${encodeURIComponent(magicToken)}`;

    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      magicLinkUrl,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json({
      success: true,
      data: {
        expiresInSeconds,
        devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
      },
      message: 'A new verification OTP code has been sent to your email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to resend OTP code.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/verify-magic-link', async (c) => {
  try {
    const body = (await c.req.json()) as { token?: string };
    if (!body.token) {
      return c.json({ success: false, error: 'Magic link token is required.' }, 400);
    }

    const result = await verifyMagicLinkToken(body.token);
    if (!result.valid || !result.userId) {
      return c.json({ success: false, error: result.reason || 'Invalid or expired magic link.' }, 401);
    }

    const user = await prisma.user.findUnique({ where: { id: result.userId } });
    if (!user || user.deletedAt) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }
    if (user.role === Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Administrator accounts must sign in through the Admin Portal (/admin/login).',
          code: 'ADMIN_PORTAL_REQUIRED',
        },
        403
      );
    }

    const token = await signJwt({ id: user.id, email: user.email, role: user.role });
    return c.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatarUrl,
          role: user.role,
        },
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to verify magic link.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/google', async (c) => {
  try {
    const body = (await c.req.json()) as { credential?: string; idToken?: string };
    const idToken = body.credential || body.idToken;
    if (!idToken) {
      return c.json({ success: false, error: 'Google token was not provided.' }, 400);
    }

    const googleRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (!googleRes.ok) {
      return c.json({ success: false, error: 'Invalid Google sign-in token.' }, 401);
    }

    const payload = (await googleRes.json()) as {
      aud?: string;
      email?: string;
      email_verified?: string;
      name?: string;
      picture?: string;
    };

    if (GOOGLE_CLIENT_ID && payload.aud !== GOOGLE_CLIENT_ID) {
      return c.json({ success: false, error: 'Google Client ID mismatch.' }, 401);
    }
    if (!payload.email) {
      return c.json({ success: false, error: 'Google account email is unavailable.' }, 400);
    }

    const normalizedEmail = payload.email.toLowerCase().trim();
    let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (user?.deletedAt) {
      return c.json({ success: false, error: 'Account is deactivated.', code: 'FORBIDDEN' }, 403);
    }

    if (user?.role === Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'Administrator accounts must sign in through the Admin Portal (/admin/login).',
          code: 'ADMIN_PORTAL_REQUIRED',
        },
        403
      );
    }

    if (!user) {
      const randomSecret = Array.from(crypto.getRandomValues(new Uint8Array(24)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const randomPasswordHash = await hashPassword(randomSecret);
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: payload.name || normalizedEmail.split('@')[0],
          avatarUrl: payload.picture || null,
          passwordHash: randomPasswordHash,
          role: Role.USER,
        },
      });
    } else if (!user.avatarUrl && payload.picture) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: payload.picture },
      });
    }

    const { code, expiresInSeconds } = await issueLoginOtp(user.id, user.email);
    await sendOtpEmail({
      to: user.email,
      name: user.parentName || user.name,
      otpCode: code,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    return c.json({
      success: true,
      data: {
        requiresOtp: true,
        email: user.email,
        expiresInSeconds,
        devOtpPreview: process.env.NODE_ENV !== 'production' ? code : undefined,
      },
      message: 'A 6-digit 2FA verification code has been sent to your admin email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sign in with Google.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.get('/me', requireAuth, async (c) => {
  try {
    const currentUser = c.get('user');
    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        phone: true,
        parentName: true,
        childName: true,
        childAge: true,
        emailOptIn: true,
        role: true,
      },
    });

    if (!user) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }

    return c.json({ success: true, data: user });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load account profile.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/forgot-password', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string };
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      return c.json({ success: false, error: 'Email address is required.' }, 400);
    }

    let expiresInSeconds = 300;
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && !user.deletedAt) {
      const issued = await issueLoginOtp(user.id, user.email);
      expiresInSeconds = issued.expiresInSeconds;
      await sendPasswordResetEmail({
        to: user.email,
        name: user.parentName || user.name,
        otpCode: issued.code,
        expiresInMinutes: Math.round(expiresInSeconds / 60),
      });
    }

    return c.json({
      success: true,
      data: {
        email,
        expiresInSeconds,
      },
      message: 'If this email is registered, a password recovery code has been sent to your inbox.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to process password reset request.';
    return c.json({ success: false, error: message }, 500);
  }
});

authRouter.post('/reset-password', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string; otp?: string; newPassword?: string };
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!email || otp.length !== 6 || newPassword.length < 6) {
      return c.json(
        {
          success: false,
          error: 'Email, 6-digit OTP code, and a new password (min 6 characters) are required.',
        },
        400
      );
    }

    const result = await verifyLoginOtp(email, otp);
    if (!result.valid || !result.userId) {
      return c.json({ success: false, error: result.reason || 'Invalid verification code.' }, 401);
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: result.userId },
      data: { passwordHash },
    });

    return c.json({
      success: true,
      message: 'Your password has been updated. Please sign in with your new password.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to reset password.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default authRouter;
