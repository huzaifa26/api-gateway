const axios = require('axios');
const config = require('../config');
const { prisma } = require('../db/client');

const PII_PATTERNS = [
  { type: 'email', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, replacement: '[EMAIL]' },
  { type: 'phone', regex: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, replacement: '[PHONE]' },
  { type: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '[SSN]' },
  { type: 'credit_card', regex: /\b(?:\d[ -]*?){13,16}\b/g, replacement: '[CARD]' },
];

const TOXIC_PATTERNS = [
  /\b(kill yourself|kys)\b/i,
  /\b(hate\s+(all\s+)?(jews|muslims|blacks|whites|gays))\b/i,
  /\b(bomb|shoot up)\s+(the\s+)?(school|mosque|church)\b/i,
];

async function audit(apiKeyId, detectionType, action, metadata = {}) {
  await prisma.guardAuditLog.create({
    data: {
      apiKeyId: apiKeyId || null,
      detectionType,
      action,
      metadata,
    },
  });
}

function scrubPiiLocal(text) {
  let scrubbed = text;
  const detected = [];

  for (const { type, regex, replacement } of PII_PATTERNS) {
    if (regex.test(scrubbed)) {
      detected.push(type);
      scrubbed = scrubbed.replace(regex, replacement);
    }
    regex.lastIndex = 0;
  }

  return { scrubbed, detected };
}

async function scrubPiiWithPresidio(text) {
  if (!config.presidioUrl) {
    return scrubPiiLocal(text);
  }

  try {
    const { data } = await axios.post(
      `${config.presidioUrl}/analyze`,
      { text, language: 'en' },
      { timeout: 5000 }
    );

    const types = (data?.entities || data || [])
      .map((e) => e.entity_type || e.type)
      .filter(Boolean);

    const { scrubbed } = scrubPiiLocal(text);
    return { scrubbed, detected: [...new Set(types)] };
  } catch {
    return scrubPiiLocal(text);
  }
}

function checkToxicity(text) {
  for (const pattern of TOXIC_PATTERNS) {
    if (pattern.test(text)) {
      return { toxic: true, pattern: pattern.source };
    }
  }
  return { toxic: false };
}

async function processMessages(messages, apiKeyId) {
  const userText = (messages || [])
    .filter((m) => m.role === 'user')
    .map((m) => m.content || '')
    .join('\n');

  const toxicity = checkToxicity(userText);
  if (toxicity.toxic) {
    await audit(apiKeyId, 'toxicity', 'blocked', {
      pattern: toxicity.pattern,
    });
    const err = new Error('Prompt blocked by content policy');
    err.status = 400;
    err.type = 'content_policy_violation';
    throw err;
  }

  const { scrubbed, detected } = await scrubPiiWithPresidio(userText);

  if (detected.length) {
    await audit(apiKeyId, 'pii', 'scrubbed', {
      types: detected,
      count: detected.length,
    });
  }

  if (!detected.length) {
    return messages;
  }

  return messages.map((m) => {
    if (m.role !== 'user') return m;
    return { ...m, content: scrubbed };
  });
}

module.exports = { processMessages, scrubPiiLocal, checkToxicity, audit };
