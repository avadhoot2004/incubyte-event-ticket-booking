import app from './app.js';
import env, { assertJwtSecret } from './config/env.js';
import { connectDB } from './config/db.js';

async function startServer() {
  assertJwtSecret();
  await connectDB(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`Server listening on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
