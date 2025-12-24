import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { api } from '../api/api';
import io from 'socket.io-client';
import './ActivityGrid.css';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

function ActivityGrid() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [activities, setActivities] = useState([]);
  const [gridData, setGridData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    // Set up WebSocket connection for real-time updates
    const socket = io(SOCKET_URL);
    socket.emit('join-date', date);

    socket.on('attendance-created', () => {
      loadData();
    });

    socket.on('attendance-updated', () => {
      loadData();
    });

    socket.on('daily-activity-updated', () => {
      loadData();
    });

    return () => {
      socket.emit('leave-date', date);
      socket.disconnect();
    };
  }, [date]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [activitiesRes, gridDataRes] = await Promise.all([
        api.getDailyActivities(),
        api.getDailyActivitiesByDate(date),
      ]);

      setActivities(activitiesRes.data);

      // Transform grid data into a map: { attendanceId: { clientId, firstName, lastName, activities: { activityId: participationType } } } }
      const gridMap = {};
      const seenClients = new Set();
      
      gridDataRes.data.forEach((row) => {
        if (!gridMap[row.attendance_id]) {
          gridMap[row.attendance_id] = {
            clientId: row.client_id,
            firstName: row.first_name,
            lastName: row.last_name,
            clientIdentifier: row.client_identifier,
            activities: {},
          };
          seenClients.add(row.attendance_id);
        }
        if (row.client_activity_id && row.participation_type) {
          gridMap[row.attendance_id].activities[row.activity_id] = row.participation_type;
        }
      });

      setGridData(gridMap);
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleActivityChange = async (attendanceId, activityId, participationType) => {
    try {
      await api.updateDailyActivity({
        attendanceId,
        activityId,
        participationType: participationType || null,
      });
      loadData();
    } catch (error) {
      console.error('Error updating activity:', error);
      alert('Failed to update activity');
    }
  };

  // Get unique clients from grid data
  const clients = Object.entries(gridData).map(([attendanceId, clientData]) => ({
    ...clientData,
    attendanceId: parseInt(attendanceId),
  }));

  if (loading) {
    return <div className="loading">Loading activity grid...</div>;
  }

  return (
    <div className="activity-grid-page">
      <div className="grid-header">
        <h1>Daily Activities Grid</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="date-picker"
        />
      </div>

      {clients.length === 0 ? (
        <div className="no-clients-message">
          <p>No clients checked in for this date.</p>
          <p>Go to the Attendance page to check in clients first.</p>
        </div>
      ) : (
        <div className="grid-container">
          <div className="grid-wrapper">
            <table className="activity-grid-table">
              <thead>
                <tr>
                  <th className="sticky-col client-col">Client Name</th>
                  {activities.map((activity) => (
                    <th key={activity.id} className="activity-header">
                      {activity.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clients.map((clientData) => (
                  <tr key={clientData.clientId}>
                    <td className="sticky-col client-col">
                      <div className="client-name-cell">
                        <div className="client-name">
                          {clientData.firstName} {clientData.lastName}
                        </div>
                        {clientData.clientIdentifier && (
                          <div className="client-id">({clientData.clientIdentifier})</div>
                        )}
                      </div>
                    </td>
                    {activities.map((activity) => {
                      const participationType = clientData.activities[activity.id] || '';
                      return (
                        <td key={activity.id} className="activity-cell">
                          <select
                            value={participationType}
                            onChange={(e) => handleActivityChange(clientData.attendanceId, activity.id, e.target.value)}
                            className={`activity-select ${participationType ? `status-${participationType}` : ''}`}
                            title={activity.name}
                          >
                            <option value="">-</option>
                            <option value="active">Active</option>
                            <option value="passive">Passive</option>
                            <option value="refused">Refused</option>
                            <option value="unable">Unable</option>
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

export default ActivityGrid;

