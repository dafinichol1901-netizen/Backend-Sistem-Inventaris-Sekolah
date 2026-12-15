const { body, validationResult } = require('express-validator');

const registerRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nama harus berisi 2 sampai 100 karakter.'),
  body('email')
    .isString()
    .trim()
    .isEmail()
    .withMessage('Email harus valid.')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Password wajib berupa teks.')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password harus berisi 8 sampai 72 karakter.')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password maksimal 72 byte.'),
];

const loginRules = [
  body('email')
    .isString()
    .trim()
    .isEmail()
    .withMessage('Email harus valid.')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Password wajib berupa teks.')
    .bail()
    .notEmpty()
    .withMessage('Password wajib diisi.')
    .bail()
    .isLength({ max: 72 })
    .withMessage('Password maksimal 72 karakter.')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password maksimal 72 byte.'),
];

function validateAuthRequest(req, res, next) {
  const validation = validationResult(req);

  if (validation.isEmpty()) return next();

  return res.status(400).json({
    status: 'error',
    code: 'VALIDATION_ERROR',
    message: 'Validasi input gagal.',
    errors: validation.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
}

module.exports = { registerRules, loginRules, validateAuthRequest };
