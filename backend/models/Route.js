const mongoose = require('mongoose');

const routePointSchema = new mongoose.Schema({
  name: String,
  stopName: {
    type: String,
    required: true
  },
  coords: { 
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  seq: { 
    type: Number, 
    required: true 
  },
  bus: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Bus',
    required: true
  },
  estimatedTime: Number, // Minutes from start
  distanceFromPrev: Number // Kilometers
});

// Compound index for efficient route queries
routePointSchema.index({ bus: 1, seq: 1 });
routePointSchema.index({ stopName: 1 });

module.exports = mongoose.model('RoutePoint', routePointSchema);