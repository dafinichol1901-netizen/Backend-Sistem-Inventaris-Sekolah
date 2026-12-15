const { body, param, query, validationResult } = require('express-validator');

const createReturnRules = [
  body('loanId')
    .isMongoId()
    .withMessage('loanId harus berupa ID MongoDB yang valid.'),
  body('notes')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Catatan pengembalian maksimal 500 karakter.'),
];

const returnIdRules = [
  param('id')
    .isMongoId()
    .withMessage('ID pengembalian tidak valid.'),
];

const reviewReturnRules = [
  body('status')
    .optional()
    .isIn(['verified', 'rejected'])
    .withMessage('Status verifikasi harus verified atau rejected.'),
];

const listReturnsRules = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page harus berupa bilangan bulat minimal 1.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit harus berupa bilangan bulat antara 1 dan 100.'),
];

function validateReturnRequest(req, res, next) {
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
  createReturnRules,
  returnIdRules,
  reviewReturnRules,
  listReturnsRules,
  validateReturnRequest,
};
