const ollama = require('./ollama');
const groq = require('./groq');
const openai = require('./openai');
const anthropic = require('./anthropic');

const providers = { ollama, groq, openai, anthropic };

function getProvider(name) {
  return providers[name];
}

module.exports = { providers, getProvider, ollama, groq };
