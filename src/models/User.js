const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama wajib diisi.'],
    trim: true,
    minlength: [2, 'Nama minimal 2 karakter.'],
    maxlength: [100, 'Nama maksimal 100 karakter.'],
  },
  email: {
    type: String,
    required: [true, 'Email wajib diisi.'],
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: [254, 'Email terlalu panjang.'],
  },
  password: {
    type: String,
    required: [true, 'Password wajib diisi.'],
    minlength: [8, 'Password minimal 8 karakter.'],
    maxlength: [72, 'Password maksimal 72 karakter.'],
    select: false,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
    required: true,
  },
  created_by: {
    type: String,
    default: 'system',
  },
  updated_by: {
    type: String,
    default: 'system',
  },
  archived: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: {
    transform(_document, returnedObject) {
      delete returnedObject.password;
      delete returnedObject.__v;
      return returnedObject;
    },
  },
});

userSchema.pre('validate', function setSelfAuditFields() {
  if (this.isNew) {
    this.created_by = this._id.toString();
    this.updated_by = this._id.toString();
  }
});

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;

  const configuredRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
  const saltRounds = Number.isInteger(configuredRounds) && configuredRounds >= 10 && configuredRounds <= 15
    ? configuredRounds
    : 12;

  this.password = await bcrypt.hash(this.password, saltRounds);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
