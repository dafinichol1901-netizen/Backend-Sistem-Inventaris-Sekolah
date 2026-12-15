const { timingSafeEqual } = require('crypto');
const AppError = require('../utils/AppError');

function verifyApiKey(req, _res, next) {
  const expectedKey = process.env.EXTERNAL_API_KEY;
  if (!expectedKey || !expectedKey.trim()) {
    return next(new AppError('EXTERNAL_API_KEY belum dikonfigurasi.', 500, 'API_KEY_CONFIGURATION_ERROR'));
  }

  const providedKey = req.get('x-api-key');
  if (!providedKey) {
    return next(new AppError('Header x-api-key wajib disertakan.', 401, 'API_KEY_REQUIRED'));
  }

  const expectedBuffer = Buffer.from(expectedKey, 'utf8');
  const providedBuffer = Buffer.from(providedKey, 'utf8');
  const keyMatches = expectedBuffer.length === providedBuffer.length
    && timingSafeEqual(expectedBuffer, providedBuffer);

  if (!keyMatches) {
    return next(new AppError('API Key tidak valid.', 403, 'INVALID_API_KEY'));
  }

  return next();
}

module.exports = verifyApiKey;
