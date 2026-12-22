import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load server/.env first so backend-specific credentials take precedence, then root .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production environment');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wanderwise_ai',
  jwtSecret: process.env.JWT_SECRET || 'wanderwise_dev_only_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProduction,
  payzoplusMerchantId: process.env.PAYZOPLUS_MERCHANT_ID || '',
  payzoplusApiKey: process.env.PAYZOPLUS_API_KEY || '',
  payzoplusSecretKey: process.env.PAYZOPLUS_SECRET_KEY || '',
  payzoplusBaseUrl: process.env.PAYZOPLUS_BASE_URL || 'https://sandbox.payzoplus.com/v1',
  payzoplusCheckoutUrl:
    process.env.PAYZOPLUS_CHECKOUT_URL || 'https://checkout.payzoplus.com/v1/pay',
  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  adminName: process.env.ADMIN_NAME || 'WanderWise Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@wanderwise.ai',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@WanderWise123',
};
