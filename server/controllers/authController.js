import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/auth.js';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    phone: z
      .string()
      .trim()
      .min(7, 'Please enter a valid phone number')
      .max(20),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Conditions' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);

  const existing = await User.findOne({ email: data.email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  // Role is always locked to 'user' on public registration
  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    passwordHash,
    role: 'user',
    authProvider: 'local',
  });

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(data.password))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account has been deactivated. Please contact support.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Logged in successfully',
    token,
    user: user.toSafeJSON(),
  });
});

export const googleLogin = asyncHandler(async (req, res) => {
  if (!env.googleClientId) {
    throw new AppError(
      'Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID).',
      501,
      'GOOGLE_NOT_CONFIGURED'
    );
  }

  const { idToken } = z.object({ idToken: z.string().min(10) }).parse(req.body);

  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  if (!response.ok) {
    throw new AppError('Invalid Google token', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const payload = await response.json();
  if (payload.aud !== env.googleClientId || payload.email_verified !== 'true') {
    throw new AppError('Google token verification failed', 401, 'GOOGLE_AUTH_FAILED');
  }

  const email = String(payload.email).toLowerCase();
  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      avatar: payload.picture || '',
      googleId: payload.sub,
      authProvider: 'google',
      role: 'user',
    });
  } else if (!user.isActive) {
    throw new AppError('Your account has been deactivated.', 403, 'ACCOUNT_INACTIVE');
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
    googleAuthEnabled: Boolean(env.googleClientId),
  });
});

export const getAuthConfig = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    googleAuthEnabled: Boolean(env.googleClientId),
    googleClientId: env.googleClientId || null,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().min(7).max(20).optional(),
  });
  const data = schema.parse(req.body);

  if (data.name) req.user.name = data.name;
  if (data.phone !== undefined) req.user.phone = data.phone;
  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: req.user.toSafeJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = z
    .object({ email: z.string().trim().email().toLowerCase() })
    .parse(req.body);

  const user = await User.findOne({ email });
  // Always return uniform response to avoid email enumeration
  if (user && user.authProvider === 'local') {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    if (!env.isProduction) {
      console.info(`[Dev Password Reset] Token generated for ${email}: ${rawToken}`);
    }
  }

  res.json({
    success: true,
    message:
      'If an account exists for that email, password reset instructions have been initiated. Please check your inbox or contact support.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const schema = z.object({
    token: z.string().min(10),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include an uppercase letter')
      .regex(/[0-9]/, 'Password must include a number'),
  });
  const { token, password } = schema.parse(req.body);
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt +passwordHash');

  if (!user) {
    throw new AppError('Invalid or expired password reset token', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});
