jest.mock('../src/services/authService', () => ({
  register: jest.fn(),
  login: jest.fn(),
}));
jest.mock('../src/services/itemService', () => ({
  listItems: jest.fn(),
  getItemById: jest.fn(),
  createItem: jest.fn(),
  updateItem: jest.fn(),
  archiveItem: jest.fn(),
}));
jest.mock('../src/services/loanService', () => ({
  createLoan: jest.fn(),
  listMyLoans: jest.fn(),
  getMyLoanById: jest.fn(),
  listAllLoans: jest.fn(),
  getLoanById: jest.fn(),
  updateLoanStatus: jest.fn(),
}));
jest.mock('../src/services/returnService', () => ({
  createReturnRequest: jest.fn(),
  listMyReturns: jest.fn(),
  listAllReturns: jest.fn(),
  reviewReturn: jest.fn(),
}));
jest.mock('../src/services/activityLogService', () => ({
  listMyActivityLogs: jest.fn(),
  listAllActivityLogs: jest.fn(),
}));
jest.mock('../src/models/User', () => ({
  exists: jest.fn(),
}));
jest.mock('../src/models/ActivityLog', () => ({
  create: jest.fn(),
}));
jest.mock('../src/middleware/authenticate', () => (req, _res, next) => {
  req.user = global.__API_TEST_USER__;
  return next();
});

const request = require('supertest');
const app = require('../src/app');
const authService = require('../src/services/authService');
const itemService = require('../src/services/itemService');
const loanService = require('../src/services/loanService');
const returnService = require('../src/services/returnService');
const activityLogService = require('../src/services/activityLogService');
const User = require('../src/models/User');
const ActivityLog = require('../src/models/ActivityLog');

const userId = '507f1f77bcf86cd799439011';
const categoryId = '507f191e810c19729de860ea';

function pagedResult(key, record) {
  return {
    [key]: [record],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };
}

beforeEach(() => {
  global.__API_TEST_USER__ = { _id: userId, role: 'user' };
  process.env.EXTERNAL_API_KEY = 'test-api-key-for-school-callback';
});

afterAll(() => {
  delete global.__API_TEST_USER__;
  delete process.env.EXTERNAL_API_KEY;
});

describe('Auth API', () => {
  test('rejects invalid registration input', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(authService.register).not.toHaveBeenCalled();
  });

  test('accepts valid login input and returns the service response', async () => {
    authService.login.mockResolvedValue({
      user: { id: userId, role: 'user' },
      accessToken: 'test-token',
      tokenType: 'Bearer',
      expiresIn: '1h',
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'dafi@example.com', password: 'Password123' });

    expect(response.status).toBe(200);
    expect(authService.login).toHaveBeenCalledWith({
      email: 'dafi@example.com',
      password: 'Password123',
    });
    expect(response.body.data.accessToken).toBe('test-token');
  });
});

describe('Item list API', () => {
  test('passes validated search, category, condition, sort, and pagination to the service', async () => {
    itemService.listItems.mockResolvedValue(pagedResult('items', { _id: 'item-1', name: 'Proyektor' }));

    const response = await request(app)
      .get('/api/items')
      .query({
        search: 'proyektor',
        category: categoryId,
        condition: 'good',
        sort: '-stock',
        page: 2,
        limit: 5,
      });

    expect(response.status).toBe(200);
    expect(itemService.listItems).toHaveBeenCalledWith({
      search: 'proyektor',
      category: categoryId,
      condition: 'good',
      sort: '-stock',
      page: '2',
      limit: '5',
    });
    expect(response.body.pagination.total).toBe(1);
  });

  test('rejects an invalid pagination limit', async () => {
    const response = await request(app).get('/api/items?limit=101');

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(itemService.listItems).not.toHaveBeenCalled();
  });
});

describe('Loan API', () => {
  test('rejects a loan request with an invalid quantity before calling the service', async () => {
    const response = await request(app)
      .post('/api/loans')
      .send({ itemId: '507f191e810c19729de860ea', quantity: 0 });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(loanService.createLoan).not.toHaveBeenCalled();
  });

  test('returns an insufficient-stock error when a loan cannot be fulfilled', async () => {
    const AppError = require('../src/utils/AppError');
    loanService.createLoan.mockRejectedValue(
      new AppError('Stok barang tidak mencukupi untuk jumlah yang diminta.', 409, 'INSUFFICIENT_STOCK'),
    );

    const response = await request(app)
      .post('/api/loans')
      .send({ itemId: '507f191e810c19729de860ea', quantity: 2 });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('INSUFFICIENT_STOCK');
    expect(loanService.createLoan).toHaveBeenCalledWith(
      { itemId: '507f191e810c19729de860ea', quantity: 2 },
      expect.objectContaining({ _id: userId, role: 'user' }),
    );
  });
});

describe('Return and activity log access', () => {
  test('serves the signed-in user return history', async () => {
    returnService.listMyReturns.mockResolvedValue(pagedResult('returns', { status: 'pending' }));

    const response = await request(app)
      .get('/api/returns/my')
      .query({ page: 1, limit: 10 });

    expect(response.status).toBe(200);
    expect(returnService.listMyReturns).toHaveBeenCalled();
    expect(response.body.data.returns[0].status).toBe('pending');
  });

  test('serves only the signed-in user activity-log endpoint', async () => {
    activityLogService.listMyActivityLogs.mockResolvedValue(
      pagedResult('activityLogs', { activityType: 'login' }),
    );

    const response = await request(app)
      .get('/api/activity-logs/my')
      .query({ activityType: 'login', startDate: '2026-12-01', endDate: '2026-12-10' });

    expect(response.status).toBe(200);
    expect(activityLogService.listMyActivityLogs).toHaveBeenCalledWith(
      expect.objectContaining({ _id: userId, role: 'user' }),
      expect.objectContaining({ activityType: 'login' }),
    );
    expect(response.body.data.activityLogs[0].activityType).toBe('login');
  });

  test('prevents a regular user from listing all returns', async () => {
    const response = await request(app).get('/api/returns');

    expect(response.status).toBe(403);
    expect(returnService.listAllReturns).not.toHaveBeenCalled();
  });
});

describe('External activity callback', () => {
  test('rejects a callback without an API key', async () => {
    User.exists.mockResolvedValue({ _id: userId });

    const response = await request(app)
      .post('/api/external/activity')
      .send({ userId, activityType: 'external_notification', description: 'Test event' });

    expect(response.status).toBe(401);
    expect(ActivityLog.create).not.toHaveBeenCalled();
  });

  test('validates callback body and stores an authorized activity', async () => {
    User.exists.mockResolvedValue({ _id: userId });
    ActivityLog.create.mockResolvedValue({
      _id: 'activity-1',
      user: userId,
      activityType: 'external_notification',
      source: 'external',
    });

    const response = await request(app)
      .post('/api/external/activity')
      .set('x-api-key', process.env.EXTERNAL_API_KEY)
      .send({ userId, activityType: 'external_notification', description: 'School notification' });

    expect(response.status).toBe(201);
    expect(User.exists).toHaveBeenCalledWith({ _id: userId, archived: false });
    expect(ActivityLog.create).toHaveBeenCalledWith(expect.objectContaining({
      user: userId,
      activityType: 'external_notification',
      source: 'external',
      created_by: 'external-system',
    }));
  });

  test('rejects invalid callback fields before storing a log', async () => {
    const response = await request(app)
      .post('/api/external/activity')
      .set('x-api-key', process.env.EXTERNAL_API_KEY)
      .send({ userId, activityType: 'x', description: '' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(ActivityLog.create).not.toHaveBeenCalled();
  });
});
