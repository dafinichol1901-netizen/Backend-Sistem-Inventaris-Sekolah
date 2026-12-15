const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama barang wajib diisi.'],
    trim: true,
    minlength: [2, 'Nama barang minimal 2 karakter.'],
    maxlength: [150, 'Nama barang maksimal 150 karakter.'],
  },
  description: {
    type: String,
    required: [true, 'Deskripsi barang wajib diisi.'],
    trim: true,
    maxlength: [1000, 'Deskripsi barang maksimal 1000 karakter.'],
  },
  stock: {
    type: Number,
    required: [true, 'Stok wajib diisi.'],
    min: [0, 'Stok tidak boleh negatif.'],
    validate: {
      validator: Number.isInteger,
      message: 'Stok harus berupa bilangan bulat.',
    },
  },
  condition: {
    type: String,
    enum: {
      values: ['good', 'minor_damage', 'major_damage'],
      message: 'Kondisi barang tidak valid.',
    },
    default: 'good',
    required: true,
  },
  imageUrl: {
    type: String,
    trim: true,
    maxlength: [2048, 'URL gambar terlalu panjang.'],
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Kategori barang wajib dipilih.'],
    index: true,
  },
  created_by: { type: String, default: 'system' },
  updated_by: { type: String, default: 'system' },
  archived: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

itemSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Item', itemSchema, 'items');
