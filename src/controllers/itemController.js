const itemService = require('../services/itemService');
const catchAsync = require('../utils/catchAsync');

const listItems = catchAsync(async (req, res) => {
  const result = await itemService.listItems(req.query);
  return res.status(200).json({
    status: 'success',
    results: result.items.length,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    data: { items: result.items },
  });
});

const getItemById = catchAsync(async (req, res) => {
  const item = await itemService.getItemById(req.params.id);
  return res.status(200).json({ status: 'success', data: { item } });
});

const createItem = catchAsync(async (req, res) => {
  const item = await itemService.createItem(req.body, req.user);
  return res.status(201).json({
    status: 'success',
    message: 'Barang berhasil dibuat.',
    data: { item },
  });
});

const updateItem = catchAsync(async (req, res) => {
  const item = await itemService.updateItem(req.params.id, req.body, req.user);
  return res.status(200).json({
    status: 'success',
    message: 'Barang berhasil diperbarui.',
    data: { item },
  });
});

const deleteItem = catchAsync(async (req, res) => {
  const item = await itemService.archiveItem(req.params.id, req.user);
  return res.status(200).json({
    status: 'success',
    message: 'Barang berhasil diarsipkan.',
    data: { item },
  });
});

module.exports = { listItems, getItemById, createItem, updateItem, deleteItem };
