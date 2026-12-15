const express = require('express');
const returnController = require('../controllers/returnController');
const authenticate = require('../middleware/authenticate');
const restrictTo = require('../middleware/restrictTo');
const {
  createReturnRules,
  returnIdRules,
  reviewReturnRules,
  listReturnsRules,
  validateReturnRequest,
} = require('../validators/returnValidator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  restrictTo('user'),
  createReturnRules,
  validateReturnRequest,
  returnController.createReturnRequest,
);
router.get(
  '/my',
  authenticate,
  restrictTo('user'),
  listReturnsRules,
  validateReturnRequest,
  returnController.listMyReturns,
);
router.get(
  '/',
  authenticate,
  restrictTo('admin'),
  listReturnsRules,
  validateReturnRequest,
  returnController.listAllReturns,
);
router.patch(
  '/:id/verify',
  authenticate,
  restrictTo('admin'),
  returnIdRules,
  reviewReturnRules,
  validateReturnRequest,
  returnController.reviewReturn,
);

module.exports = router;
