import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <h1>LCP Daycare</h1>
        </div>
        <div className="navbar-links">
          <Link
            to="/"
            className={isActive('/') ? 'active' : ''}
          >
            Dashboard
          </Link>
          <Link
            to="/attendance"
            className={isActive('/attendance') ? 'active' : ''}
          >
            Attendance
          </Link>
          <Link
            to="/activity-grid"
            className={isActive('/activity-grid') ? 'active' : ''}
          >
            Activity Grid
          </Link>
          <Link
            to="/clients"
            className={isActive('/clients') ? 'active' : ''}
          >
            Clients
          </Link>
        </div>
        <div className="navbar-user">
          <span className="user-name">{user?.fullName || user?.username}</span>
          <span className="user-role">{user?.role === 'nurse' ? 'Nurse' : user?.role === 'floor_staff' ? 'Floor Staff' : 'Admin'}</span>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;


