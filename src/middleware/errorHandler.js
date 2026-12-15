function getStatusCode(error) {
  const candidate = Number(error.statusCode || error.status || 500);
  return Number.isInteger(candidate) && candidate >= 400 && candidate <= 599
    ? candidate
    : 500;
}

function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = getStatusCode(error);
  let code = typeof error.code === 'string' ? error.code : 'REQUEST_ERROR';
  let message = error.message || 'Permintaan tidak dapat diproses.';

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Format JSON request tidak valid.';
  }

  if (statusCode >= 500) {
    code = 'INTERNAL_SERVER_ERROR';
    message = 'Terjadi kesalahan pada server.';
    console.error('Global error handler:', error.name || 'Error', statusCode);
  }

  return res.status(statusCode).json({
    status: 'error',
    code,
    message,
  });
}

module.exports = errorHandler;
