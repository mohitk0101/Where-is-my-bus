const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: String,
  email: { 
    type: String, 
    unique: true, 
    sparse: true,
    lowercase: true
  },
  phone: { 
    type: String, 
    unique: true, 
    sparse: true 
  },
  role: { 
    type: String, 
    enum: ['public', 'driver', 'admin'], 
    default: 'public' 
  },
  passwordHash: String,
  assignedBus: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Bus' 
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLocation: {
    coords: {
      lat: Number,
      lng: Number
    },
    timestamp: Date
  },
  _otp: String, // Temporary OTP storage (use Redis in production)
  otpExpiry: Date
}, { 
  timestamps: true 
});

// Index for faster queries
userSchema.index({ email: 1, phone: 1 });

module.exports = mongoose.model('User', userSchema);