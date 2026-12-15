const express = require('express');
const itemController = require('../controllers/itemController');
const authenticate = require('../middleware/authenticate');
const restrictTo = require('../middleware/restrictTo');
const {
  createItemRules,
  updateItemRules,
  itemIdRules,
  listItemsRules,
  validateItemRequest,
} = require('../validators/itemValidator');

const router = express.Router();

router.get('/', listItemsRules, validateItemRequest, itemController.listItems);
router.get('/:id', itemIdRules, validateItemRequest, itemController.getItemById);
router.post('/', authenticate, restrictTo('admin'), createItemRules, validateItemRequest, itemController.createItem);
router.put('/:id', authenticate, restrictTo('admin'), itemIdRules, updateItemRules, validateItemRequest, itemController.updateItem);
router.delete('/:id', authenticate, restrictTo('admin'), itemIdRules, validateItemRequest, itemController.deleteItem);

module.exports = router;
