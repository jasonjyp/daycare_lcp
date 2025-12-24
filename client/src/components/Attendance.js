import React, { useState, useEffect, useMemo, useRef } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/api';
import io from 'socket.io-client';
import './Attendance.css';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

// Convert UTC time to EST/EDT and format as HH:MM
function formatESTTime(utcTimeString) {
  if (!utcTimeString) return '-';
  const date = new Date(utcTimeString);
  // Format in EST/EDT timezone (America/New_York handles DST automatically)
  const estTimeString = date.toLocaleString('en-US', { 
    timeZone: 'America/New_York',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  return estTimeString;
}

function Attendance() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [clients, setClients] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentCheckIns, setRecentCheckIns] = useState(new Set());
  const [recentCheckInClients, setRecentCheckInClients] = useState(new Set());
  const [skipWebSocketReload, setSkipWebSocketReload] = useState(false);
  const checkingInRef = useRef(new Set());
  const skipWebSocketReloadRef = useRef(false);
  const recentCheckInsRef = useRef(new Set());
  const navigate = useNavigate();
  
  // Keep refs in sync with state
  useEffect(() => {
    skipWebSocketReloadRef.current = skipWebSocketReload;
  }, [skipWebSocketReload]);
  
  useEffect(() => {
    recentCheckInsRef.current = recentCheckIns;
  }, [recentCheckIns]);

  useEffect(() => {
    loadData();
    
    // Set up WebSocket connection for real-time updates
    const socket = io(SOCKET_URL);
    socket.emit('join-date', date);

    socket.on('attendance-created', (data) => {
      // Use refs to get current values (not stale closures)
      if (skipWebSocketReloadRef.current || checkingInRef.current.size > 0) {
        return;
      }
      if (data && data.attendanceId && recentCheckInsRef.current.has(data.attendanceId)) {
        return;
      }
      // Only reload for other users' actions
      loadData();
    });

    socket.on('attendance-updated', (data) => {
      // Use refs to get current values (not stale closures)
      if (skipWebSocketReloadRef.current || checkingInRef.current.size > 0) {
        return;
      }
      if (data && data.attendanceId && recentCheckInsRef.current.has(data.attendanceId)) {
        return;
      }
      loadData();
    });

    return () => {
      socket.emit('leave-date', date);
      socket.disconnect();
    };
  }, [date]); // Only reconnect when date changes

  const loadData = async () => {
    setLoading(true);
    try {
      const [clientsRes, attendanceRes] = await Promise.all([
        api.getClients(),
        api.getAttendanceByDate(date),
      ]);
      setClients(clientsRes.data);
      
      // Create a map of attendance by client_id
      const attendanceMap = {};
      attendanceRes.data.forEach((a) => {
        // Ensure status is set correctly - prioritize check_in_time, then use status from DB
        let status = a.status;
        if (a.check_in_time && !status) {
          status = 'present';
        } else if (!a.check_in_time && !status) {
          status = 'absent';
        }
        attendanceMap[a.client_id] = {
          ...a,
          status: status,
        };
      });
      console.log('Loaded attendance map:', Object.keys(attendanceMap).length, 'records');
      setAttendance(attendanceMap);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };


  const handleCheckIn = async (clientId) => {
    const now = new Date().toISOString();
    
    // Mark that we're checking in this client (using ref for immediate effect)
    checkingInRef.current.add(clientId);
    
    // Disable WebSocket reloads BEFORE updating state (update both state and ref)
    setSkipWebSocketReload(true);
    skipWebSocketReloadRef.current = true;
    
    // Update local state IMMEDIATELY for instant visual feedback (BEFORE API call)
    // Force a new object reference to ensure React re-renders
    setAttendance(prev => {
      const newState = {
        ...prev,
        [clientId]: {
          client_id: clientId,
          status: 'present',
          check_in_time: now,
          check_out_time: null,
          date: date,
        }
      };
      return newState;
    });
    
    try {
      // Then send to server
      const response = await api.createOrUpdateAttendance({
        clientId,
        date,
        status: 'present',
        checkInTime: now,
      });
      
      // Track this check-in by attendance ID (update both state and ref)
      const attendanceId = response.data?.id;
      if (attendanceId) {
        setRecentCheckIns(prev => {
          const next = new Set(prev);
          next.add(attendanceId);
          recentCheckInsRef.current = next;
          return next;
        });
        setTimeout(() => {
          setRecentCheckIns(prev => {
            const next = new Set(prev);
            next.delete(attendanceId);
            recentCheckInsRef.current = next;
            return next;
          });
        }, 5000);
      }
      
      // Remove from checking in ref and re-enable WebSocket after 3 seconds
      setTimeout(() => {
        checkingInRef.current.delete(clientId);
        setSkipWebSocketReload(false);
        skipWebSocketReloadRef.current = false;
      }, 3000);
      
      // Show success message
      const client = clients.find(c => c.id === clientId);
      if (client) {
        setTimeout(() => {
          alert(`${client.first_name} ${client.last_name} has been successfully checked in!`);
        }, 200);
      }
    } catch (error) {
      console.error('Error checking in:', error);
      checkingInRef.current.delete(clientId);
      setSkipWebSocketReload(false);
      skipWebSocketReloadRef.current = false;
      // Revert on error by reloading
      loadData();
      alert('Failed to check in client');
    }
  };

  // Filter clients based on search query
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) {
      return clients;
    }
    const query = searchQuery.toLowerCase();
    return clients.filter((client) => {
      const fullName = `${client.first_name} ${client.last_name}`.toLowerCase();
      const clientId = (client.client_id || '').toLowerCase();
      return fullName.includes(query) || clientId.includes(query);
    });
  }, [clients, searchQuery]);

  if (loading) {
    return <div className="loading">Loading attendance...</div>;
  }

  return (
    <div className="attendance">
      <div className="attendance-header">
        <h1>Attendance & Check-In</h1>
        <div className="header-controls">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="date-picker"
          />
        </div>
      </div>

      <div className="search-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search clients by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="clear-search"
              title="Clear search"
            >
              ×
            </button>
          )}
        </div>
        <div className="search-results-count">
          {filteredClients.length} {filteredClients.length === 1 ? 'client' : 'clients'}
          {searchQuery && ` found`}
        </div>
      </div>

      <div className="attendance-list">
        {clients.length === 0 ? (
          <div className="no-data">No clients found. Add clients first.</div>
        ) : filteredClients.length === 0 ? (
          <div className="no-data">No clients match your search.</div>
        ) : (
          <table className="attendance-table">
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Status</th>
                <th>Check-In Time (EST)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map((client) => {
                const att = attendance[client.id];
                // Check if present: status is 'present' OR has check_in_time
                const isPresent = att && (att.status === 'present' || att.check_in_time);
                return (
                  <tr key={client.id} className={isPresent ? 'present' : ''}>
                    <td className="client-name-cell">
                      <div className="client-name">
                        {client.first_name} {client.last_name}
                      </div>
                      {client.client_id && (
                        <div className="client-id">ID: {client.client_id}</div>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${isPresent ? 'checked-in' : 'absent'}`}>
                        {isPresent ? 'Checked In' : 'Absent'}
                      </span>
                    </td>
                    <td className="check-in-time">
                      {att?.check_in_time ? (
                        <span className="time-display">{formatESTTime(att.check_in_time)}</span>
                      ) : (
                        <span className="no-time">-</span>
                      )}
                    </td>
                    <td>
                      <div className="action-buttons">
                        {!att?.check_in_time ? (
                          <button
                            onClick={() => handleCheckIn(client.id)}
                            className="btn btn-primary"
                          >
                            Check In
                          </button>
                        ) : (
                          <span className="checked-in-badge">✓ Checked In</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Attendance;


