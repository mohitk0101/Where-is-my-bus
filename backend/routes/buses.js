const express = require('express');
const router = express.Router();
const Bus = require('../models/Bus');
const Track = require('../models/Track');
const RoutePoint = require('../models/Route');

// Get all active buses
router.get('/', async (req, res) => {
  try {
    const buses = await Bus.find({ active: true })
      .populate('driver', 'name phone')
      .sort({ busNumber: 1 });
      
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

// Get bus by number with latest location
router.get('/by-number/:busNumber', async (req, res) => {
  try {
    const bus = await Bus.findOne({ busNumber: req.params.busNumber })
      .populate('driver', 'name phone')
      .populate('route');
      
    if (!bus) {
      return res.status(404).json({ 
        success: false,
        message: 'Bus not found' 
      });
    }
    
    // Get latest tracking data
    const latestTrack = await Track.findOne({ bus: bus._id })
      .sort({ timestamp: -1 })
      .limit(1);
    
    // Get recent tracking history (last 10 points)
    const trackHistory = await Track.find({ bus: bus._id })
      .sort({ timestamp: -1 })
      .limit(10);
    
    return res.json({ 
      success: true,
      bus, 
      currentLocation: latestTrack,
      trackHistory,
      route: bus.route
    });
  } catch (error) {
    console.error('Get bus error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch bus details' 
    });
  }
});

// Search buses by source and destination
router.get('/search', async (req, res) => {
  try {
    const { source, dest } = req.query;
    
    if (!source || !dest) {
      return res.status(400).json({ 
        success: false,
        message: 'Source and destination required' 
      });
    }
    
    // Find all route points matching source and destination
    const sourcePoints = await RoutePoint.find({ 
      stopName: new RegExp(source, 'i') 
    });
    const destPoints = await RoutePoint.find({ 
      stopName: new RegExp(dest, 'i') 
    });
    
    // Find buses that have both stops in correct sequence
    const validBuses = new Set();
    
    for (const srcPoint of sourcePoints) {
      for (const destPoint of destPoints) {
        if (String(srcPoint.bus) === String(destPoint.bus) && 
            srcPoint.seq < destPoint.seq) {
          validBuses.add(String(srcPoint.bus));
        }
      }
    }
    
    // Fetch bus details
    const buses = await Bus.find({ 
      _id: { $in: Array.from(validBuses) },
      active: true 
    })
    .populate('driver', 'name phone')
    .populate('route');
    
    // Add latest location for each bus
    const busesWithLocation = await Promise.all(
      buses.map(async (bus) => {
        const latestTrack = await Track.findOne({ bus: bus._id })
          .sort({ timestamp: -1 })
          .limit(1);
        
        return {
          ...bus.toObject(),
          currentLocation: latestTrack
        };
      })
    );
    
    return res.json({ 
      success: true,
      buses: busesWithLocation,
      count: busesWithLocation.length 
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Search failed' 
    });
  }
});

// Get all routes/stops
router.get('/routes', async (req, res) => {
  try {
    const routes = await RoutePoint.find()
      .populate('bus', 'busNumber name')
      .sort({ bus: 1, seq: 1 });
      
    // Group by bus
    const groupedRoutes = routes.reduce((acc, point) => {
      const busId = point.bus._id.toString();
      if (!acc[busId]) {
        acc[busId] = {
          bus: point.bus,
          stops: []
        };
      }
      acc[busId].stops.push({
        stopName: point.stopName,
        coords: point.coords,
        seq: point.seq
      });
      return acc;
    }, {});
    
    res.json({ 
      success: true,
      routes: Object.values(groupedRoutes) 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch routes' 
    });
  }
});

// Get live tracking updates for a specific bus
router.get('/:busId/track', async (req, res) => {
  try {
    const tracks = await Track.find({ bus: req.params.busId })
      .sort({ timestamp: -1 })
      .limit(50);
      
    res.json({ 
      success: true,
      tracks 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch tracking data' 
    });
  }
});

module.exports = router;