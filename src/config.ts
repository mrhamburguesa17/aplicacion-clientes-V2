import 'dotenv/config';

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  appName: process.env.APP_NAME ?? 'mrh-api',
  version: process.env.APP_VERSION ?? '0.1.0',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
};
