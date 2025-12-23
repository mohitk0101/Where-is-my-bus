const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema({
  bus: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Bus',
    required: true 
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  coords: { 
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  speed: Number, // km/h
  heading: Number, // degrees
  accuracy: Number, // meters
  timestamp: { 
    type: Date, 
    default: Date.now 
  }
});

// Index for efficient queries
trackSchema.index({ bus: 1, timestamp: -1 });
trackSchema.index({ timestamp: 1 }); // For cleanup old records

// Auto-delete old records after 24 hours
trackSchema.index({ timestamp: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('Track', trackSchema);