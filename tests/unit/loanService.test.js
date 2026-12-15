jest.mock('../../src/models/Loan', () => ({
  create: jest.fn(),
  findById: jest.fn(),
}));
jest.mock('../../src/models/Item', () => ({
  findOne: jest.fn(),
}));
jest.mock('../../src/utils/recordActivity', () => jest.fn());

const Loan = require('../../src/models/Loan');
const Item = require('../../src/models/Item');
const recordActivity = require('../../src/utils/recordActivity');
const loanService = require('../../src/services/loanService');

const user = { _id: '507f1f77bcf86cd799439011', role: 'user' };

function mockItemLookup(item) {
  const query = { populate: jest.fn() };
  query.populate.mockResolvedValue(item);
  Item.findOne.mockReturnValue(query);
  return query;
}

describe('loanService.createLoan', () => {
  test('rejects a request when the item stock is lower than the requested quantity', async () => {
    mockItemLookup({
      _id: '507f191e810c19729de860ea',
      name: 'Proyektor',
      stock: 1,
      category: {
        _id: '507f191e810c19729de860eb',
        name: 'Elektronik',
        archived: false,
      },
    });

    await expect(loanService.createLoan({ itemId: '507f191e810c19729de860ea', quantity: 2 }, user))
      .rejects.toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });

    expect(Loan.create).not.toHaveBeenCalled();
    expect(recordActivity).not.toHaveBeenCalled();
  });

  test('creates a pending loan with an item and category snapshot when stock is sufficient', async () => {
    const item = {
      _id: '507f191e810c19729de860ea',
      name: 'Proyektor',
      stock: 3,
      category: {
        _id: '507f191e810c19729de860eb',
        name: 'Elektronik',
        archived: false,
      },
    };
    mockItemLookup(item);

    const loan = { _id: { toString: () => 'loan-id' } };
    Loan.create.mockResolvedValue(loan);
    const populatedLoan = Promise.resolve(loan);
    populatedLoan.populate = jest.fn(() => populatedLoan);
    Loan.findById.mockReturnValue(populatedLoan);

    await loanService.createLoan({ itemId: item._id, quantity: 2 }, user);

    expect(Loan.create).toHaveBeenCalledWith(expect.objectContaining({
      user: user._id,
      item: item._id,
      quantity: 2,
      status: 'pending',
      itemSnapshot: {
        itemId: item._id,
        itemName: 'Proyektor',
        categoryId: item.category._id,
        categoryName: 'Elektronik',
      },
    }));
    expect(recordActivity).toHaveBeenCalledTimes(1);
  });
});
