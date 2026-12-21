import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import type { AppDb } from './db/client.js';
import { createAuthRouter } from './routes/auth.js';
import { createPublicRouter } from './routes/public.js';
import { createCashierRouter } from './routes/cashier.js';
import { createOwnerRouter } from './routes/owner.js';
import { createAdminRouter } from './routes/admin.js';
import { finalizeApprovedPayment, verifyRazorpaySignature } from './adapters/payments.js';
import { newId } from './lib/crypto.js';

export function createApp(db: AppDb) {
  const app = express();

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

  // Razorpay webhook needs raw body string for HMAC-SHA256 verification
  app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json' }), (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'tableback_sandbox_webhook_secret';
    const signature = (req.headers['x-razorpay-signature'] as string) || '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);

    if (!verifyRazorpaySignature(rawBody, signature, secret)) {
      res.status(401).json({ error: { code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Invalid HMAC signature' } });
      return;
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    };
    const orderId = payload?.payload?.payment?.entity?.order_id;
    const payId = payload?.payload?.payment?.entity?.id;

    if (orderId) {
      const row = db.prepare('SELECT id FROM payments WHERE razorpay_order_id = ?').get(orderId) as { id: string } | undefined;
      if (row) {
        finalizeApprovedPayment(db, row.id, {
          actorRole: 'razorpay_webhook',
          razorpayPaymentId: payId,
        });
      }
    }

    db.prepare("INSERT INTO audit_logs (id, actor_role, action, details_json, created_at) VALUES (?, 'razorpay_webhook', ?, ?, ?)").run(
      newId('aud'), payload.event || 'webhook', rawBody.slice(0, 500), new Date().toISOString()
    );
    res.json({ ok: true });
  });

  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'tableback-api', mode: process.env.NODE_ENV || 'development' });
  });

  app.get('/api/demo/directory', (_req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
      res.status(404).json({ error: { code: 'DISABLED', message: 'Demo directory disabled in production' } });
      return;
    }
    const cafes = db
      .prepare('SELECT slug, name, city, plan_tier as planTier, accent_color as accentColor, logo_initials as logoInitials FROM cafes ORDER BY created_at ASC')
      .all();
    res.json({
      demoMode: true,
      cafes,
      hints: {
        brewbean: { ownerPin: '1234', cashierPin: '0000' },
        chaihub: { ownerPin: '2222', cashierPin: '0000' },
        crumbcrust: { ownerPin: '3333', cashierPin: '0000' },
        admin: {
          email: process.env.ADMIN_EMAIL || 'admin@tableback.in',
          password: process.env.ADMIN_PASSWORD || 'TableBackAdmin@2026',
        },
      },
    });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/public', createPublicRouter(db));
  app.use('/api/cashier', createCashierRouter(db));
  app.use('/api/owner', createOwnerRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  // Global error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[TableBack API Error]', err.message);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } });
  });

  return app;
}
