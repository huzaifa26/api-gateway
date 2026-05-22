const axios = require('axios');
const config = require('../config');
const { setProviderHeader, extractUsage } = require('./base');

const client = axios.create({
  baseURL: config.ollama.baseUrl,
  timeout: 120_000,
});

async function isAvailable() {
  try {
    await client.get('/api/tags', { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

async function chatCompletions(body, res) {
  const payload = {
    ...body,
    model: body.model || config.ollama.model,
  };
  const stream = Boolean(payload.stream);

  const response = await client.post('/v1/chat/completions', payload, {
    responseType: stream ? 'stream' : 'json',
    headers: { 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });

  if (stream) {
    res.status(response.status);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    setProviderHeader(res, 'ollama');
    response.data.pipe(res);
    return { provider: 'ollama', stream: true };
  }

  setProviderHeader(res, 'ollama');
  const data = response.data;
  res.status(response.status).json(data);

  return {
    data,
    provider: 'ollama',
    usage: extractUsage(data, body.messages),
  };
}

module.exports = {
  name: 'ollama',
  chatCompletions,
  isAvailable,
  client,
};
