import { createApp } from './app.js';
import { env } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

async function bootstrap() {
  await runMigrations();
  await seedDatabase();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`BharatSkill-Grid API running on http://localhost:${env.port}/api/v1`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start BharatSkill-Grid backend:', err);
  process.exit(1);
});
