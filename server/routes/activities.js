const express = require('express');
const { getDatabase } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all Appendix A activities
router.get('/appendix-a', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.all(
    'SELECT * FROM appendix_a_activities WHERE is_active = 1 ORDER BY category, name',
    (err, activities) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(activities);
    }
  );
});

// Get all Appendix B activities
router.get('/appendix-b', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.all(
    'SELECT * FROM appendix_b_activities WHERE is_active = 1 ORDER BY category, name',
    (err, activities) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(activities);
    }
  );
});

// Get activities for a specific attendance record
router.get('/attendance/:attendanceId', authenticateToken, (req, res) => {
  const { attendanceId } = req.params;
  const db = getDatabase();

  db.all(`
    SELECT 
      ca.*,
      CASE 
        WHEN ca.activity_type = 'appendix_a' THEN aa.name
        WHEN ca.activity_type = 'appendix_b' THEN ab.name
      END as activity_name,
      CASE 
        WHEN ca.activity_type = 'appendix_a' THEN aa.category
        WHEN ca.activity_type = 'appendix_b' THEN ab.category
      END as activity_category
    FROM client_activities ca
    LEFT JOIN appendix_a_activities aa ON ca.activity_type = 'appendix_a' AND ca.activity_id = aa.id
    LEFT JOIN appendix_b_activities ab ON ca.activity_type = 'appendix_b' AND ca.activity_id = ab.id
    WHERE ca.attendance_id = ?
    ORDER BY ca.activity_type, ca.activity_id
  `, [attendanceId], (err, activities) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(activities);
  });
});

// Record or update a client activity
router.post('/', authenticateToken, (req, res) => {
  const { attendanceId, activityType, activityId, participationType, notes } = req.body;

  if (!attendanceId || !activityType || !activityId) {
    return res.status(400).json({ 
      error: 'Attendance ID, activity type, and activity ID required' 
    });
  }

  // Participation type is optional
  if (participationType && !['active', 'passive', 'refused', 'unable'].includes(participationType)) {
    return res.status(400).json({ error: 'Participation type must be "active", "passive", "refused", or "unable" if provided' });
  }

  const db = getDatabase();

  // Get client_id from attendance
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
         WHERE client_id = ? AND attendance_id = ? AND activity_type = ? AND activity_id = ?`,
        [attendance.client_id, attendanceId, activityType, activityId],
        (err, existing) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          if (existing) {
            // Update existing activity
            db.run(
              `UPDATE client_activities 
               SET participation_type = ?, notes = ?, recorded_at = CURRENT_TIMESTAMP, recorded_by = ?
               WHERE id = ?`,
              [participationType || null, notes || null, req.user.id, existing.id],
              function(updateErr) {
                if (updateErr) {
                  return res.status(500).json({ error: 'Database error' });
                }
                
                // Emit real-time update
                const io = req.app.get('io');
                if (io) {
                  io.to(`date-${attendance.date}`).emit('activity-updated', { 
                    attendanceId, 
                    date: attendance.date 
                  });
                }
                
                res.json({ id: existing.id, message: 'Activity updated successfully' });
              }
            );
          } else {
            // Create new activity
            db.run(
              `INSERT INTO client_activities 
               (client_id, attendance_id, activity_type, activity_id, participation_type, notes, recorded_by)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [attendance.client_id, attendanceId, activityType, activityId, participationType || null, notes || null, req.user.id],
              function(insertErr) {
                if (insertErr) {
                  return res.status(500).json({ error: 'Database error' });
                }
                
                // Emit real-time update
                const io = req.app.get('io');
                if (io) {
                  io.to(`date-${attendance.date}`).emit('activity-created', { 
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

// Delete an activity
router.delete('/:id', authenticateToken, (req, res) => {
  const db = getDatabase();

  // Get attendance date for real-time update
  db.get(
    `SELECT a.date, ca.attendance_id 
     FROM client_activities ca
     JOIN attendance a ON ca.attendance_id = a.id
     WHERE ca.id = ?`,
    [req.params.id],
    (err, activity) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!activity) {
        return res.status(404).json({ error: 'Activity not found' });
      }

      db.run(
        'DELETE FROM client_activities WHERE id = ?',
        [req.params.id],
        function(deleteErr) {
          if (deleteErr) {
            return res.status(500).json({ error: 'Database error' });
          }

          // Emit real-time update
          const io = req.app.get('io');
          if (io) {
            io.to(`date-${activity.date}`).emit('activity-deleted', { 
              attendanceId: activity.attendance_id, 
              date: activity.date 
            });
          }

          res.json({ message: 'Activity deleted successfully' });
        }
      );
    }
  );
});

// Get completion status for a date
router.get('/completion/:date', authenticateToken, (req, res) => {
  const { date } = req.params;
  const db = getDatabase();

  db.all(`
    SELECT 
      a.id as attendance_id,
      a.client_id,
      c.first_name,
      c.last_name,
      COUNT(DISTINCT CASE WHEN ca.activity_type = 'appendix_a' THEN ca.id END) as appendix_a_count,
      COUNT(DISTINCT CASE WHEN ca.activity_type = 'appendix_b' THEN ca.id END) as appendix_b_count,
      (SELECT COUNT(*) FROM appendix_a_activities WHERE is_active = 1) as total_appendix_a,
      (SELECT COUNT(*) FROM appendix_b_activities WHERE is_active = 1) as total_appendix_b
    FROM attendance a
    JOIN clients c ON a.client_id = c.id
    LEFT JOIN client_activities ca ON a.id = ca.attendance_id
    WHERE a.date = ?
    GROUP BY a.id, a.client_id, c.first_name, c.last_name
    ORDER BY c.last_name, c.first_name
  `, [date], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

module.exports = router;


