const mongoose = require('mongoose');

const busSchema = new mongoose.Schema({
  busNumber: { 
    type: String, 
    unique: true,
    required: true 
  },
  name: String,
  type: {
    type: String,
    enum: ['regular', 'express', 'luxury'],
    default: 'regular'
  },
  capacity: {
    type: Number,
    default: 50
  },
  route: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'RoutePoint' 
  }],
  driver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  active: { 
    type: Boolean, 
    default: false 
  },
  currentLocation: {
    coords: {
      lat: Number,
      lng: Number
    },
    timestamp: Date,
    speed: Number // km/h
  },
  status: {
    type: String,
    enum: ['idle', 'in-transit', 'breakdown', 'maintenance'],
    default: 'idle'
  }
}, { 
  timestamps: true 
});

// Index for faster searches
busSchema.index({ busNumber: 1, active: 1 });

module.exports = mongoose.model('Bus', busSchema);