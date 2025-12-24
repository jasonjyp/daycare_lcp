# LCP Daycare Web App

A comprehensive web/mobile application for senior daycare health centers to track attendance and activities for clients. This app streamlines the process of recording attendance and tracking Appendix A and Appendix B activities throughout the day.

## Features

- **User Authentication**: Secure login for floor staff and nurses
- **Client Management**: Add, edit, and manage client information
- **Attendance Tracking**: Real-time attendance recording with check-in/check-out functionality
- **Activity Tracking**: 
  - Appendix A activities (Social, Recreational, Personal Care, Assessments, Plans)
  - Appendix B activities (Regulatory, Program Components)
  - Active/Passive participation tracking
- **Real-time Updates**: WebSocket integration for live data synchronization
- **Dashboard**: View completion status and end-of-day reports
- **Mobile Responsive**: Works seamlessly on desktop, tablet, and mobile devices

## Tech Stack

- **Frontend**: React 18, React Router, Socket.io Client
- **Backend**: Node.js, Express, SQLite
- **Real-time**: Socket.io
- **Authentication**: JWT (JSON Web Tokens)

## Installation

### Windows Users (PowerShell Execution Policy Issues)

If you encounter PowerShell execution policy errors, use the batch files:

1. Install dependencies:
```batch
install-all.bat
```

2. Start the development servers:
```batch
start-dev.bat
```

Or use cmd.exe to run npm commands:
```batch
cmd /c "npm run install-all"
cmd /c "npm run dev"
```

### All Platforms

1. Install dependencies for all packages:
```bash
npm run install-all
```

2. Start the development server:
```bash
npm run dev
```

This will start both the backend server (port 5000) and frontend React app (port 3000).

Alternatively, you can run them separately:

```bash
# Backend only
npm run server

# Frontend only
npm run client
```

## Default Login Credentials

- **Username**: admin
- **Password**: admin123

⚠️ **Important**: Change the default password in production!

## Project Structure

```
lcp_daycare_webapp/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # React context (Auth)
│   │   ├── api/          # API client
│   │   └── App.js        # Main app component
│   └── package.json
├── server/                # Node.js backend
│   ├── routes/           # API routes
│   ├── middleware/       # Auth middleware
│   ├── database.js       # Database setup
│   └── index.js          # Server entry point
└── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Clients
- `GET /api/clients` - Get all clients
- `GET /api/clients/:id` - Get single client
- `POST /api/clients` - Create client
- `PUT /api/clients/:id` - Update client

### Attendance
- `GET /api/attendance/date/:date` - Get attendance for date
- `GET /api/attendance/client/:clientId` - Get client attendance
- `POST /api/attendance` - Create/update attendance
- `GET /api/attendance/today/summary` - Get today's summary

### Activities
- `GET /api/activities/appendix-a` - Get Appendix A activities
- `GET /api/activities/appendix-b` - Get Appendix B activities
- `GET /api/activities/attendance/:attendanceId` - Get activities for attendance
- `POST /api/activities` - Record activity
- `DELETE /api/activities/:id` - Delete activity
- `GET /api/activities/completion/:date` - Get completion status

## Database Schema

The app uses SQLite with the following main tables:
- `users` - Staff and nurses
- `clients` - Client information
- `attendance` - Daily attendance records
- `appendix_a_activities` - Appendix A activity definitions
- `appendix_b_activities` - Appendix B activity definitions
- `client_activities` - Recorded activities for clients

## Environment Variables

Create a `.env` file in the server directory:

```
PORT=5000
JWT_SECRET=your-secret-key-here
CLIENT_URL=http://localhost:3000
```

## Production Build

To build the frontend for production:

```bash
cd client
npm run build
```

The built files will be in `client/build/`.

## Notes

- The database file (`database.db`) is created automatically on first run
- Default activities are seeded on database initialization
- Real-time updates work across multiple browser tabs/devices
- All timestamps are stored in UTC

## License

ISC

