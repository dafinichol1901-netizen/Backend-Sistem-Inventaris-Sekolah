const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const authenticate = catchAsync(async (req, _res, next) => {
  const authorizationHeader = req.get('authorization');

  if (!authorizationHeader) {
    throw new AppError('Token Bearer wajib disertakan.', 401, 'TOKEN_REQUIRED');
  }

  const [scheme, token, ...extraParts] = authorizationHeader.trim().split(/\s+/);
  if (scheme.toLowerCase() !== 'bearer' || !token || extraParts.length > 0) {
    throw new AppError('Format Authorization harus Bearer <token>.', 401, 'INVALID_AUTHORIZATION_FORMAT');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret.toLowerCase().includes('replace-with')) {
    throw new AppError('JWT_SECRET belum dikonfigurasi dengan benar.', 500, 'AUTH_CONFIGURATION_ERROR');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Token telah kedaluwarsa.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Token tidak valid.', 401, 'INVALID_TOKEN');
  }

  if (
    !decoded
    || typeof decoded === 'string'
    || typeof decoded.sub !== 'string'
    || !/^[a-f\d]{24}$/i.test(decoded.sub)
  ) {
    throw new AppError('Token tidak valid.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findOne({ _id: decoded.sub, archived: false });
  if (!user) {
    throw new AppError('Akun tidak ditemukan atau tidak aktif.', 401, 'INVALID_TOKEN');
  }

  req.user = user;
  return next();
});

module.exports = authenticate;
