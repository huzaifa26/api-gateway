const axios = require('axios');
const config = require('../config');
const { setProviderHeader, extractUsage } = require('./base');

const client = axios.create({
  baseURL: config.anthropic.baseUrl,
  timeout: 120_000,
  headers: {
    'x-api-key': config.anthropic.apiKey || undefined,
    'anthropic-version': '2023-06-01',
    'Content-Type': 'application/json',
  },
});

function toAnthropicMessages(messages) {
  const systemParts = [];
  const anthropicMessages = [];

  for (const msg of messages || []) {
    if (msg.role === 'system') {
      systemParts.push(msg.content || '');
      continue;
    }
    anthropicMessages.push({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content || '',
    });
  }

  return {
    system: systemParts.length ? systemParts.join('\n') : undefined,
    messages: anthropicMessages,
  };
}

function toOpenAIFormat(anthropicBody, model) {
  const textBlock = (anthropicBody.content || []).find((c) => c.type === 'text');
  const content = textBlock?.text || '';
  const usage = anthropicBody.usage || {};

  const data = {
    id: anthropicBody.id || `chatcmpl-${Date.now()}`,
    object: 'chat.completion',
    model: anthropicBody.model || model,
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content },
        finish_reason: anthropicBody.stop_reason || 'stop',
      },
    ],
    usage: {
      prompt_tokens: usage.input_tokens || 0,
      completion_tokens: usage.output_tokens || 0,
      total_tokens: (usage.input_tokens || 0) + (usage.output_tokens || 0),
    },
  };

  return { data, usage: extractUsage(data) };
}

async function isAvailable() {
  return Boolean(config.anthropic.apiKey);
}

async function chatCompletions(body, res) {
  if (!config.anthropic.apiKey) {
    const err = new Error('Anthropic API key not configured');
    err.status = 503;
    throw err;
  }

  if (body.stream) {
    const err = new Error('Anthropic streaming is not supported yet');
    err.status = 501;
    throw err;
  }

  const { system, messages } = toAnthropicMessages(body.messages);
  const payload = {
    model: body.model || config.anthropic.model,
    max_tokens: body.max_tokens || 1024,
    messages,
  };
  if (system) {
    payload.system = system;
  }

  const response = await client.post('/messages', payload, {
    validateStatus: () => true,
  });

  const { data, usage } = toOpenAIFormat(response.data, payload.model);
  setProviderHeader(res, 'anthropic');
  res.status(response.status).json(data);

  return {
    data,
    provider: 'anthropic',
    usage,
  };
}

module.exports = {
  name: 'anthropic',
  chatCompletions,
  isAvailable,
  client,
  toAnthropicMessages,
  toOpenAIFormat,
};
