const AppError = require('../utils/AppError');

const validRoles = new Set(['admin', 'user']);

function restrictTo(...roles) {
  const allowedRoles = roles.flat();

  if (allowedRoles.length === 0 || allowedRoles.some((role) => !validRoles.has(role))) {
    throw new TypeError('restrictTo membutuhkan satu atau lebih role yang valid.');
  }

  return function roleRestriction(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Autentikasi diperlukan.', 401, 'AUTHENTICATION_REQUIRED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Role ini tidak memiliki izin untuk mengakses resource.', 403, 'FORBIDDEN'));
    }

    return next();
  };
}

module.exports = restrictTo;
