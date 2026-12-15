const AppError = require('../utils/AppError');

function notFound(_req, _res, next) {
  next(new AppError('Endpoint tidak ditemukan.', 404, 'NOT_FOUND'));
}

module.exports = notFound;
