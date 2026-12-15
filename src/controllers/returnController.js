const returnService = require('../services/returnService');
const catchAsync = require('../utils/catchAsync');

const createReturnRequest = catchAsync(async (req, res) => {
  const returnRequest = await returnService.createReturnRequest(req.body, req.user);
  return res.status(201).json({
    status: 'success',
    message: 'Pengajuan pengembalian berhasil dibuat.',
    data: { return: returnRequest },
  });
});

const listMyReturns = catchAsync(async (req, res) => {
  const result = await returnService.listMyReturns(req.user, req.query);
  return res.status(200).json({
    status: 'success',
    results: result.returns.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { returns: result.returns },
  });
});

const listAllReturns = catchAsync(async (req, res) => {
  const result = await returnService.listAllReturns(req.query);
  return res.status(200).json({
    status: 'success',
    results: result.returns.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { returns: result.returns },
  });
});

const reviewReturn = catchAsync(async (req, res) => {
  const returnRequest = await returnService.reviewReturn(req.params.id, req.body?.status, req.user);
  return res.status(200).json({
    status: 'success',
    message: req.body?.status === 'rejected'
      ? 'Pengajuan pengembalian ditolak.'
      : 'Pengembalian diverifikasi dan stok barang dikembalikan.',
    data: { return: returnRequest },
  });
});

module.exports = {
  createReturnRequest,
  listMyReturns,
  listAllReturns,
  reviewReturn,
};
