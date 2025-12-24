import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const api = {
  // Clients
  getClients: () => axios.get(`${API_URL}/clients`),
  getClient: (id) => axios.get(`${API_URL}/clients/${id}`),
  createClient: (data) => axios.post(`${API_URL}/clients`, data),
  updateClient: (id, data) => axios.put(`${API_URL}/clients/${id}`, data),

  // Attendance
  getAttendance: (id) => axios.get(`${API_URL}/attendance/${id}`),
  getAttendanceByDate: (date) => axios.get(`${API_URL}/attendance/date/${date}`),
  getAttendanceByClient: (clientId, startDate, endDate) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return axios.get(`${API_URL}/attendance/client/${clientId}?${params}`);
  },
  createOrUpdateAttendance: (data) => axios.post(`${API_URL}/attendance`, data),
  getTodaySummary: () => axios.get(`${API_URL}/attendance/today/summary`),

  // Activities
  getAppendixAActivities: () => axios.get(`${API_URL}/activities/appendix-a`),
  getAppendixBActivities: () => axios.get(`${API_URL}/activities/appendix-b`),
  getActivitiesByAttendance: (attendanceId) =>
    axios.get(`${API_URL}/activities/attendance/${attendanceId}`),
  recordActivity: (data) => axios.post(`${API_URL}/activities`, data),
  deleteActivity: (id) => axios.delete(`${API_URL}/activities/${id}`),
  getCompletionStatus: (date) => axios.get(`${API_URL}/activities/completion/${date}`),

  // Daily Activities
  getDailyActivities: () => axios.get(`${API_URL}/daily-activities`),
  getDailyActivitiesByDate: (date) => axios.get(`${API_URL}/daily-activities/date/${date}`),
  updateDailyActivity: (data) => axios.post(`${API_URL}/daily-activities/update`, data),
};

