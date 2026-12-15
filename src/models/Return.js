const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema({
  loan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan',
    required: [true, 'Data peminjaman wajib dipilih.'],
    index: true,
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
    required: true,
    index: true,
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Catatan pengembalian maksimal 500 karakter.'],
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  verifiedAt: { type: Date, default: null },
  created_by: { type: String, default: 'system' },
  updated_by: { type: String, default: 'system' },
  archived: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

returnSchema.index(
  { loan: 1 },
  { unique: true, partialFilterExpression: { status: 'pending', archived: false } },
);

module.exports = mongoose.model('Return', returnSchema, 'returns');
