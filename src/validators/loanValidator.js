const { body, param, query, validationResult } = require('express-validator');

const loanStatuses = ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'];

const createLoanRules = [
  body('itemId')
    .isMongoId()
    .withMessage('itemId harus berupa ID MongoDB yang valid.'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Jumlah pinjaman minimal 1.')
    .toInt(),
];

const loanIdRules = [
  param('id')
    .isMongoId()
    .withMessage('ID pinjaman tidak valid.'),
];

const listLoansRules = [
  query('status')
    .optional()
    .isIn(loanStatuses)
    .withMessage('Status pinjaman tidak valid.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page harus berupa bilangan bulat minimal 1.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit harus berupa bilangan bulat antara 1 dan 100.'),
];

const updateLoanStatusRules = [
  body('status')
    .isIn(['approved', 'borrowed', 'rejected'])
    .withMessage('Status yang dapat ditetapkan admin adalah approved, borrowed, atau rejected.'),
  body('dueDate')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('dueDate harus berupa tanggal ISO 8601 yang valid.'),
];

function validateLoanRequest(req, res, next) {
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
  createLoanRules,
  loanIdRules,
  listLoansRules,
  updateLoanStatusRules,
  validateLoanRequest,
};
