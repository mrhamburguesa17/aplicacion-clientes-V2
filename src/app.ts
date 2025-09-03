import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { notFound, errorHandler } from './middlewares/error';
import { prisma } from './db';
import { menuRouter } from './routes/menu';
import { ordersRouter } from './routes/orders';
import { authRouter } from './routes/auth';
import { requireRole, auth } from './middlewares/auth';
import { streamRouter } from './routes/stream';

const app = express();

// Seguridad básica y parsing
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(pinoHttp());

// Rate limit básico (ajustaremos por ruta luego)
const limiter = rateLimit({ windowMs: 60_000, max: 120 }); // 120 req/min por IP
app.use(limiter);

// Rutas de salud y meta
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), version: config.version });
});
app.get('/ready', (_req, res) => {
  // luego validaremos conexión a DB, colas, etc.
  res.json({ ready: true });
});

// Versión API v1 (placeholder)
app.get('/v1', (_req, res) => {
  res.json({ api: 'v1', name: config.appName });
});
// Rutas de negocio
app.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (err) {
    next(err);
  }
});
// API v1
app.use('/v1/menu', menuRouter);
app.use('/v1/orders', ordersRouter);
app.use('/v1/auth', authRouter);
app.use('/v1/stream', streamRouter);



// 404 y errores
app.use(notFound);
app.use(errorHandler);

export { app };
