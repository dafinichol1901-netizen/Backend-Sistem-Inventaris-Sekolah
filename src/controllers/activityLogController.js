const activityLogService = require('../services/activityLogService');
const catchAsync = require('../utils/catchAsync');

const listMyActivityLogs = catchAsync(async (req, res) => {
  const result = await activityLogService.listMyActivityLogs(req.user, req.query);
  return res.status(200).json({
    status: 'success',
    results: result.activityLogs.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { activityLogs: result.activityLogs },
  });
});

const listAllActivityLogs = catchAsync(async (req, res) => {
  const result = await activityLogService.listAllActivityLogs(req.query);
  return res.status(200).json({
    status: 'success',
    results: result.activityLogs.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { activityLogs: result.activityLogs },
  });
});

module.exports = { listMyActivityLogs, listAllActivityLogs };
