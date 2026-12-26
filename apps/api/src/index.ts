import 'dotenv/config';
import { getDb } from './db/client.js';
import { seedDatabase } from './db/seed.js';
import { createApp, getInFlightRequests } from './app.js';
import { getSystemSetting } from './services/creditGate.js';
import { runScheduledJobs } from './services/scheduler.js';

const PORT = Number(process.env.PORT || 4000);
const db = getDb();
seedDatabase(db);

const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`\n  TableBack Meta WhatsApp Cloud API running on http://localhost:${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/healthz\n`);
});

// Safe idempotent in-process daily IST scheduler (runs once per day at or after 09:00 IST)
let autoSchedulerTimer: NodeJS.Timeout | null = null;
const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
if (!isTestEnv) {
  const tickDailyScheduler = async () => {
    try {
      const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
      const istHour = istNow.getUTCHours();
      if (istHour < 9) return;
      const todayIST = istNow.toISOString().slice(0, 10);

      let shouldRun = false;
      db.exec('BEGIN IMMEDIATE');
      try {
        const lastDate = getSystemSetting(db, 'last_auto_scheduler_ist_date', '');
        if (lastDate !== todayIST) {
          db.prepare(
            `INSERT INTO system_settings (key, value, updated_at)
             VALUES ('last_auto_scheduler_ist_date', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          ).run(todayIST, new Date().toISOString());
          shouldRun = true;
        }
        db.exec('COMMIT');
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore
        }
        throw err;
      }

      if (shouldRun) {
        const summary = await runScheduledJobs(db, { dryRun: false });
        console.log(
          `[TableBack] Daily IST scheduler (${todayIST}) ran: eligible=${summary.eligibleCount}, sent=${summary.sentCount}, failed=${summary.failedCount}, skipped=${summary.skippedDuplicateCount}`
        );
      }
    } catch (err) {
      console.error('[TableBack] Daily IST scheduler error:', err);
    }
  };

  autoSchedulerTimer = setInterval(() => {
    void tickDailyScheduler();
  }, 15 * 60 * 1000);
  autoSchedulerTimer.unref();
}

// Graceful shutdown: drain active requests before closing DB so updates never corrupt credits
let shuttingDown = false;
function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (autoSchedulerTimer) {
    clearInterval(autoSchedulerTimer);
    autoSchedulerTimer = null;
  }
  console.log(`[TableBack] ${signal} received — draining ${getInFlightRequests()} active request(s)...`);

  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
    console.log('[TableBack] Shutdown complete.');
    process.exit(0);
  });

  const maxWait = setTimeout(() => {
    console.warn('[TableBack] Graceful drain timeout reached — exiting.');
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  }, 15_000);
  maxWait.unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
