const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'database.db');

// Initialize database with schema
function initDatabase() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Error opening database:', err);
        reject(err);
        return;
      }
      console.log('Connected to SQLite database');
    });

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create tables
    db.serialize(() => {
      // Users table (floor staff and nurses)
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('floor_staff', 'nurse', 'admin')),
          full_name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Clients table
      db.run(`
        CREATE TABLE IF NOT EXISTS clients (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          first_name TEXT NOT NULL,
          last_name TEXT NOT NULL,
          date_of_birth DATE,
          client_id TEXT UNIQUE,
          status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Attendance table
      db.run(`
        CREATE TABLE IF NOT EXISTS attendance (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          client_id INTEGER NOT NULL,
          date DATE NOT NULL,
          check_in_time DATETIME,
          check_out_time DATETIME,
          status TEXT DEFAULT 'present' CHECK(status IN ('present', 'absent')),
          notes TEXT,
          created_by INTEGER,
          FOREIGN KEY (client_id) REFERENCES clients(id),
          FOREIGN KEY (created_by) REFERENCES users(id),
          UNIQUE(client_id, date)
        )
      `);

      // Appendix A Activities (Services, Assessments, Plans)
      db.run(`
        CREATE TABLE IF NOT EXISTS appendix_a_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          category TEXT NOT NULL CHECK(category IN ('social', 'recreational', 'personal_care', 'assessment', 'plan')),
          description TEXT,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Appendix B Activities (Regulatory, Program Components)
      db.run(`
        CREATE TABLE IF NOT EXISTS appendix_b_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          category TEXT NOT NULL,
          description TEXT,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Daily Activities (for grid view)
      db.run(`
        CREATE TABLE IF NOT EXISTS daily_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          display_order INTEGER DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Client Activities tracking
      db.run(`
        CREATE TABLE IF NOT EXISTS client_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          client_id INTEGER NOT NULL,
          attendance_id INTEGER NOT NULL,
          activity_type TEXT NOT NULL CHECK(activity_type IN ('appendix_a', 'appendix_b', 'daily')),
          activity_id INTEGER NOT NULL,
          participation_type TEXT CHECK(participation_type IN ('active', 'passive', 'refused', 'unable')),
          notes TEXT,
          recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          recorded_by INTEGER,
          FOREIGN KEY (client_id) REFERENCES clients(id),
          FOREIGN KEY (attendance_id) REFERENCES attendance(id),
          FOREIGN KEY (recorded_by) REFERENCES users(id),
          UNIQUE(client_id, attendance_id, activity_type, activity_id)
        )
      `);

      // Create indexes for performance
      db.run('CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date)');
      db.run('CREATE INDEX IF NOT EXISTS idx_attendance_client ON attendance(client_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_client_activities_attendance ON client_activities(attendance_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_client_activities_client ON client_activities(client_id)');

      // Insert default activities (Appendix A)
      db.run(`
        INSERT OR IGNORE INTO appendix_a_activities (name, category, description) VALUES
        ('Social Interaction', 'social', 'Group social activities and interactions'),
        ('Recreational Activities', 'recreational', 'Games, crafts, and recreational programs'),
        ('Personal Care Assistance', 'personal_care', 'Assistance with personal care needs'),
        ('DON-R Assessment', 'assessment', 'DON-R cognitive assessment'),
        ('MoCA Assessment', 'assessment', 'Montreal Cognitive Assessment'),
        ('Individualized Care Plan', 'plan', 'Individualized care plan activities')
      `);

      // Insert default activities (Appendix B)
      db.run(`
        INSERT OR IGNORE INTO appendix_b_activities (name, category, description) VALUES
        ('Regulatory Compliance', 'regulatory', 'Regulatory compliance activities'),
        ('Program Component - ADHS', 'program', 'ADHS program component activities'),
        ('Health Monitoring', 'health', 'Health and wellness monitoring'),
        ('Nutrition Services', 'nutrition', 'Meal and nutrition services'),
        ('Transportation Services', 'transportation', 'Transportation assistance')
      `);

      // Insert default daily activities
      db.run(`
        INSERT OR IGNORE INTO daily_activities (name, display_order) VALUES
        ('AM Discussion', 1),
        ('Exercise', 2),
        ('Music', 3),
        ('Active Group game', 4),
        ('Cognitive activities', 5),
        ('Individual/work', 6),
        ('1-1 visitation/reminiscence', 7),
        ('Religious/health speakers', 8),
        ('Group celebration/parties', 9),
        ('Beauty/barber shop', 10),
        ('Field trip/ community event', 11),
        ('Grocery mart visit', 12),
        ('Bingo', 13),
        ('Special/demo', 14),
        ('Gym visit', 15)
      `);

      // Create default admin user (password: admin123 - should be changed in production)
      const bcrypt = require('bcryptjs');
      const defaultPassword = bcrypt.hashSync('admin123', 10);
      db.run(`
        INSERT OR IGNORE INTO users (username, password_hash, role, full_name) VALUES
        ('admin', ?, 'admin', 'Administrator')
      `, [defaultPassword], (err) => {
        if (err) {
          console.error('Error creating default user:', err);
        } else {
          console.log('Database initialized successfully');
        }
        resolve(db);
      });
    });
  });
}

function getDatabase() {
  return new sqlite3.Database(DB_PATH);
}

module.exports = { initDatabase, getDatabase };


