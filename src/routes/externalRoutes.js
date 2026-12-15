const express = require('express');
const externalController = require('../controllers/externalController');
const verifyApiKey = require('../middleware/verifyApiKey');
const {
  externalApiKeyRules,
  externalActivityRules,
  validateExternalApiKey,
  validateExternalActivity,
} = require('../validators/externalValidator');

const router = express.Router();

router.post(
  '/activity',
  externalApiKeyRules,
  validateExternalApiKey,
  verifyApiKey,
  externalActivityRules,
  validateExternalActivity,
  externalController.createExternalActivity,
);

module.exports = router;
