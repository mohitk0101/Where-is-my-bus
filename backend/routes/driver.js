const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const Track = require('../models/Track');
const Bus = require('../models/Bus');
const User = require('../models/User');

// All driver routes require authentication
router.use(auth);
router.use(rbac(['driver']));

// Get driver's assigned bus
router.get('/my-bus', async (req, res) => {
  try {
    if (!req.user.assignedBus) {
      return res.json({ 
        success: true,
        bus: null,
        message: 'No bus assigned' 
      });
    }
    
    const bus = await Bus.findById(req.user.assignedBus)
      .populate('route');
      
    res.json({ 
      success: true,
      bus 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch bus details' 
    });
  }
});

// Start tracking session
router.post('/start-tracking', async (req, res) => {
  try {
    const user = req.user;
    
    if (!user.assignedBus) {
      return res.status(400).json({ 
        success: false,
        message: 'No bus assigned to driver' 
      });
    }
    
    // Update bus status
    await Bus.findByIdAndUpdate(user.assignedBus, {
      active: true,
      status: 'in-transit'
    });
    
    // Update driver status
    user.isActive = true;
    await user.save();
    
    // Notify via socket
    const io = req.app.get('io');
    io.to('public').emit('bus-active', { 
      busId: user.assignedBus,
      active: true 
    });
    io.to('admin').emit('driver-started', {
      driverId: user._id,
      busId: user.assignedBus
    });
    
    res.json({ 
      success: true,
      message: 'Tracking started' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to start tracking' 
    });
  }
});

// Stop tracking session
router.post('/stop-tracking', async (req, res) => {
  try {
    const user = req.user;
    
    if (!user.assignedBus) {
      return res.status(400).json({ 
        success: false,
        message: 'No bus assigned' 
      });
    }
    
    // Update bus status
    await Bus.findByIdAndUpdate(user.assignedBus, {
      active: false,
      status: 'idle'
    });
    
    // Update driver status
    user.isActive = false;
    await user.save();
    
    // Notify via socket
    const io = req.app.get('io');
    io.to('public').emit('bus-inactive', { 
      busId: user.assignedBus,
      active: false 
    });
    io.to('admin').emit('driver-stopped', {
      driverId: user._id,
      busId: user.assignedBus
    });
    
    res.json({ 
      success: true,
      message: 'Tracking stopped' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to stop tracking' 
    });
  }
});

// Submit location update
router.post('/track', async (req, res) => {
  try {
    const { lat, lng, speed, heading, accuracy } = req.body;
    
    // Validate coordinates
    if (!lat || !lng || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid coordinates' 
      });
    }
    
    const user = req.user;
    if (!user.assignedBus) {
      return res.status(400).json({ 
        success: false,
        message: 'No bus assigned to driver' 
      });
    }
    
    // Create tracking record
    const track = await Track.create({
      bus: user.assignedBus,
      driver: user._id,
      coords: { lat, lng },
      speed: speed || 0,
      heading: heading || 0,
      accuracy: accuracy || 10,
      timestamp: new Date()
    });
    
    // Update bus current location
    await Bus.findByIdAndUpdate(user.assignedBus, {
      currentLocation: {
        coords: { lat, lng },
        timestamp: new Date(),
        speed: speed || 0
      }
    });
    
    // Update driver's last location
    user.lastLocation = {
      coords: { lat, lng },
      timestamp: new Date()
    };
    await user.save();
    
    // Broadcast to all clients
    const io = req.app.get('io');
    const updateData = {
      busId: user.assignedBus.toString(),
      coords: { lat, lng },
      speed: speed || 0,
      heading: heading || 0,
      timestamp: track.timestamp,
      driverId: user._id.toString()
    };
    
    io.to('public').emit('location-update', updateData);
    io.to('admin').emit('location-update', updateData);
    
    return res.json({ 
      success: true,
      message: 'Location updated',
      track 
    });
  } catch (error) {
    console.error('Track error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to update location' 
    });
  }
});

// Get tracking history
router.get('/history', async (req, res) => {
  try {
    const { date } = req.query;
    const startDate = date ? new Date(date) : new Date();
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    
    const tracks = await Track.find({
      driver: req.user._id,
      timestamp: {
        $gte: startDate,
        $lt: endDate
      }
    }).sort({ timestamp: -1 });
    
    res.json({ 
      success: true,
      tracks,
      count: tracks.length 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch history' 
    });
  }
});

module.exports = router;