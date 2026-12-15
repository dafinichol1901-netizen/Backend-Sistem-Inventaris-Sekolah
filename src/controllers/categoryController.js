const categoryService = require('../services/categoryService');
const catchAsync = require('../utils/catchAsync');

const listCategories = catchAsync(async (req, res) => {
  const result = await categoryService.listCategories(req.query);
  return res.status(200).json({
    status: 'success',
    results: result.categories.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { categories: result.categories },
  });
});

const getCategoryById = catchAsync(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);
  return res.status(200).json({ status: 'success', data: { category } });
});

const createCategory = catchAsync(async (req, res) => {
  const category = await categoryService.createCategory(req.body, req.user);
  return res.status(201).json({
    status: 'success',
    message: 'Kategori berhasil dibuat.',
    data: { category },
  });
});

const updateCategory = catchAsync(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body, req.user);
  return res.status(200).json({
    status: 'success',
    message: 'Kategori berhasil diperbarui.',
    data: { category },
  });
});

const deleteCategory = catchAsync(async (req, res) => {
  const category = await categoryService.archiveCategory(req.params.id, req.user);
  return res.status(200).json({
    status: 'success',
    message: 'Kategori berhasil diarsipkan.',
    data: { category },
  });
});

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
