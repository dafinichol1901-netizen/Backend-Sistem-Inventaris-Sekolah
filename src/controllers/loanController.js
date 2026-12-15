const loanService = require('../services/loanService');
const catchAsync = require('../utils/catchAsync');

const createLoan = catchAsync(async (req, res) => {
  const loan = await loanService.createLoan(req.body, req.user);
  return res.status(201).json({
    status: 'success',
    message: 'Pengajuan peminjaman berhasil dibuat.',
    data: { loan },
  });
});

const listMyLoans = catchAsync(async (req, res) => {
  const result = await loanService.listMyLoans(req.user, req.query);
  return res.status(200).json({
    status: 'success',
    results: result.loans.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { loans: result.loans },
  });
});

const getMyLoanById = catchAsync(async (req, res) => {
  const loan = await loanService.getMyLoanById(req.params.id, req.user);
  return res.status(200).json({ status: 'success', data: { loan } });
});

const listAllLoans = catchAsync(async (req, res) => {
  const result = await loanService.listAllLoans(req.query);
  return res.status(200).json({
    status: 'success',
    results: result.loans.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { loans: result.loans },
  });
});

const getLoanById = catchAsync(async (req, res) => {
  const loan = await loanService.getLoanById(req.params.id);
  return res.status(200).json({ status: 'success', data: { loan } });
});

const updateLoanStatus = catchAsync(async (req, res) => {
  const loan = await loanService.updateLoanStatus(req.params.id, req.body, req.user);
  return res.status(200).json({
    status: 'success',
    message: 'Status pinjaman berhasil diperbarui.',
    data: { loan },
  });
});

module.exports = {
  createLoan,
  listMyLoans,
  getMyLoanById,
  listAllLoans,
  getLoanById,
  updateLoanStatus,
};
