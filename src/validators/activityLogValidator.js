const { query, validationResult } = require('express-validator');

const activityLogQueryRules = [
  query('activityType')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('activityType harus berisi 2 sampai 100 karakter.'),
  query('startDate')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('startDate harus berupa tanggal ISO 8601 yang valid.'),
  query('endDate')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('endDate harus berupa tanggal ISO 8601 yang valid.')
    .bail()
    .custom((endDate, { req }) => {
      if (!req.query.startDate) return true;

      const startTime = new Date(req.query.startDate).getTime();
      const endTime = new Date(endDate).getTime();
      if (Number.isFinite(startTime) && Number.isFinite(endTime) && endTime < startTime) {
        throw new Error('endDate tidak boleh lebih awal dari startDate.');
      }
      return true;
    }),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page harus berupa bilangan bulat minimal 1.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit harus berupa bilangan bulat antara 1 dan 100.'),
];

function validateActivityLogQuery(req, res, next) {
  const validation = validationResult(req);

  if (validation.isEmpty()) return next();

  return res.status(400).json({
    status: 'error',
    code: 'VALIDATION_ERROR',
    message: 'Validasi input gagal.',
    errors: validation.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
}

module.exports = { activityLogQueryRules, validateActivityLogQuery };
