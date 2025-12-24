const express = require('express');
const { getDatabase } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all daily activities
router.get('/', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.all(
    'SELECT * FROM daily_activities WHERE is_active = 1 ORDER BY display_order, name',
    (err, activities) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(activities);
    }
  );
});

// Get activities for checked-in clients on a specific date
router.get('/date/:date', authenticateToken, (req, res) => {
  const { date } = req.params;
  const db = getDatabase();

  db.all(`
    SELECT 
      a.id as attendance_id,
      a.client_id,
      c.first_name,
      c.last_name,
      c.client_id as client_identifier,
      da.id as activity_id,
      da.name as activity_name,
      ca.id as client_activity_id,
      ca.participation_type
    FROM attendance a
    JOIN clients c ON a.client_id = c.id
    CROSS JOIN daily_activities da
    LEFT JOIN client_activities ca ON ca.attendance_id = a.id 
      AND ca.activity_type = 'daily' 
      AND ca.activity_id = da.id
    WHERE a.date = ? AND a.status = 'present'
    ORDER BY c.last_name, c.first_name, da.display_order
  `, [date], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Update activity participation type for a client
router.post('/update', authenticateToken, (req, res) => {
  const { attendanceId, activityId, participationType } = req.body;

  if (!attendanceId || !activityId) {
    return res.status(400).json({ error: 'Attendance ID and activity ID required' });
  }

  if (participationType && !['active', 'passive', 'refused', 'unable'].includes(participationType)) {
    return res.status(400).json({ error: 'Invalid participation type' });
  }

  const db = getDatabase();

  // Get client_id and date from attendance
  db.get(
    'SELECT client_id, date FROM attendance WHERE id = ?',
    [attendanceId],
    (err, attendance) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!attendance) {
        return res.status(404).json({ error: 'Attendance record not found' });
      }

      // Check if activity already exists
      db.get(
        `SELECT id FROM client_activities 
         WHERE client_id = ? AND attendance_id = ? AND activity_type = 'daily' AND activity_id = ?`,
        [attendance.client_id, attendanceId, activityId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          if (existing) {
            if (!participationType) {
              // Delete activity if participation type is empty/null
              db.run(
                'DELETE FROM client_activities WHERE id = ?',
                [existing.id],
                function(deleteErr) {
                  if (deleteErr) {
                    return res.status(500).json({ error: 'Database error' });
                  }

                  // Emit real-time update
                  const io = req.app.get('io');
                  if (io) {
                    io.to(`date-${attendance.date}`).emit('daily-activity-updated', { 
                      attendanceId, 
                      date: attendance.date 
                    });
                  }

                  res.json({ message: 'Activity removed successfully' });
                }
              );
            } else {
              // Update existing activity
              db.run(
                `UPDATE client_activities 
                 SET participation_type = ?, recorded_at = CURRENT_TIMESTAMP, recorded_by = ?
                 WHERE id = ?`,
                [participationType, req.user.id, existing.id],
                function(updateErr) {
                  if (updateErr) {
                    return res.status(500).json({ error: 'Database error' });
                  }

                  // Emit real-time update
                  const io = req.app.get('io');
                  if (io) {
                    io.to(`date-${attendance.date}`).emit('daily-activity-updated', { 
                      attendanceId, 
                      date: attendance.date 
                    });
                  }

                  res.json({ message: 'Activity updated successfully' });
                }
              );
            }
          } else {
            if (!participationType) {
              // Nothing to do if no participation type and no existing record
              return res.json({ message: 'No change' });
            }
            // Create new activity
            db.run(
              `INSERT INTO client_activities 
               (client_id, attendance_id, activity_type, activity_id, participation_type, recorded_by)
               VALUES (?, ?, 'daily', ?, ?, ?)`,
              [attendance.client_id, attendanceId, activityId, participationType, req.user.id],
              function(insertErr) {
                if (insertErr) {
                  return res.status(500).json({ error: 'Database error' });
                }

                // Emit real-time update
                const io = req.app.get('io');
                if (io) {
                  io.to(`date-${attendance.date}`).emit('daily-activity-updated', { 
                    attendanceId, 
                    date: attendance.date 
                  });
                }

                res.status(201).json({ id: this.lastID, message: 'Activity recorded successfully' });
              }
            );
          }
        }
      );
    }
  );
});

module.exports = router;

