const express = require('express');
const authController = require('../controllers/authController');
const {
  registerRules,
  loginRules,
  validateAuthRequest,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', registerRules, validateAuthRequest, authController.register);
router.post('/login', loginRules, validateAuthRequest, authController.login);

module.exports = router;
