const express = require('express');
const loanController = require('../controllers/loanController');
const authenticate = require('../middleware/authenticate');
const restrictTo = require('../middleware/restrictTo');
const {
  createLoanRules,
  loanIdRules,
  listLoansRules,
  updateLoanStatusRules,
  validateLoanRequest,
} = require('../validators/loanValidator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  restrictTo('user'),
  createLoanRules,
  validateLoanRequest,
  loanController.createLoan,
);
router.get(
  '/my',
  authenticate,
  restrictTo('user'),
  listLoansRules,
  validateLoanRequest,
  loanController.listMyLoans,
);
router.get(
  '/my/:id',
  authenticate,
  restrictTo('user'),
  loanIdRules,
  validateLoanRequest,
  loanController.getMyLoanById,
);
router.get(
  '/',
  authenticate,
  restrictTo('admin'),
  listLoansRules,
  validateLoanRequest,
  loanController.listAllLoans,
);
router.get(
  '/:id',
  authenticate,
  restrictTo('admin'),
  loanIdRules,
  validateLoanRequest,
  loanController.getLoanById,
);
router.patch(
  '/:id/status',
  authenticate,
  restrictTo('admin'),
  loanIdRules,
  updateLoanStatusRules,
  validateLoanRequest,
  loanController.updateLoanStatus,
);

module.exports = router;
