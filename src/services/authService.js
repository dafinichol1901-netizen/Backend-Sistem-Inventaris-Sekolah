const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const recordActivity = require('../utils/recordActivity');

function getJwtSettings() {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';

  if (!secret || secret.length < 32 || secret.toLowerCase().includes('replace-with')) {
    throw new AppError('JWT_SECRET belum dikonfigurasi dengan benar.', 500, 'AUTH_CONFIGURATION_ERROR');
  }

  return { secret, expiresIn };
}

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function buildAuthResponse(user, jwtSettings) {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    jwtSettings.secret,
    { expiresIn: jwtSettings.expiresIn },
  );

  return {
    user: toPublicUser(user),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: jwtSettings.expiresIn,
  };
}

async function register({ name, email, password }) {
  const jwtSettings = getJwtSettings();
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.exists({ email: normalizedEmail, archived: false });

  if (existingUser) {
    throw new AppError('Email sudah terdaftar.', 409, 'EMAIL_ALREADY_REGISTERED');
  }

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'user',
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email sudah terdaftar.', 409, 'EMAIL_ALREADY_REGISTERED');
    }
    throw error;
  }

  await recordActivity({
    userId: user._id,
    activityType: 'register',
    description: 'Registrasi akun berhasil.',
    source: 'user',
    metadata: { role: user.role },
  });

  return buildAuthResponse(user, jwtSettings);
}

async function login({ email, password }) {
  const jwtSettings = getJwtSettings();
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail, archived: false }).select('+password');
  const passwordMatches = user ? await user.comparePassword(password) : false;

  if (!passwordMatches) {
    throw new AppError('Email atau password salah.', 401, 'INVALID_CREDENTIALS');
  }

  await recordActivity({
    userId: user._id,
    activityType: 'login',
    description: 'Login berhasil.',
    source: user.role === 'admin' ? 'admin' : 'user',
    metadata: { role: user.role },
  });

  return buildAuthResponse(user, jwtSettings);
}

module.exports = { register, login };
