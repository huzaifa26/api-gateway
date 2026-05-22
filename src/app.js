const express = require('express');
const morgan = require('morgan');
const healthRouter = require('./routes/health');
const keysRouter = require('./routes/keys');
const proxyRouter = require('./routes/proxy');
const analyticsRouter = require('./routes/analytics');
const { auth } = require('./middleware/auth');
const { metricsMiddleware, register } = require('./middleware/metrics');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(morgan('combined'));
  app.use(express.json({ limit: '2mb' }));
  app.use(metricsMiddleware);

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  app.use(healthRouter);
  app.use(auth);
  app.use(keysRouter);
  app.use('/v1', proxyRouter);
  app.use(analyticsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
