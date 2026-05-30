require('dotenv').config();

const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  adminApiKey: process.env.ADMIN_API_KEY || '',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://gateway:gateway@localhost:5432/gateway',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  cacheSimilarityThreshold: Number(process.env.CACHE_SIMILARITY_THRESHOLD) || 0.92,
  skipEmbedder: process.env.SKIP_EMBEDDER === 'true' || process.env.NODE_ENV === 'test',
  presidioUrl: process.env.PRESIDIO_URL || '',
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3',
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
    model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1',
    model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-20241022',
  },
  pricing: {
    groq: { input: 0.00000005, output: 0.00000008 },
    ollama: { input: 0, output: 0 },
    openai: { input: 0.0000025, output: 0.00001 },
    anthropic: { input: 0.000003, output: 0.000015 },
  },
  routing: {
    complexTokenThreshold: Number(process.env.COMPLEX_TOKEN_THRESHOLD) || 500,
  },
};

module.exports = config;
