const { body, param, query, validationResult } = require('express-validator');

const conditions = ['good', 'minor_damage', 'major_damage'];
const allowedSorts = ['name', '-name', 'stock', '-stock', 'createdAt', '-createdAt'];

const createItemRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Nama barang harus berisi 2 sampai 150 karakter.'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Deskripsi barang wajib diisi dan maksimal 1000 karakter.'),
  body('stock')
    .isInt({ min: 0 })
    .withMessage('Stok harus berupa bilangan bulat minimal 0.')
    .toInt(),
  body('condition')
    .optional()
    .isIn(conditions)
    .withMessage('Kondisi barang tidak valid.'),
  body('imageUrl')
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('URL gambar harus berupa URL HTTP atau HTTPS yang valid.'),
  body('category')
    .isMongoId()
    .withMessage('Kategori harus berisi ID MongoDB yang valid.'),
];

const updateItemRules = [...createItemRules];

const itemIdRules = [
  param('id')
    .isMongoId()
    .withMessage('ID barang tidak valid.'),
];

const listItemsRules = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Pencarian maksimal 100 karakter.'),
  query('category')
    .optional()
    .isMongoId()
    .withMessage('Filter kategori harus berisi ID MongoDB yang valid.'),
  query('condition')
    .optional()
    .isIn(conditions)
    .withMessage('Filter kondisi tidak valid.'),
  query('sort')
    .optional()
    .isIn(allowedSorts)
    .withMessage('Sort harus salah satu dari name, -name, stock, -stock, createdAt, atau -createdAt.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page harus berupa bilangan bulat minimal 1.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit harus berupa bilangan bulat antara 1 dan 100.'),
];

function validateItemRequest(req, res, next) {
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
  createItemRules,
  updateItemRules,
  itemIdRules,
  listItemsRules,
  validateItemRequest,
};
