import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { aiRouter } from './routes/ai.routes';
import { authRouter } from './routes/auth.routes';
import { businessRouter } from './routes/business.routes';
import { customersRouter } from './routes/customers.routes';
import { dashboardRouter } from './routes/dashboard.routes';
import { invoicesRouter } from './routes/invoices.routes';
import { productsRouter } from './routes/products.routes';

export function createApp(): Express {
  const app = express();

  // Behind Render/Railway proxies the client IP lives in X-Forwarded-For.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN ? [env.CLIENT_ORIGIN] : true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // Uploaded logos are served read-only from disk.
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), { index: false }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/business', businessRouter);
  app.use('/api/customers', customersRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/invoices', invoicesRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/ai', aiRouter);

  app.use('/api', (_req, _res, next) => next(Object.assign(new Error('not found'), { status: 404 })));
  app.use(errorHandler);

  return app;
}
