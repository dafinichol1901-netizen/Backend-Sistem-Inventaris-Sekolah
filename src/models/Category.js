const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama kategori wajib diisi.'],
    unique: true,
    trim: true,
    minlength: [2, 'Nama kategori minimal 2 karakter.'],
    maxlength: [100, 'Nama kategori maksimal 100 karakter.'],
  },
  description: {
    type: String,
    required: [true, 'Deskripsi kategori wajib diisi.'],
    trim: true,
    maxlength: [500, 'Deskripsi kategori maksimal 500 karakter.'],
  },
  created_by: { type: String, default: 'system' },
  updated_by: { type: String, default: 'system' },
  archived: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

module.exports = mongoose.model('Category', categorySchema, 'categories');
