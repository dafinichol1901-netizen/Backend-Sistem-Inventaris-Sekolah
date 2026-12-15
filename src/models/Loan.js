const mongoose = require('mongoose');

const itemSnapshotSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  itemName: {
    type: String,
    required: [true, 'Snapshot nama barang wajib disimpan.'],
    trim: true,
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  categoryName: {
    type: String,
    required: [true, 'Snapshot kategori barang wajib disimpan.'],
    trim: true,
  },
}, { _id: false });

const loanSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Pengguna peminjam wajib diisi.'],
    index: true,
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: [true, 'Barang yang dipinjam wajib diisi.'],
    index: true,
  },
  quantity: {
    type: Number,
    required: [true, 'Jumlah barang wajib diisi.'],
    min: [1, 'Jumlah barang minimal 1.'],
    validate: {
      validator: Number.isInteger,
      message: 'Jumlah barang harus berupa bilangan bulat.',
    },
  },
  itemSnapshot: {
    type: itemSnapshotSchema,
    required: [true, 'Snapshot barang wajib disimpan saat peminjaman.'],
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'],
    default: 'pending',
    required: true,
    index: true,
  },
  borrowedAt: { type: Date, default: null },
  dueDate: { type: Date, default: null },
  returnedAt: { type: Date, default: null },
  created_by: { type: String, default: 'system' },
  updated_by: { type: String, default: 'system' },
  archived: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

loanSchema.index({ user: 1, created_at: -1 });

module.exports = mongoose.model('Loan', loanSchema, 'loans');
