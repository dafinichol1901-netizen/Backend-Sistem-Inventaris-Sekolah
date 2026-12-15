const express = require('express');
const activityLogController = require('../controllers/activityLogController');
const authenticate = require('../middleware/authenticate');
const restrictTo = require('../middleware/restrictTo');
const {
  activityLogQueryRules,
  validateActivityLogQuery,
} = require('../validators/activityLogValidator');

const router = express.Router();

router.get(
  '/my',
  authenticate,
  restrictTo('user'),
  activityLogQueryRules,
  validateActivityLogQuery,
  activityLogController.listMyActivityLogs,
);
router.get(
  '/',
  authenticate,
  restrictTo('admin'),
  activityLogQueryRules,
  validateActivityLogQuery,
  activityLogController.listAllActivityLogs,
);

module.exports = router;
