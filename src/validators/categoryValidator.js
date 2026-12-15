const { body, param, query, validationResult } = require('express-validator');

const allowedSorts = ['name', '-name', 'createdAt', '-createdAt'];

const createCategoryRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nama kategori harus berisi 2 sampai 100 karakter.'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Deskripsi kategori wajib diisi dan maksimal 500 karakter.'),
];

const updateCategoryRules = [...createCategoryRules];

const categoryIdRules = [
  param('id')
    .isMongoId()
    .withMessage('ID kategori tidak valid.'),
];

const listCategoriesRules = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Pencarian maksimal 100 karakter.'),
  query('sort')
    .optional()
    .isIn(allowedSorts)
    .withMessage('Sort harus name, -name, createdAt, atau -createdAt.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page harus berupa bilangan bulat minimal 1.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit harus berupa bilangan bulat antara 1 dan 100.'),
];

function validateCategoryRequest(req, res, next) {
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
  createCategoryRules,
  updateCategoryRules,
  categoryIdRules,
  listCategoriesRules,
  validateCategoryRequest,
};
