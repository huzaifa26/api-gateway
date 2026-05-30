const axios = require('axios');
const config = require('../config');
const { setProviderHeader, extractUsage } = require('./base');

const client = axios.create({
  baseURL: config.openai.baseUrl,
  timeout: 120_000,
  headers: {
    Authorization: config.openai.apiKey
      ? `Bearer ${config.openai.apiKey}`
      : undefined,
  },
});

async function isAvailable() {
  return Boolean(config.openai.apiKey);
}

async function chatCompletions(body, res) {
  if (!config.openai.apiKey) {
    const err = new Error('OpenAI API key not configured');
    err.status = 503;
    throw err;
  }

  const payload = {
    ...body,
    model: body.model || config.openai.model,
  };
  const stream = Boolean(payload.stream);

  const response = await client.post('/chat/completions', payload, {
    responseType: stream ? 'stream' : 'json',
    headers: { 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });

  if (stream) {
    res.status(response.status);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    setProviderHeader(res, 'openai');
    response.data.pipe(res);
    return { provider: 'openai', stream: true };
  }

  setProviderHeader(res, 'openai');
  const data = response.data;
  res.status(response.status).json(data);

  return {
    data,
    provider: 'openai',
    usage: extractUsage(data, body.messages),
  };
}

module.exports = {
  name: 'openai',
  chatCompletions,
  isAvailable,
  client,
};
