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

  const chain = ['groq', 'ollama'];

  if (isComplexPrompt(messages)) {
    if (config.openai?.apiKey) {
      return ['openai', ...chain];
    }
    if (config.anthropic?.apiKey) {
      return ['anthropic', ...chain];
    }
  }

  return chain;
}

/**
 * Maps the client-facing model (e.g. llama3) to each provider's real model name.
 */
function selectModel(requestedModel, provider) {
  const byProvider = {
    groq: config.groq.model,
    ollama: config.ollama.model,
    openai: config.openai.model,
    anthropic: config.anthropic.model,
  };

  const gatewayDefault = config.ollama.model;
  if (!requestedModel || requestedModel === gatewayDefault) {
    return byProvider[provider] || requestedModel || gatewayDefault;
  }

  return requestedModel;
}

module.exports = {
  isComplexPrompt,
  isBudgetExhausted,
  selectProviderChain,
  selectModel,
  countMessageTokens,
};
