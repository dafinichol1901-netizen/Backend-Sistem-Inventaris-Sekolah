const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  activityType: {
    type: String,
    required: [true, 'Jenis aktivitas wajib diisi.'],
    trim: true,
    minlength: [2, 'Jenis aktivitas minimal 2 karakter.'],
    maxlength: [100, 'Jenis aktivitas maksimal 100 karakter.'],
  },
  description: {
    type: String,
    required: [true, 'Deskripsi aktivitas wajib diisi.'],
    trim: true,
    maxlength: [1000, 'Deskripsi aktivitas maksimal 1000 karakter.'],
  },
  source: {
    type: String,
    enum: ['user', 'admin', 'system', 'external'],
    default: 'system',
    required: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: undefined,
  },
  created_by: { type: String, default: 'system' },
  updated_by: { type: String, default: 'system' },
  archived: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

activityLogSchema.index({ created_at: -1 });
activityLogSchema.index({ activityType: 1, created_at: -1 });
activityLogSchema.index({ user: 1, created_at: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema, 'activity_logs');
