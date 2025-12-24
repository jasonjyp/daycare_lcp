const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { initDatabase, getDatabase } = require('./database');
const authRoutes = require('./routes/auth');
const clientRoutes = require('./routes/clients');
const attendanceRoutes = require('./routes/attendance');
const activityRoutes = require('./routes/activities');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
initDatabase().then(() => {
  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/clients', clientRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/activities', activityRoutes);
  app.use('/api/daily-activities', require('./routes/daily-activities'));

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
  });

  // Socket.io for real-time updates
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Join room for a specific date to receive updates
    socket.on('join-date', (date) => {
      socket.join(`date-${date}`);
      console.log(`Socket ${socket.id} joined date room: ${date}`);
    });

    socket.on('leave-date', (date) => {
      socket.leave(`date-${date}`);
    });
  });

  // Make io available to routes
  app.set('io', io);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

module.exports = { app, io };


