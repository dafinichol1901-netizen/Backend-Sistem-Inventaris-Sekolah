const { body, header, validationResult } = require('express-validator');

const externalApiKeyRules = [
  header('x-api-key')
    .optional({ checkFalsy: true })
    .isString()
    .bail()
    .isLength({ min: 1, max: 512 })
    .withMessage('Header x-api-key maksimal 512 karakter.'),
];

const externalActivityRules = [
  body('userId')
    .isMongoId()
    .withMessage('userId harus berupa ID MongoDB yang valid.'),
  body('activityType')
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('activityType harus berisi 2 sampai 100 karakter.'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('description wajib diisi dan maksimal 1000 karakter.'),
];

function sendValidationError(req, res, next) {
  const validation = validationResult(req);

  if (validation.isEmpty()) return next();

  return res.status(400).json({
    status: 'error',
    code: 'VALIDATION_ERROR',
    message: 'Validasi input gagal.',
    errors: validation.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
}

module.exports = {
  externalApiKeyRules,
  externalActivityRules,
  validateExternalApiKey: sendValidationError,
  validateExternalActivity: sendValidationError,
};
