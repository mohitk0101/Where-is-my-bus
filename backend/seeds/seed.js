require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Bus = require('../models/Bus');
const RoutePoint = require('../models/Route');
const User = require('../models/User');
const Track = require('../models/Track');

const sampleStops = [
  { stopName: 'Central Station', coords: { lat: 28.6139, lng: 77.2090 } },
  { stopName: 'Park Avenue', coords: { lat: 28.6229, lng: 77.2195 } },
  { stopName: 'Tech Hub', coords: { lat: 28.6319, lng: 77.2300 } },
  { stopName: 'City Mall', coords: { lat: 28.6409, lng: 77.2405 } },
  { stopName: 'University Gate', coords: { lat: 28.6499, lng: 77.2510 } },
  { stopName: 'Airport Terminal', coords: { lat: 28.6589, lng: 77.2615 } }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/where_is_my_bus');
    console.log('✅ Connected to MongoDB');
    
    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      Bus.deleteMany({}),
      RoutePoint.deleteMany({}),
      User.deleteMany({}),
      Track.deleteMany({})
    ]);
    
    // Create Admin User
    console.log('👤 Creating admin user...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@whereismybus.com',
      role: 'admin',
      passwordHash: adminPassword
    });
    
    // Create Drivers
    console.log('👥 Creating drivers...');
    const drivers = await Promise.all([
      User.create({
        name: 'John Driver',
        phone: '9999999901',
        email: 'john@driver.com',
        role: 'driver'
      }),
      User.create({
        name: 'Sarah Driver',
        phone: '9999999902',
        email: 'sarah@driver.com',
        role: 'driver'
      }),
      User.create({
        name: 'Mike Driver',
        phone: '9999999903',
        email: 'mike@driver.com',
        role: 'driver'
      })
    ]);
    
    // Create Public Users
    console.log('👥 Creating public users...');
    await Promise.all([
      User.create({
        name: 'Public User 1',
        email: 'user1@public.com',
        role: 'public'
      }),
      User.create({
        name: 'Public User 2',
        email: 'user2@public.com',
        role: 'public'
      })
    ]);
    
    // Create Buses with Routes
    console.log('🚌 Creating buses and routes...');
    
    // Bus 1 - Express
    const bus1 = await Bus.create({
      busNumber: 'EX-101',
      name: 'Airport Express',
      type: 'express',
      capacity: 60,
      driver: drivers[0]._id,
      active: true,
      status: 'in-transit'
    });
    
    // Create route for Bus 1
    const bus1Routes = [];
    for (let i = 0; i < sampleStops.length; i++) {
      const routePoint = await RoutePoint.create({
        name: `EX-101 Stop ${i + 1}`,
        stopName: sampleStops[i].stopName,
        coords: sampleStops[i].coords,
        seq: i + 1,
        bus: bus1._id,
        estimatedTime: i * 15,
        distanceFromPrev: i === 0 ? 0 : 5.2
      });
      bus1Routes.push(routePoint._id);
    }
    bus1.route = bus1Routes;
    await bus1.save();
    
    // Assign driver to bus
    drivers[0].assignedBus = bus1._id;
    await drivers[0].save();
    
    // Bus 2 - Regular
    const bus2 = await Bus.create({
      busNumber: 'R-202',
      name: 'City Circular',
      type: 'regular',
      capacity: 50,
      driver: drivers[1]._id,
      active: false,
      status: 'idle'
    });
    
    // Create route for Bus 2 (reverse order)
    const bus2Routes = [];
    for (let i = sampleStops.length - 1; i >= 0; i--) {
      const routePoint = await RoutePoint.create({
        name: `R-202 Stop ${sampleStops.length - i}`,
        stopName: sampleStops[i].stopName,
        coords: sampleStops[i].coords,
        seq: sampleStops.length - i,
        bus: bus2._id,
        estimatedTime: (sampleStops.length - i - 1) * 12,
        distanceFromPrev: i === sampleStops.length - 1 ? 0 : 4.8
      });
      bus2Routes.push(routePoint._id);
    }
    bus2.route = bus2Routes;
    await bus2.save();
    
    drivers[1].assignedBus = bus2._id;
    await drivers[1].save();
    
    // Bus 3 - Luxury
    const bus3 = await Bus.create({
      busNumber: 'LX-303',
      name: 'Premium Shuttle',
      type: 'luxury',
      capacity: 40,
      driver: drivers[2]._id,
      active: true,
      status: 'in-transit'
    });
    
    // Create partial route for Bus 3
    const bus3Routes = [];
    for (let i = 1; i < sampleStops.length - 1; i++) {
      const routePoint = await RoutePoint.create({
        name: `LX-303 Stop ${i}`,
        stopName: sampleStops[i].stopName,
        coords: sampleStops[i].coords,
        seq: i,
        bus: bus3._id,
        estimatedTime: (i - 1) * 18,
        distanceFromPrev: i === 1 ? 0 : 6.1
      });
      bus3Routes.push(routePoint._id);
    }
    bus3.route = bus3Routes;
    await bus3.save();
    
    drivers[2].assignedBus = bus3._id;
    await drivers[2].save();
    
    // Create some sample tracking data for active buses
    console.log('📍 Creating sample tracking data...');
    
    // Recent tracks for Bus 1
    const now = new Date();
    for (let i = 0; i < 10; i++) {
      await Track.create({
        bus: bus1._id,
        driver: drivers[0]._id,
        coords: {
          lat: 28.6139 + (i * 0.009),
          lng: 77.2090 + (i * 0.0105)
        },
        speed: 30 + Math.random() * 20,
        heading: 45,
        accuracy: 10,
        timestamp: new Date(now.getTime() - (10 - i) * 5 * 60 * 1000)
      });
    }
    
    // Recent tracks for Bus 3
    for (let i = 0; i < 5; i++) {
      await Track.create({
        bus: bus3._id,
        driver: drivers[2]._id,
        coords: {
          lat: 28.6229 + (i * 0.007),
          lng: 77.2195 + (i * 0.008)
        },
        speed: 25 + Math.random() * 15,
        heading: 120,
        accuracy: 15,
        timestamp: new Date(now.getTime() - (5 - i) * 3 * 60 * 1000)
      });
    }
    
    // Update current locations
    await Bus.findByIdAndUpdate(bus1._id, {
      currentLocation: {
        coords: { lat: 28.6220, lng: 77.2195 },
        timestamp: now,
        speed: 35
      }
    });
    
    await Bus.findByIdAndUpdate(bus3._id, {
      currentLocation: {
        coords: { lat: 28.6285, lng: 77.2235 },
        timestamp: now,
        speed: 28
      }
    });
    
    console.log('\n✅ Database seeded successfully!');
    console.log('\n📋 Test Credentials:');
    console.log('├── Admin: admin@whereismybus.com / admin123');
    console.log('├── Driver 1 Phone: 9999999901 (OTP will be shown in console)');
    console.log('├── Driver 2 Phone: 9999999902');
    console.log('├── Driver 3 Phone: 9999999903');
    console.log('└── Public Users: user1@public.com, user2@public.com (any password)');
    
    console.log('\n🚌 Created Buses:');
    console.log('├── EX-101: Airport Express (Active)');
    console.log('├── R-202: City Circular (Idle)');
    console.log('└── LX-303: Premium Shuttle (Active)');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeding
seedDatabase();