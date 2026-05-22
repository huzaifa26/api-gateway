const metrics = require('./metrics');

function notFound(_req, res) {
  res.status(404).json({
    error: { message: 'Not found', type: 'not_found_error' },
  });
}

function errorHandler(err, _req, res, _next) {
  const status = err.status || err.response?.status || 502;
  const type = err.type || 'gateway_error';
  const message =
    err.response?.data?.error?.message ||
    err.message ||
    'Upstream provider error';

  console.error('[gateway]', status, message);
  metrics.recordProviderRequest('gateway', 'error');

  if (res.headersSent) {
    return res.end();
  }

  res.status(status).json({
    error: { message, type },
  });
}

module.exports = { notFound, errorHandler };
