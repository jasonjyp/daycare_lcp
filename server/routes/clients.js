const express = require('express');
const { getDatabase } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all clients
router.get('/', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.all(
    'SELECT * FROM clients WHERE status = ? ORDER BY last_name, first_name',
    ['active'],
    (err, clients) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(clients);
    }
  );
});

// Get single client
router.get('/:id', authenticateToken, (req, res) => {
  const db = getDatabase();
  db.get(
    'SELECT * FROM clients WHERE id = ?',
    [req.params.id],
    (err, client) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!client) {
        return res.status(404).json({ error: 'Client not found' });
      }
      res.json(client);
    }
  );
});

// Create client
router.post('/', authenticateToken, (req, res) => {
  const { firstName, lastName, dateOfBirth, clientId } = req.body;

  if (!firstName || !lastName) {
    return res.status(400).json({ error: 'First name and last name required' });
  }

  const db = getDatabase();
  db.run(
    'INSERT INTO clients (first_name, last_name, date_of_birth, client_id) VALUES (?, ?, ?, ?)',
    [firstName, lastName, dateOfBirth || null, clientId || null],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint')) {
          return res.status(400).json({ error: 'Client ID already exists' });
        }
        return res.status(500).json({ error: 'Database error' });
      }
      res.status(201).json({ id: this.lastID, message: 'Client created successfully' });
    }
  );
});

// Update client
router.put('/:id', authenticateToken, (req, res) => {
  const { firstName, lastName, dateOfBirth, clientId, status } = req.body;
  const db = getDatabase();

  db.run(
    'UPDATE clients SET first_name = ?, last_name = ?, date_of_birth = ?, client_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [firstName, lastName, dateOfBirth || null, clientId || null, status || 'active', req.params.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Client not found' });
      }
      res.json({ message: 'Client updated successfully' });
    }
  );
});

module.exports = router;


