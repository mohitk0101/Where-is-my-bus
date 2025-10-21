const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { 
  cors: { 
    origin: '*',
    methods: ['GET', 'POST']
  } 
});

// Store active connections
const activeConnections = new Map();

// Socket.IO for real-time tracking
io.on('connection', (socket) => {
  console.log('New socket connection:', socket.id);
  
  socket.on('joinPublic', () => {
    socket.join('public');
    console.log('Socket joined public room');
  });
  
  socket.on('joinAdmin', () => {
    socket.join('admin');
    console.log('Socket joined admin room');
  });
  
  socket.on('joinDriver', (driverId) => {
    socket.join(`driver-${driverId}`);
    activeConnections.set(driverId, socket.id);
    console.log('Driver joined:', driverId);
  });
  
  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
    // Remove from active connections
    for (const [key, value] of activeConnections.entries()) {
      if (value === socket.id) {
        activeConnections.delete(key);
        break;
      }
    }
  });
});

// Make io accessible in routes
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/where_is_my_bus', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/buses', require('./routes/buses'));
app.use('/api/driver', require('./routes/driver'));
app.use('/api/admin', require('./routes/admin'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO ready for connections`);
});