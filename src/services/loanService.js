const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const recordActivity = require('../utils/recordActivity');

const DEFAULT_LOAN_DAYS = 7;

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
  return query
    .populate({ path: 'user', select: 'name email role' })
    .populate({
      path: 'item',
      select: 'name description stock condition imageUrl category archived',
      populate: { path: 'category', select: 'name description archived' },
    });
}

async function createLoan(data, user) {
  const item = await Item.findOne({ _id: data.itemId, archived: false }).populate({
    path: 'category',
    select: 'name archived',
  });

  if (!item) throw new AppError('Barang tidak ditemukan atau tidak aktif.', 404, 'ITEM_NOT_FOUND');
  if (!item.category || item.category.archived) {
    throw new AppError('Kategori barang tidak ditemukan atau tidak aktif.', 404, 'CATEGORY_NOT_FOUND');
  }
  if (item.stock < data.quantity) {
    throw new AppError('Stok barang tidak mencukupi untuk jumlah yang diminta.', 409, 'INSUFFICIENT_STOCK');
  }

  const actorId = getActorId(user);
  const loan = await Loan.create({
    user: user._id,
    item: item._id,
    quantity: data.quantity,
    itemSnapshot: {
      itemId: item._id,
      itemName: item.name,
      categoryId: item.category._id,
      categoryName: item.category.name,
    },
    status: 'pending',
    created_by: actorId,
    updated_by: actorId,
  });

  await recordActivity({
    userId: user._id,
    activityType: 'loan_requested',
    description: 'User mengajukan peminjaman barang.',
    source: 'user',
    metadata: { loanId: loan._id.toString(), itemId: item._id.toString(), quantity: data.quantity },
  });

  return populateLoan(Loan.findById(loan._id));
}

async function listLoans(filter, query) {
  const { page, limit } = getPagination(query);
  const conditions = { ...filter, archived: false };
  if (query.status) conditions.status = query.status;

  const [loans, total] = await Promise.all([
    populateLoan(Loan.find(conditions))
      .sort({ created_at: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Loan.countDocuments(conditions),
  ]);

  return { loans, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function listMyLoans(user, query) {
  return listLoans({ user: user._id }, query);
}

async function listAllLoans(query) {
  return listLoans({}, query);
}

async function getMyLoanById(id, user) {
  const loan = await populateLoan(Loan.findOne({ _id: id, user: user._id, archived: false }));
  if (!loan) throw new AppError('Pinjaman tidak ditemukan.', 404, 'LOAN_NOT_FOUND');
  return loan;
}

async function getLoanById(id) {
  const loan = await populateLoan(Loan.findOne({ _id: id, archived: false }));
  if (!loan) throw new AppError('Pinjaman tidak ditemukan.', 404, 'LOAN_NOT_FOUND');
  return loan;
}

function makeDueDate(requestedDueDate) {
  const dueDate = requestedDueDate ? new Date(requestedDueDate) : new Date();
  if (!requestedDueDate) dueDate.setDate(dueDate.getDate() + DEFAULT_LOAN_DAYS);
  if (!Number.isFinite(dueDate.getTime()) || dueDate <= new Date()) {
    throw new AppError('dueDate harus berada di masa depan.', 400, 'INVALID_DUE_DATE');
  }
  return dueDate;
}

async function updateLoanStatus(id, data, admin) {
  const actorId = getActorId(admin);
  const session = await mongoose.startSession();
  let updatedLoan;
  let activityType;
  let description;

  try {
    await session.withTransaction(async () => {
      const loan = await Loan.findOne({ _id: id, archived: false }).session(session);
      if (!loan) throw new AppError('Pinjaman tidak ditemukan.', 404, 'LOAN_NOT_FOUND');

      if (loan.status === 'pending' && data.status === 'approved') {
        const item = await Item.findOneAndUpdate(
          { _id: loan.item, archived: false, stock: { $gte: loan.quantity } },
          { $inc: { stock: -loan.quantity }, $set: { updated_by: actorId } },
          { session, returnDocument: 'after', runValidators: true },
        );

        if (!item) {
          const currentItem = await Item.findOne({ _id: loan.item, archived: false }).session(session);
          if (!currentItem) throw new AppError('Barang terkait pinjaman tidak ditemukan atau tidak aktif.', 404, 'ITEM_NOT_FOUND');
          throw new AppError('Stok barang tidak mencukupi untuk menyetujui pinjaman.', 409, 'INSUFFICIENT_STOCK');
        }

        activityType = 'loan_approved';
        description = 'Admin menyetujui pinjaman dan stok barang telah dikurangi.';
      } else if (loan.status === 'pending' && data.status === 'rejected') {
        activityType = 'loan_rejected';
        description = 'Admin menolak pengajuan peminjaman.';
      } else if (loan.status === 'approved' && data.status === 'borrowed') {
        loan.borrowedAt = new Date();
        loan.dueDate = makeDueDate(data.dueDate);
        activityType = 'loan_borrowed';
        description = 'Barang diserahkan kepada user dan pinjaman mulai berjalan.';
      } else if (loan.status === 'approved' && data.status === 'rejected') {
        const item = await Item.findOneAndUpdate(
          { _id: loan.item, archived: false },
          { $inc: { stock: loan.quantity }, $set: { updated_by: actorId } },
          { session, returnDocument: 'after', runValidators: true },
        );
        if (!item) throw new AppError('Barang terkait pinjaman tidak ditemukan atau tidak aktif.', 404, 'ITEM_NOT_FOUND');
        activityType = 'loan_rejected';
        description = 'Admin menolak pinjaman yang telah disetujui dan stok dikembalikan.';
      } else {
        throw new AppError(
          `Transisi status ${loan.status} ke ${data.status} tidak diizinkan.`,
          409,
          'LOAN_STATE_CONFLICT',
        );
      }

      loan.status = data.status;
      loan.updated_by = actorId;
      await loan.save({ session });
      updatedLoan = loan;
    });
  } finally {
    await session.endSession();
  }

  await recordActivity({
    userId: admin._id,
    activityType,
    description,
    source: 'admin',
    metadata: {
      loanId: updatedLoan._id.toString(),
      userId: updatedLoan.user.toString(),
      itemId: updatedLoan.item.toString(),
      quantity: updatedLoan.quantity,
      status: updatedLoan.status,
    },
  });

  return populateLoan(Loan.findById(updatedLoan._id));
}

module.exports = {
  createLoan,
  listMyLoans,
  getMyLoanById,
  listAllLoans,
  getLoanById,
  updateLoanStatus,
};
