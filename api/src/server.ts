import { createApp } from './app';
import { connectDatabase, syncIndexes } from './config/db';
import { env } from './config/env';

async function main(): Promise<void> {
  await connectDatabase();
  await syncIndexes();
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`PromptToInvoice API listening on :${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (): void => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Failed to start API', err);
  process.exit(1);
});
