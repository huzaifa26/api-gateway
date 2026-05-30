const axios = require('axios');
const config = require('../config');
const { setProviderHeader, extractUsage } = require('./base');

const client = axios.create({
  baseURL: config.groq.baseUrl,
  timeout: 120_000,
  headers: {
    Authorization: config.groq.apiKey ? `Bearer ${config.groq.apiKey}` : undefined,
  },
});

async function isAvailable() {
  return Boolean(config.groq.apiKey);
}

async function chatCompletions(body, res) {
  if (!config.groq.apiKey) {
    const err = new Error('Groq API key not configured');
    err.status = 503;
    throw err;
  }

  const payload = {
    ...body,
    model: body.model || config.groq.model,
  };
  const stream = Boolean(payload.stream);

  const response = await client.post('/chat/completions', payload, {
    responseType: stream ? 'stream' : 'json',
    headers: { 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });

  if (response.status >= 400) {
    response.data?.destroy?.();
    const data = stream ? null : response.data;
    const err = new Error(
      data?.error?.message || `Groq request failed (${response.status})`
    );
    err.status = response.status;
    throw err;
  }

  if (stream) {
    res.status(response.status);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    setProviderHeader(res, 'groq');
    response.data.pipe(res);
    return { provider: 'groq', stream: true };
  }

  setProviderHeader(res, 'groq');
  const data = response.data;
  res.status(response.status).json(data);

  return {
    data,
    provider: 'groq',
    usage: extractUsage(data, body.messages),
  };
}

module.exports = {
  name: 'groq',
  chatCompletions,
  isAvailable,
  client,
};
