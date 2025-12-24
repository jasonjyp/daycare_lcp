const express = require('express');
const { getDatabase } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get attendance for a specific date (must come before /:id)
router.get('/date/:date', authenticateToken, (req, res) => {
  const { date } = req.params;
  const db = getDatabase();

  db.all(`
    SELECT 
      a.id,
      a.client_id,
      a.date,
      a.check_in_time,
      a.check_out_time,
      a.status,
      a.notes,
      a.created_by,
      c.first_name,
      c.last_name,
      c.client_id as client_identifier,
      u.full_name as created_by_name
    FROM attendance a
    JOIN clients c ON a.client_id = c.id
    LEFT JOIN users u ON a.created_by = u.id
    WHERE a.date = ?
    ORDER BY c.last_name, c.first_name
  `, [date], (err, attendance) => {
    if (err) {
      console.error('Error fetching attendance:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    console.log(`Fetched ${attendance.length} attendance records for date: ${date}`);
    res.json(attendance);
  });
});

// Get single attendance record (must come after /date/:date)
router.get('/:id', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.get(`
    SELECT 
      a.*,
      c.first_name,
      c.last_name,
      c.client_id,
      u.full_name as created_by_name
    FROM attendance a
    JOIN clients c ON a.client_id = c.id
    LEFT JOIN users u ON a.created_by = u.id
    WHERE a.id = ?
  `, [req.params.id], (err, attendance) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!attendance) {
      return res.status(404).json({ error: 'Attendance record not found' });
    }
    res.json(attendance);
  });
});

// Get attendance for a client
router.get('/client/:clientId', authenticateToken, (req, res) => {
  const { clientId } = req.params;
  const { startDate, endDate } = req.query;
  const db = getDatabase();

  let query = `
    SELECT * FROM attendance 
    WHERE client_id = ?
  `;
  const params = [clientId];

  if (startDate && endDate) {
    query += ' AND date BETWEEN ? AND ?';
    params.push(startDate, endDate);
  }

  query += ' ORDER BY date DESC';

  db.all(query, params, (err, attendance) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(attendance);
  });
});

// Create or update attendance
router.post('/', authenticateToken, (req, res) => {
  const { clientId, date, checkInTime, checkOutTime, status, notes } = req.body;

  if (!clientId || !date) {
    return res.status(400).json({ error: 'Client ID and date required' });
  }

  const db = getDatabase();

  // Check if attendance already exists
  db.get(
    'SELECT id FROM attendance WHERE client_id = ? AND date = ?',
    [clientId, date],
    (err, existing) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (existing) {
        // Update existing attendance
        db.run(
          `UPDATE attendance 
           SET check_in_time = ?, check_out_time = ?, status = ?, notes = ?
           WHERE id = ?`,
          [checkInTime || null, checkOutTime || null, status || 'present', notes || null, existing.id],
          function(updateErr) {
            if (updateErr) {
              return res.status(500).json({ error: 'Database error' });
            }
            
            // Emit real-time update
            const io = req.app.get('io');
            if (io) {
              io.to(`date-${date}`).emit('attendance-updated', { attendanceId: existing.id, date });
            }
            
            res.json({ id: existing.id, message: 'Attendance updated successfully' });
          }
        );
      } else {
        // Create new attendance
        db.run(
          `INSERT INTO attendance (client_id, date, check_in_time, check_out_time, status, notes, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [clientId, date, checkInTime || null, checkOutTime || null, status || 'present', notes || null, req.user.id],
          function(insertErr) {
            if (insertErr) {
              return res.status(500).json({ error: 'Database error' });
            }
            
            // Emit real-time update
            const io = req.app.get('io');
            if (io) {
              io.to(`date-${date}`).emit('attendance-created', { attendanceId: this.lastID, date });
            }
            
            res.status(201).json({ id: this.lastID, message: 'Attendance created successfully' });
          }
        );
      }
    }
  );
});

// Get today's attendance summary
router.get('/today/summary', authenticateToken, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const db = getDatabase();

  db.get(`
    SELECT 
      COUNT(*) as total_clients,
      SUM(CASE WHEN a.id IS NOT NULL THEN 1 ELSE 0 END) as present_count,
      SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_count
    FROM clients c
    LEFT JOIN attendance a ON c.id = a.client_id AND a.date = ?
    WHERE c.status = 'active'
  `, [today], (err, summary) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(summary);
  });
});

module.exports = router;

