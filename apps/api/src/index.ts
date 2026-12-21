import 'dotenv/config';
import { getDb } from './db/client.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const db = getDb();
seedDatabase(db);

const app = createApp(db);

app.listen(PORT, () => {
  console.log(`\n  TableBack API running on http://localhost:${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/api/health\n`);
});
