import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { checkDatabaseHealth, type AppDb } from './db/client.js';
import { getEmbeddedSignupPublicConfig, getMetaWaEnv } from './adapters/whatsapp.js';
import { getGlobalWaStatus } from './services/creditGate.js';
import { createAuthRouter } from './routes/auth.js';
import { createPublicRouter } from './routes/public.js';
import { createCashierRouter } from './routes/cashier.js';
import { createOwnerRouter } from './routes/owner.js';
import { createAdminRouter } from './routes/admin.js';
import { createWebhooksRouter } from './routes/webhooks.js';
import { createJobsRouter } from './routes/jobs.js';

let inFlightRequests = 0;

export function getInFlightRequests(): number {
  return inFlightRequests;
}

export function createApp(db: AppDb) {
  const app = express();

  app.set('trust proxy', 1);

  // Track active in-flight requests for graceful zero-corruption shutdown during updates
  app.use((_req, res, next) => {
    inFlightRequests++;
    let decremented = false;
    const done = () => {
      if (!decremented) {
        decremented = true;
        inFlightRequests = Math.max(0, inFlightRequests - 1);
      }
    };
    res.on('finish', done);
    res.on('close', done);
    next();
  });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:5173,https://localhost,http://localhost,capacitor://localhost,https://tableback-cafes.netlify.app,https://tableback-hq.netlify.app'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const capacitorOrigins = new Set(['https://localhost', 'http://localhost', 'capacitor://localhost']);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          capacitorOrigins.has(origin) ||
          process.env.NODE_ENV !== 'production'
        ) {
          callback(null, true);
        } else {
          callback(new Error('CORS blocked'));
        }
      },
      credentials: true,
    })
  );

  app.use(cookieParser());

  // Raw body middleware MUST run BEFORE express.json() for HMAC signature verification
  app.use('/api/webhooks/meta', express.raw({ type: 'application/json', limit: '2mb' }));
  app.use('/api/webhooks/razorpay', express.raw({ type: 'application/json', limit: '2mb' }));

  app.use(express.json({ limit: '5mb' }));

  // Rate limiters
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please wait a minute.' } },
  });
  const publicLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
  });
  const redeemLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many redemption requests. Please wait a moment.' } },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);
  app.use('/api/public', publicLimiter);
  app.use('/api/cashier/redeem', redeemLimiter);

  // 24/7 Health & WhatsApp Guard Monitoring endpoints
  const healthHandler = async (_req: express.Request, res: express.Response) => {
    const dbHealth = await checkDatabaseHealth(db);
    const metaEnv = getMetaWaEnv();
    const embedded = getEmbeddedSignupPublicConfig();
    let globalWa = { paused: false, dailyCap: 10000, sentToday: 0 };
    let connectedCafes = 0;
    try {
      globalWa = getGlobalWaStatus(db);
      const row = db
        .prepare("SELECT COUNT(*) as c FROM cafe_channels WHERE wa_verification_status = 'verified'")
        .get() as { c: number } | undefined;
      connectedCafes = row?.c ?? 0;
    } catch {
      // degraded DB handled below
    }

    const status = dbHealth.ok ? 200 : 503;
    res.status(status).json({
      status: dbHealth.ok ? 'ok' : 'degraded',
      service: 'tableback-api',
      channel: 'meta-whatsapp-cloud-only',
      mode: process.env.NODE_ENV || 'development',
      uptimeSeconds: Math.round(process.uptime()),
      database: dbHealth,
      whatsapp: {
        masterConfigured: metaEnv.missing.length === 0,
        embeddedSignupReady: embedded.enabled,
        creditLineConfigured: Boolean(metaEnv.creditLineId),
        globalPaused: globalWa.paused,
        sentToday: globalWa.sentToday,
        dailyCap: globalWa.dailyCap,
        connectedCafes,
      },
      timestamp: new Date().toISOString(),
    });
  };
  app.get('/healthz', healthHandler);
  app.get('/api/health', healthHandler);

  // Demo directory (strictly disabled in production unless explicitly enabled)
  app.get('/api/demo/directory', (_req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
      res.status(404).json({ error: { code: 'DISABLED', message: 'Demo directory disabled in production' } });
      return;
    }
    const cafes = db
      .prepare('SELECT slug, name, city, plan_tier as planTier, accent_color as accentColor, logo_initials as logoInitials FROM cafes ORDER BY created_at ASC')
      .all();
    res.json({ demoMode: true, cafes });
  });

  // API Routes
  app.use('/api/webhooks', createWebhooksRouter(db));
  app.use('/api/jobs', createJobsRouter(db));
  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/public', createPublicRouter(db));
  app.use('/api/cashier', createCashierRouter(db));
  app.use('/api/owner', createOwnerRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  // Single-origin production hosting: serve built frontend static assets when available
  const webDistCandidates = [
    path.resolve(process.cwd(), '../web/dist'),
    path.resolve(process.cwd(), 'apps/web/dist'),
  ];
  const webDist = webDistCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));
  if (webDist && process.env.SERVE_STATIC !== 'false') {
    app.use(express.static(webDist, { maxAge: '1d' }));
    app.get(/^\/(?!api\/|healthz).*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[TableBack API Error]', err.message);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } });
  });

  return app;
}
