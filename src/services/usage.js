const config = require('../config');
const { prisma } = require('../db/client');

function estimateCost(provider, usage) {
  const rates = config.pricing[provider] || config.pricing.ollama;
  return (
    (usage.promptTokens || 0) * rates.input +
    (usage.completionTokens || 0) * rates.output
  );
}

async function logUsage({
  apiKeyId,
  provider,
  model,
  usage,
  latencyMs,
  cached = false,
}) {
  const cost = cached ? 0 : estimateCost(provider, usage);

  await prisma.$transaction([
    prisma.usageLog.create({
      data: {
        apiKeyId,
        provider,
        model,
        promptTokens: usage.promptTokens,
        completionTokens: usage.completionTokens,
        totalTokens: usage.totalTokens,
        latencyMs,
        cached,
        estimatedCostUsd: cost,
      },
    }),
    prisma.apiKey.update({
      where: { id: apiKeyId },
      data: { monthlySpendUsd: { increment: cost } },
    }),
  ]);

  return cost;
}

async function getCostAnalytics(apiKeyId, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await prisma.usageLog.findMany({
    where: { apiKeyId, createdAt: { gte: since } },
    select: {
      provider: true,
      estimatedCostUsd: true,
      totalTokens: true,
      cached: true,
      createdAt: true,
    },
  });

  const byProvider = {};
  let totalCost = 0;
  let totalTokens = 0;
  let cacheHits = 0;

  for (const log of logs) {
    totalCost += log.estimatedCostUsd;
    totalTokens += log.totalTokens;
    if (log.cached) cacheHits += 1;
    byProvider[log.provider] = byProvider[log.provider] || {
      cost: 0,
      tokens: 0,
      requests: 0,
    };
    byProvider[log.provider].cost += log.estimatedCostUsd;
    byProvider[log.provider].tokens += log.totalTokens;
    byProvider[log.provider].requests += 1;
  }

  const cacheSavings = logs
    .filter((l) => l.cached)
    .reduce((sum, l) => sum + l.totalTokens * config.pricing.groq.input, 0);

  return {
    periodDays: days,
    totalCostUsd: totalCost,
    totalTokens,
    totalRequests: logs.length,
    cacheHits,
    cacheHitRate: logs.length ? cacheHits / logs.length : 0,
    estimatedCacheSavingsUsd: cacheSavings,
    byProvider,
  };
}

async function getUsageAnalytics(apiKeyId, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const grouped = await prisma.$queryRaw`
    SELECT DATE("createdAt") as date,
           COUNT(*)::int as requests,
           SUM("totalTokens")::int as tokens,
           AVG("latencyMs")::float as avg_latency_ms,
           SUM(CASE WHEN cached THEN 1 ELSE 0 END)::int as cache_hits
    FROM "UsageLog"
    WHERE "apiKeyId" = ${apiKeyId}
      AND "createdAt" >= ${since}
    GROUP BY DATE("createdAt")
    ORDER BY date ASC
  `;

  return { periodDays: days, daily: grouped };
}

module.exports = { logUsage, estimateCost, getCostAnalytics, getUsageAnalytics };
