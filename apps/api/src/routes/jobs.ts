import { Router } from 'express';
import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';
import { apiError } from '../lib/auth.js';
import { runScheduledJobs } from '../services/scheduler.js';

function verifyCronSecret(provided: string | undefined): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected || !provided) return false;
  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createJobsRouter(db: AppDb): Router {
  const router = Router();

  /**
   * Protected external HTTP cron endpoint (Cloud Scheduler / cron-job.org).
   * Header required: x-cron-secret: <CRON_SECRET>
   */
  router.post('/run-scheduled', async (req, res) => {
    const expected = process.env.CRON_SECRET?.trim();
    if (!expected) {
      apiError(res, 503, 'MISSING_CREDENTIAL', 'CRON_SECRET is not configured on the server.');
      return;
    }

    const headerSecret = (req.headers['x-cron-secret'] as string | undefined) || '';
    if (!verifyCronSecret(headerSecret)) {
      apiError(res, 401, 'INVALID_CRON_SECRET', 'Invalid or missing x-cron-secret header.');
      return;
    }

    const dryRun = Boolean(req.body?.dryRun);
    const cafeId = typeof req.body?.cafeId === 'string' ? req.body.cafeId : undefined;
    const summary = await runScheduledJobs(db, { dryRun, cafeId });
    res.json({ ok: true, ...summary });
  });

  return router;
}
