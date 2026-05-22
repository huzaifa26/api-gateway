const crypto = require('crypto');
const { prisma } = require('../db/client');
const config = require('../config');

const PUBLIC_PATHS = new Set(['/health', '/metrics']);

function hashKey(rawKey) {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

function generateApiKey() {
  const raw = `gw_${crypto.randomBytes(24).toString('hex')}`;
  return {
    raw,
    hash: hashKey(raw),
    prefix: raw.slice(0, 12),
  };
}

async function auth(req, res, next) {
  if (PUBLIC_PATHS.has(req.path)) {
    return next();
  }

  if (req.path === '/keys' && req.method === 'POST') {
    const adminKey = req.headers['x-admin-key'];
    if (config.adminApiKey && adminKey === config.adminApiKey) {
      return next();
    }
    if (!config.adminApiKey && config.nodeEnv === 'development') {
      return next();
    }
    return res.status(401).json({
      error: { message: 'Admin key required', type: 'authentication_error' },
    });
  }

  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({
      error: { message: 'Missing Bearer token', type: 'authentication_error' },
    });
  }

  const keyHash = hashKey(match[1]);
  const apiKey = await prisma.apiKey.findUnique({ where: { keyHash } });

  if (!apiKey) {
    return res.status(401).json({
      error: { message: 'Invalid API key', type: 'authentication_error' },
    });
  }

  req.apiKey = apiKey;
  next();
}

module.exports = { auth, hashKey, generateApiKey };
