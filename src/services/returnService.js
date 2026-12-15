const mongoose = require('mongoose');
const Return = require('../models/Return');
const Loan = require('../models/Loan');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const recordActivity = require('../utils/recordActivity');

function getActorId(user) {
  return user?._id ? user._id.toString() : 'system';
}

function getPagination(query) {
  const pageValue = Number.parseInt(query.page, 10);
  const limitValue = Number.parseInt(query.limit, 10);

  return {
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
    limit: Number.isInteger(limitValue) && limitValue > 0 ? Math.min(limitValue, 100) : 10,
  };
}

function populateLoan(query) {
  return query.populate({
    path: 'loan',
    select: 'user item quantity itemSnapshot status borrowedAt dueDate returnedAt',
    populate: { path: 'user', select: 'name email role' },
  });
}

async function listReturns(filter, query) {
  const { page, limit } = getPagination(query);
  const [returns, total] = await Promise.all([
    populateLoan(Return.find({ ...filter, archived: false }))
      .sort({ created_at: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Return.countDocuments({ ...filter, archived: false }),
  ]);

  return {
    returns,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function createReturnRequest(data, user) {
  const loan = await Loan.findOne({
    _id: data.loanId,
    user: user._id,
    archived: false,
  });

  if (!loan) {
    throw new AppError('Pinjaman tidak ditemukan untuk akun ini.', 404, 'LOAN_NOT_FOUND');
  }
  if (!['borrowed', 'overdue'].includes(loan.status)) {
    throw new AppError('Pengembalian hanya dapat diajukan untuk pinjaman berstatus borrowed atau overdue.', 409, 'LOAN_NOT_RETURNABLE');
  }

  const existingPendingReturn = await Return.exists({
    loan: loan._id,
    status: 'pending',
    archived: false,
  });
  if (existingPendingReturn) {
    throw new AppError('Pengajuan pengembalian untuk pinjaman ini masih menunggu verifikasi.', 409, 'RETURN_ALREADY_PENDING');
  }

  let returnRequest;
  try {
    returnRequest = await Return.create({
      loan: loan._id,
      status: 'pending',
      notes: data.notes,
      created_by: getActorId(user),
      updated_by: getActorId(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Pengajuan pengembalian untuk pinjaman ini masih menunggu verifikasi.', 409, 'RETURN_ALREADY_PENDING');
    }
    throw error;
  }

  await recordActivity({
    userId: user._id,
    activityType: 'return_requested',
    description: 'User mengajukan pengembalian barang.',
    source: 'user',
    metadata: { returnId: returnRequest._id.toString(), loanId: loan._id.toString() },
  });

  return await populateLoan(Return.findById(returnRequest._id));
}

async function listMyReturns(user, query) {
  const loanIds = await Loan.distinct('_id', { user: user._id, archived: false });
  return listReturns({ loan: { $in: loanIds } }, query);
}

async function listAllReturns(query) {
  return listReturns({}, query);
}

async function reviewReturn(id, requestedStatus, admin) {
  const status = requestedStatus || 'verified';
  const session = await mongoose.startSession();
  const adminId = getActorId(admin);
  let reviewedReturn;
  let reviewedLoan;

  try {
    await session.withTransaction(async () => {
      const returnRequest = await Return.findOne({ _id: id, archived: false }).session(session);
      if (!returnRequest) {
        throw new AppError('Pengajuan pengembalian tidak ditemukan.', 404, 'RETURN_NOT_FOUND');
      }
      if (returnRequest.status !== 'pending') {
        throw new AppError('Pengajuan pengembalian sudah diproses.', 409, 'RETURN_ALREADY_REVIEWED');
      }

      const loan = await Loan.findOne({ _id: returnRequest.loan, archived: false }).session(session);
      if (!loan) {
        throw new AppError('Data pinjaman tidak ditemukan.', 404, 'LOAN_NOT_FOUND');
      }
      if (!['borrowed', 'overdue'].includes(loan.status)) {
        throw new AppError('Pinjaman tidak lagi berstatus borrowed atau overdue.', 409, 'LOAN_STATE_CONFLICT');
      }

      const reviewedAt = new Date();
      if (status === 'verified') {
        const item = await Item.findOneAndUpdate(
          { _id: loan.item },
          {
            $inc: { stock: loan.quantity },
            $set: { updated_by: adminId },
          },
          { session, returnDocument: 'after', runValidators: true },
        );
        if (!item) {
          throw new AppError('Barang terkait pinjaman tidak ditemukan.', 404, 'ITEM_NOT_FOUND');
        }

        reviewedLoan = await Loan.findOneAndUpdate(
          { _id: loan._id, status: { $in: ['borrowed', 'overdue'] }, archived: false },
          {
            $set: {
              status: 'returned',
              returnedAt: reviewedAt,
              updated_by: adminId,
            },
          },
          { session, returnDocument: 'after', runValidators: true },
        );
        if (!reviewedLoan) {
          throw new AppError('Status pinjaman sudah berubah.', 409, 'LOAN_STATE_CONFLICT');
        }
      }

      reviewedReturn = await Return.findOneAndUpdate(
        { _id: returnRequest._id, status: 'pending', archived: false },
        {
          $set: {
            status,
            verifiedBy: admin._id,
            verifiedAt: reviewedAt,
            updated_by: adminId,
          },
        },
        { session, returnDocument: 'after', runValidators: true },
      );
      if (!reviewedReturn) {
        throw new AppError('Pengajuan pengembalian sudah diproses.', 409, 'RETURN_ALREADY_REVIEWED');
      }
    });
  } finally {
    await session.endSession();
  }

  await recordActivity({
    userId: admin._id,
    activityType: status === 'verified' ? 'return_verified' : 'return_rejected',
    description: status === 'verified'
      ? 'Admin memverifikasi pengembalian dan stok barang telah dikembalikan.'
      : 'Admin menolak pengajuan pengembalian.',
    source: 'admin',
    metadata: {
      returnId: reviewedReturn._id.toString(),
      loanId: reviewedReturn.loan.toString(),
      ...(reviewedLoan ? { itemId: reviewedLoan.item.toString(), quantity: reviewedLoan.quantity } : {}),
    },
  });

  return await populateLoan(Return.findById(reviewedReturn._id));
}

module.exports = {
  createReturnRequest,
  listMyReturns,
  listAllReturns,
  reviewReturn,
};
