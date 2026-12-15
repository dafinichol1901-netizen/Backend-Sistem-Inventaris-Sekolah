const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const createExternalActivity = catchAsync(async (req, res) => {
  const { userId, activityType, description } = req.body;
  const userExists = await User.exists({ _id: userId, archived: false });

  if (!userExists) {
    throw new AppError('User tidak ditemukan atau tidak aktif.', 404, 'USER_NOT_FOUND');
  }

  const activity = await ActivityLog.create({
    user: userId,
    activityType,
    description,
    source: 'external',
    created_by: 'external-system',
    updated_by: 'external-system',
  });

  return res.status(201).json({
    status: 'success',
    message: 'Aktivitas dari sistem eksternal berhasil dicatat.',
    data: { activity },
  });
});

module.exports = { createExternalActivity };
