import 'dotenv/config';
import { getDb } from './db/client.js';
import { seedDatabase } from './db/seed.js';
import { createApp, getInFlightRequests } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const db = getDb();
seedDatabase(db);

const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`\n  TableBack Meta WhatsApp Cloud API running on http://localhost:${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/healthz\n`);
});

// Graceful shutdown: drain active requests before closing DB so updates never corrupt credits
let shuttingDown = false;
function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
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
