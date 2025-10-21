const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const Bus = require('../models/Bus');
const User = require('../models/User');
const RoutePoint = require('../models/Route');
const Track = require('../models/Track');

// All admin routes require authentication and admin role
router.use(auth);
router.use(rbac(['admin']));

// Dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const [busCount, driverCount, activeCount, trackCount] = await Promise.all([
      Bus.countDocuments(),
      User.countDocuments({ role: 'driver' }),
      Bus.countDocuments({ active: true }),
      Track.countDocuments({
        timestamp: { $gte: new Date(Date.now() - 24*60*60*1000) }
      })
    ]);
    
    res.json({
      success: true,
      stats: {
        totalBuses: busCount,
        totalDrivers: driverCount,
        activeBuses: activeCount,
        recentTracks: trackCount
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch stats' 
    });
  }
});

// CRUD Buses
router.get('/buses', async (req, res) => {
  try {
    const buses = await Bus.find()
      .populate('driver', 'name phone email')
      .populate('route')
      .sort({ createdAt: -1 });
      
    res.json({ 
      success: true,
      buses 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch buses' 
    });
  }
});

router.post('/buses', async (req, res) => {
  try {
    const { busNumber, name, type, capacity, routeStops, driverPhone } = req.body;
    
    // Check if bus number already exists
    const existing = await Bus.findOne({ busNumber });
    if (existing) {
      return res.status(400).json({ 
        success: false,
        message: 'Bus number already exists' 
      });
    }
    
    // Create bus
    const bus = await Bus.create({
      busNumber,
      name: name || `Bus ${busNumber}`,
      type: type || 'regular',
      capacity: capacity || 50
    });
    
    // Create route points if provided
    if (routeStops && routeStops.length > 0) {
      const routePoints = [];
      for (let i = 0; i < routeStops.length; i++) {
        const stop = routeStops[i];
        const point = await RoutePoint.create({
          name: stop.name || `Stop ${i + 1}`,
          stopName: stop.stopName,
          coords: stop.coords,
          seq: i + 1,
          bus: bus._id,
          estimatedTime: stop.estimatedTime || i * 10,
          distanceFromPrev: stop.distanceFromPrev || 0
        });
        routePoints.push(point._id);
      }
      bus.route = routePoints;
      await bus.save();
    }
    
    // Assign driver if phone provided
    if (driverPhone) {
      let driver = await User.findOne({ phone: driverPhone });
      if (!driver) {
        driver = await User.create({
          phone: driverPhone,
          name: `Driver ${driverPhone.slice(-4)}`,
          role: 'driver'
        });
      }
      
      // Remove from any previous bus
      if (driver.assignedBus) {
        await Bus.findByIdAndUpdate(driver.assignedBus, { driver: null });
      }
      
      driver.assignedBus = bus._id;
      await driver.save();
      
      bus.driver = driver._id;
      await bus.save();
    }
    
    const populatedBus = await Bus.findById(bus._id)
      .populate('driver', 'name phone')
      .populate('route');
    
    res.json({ 
      success: true,
      message: 'Bus created successfully',
      bus: populatedBus 
    });
  } catch (error) {
    console.error('Create bus error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to create bus' 
    });
  }
});

router.put('/buses/:id', async (req, res) => {
  try {
    const { busNumber, name, type, capacity, driverPhone } = req.body;
    
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ 
        success: false,
        message: 'Bus not found' 
      });
    }
    
    // Update basic info
    if (busNumber) bus.busNumber = busNumber;
    if (name) bus.name = name;
    if (type) bus.type = type;
    if (capacity) bus.capacity = capacity;
    
    // Update driver if phone changed
    if (driverPhone) {
      let driver = await User.findOne({ phone: driverPhone });
      if (!driver) {
        driver = await User.create({
          phone: driverPhone,
          name: `Driver ${driverPhone.slice(-4)}`,
          role: 'driver'
        });
      }
      
      // Remove old driver assignment
      if (bus.driver) {
        await User.findByIdAndUpdate(bus.driver, { assignedBus: null });
      }
      
      driver.assignedBus = bus._id;
      await driver.save();
      bus.driver = driver._id;
    }
    
    await bus.save();
    
    const updatedBus = await Bus.findById(bus._id)
      .populate('driver', 'name phone')
      .populate('route');
    
    res.json({ 
      success: true,
      message: 'Bus updated successfully',
      bus: updatedBus 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to update bus' 
    });
  }
});

router.delete('/buses/:id', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ 
        success: false,
        message: 'Bus not found' 
      });
    }
    
    // Remove driver assignment
    if (bus.driver) {
      await User.findByIdAndUpdate(bus.driver, { assignedBus: null });
    }
    
    // Delete route points
    await RoutePoint.deleteMany({ bus: bus._id });
    
    // Delete tracking history
    await Track.deleteMany({ bus: bus._id });
    
    // Delete bus
    await bus.deleteOne();
    
    res.json({ 
      success: true,
      message: 'Bus deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to delete bus' 
    });
  }
});

// CRUD Drivers
router.get('/drivers', async (req, res) => {
  try {
    const drivers = await User.find({ role: 'driver' })
      .populate('assignedBus', 'busNumber name')
      .sort({ createdAt: -1 });
      
    res.json({ 
      success: true,
      drivers 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch drivers' 
    });
  }
});

router.post('/drivers', async (req, res) => {
  try {
    const { name, phone, email, busId } = req.body;
    
    if (!phone) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number required' 
      });
    }
    
    // Check if phone already exists
    const existing = await User.findOne({ phone });
    if (existing) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number already registered' 
      });
    }
    
    const driver = await User.create({
      name: name || `Driver ${phone.slice(-4)}`,
      phone,
      email,
      role: 'driver'
    });
    
    // Assign to bus if provided
    if (busId) {
      const bus = await Bus.findById(busId);
      if (bus) {
        driver.assignedBus = bus._id;
        await driver.save();
        
        bus.driver = driver._id;
        await bus.save();
      }
    }
    
    res.json({ 
      success: true,
      message: 'Driver created successfully',
      driver 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to create driver' 
    });
  }
});

router.delete('/drivers/:id', async (req, res) => {
  try {
    const driver = await User.findById(req.params.id);
    if (!driver || driver.role !== 'driver') {
      return res.status(404).json({ 
        success: false,
        message: 'Driver not found' 
      });
    }
    
    // Remove from bus
    if (driver.assignedBus) {
      await Bus.findByIdAndUpdate(driver.assignedBus, { driver: null });
    }
    
    await driver.deleteOne();
    
    res.json({ 
      success: true,
      message: 'Driver deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to delete driver' 
    });
  }
});

// Live monitoring
router.get('/live', async (req, res) => {
  try {
    const activeBuses = await Bus.find({ active: true })
      .populate('driver', 'name phone lastLocation')
      .populate('currentLocation');
      
    const busesWithTracks = await Promise.all(
      activeBuses.map(async (bus) => {
        const recentTracks = await Track.find({ bus: bus._id })
          .sort({ timestamp: -1 })
          .limit(5);
        
        return {
          ...bus.toObject(),
          recentTracks
        };
      })
    );
    
    res.json({ 
      success: true,
      activeBuses: busesWithTracks 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch live data' 
    });
  }
});

module.exports = router;