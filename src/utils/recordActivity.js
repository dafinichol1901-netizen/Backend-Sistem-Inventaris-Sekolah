const ActivityLog = require('../models/ActivityLog');

async function recordActivity({ userId = null, activityType, description, source = 'system', metadata }) {
  const actorId = userId ? userId.toString() : 'system';

  try {
    return await ActivityLog.create({
      user: userId || null,
      activityType,
      description,
      source,
      metadata,
      created_by: actorId,
      updated_by: actorId,
    });
  } catch (error) {
    console.error('Activity log gagal disimpan:', error.name || 'Error');
    return null;
  }
}

module.exports = recordActivity;
