// backend/models/User.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student','college','company'], required: true },
  createdAt: { type: Date, default: Date.now }
});

// optional: make virtual 'id' getter so code using user.id works
UserSchema.virtual('id').get(function () {
  return this._id.toString();
});
UserSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('User', UserSchema);
