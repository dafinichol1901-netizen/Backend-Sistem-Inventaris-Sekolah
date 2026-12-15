const ActivityLog = require('../models/ActivityLog');

function getPagination(query) {
  const pageValue = Number.parseInt(query.page, 10);
  const limitValue = Number.parseInt(query.limit, 10);

  return {
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
    limit: Number.isInteger(limitValue) && limitValue > 0 ? Math.min(limitValue, 100) : 10,
  };
}

function getActivityLogFilter(baseFilter, query) {
  const filter = { ...baseFilter, archived: false };

  if (query.activityType) {
    filter.activityType = query.activityType.trim();
  }

  const dateFilter = {};
  if (query.startDate) {
    dateFilter.$gte = new Date(query.startDate);
  }
  if (query.endDate) {
    const endDate = new Date(query.endDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(query.endDate)) {
      endDate.setUTCDate(endDate.getUTCDate() + 1);
      dateFilter.$lt = endDate;
    } else {
      dateFilter.$lte = endDate;
    }
  }
  if (Object.keys(dateFilter).length > 0) {
    filter.created_at = dateFilter;
  }

  return filter;
}

async function listActivityLogs(baseFilter, query) {
  const { page, limit } = getPagination(query);
  const filter = getActivityLogFilter(baseFilter, query);
  const [activityLogs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate({ path: 'user', select: 'name email role' })
      .sort({ created_at: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return {
    activityLogs,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function listMyActivityLogs(user, query) {
  return listActivityLogs({ user: user._id }, query);
}

async function listAllActivityLogs(query) {
  return listActivityLogs({}, query);
}

module.exports = { listMyActivityLogs, listAllActivityLogs };
