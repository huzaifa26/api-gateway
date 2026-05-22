const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'gateway_http_request_duration_seconds',
  help: 'HTTP request latency',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
  registers: [register],
});

const llmRequests = new client.Counter({
  name: 'gateway_llm_requests_total',
  help: 'LLM requests by provider and status',
  labelNames: ['provider', 'status'],
  registers: [register],
});

const tokensUsed = new client.Counter({
  name: 'gateway_tokens_total',
  help: 'Tokens consumed',
  labelNames: ['provider', 'type'],
  registers: [register],
});

const cacheHits = new client.Counter({
  name: 'gateway_cache_hits_total',
  help: 'Semantic cache hits',
  registers: [register],
});

const cacheMisses = new client.Counter({
  name: 'gateway_cache_misses_total',
  help: 'Semantic cache misses',
  registers: [register],
});

const guardBlocks = new client.Counter({
  name: 'gateway_guard_blocks_total',
  help: 'Prompt guard blocks',
  labelNames: ['type'],
  registers: [register],
});

function metricsMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const duration = Number(process.hrtime.bigint() - start) / 1e9;
    const route = req.route?.path || req.path;
    httpRequestDuration
      .labels(req.method, route, String(res.statusCode))
      .observe(duration);
  });
  next();
}

function recordProviderRequest(provider, status) {
  llmRequests.labels(provider, status).inc();
}

function recordTokens(provider, usage) {
  tokensUsed.labels(provider, 'prompt').inc(usage.promptTokens || 0);
  tokensUsed.labels(provider, 'completion').inc(usage.completionTokens || 0);
}

function recordCacheHit() {
  cacheHits.inc();
}

function recordCacheMiss() {
  cacheMisses.inc();
}

function recordGuardBlock(type) {
  guardBlocks.labels(type).inc();
}

module.exports = {
  register,
  metricsMiddleware,
  recordProviderRequest,
  recordTokens,
  recordCacheHit,
  recordCacheMiss,
  recordGuardBlock,
};
