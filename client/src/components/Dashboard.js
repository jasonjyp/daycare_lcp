import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { api } from '../api/api';
import { Link } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [summary, setSummary] = useState(null);
  const [completion, setCompletion] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [date]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryRes, completionRes] = await Promise.all([
        api.getTodaySummary(),
        api.getCompletionStatus(date),
      ]);
      setSummary(summaryRes.data);
      setCompletion(completionRes.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCompletionPercentage = (client) => {
    const total = client.total_appendix_a + client.total_appendix_b;
    const completed = client.appendix_a_count + client.appendix_b_count;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  };

  const getCompletionColor = (percentage) => {
    if (percentage === 100) return '#10b981';
    if (percentage >= 50) return '#f59e0b';
    return '#ef4444';
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="date-picker"
        />
      </div>

      <div className="summary-cards">
        <div className="summary-card">
          <h3>Total Clients</h3>
          <p className="summary-number">{summary?.total_clients || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Present Today</h3>
          <p className="summary-number">{summary?.present_count || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Absent</h3>
          <p className="summary-number">{summary?.absent_count || 0}</p>
        </div>
      </div>

      <div className="completion-section">
        <h2>Activity Completion Status</h2>
        <p className="section-subtitle">
          Track completion of Appendix A and B activities for each client
        </p>
        {completion.length === 0 ? (
          <div className="no-data">No attendance records for this date</div>
        ) : (
          <div className="completion-table">
            <table>
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Appendix A</th>
                  <th>Appendix B</th>
                  <th>Completion</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {completion.map((client) => {
                  const percentage = getCompletionPercentage(client);
                  return (
                    <tr key={client.attendance_id}>
                      <td>
                        {client.first_name} {client.last_name}
                      </td>
                      <td>
                        {client.appendix_a_count} / {client.total_appendix_a}
                      </td>
                      <td>
                        {client.appendix_b_count} / {client.total_appendix_b}
                      </td>
                      <td>
                        <div className="completion-bar-container">
                          <div
                            className="completion-bar"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: getCompletionColor(percentage),
                            }}
                          />
                          <span className="completion-text">{percentage}%</span>
                        </div>
                      </td>
                      <td>
                        <Link
                          to={`/activities/${client.attendance_id}`}
                          className="action-link"
                        >
                          View/Edit Activities
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;


