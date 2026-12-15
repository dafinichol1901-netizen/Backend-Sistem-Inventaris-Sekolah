const authService = require('../services/authService');
const catchAsync = require('../utils/catchAsync');

async function register(req, res) {
  const data = await authService.register(req.body);
  return res.status(201).json({
    status: 'success',
    message: 'Registrasi berhasil.',
    data,
  });
}

async function login(req, res) {
  const data = await authService.login(req.body);
  return res.status(200).json({
    status: 'success',
    message: 'Login berhasil.',
    data,
  });
}

module.exports = {
  register: catchAsync(register),
  login: catchAsync(login),
};
