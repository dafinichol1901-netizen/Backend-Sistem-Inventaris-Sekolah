const express = require('express');
const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/authenticate');
const restrictTo = require('../middleware/restrictTo');
const {
  createCategoryRules,
  updateCategoryRules,
  categoryIdRules,
  listCategoriesRules,
  validateCategoryRequest,
} = require('../validators/categoryValidator');

const router = express.Router();

router.use(authenticate, restrictTo('admin'));

router.get('/', listCategoriesRules, validateCategoryRequest, categoryController.listCategories);
router.get('/:id', categoryIdRules, validateCategoryRequest, categoryController.getCategoryById);
router.post('/', createCategoryRules, validateCategoryRequest, categoryController.createCategory);
router.put('/:id', categoryIdRules, updateCategoryRules, validateCategoryRequest, categoryController.updateCategory);
router.delete('/:id', categoryIdRules, validateCategoryRequest, categoryController.deleteCategory);

module.exports = router;
