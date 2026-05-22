const config = require('./config');
const { createApp } = require('./app');
const { connectDb, disconnectDb } = require('./db/client');
const { connectRedis, disconnectRedis } = require('./db/redis');
const { initTelemetry, shutdownTelemetry } = require('./middleware/telemetry');

async function main() {
  await initTelemetry();
  await connectDb();
  await connectRedis();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`AI Gateway listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close();
    await disconnectRedis();
    await disconnectDb();
    await shutdownTelemetry();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
