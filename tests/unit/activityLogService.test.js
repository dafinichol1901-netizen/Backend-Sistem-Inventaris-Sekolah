jest.mock('../../src/models/ActivityLog', () => ({
  find: jest.fn(),
  countDocuments: jest.fn(),
}));

const ActivityLog = require('../../src/models/ActivityLog');
const activityLogService = require('../../src/services/activityLogService');

function setupFindQuery(records) {
  const query = {
    populate: jest.fn(() => query),
    sort: jest.fn(() => query),
    skip: jest.fn(() => query),
    limit: jest.fn(() => Promise.resolve(records)),
  };
  ActivityLog.find.mockReturnValue(query);
  return query;
}

beforeEach(() => {
  jest.clearAllMocks();
  ActivityLog.countDocuments.mockResolvedValue(1);
});

describe('activityLogService filters', () => {
  test('filters by activity type and inclusive date-only range', async () => {
    const query = setupFindQuery([{ activityType: 'login' }]);

    await activityLogService.listAllActivityLogs({
      activityType: 'login',
      startDate: '2026-12-01',
      endDate: '2026-12-10',
      page: '2',
      limit: '5',
    });

    expect(ActivityLog.find).toHaveBeenCalledWith({
      archived: false,
      activityType: 'login',
      created_at: {
        $gte: new Date('2026-12-01T00:00:00.000Z'),
        $lt: new Date('2026-12-11T00:00:00.000Z'),
      },
    });
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  test('scopes personal activity history to the user id', async () => {
    setupFindQuery([]);

    await activityLogService.listMyActivityLogs(
      { _id: '507f1f77bcf86cd799439011' },
      {},
    );

    expect(ActivityLog.find).toHaveBeenCalledWith({
      user: '507f1f77bcf86cd799439011',
      archived: false,
    });
  });
});
