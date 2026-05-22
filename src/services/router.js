const config = require('../config');
const { estimateTokens } = require('../providers/base');

const CODE_MATH_PATTERN =
  /```|function\s+\w+|class\s+\w+|import\s+|def\s+\w+|SELECT\s+|integrate|derivative|solve|equation|\$\$?|\\frac/i;

function countMessageTokens(messages) {
  const text = (messages || []).map((m) => m.content || '').join(' ');
  return estimateTokens(text);
}

function isComplexPrompt(messages) {
  const text = (messages || []).map((m) => m.content || '').join('\n');
  const tokens = countMessageTokens(messages);
  return (
    tokens >= config.routing.complexTokenThreshold ||
    CODE_MATH_PATTERN.test(text)
  );
}

function isBudgetExhausted(apiKey) {
  return apiKey.monthlySpendUsd >= apiKey.monthlyBudgetUsd;
}

/**
 * Returns ordered provider chain for this request.
 */
function selectProviderChain(apiKey, messages) {
  if (isBudgetExhausted(apiKey)) {
    return ['ollama'];
  }

  if (isComplexPrompt(messages)) {
    return ['groq', 'ollama'];
  }

  return ['groq', 'ollama'];
}

function selectModel(messages, provider) {
  if (provider === 'groq') {
    return config.groq.model;
  }
  return config.ollama.model;
}

module.exports = {
  isComplexPrompt,
  isBudgetExhausted,
  selectProviderChain,
  selectModel,
  countMessageTokens,
};
