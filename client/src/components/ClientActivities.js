import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/api';
import io from 'socket.io-client';
import './ClientActivities.css';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

function ClientActivities() {
  const { attendanceId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [appendixA, setAppendixA] = useState([]);
  const [appendixB, setAppendixB] = useState([]);
  const [recordedActivities, setRecordedActivities] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    // Set up WebSocket for real-time updates
    const socket = io(SOCKET_URL);
    
    socket.on('activity-created', () => {
      loadData();
    });

    socket.on('activity-updated', () => {
      loadData();
    });

    socket.on('activity-deleted', () => {
      loadData();
    });

    return () => {
      socket.disconnect();
    };
  }, [attendanceId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [appendixARes, appendixBRes, activitiesRes] = await Promise.all([
        api.getAppendixAActivities(),
        api.getAppendixBActivities(),
        api.getActivitiesByAttendance(attendanceId),
      ]);

      setAppendixA(appendixARes.data);
      setAppendixB(appendixBRes.data);

      // Get client info from attendance
      const attendanceRes = await api.getAttendance(attendanceId);
      if (attendanceRes.data) {
        setClient({
          firstName: attendanceRes.data.first_name,
          lastName: attendanceRes.data.last_name,
        });
      }

      // Create a map of recorded activities
      const recordedMap = {};
      activitiesRes.data.forEach((activity) => {
        const key = `${activity.activity_type}-${activity.activity_id}`;
        recordedMap[key] = activity;
      });
      setRecordedActivities(recordedMap);
    } catch (error) {
      console.error('Error loading activities:', error);
      alert('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const handleActivityToggle = async (activityType, activityId, participationType) => {
    const key = `${activityType}-${activityId}`;
    const existing = recordedActivities[key];

    try {
      if (existing) {
        if (participationType === null) {
          // For non-recreational: toggle on/off - just delete if exists
          await api.deleteActivity(existing.id);
        } else {
          // For recreational: toggle between active/passive/off
          if (existing.participation_type === participationType) {
            // Remove activity if clicking the same participation type
            await api.deleteActivity(existing.id);
          } else {
            // Update to new participation type
            await api.recordActivity({
              attendanceId: parseInt(attendanceId),
              activityType,
              activityId,
              participationType,
            });
          }
        }
      } else {
        // Create new activity
        await api.recordActivity({
          attendanceId: parseInt(attendanceId),
          activityType,
          activityId,
          participationType: participationType || null,
        });
      }
      loadData();
    } catch (error) {
      console.error('Error recording activity:', error);
      alert('Failed to record activity');
    }
  };

  const getActivityStatus = (activityType, activityId) => {
    const key = `${activityType}-${activityId}`;
    const activity = recordedActivities[key];
    if (!activity) return null;
    // For non-recreational activities, return 'completed' if exists, otherwise null
    // For recreational activities, return the participation_type
    return activity.participation_type !== null ? activity.participation_type : 'completed';
  };

  const groupByCategory = (activities) => {
    const grouped = {};
    activities.forEach((activity) => {
      if (!grouped[activity.category]) {
        grouped[activity.category] = [];
      }
      grouped[activity.category].push(activity);
    });
    return grouped;
  };

  if (loading) {
    return <div className="loading">Loading activities...</div>;
  }

  const appendixAGrouped = groupByCategory(appendixA);
  const appendixBGrouped = groupByCategory(appendixB);

  return (
    <div className="client-activities">
      <div className="activities-header">
        <button onClick={() => navigate('/attendance')} className="back-btn">
          ← Back to Attendance
        </button>
        <h1>
          Activities - {client?.firstName} {client?.lastName}
        </h1>
      </div>

      <div className="activities-content">
        <div className="activity-section">
          <h2>Appendix A Activities</h2>
          <p className="section-description">
            Services, Assessments, and Individualized Plans
          </p>
          {Object.entries(appendixAGrouped).map(([category, activities]) => (
            <div key={category} className="category-group">
              <h3 className="category-title">
                {category.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </h3>
              <div className="activities-grid">
                {activities.map((activity) => {
                  const status = getActivityStatus('appendix_a', activity.id);
                  const isRecreational = activity.category === 'recreational';
                  return (
                    <div key={activity.id} className="activity-card">
                      <div className="activity-name">{activity.name}</div>
                      {activity.description && (
                        <div className="activity-description">{activity.description}</div>
                      )}
                      {isRecreational ? (
                        <div className="participation-buttons">
                          <button
                            onClick={() =>
                              handleActivityToggle('appendix_a', activity.id, 'active')
                            }
                            className={`participation-btn active-btn ${
                              status === 'active' ? 'selected' : ''
                            }`}
                          >
                            ✓ Active
                          </button>
                          <button
                            onClick={() =>
                              handleActivityToggle('appendix_a', activity.id, 'passive')
                            }
                            className={`participation-btn passive-btn ${
                              status === 'passive' ? 'selected' : ''
                            }`}
                          >
                            ○ Passive
                          </button>
                        </div>
                      ) : (
                        <div className="participation-buttons">
                          <button
                            onClick={() =>
                              handleActivityToggle('appendix_a', activity.id, null)
                            }
                            className={`participation-btn checkbox-btn ${
                              status === 'completed' ? 'selected' : ''
                            }`}
                          >
                            {status === 'completed' ? '✓ Completed' : '○ Not Completed'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="activity-section">
          <h2>Appendix B Activities</h2>
          <p className="section-description">
            Regulatory Summaries and Program Components
          </p>
          {Object.entries(appendixBGrouped).map(([category, activities]) => (
            <div key={category} className="category-group">
              <h3 className="category-title">
                {category.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </h3>
              <div className="activities-grid">
                {activities.map((activity) => {
                  const status = getActivityStatus('appendix_b', activity.id);
                  return (
                    <div key={activity.id} className="activity-card">
                      <div className="activity-name">{activity.name}</div>
                      {activity.description && (
                        <div className="activity-description">{activity.description}</div>
                      )}
                      <div className="participation-buttons">
                        <button
                          onClick={() =>
                            handleActivityToggle('appendix_b', activity.id, null)
                          }
                          className={`participation-btn checkbox-btn ${
                            status === 'completed' ? 'selected' : ''
                          }`}
                        >
                          {status === 'completed' ? '✓ Completed' : '○ Not Completed'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ClientActivities;

