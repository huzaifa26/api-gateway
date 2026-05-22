/**
 * @typedef {object} ChatResult
 * @property {object} data - OpenAI-compatible completion body
 * @property {string} provider
 * @property {boolean} [stream]
 */

/**
 * @typedef {object} Provider
 * @property {string} name
 * @property {() => Promise<boolean>} [isAvailable]
 * @property {(body: object, res: import('express').Response) => Promise<ChatResult|void>} chatCompletions
 */

function setProviderHeader(res, provider) {
  res.setHeader('X-Gateway-Provider', provider);
}

function estimateTokens(text = '') {
  return Math.ceil(String(text).length / 4);
}

function extractUsage(data, messages) {
  const usage = data?.usage;
  if (usage) {
    return {
      promptTokens: usage.prompt_tokens || 0,
      completionTokens: usage.completion_tokens || 0,
      totalTokens: usage.total_tokens || 0,
    };
  }

  const promptText = (messages || [])
    .map((m) => m.content || '')
    .join(' ');
  const completionText =
    data?.choices?.[0]?.message?.content ||
    data?.choices?.[0]?.text ||
    '';

  const promptTokens = estimateTokens(promptText);
  const completionTokens = estimateTokens(completionText);

  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };
}

module.exports = { setProviderHeader, estimateTokens, extractUsage };
