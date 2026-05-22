const { randomUUID } = require('crypto');
const config = require('../config');
const { prisma } = require('../db/client');
const { embed, toVectorLiteral } = require('./embedder');
const metrics = require('../middleware/metrics');

function buildPromptText(messages) {
  return (messages || [])
    .map((m) => `${m.role}: ${m.content || ''}`)
    .join('\n');
}

async function findSimilar(promptText) {
  const embedding = await embed(promptText);
  if (!embedding) {
    return null;
  }

  const vector = toVectorLiteral(embedding);
  const threshold = config.cacheSimilarityThreshold;

  const rows = await prisma.$queryRawUnsafe(
    `SELECT id, "responseText", "provider", 1 - (embedding <=> $1::vector) AS similarity
     FROM "PromptCache"
     WHERE embedding IS NOT NULL
       AND 1 - (embedding <=> $1::vector) >= $2
     ORDER BY embedding <=> $1::vector
     LIMIT 1`,
    vector,
    threshold
  );

  if (!rows?.length) {
    return null;
  }

  const hit = rows[0];
  await prisma.promptCache.update({
    where: { id: hit.id },
    data: { hitCount: { increment: 1 }, accessedAt: new Date() },
  });

  metrics.recordCacheHit();
  return hit;
}

async function store(promptText, responseText, provider) {
  const embedding = await embed(promptText);
  const id = randomUUID();

  if (!embedding) {
    await prisma.promptCache.create({
      data: { id, promptText, responseText, provider },
    });
    return;
  }

  const vector = toVectorLiteral(embedding);
  await prisma.$executeRawUnsafe(
    `INSERT INTO "PromptCache" (id, "promptText", "responseText", provider, embedding, "hitCount", "createdAt", "accessedAt")
     VALUES ($1, $2, $3, $4, $5::vector, 0, NOW(), NOW())`,
    id,
    promptText,
    responseText,
    provider,
    vector
  );
}

function toOpenAIResponse(cached, model) {
  return {
    id: `chatcmpl-cache-${cached.id}`,
    object: 'chat.completion',
    model: model || 'cached',
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content: cached.responseText },
        finish_reason: 'stop',
      },
    ],
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    cached: true,
  };
}

module.exports = { buildPromptText, findSimilar, store, toOpenAIResponse };
