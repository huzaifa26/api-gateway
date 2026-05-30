const { Router } = require('express');
const { chatWithFallback } = require('../services/fallback');
const { selectProviderChain } = require('../services/router');
const { processMessages } = require('../services/guard');
const { checkRateLimit } = require('../services/rateLimiter');
const {
  buildPromptText,
  findSimilar,
  store,
  toOpenAIResponse,
} = require('../services/cache');
const { logUsage } = require('../services/usage');
const { extractUsage } = require('../providers/base');
const metrics = require('../middleware/metrics');

const router = Router();

router.post('/chat/completions', async (req, res, next) => {
  const start = Date.now();

  try {
    if (!req.body?.messages?.length) {
      return res.status(400).json({
        error: {
          message: 'messages is required and must be a non-empty array',
          type: 'invalid_request_error',
        },
      });
    }

    const rate = await checkRateLimit(req.apiKey);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfter));
      return res.status(429).json({
        error: {
          message: 'Rate limit exceeded',
          type: 'rate_limit_error',
        },
      });
    }

    const messages = await processMessages(req.body.messages, req.apiKey.id);
    const body = { ...req.body, messages };
    const promptText = buildPromptText(messages);

    if (!body.stream) {
      const cached = await findSimilar(promptText);
      if (cached) {
        const data = toOpenAIResponse(cached, body.model);
        res.setHeader('X-Gateway-Provider', 'cache');
        res.setHeader('X-Gateway-Cache', 'HIT');
        res.status(200).json(data);

        await logUsage({
          apiKeyId: req.apiKey.id,
          provider: 'cache',
          model: body.model,
          usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
          latencyMs: Date.now() - start,
          cached: true,
        });
        return;
      }
      metrics.recordCacheMiss();
    }

    const chain = selectProviderChain(req.apiKey, messages);
    const result = await chatWithFallback(body, res, chain);

    if (result?.stream) {
      return;
    }

    if (!result?.provider) {
      return;
    }

    const usage =
      result?.usage || extractUsage(result?.data, messages);

    if (!body.stream && result?.data) {
      const content = result.data?.choices?.[0]?.message?.content;
      if (content) {
        await store(promptText, content, result.provider);
      }
    }

    metrics.recordTokens(result.provider, usage);
    await logUsage({
      apiKeyId: req.apiKey.id,
      provider: result.provider,
      model: body.model,
      usage,
      latencyMs: Date.now() - start,
      cached: false,
    });
  } catch (err) {
    if (err.type === 'content_policy_violation') {
      metrics.recordGuardBlock('toxicity');
    }
    next(err);
  }
});

module.exports = router;
