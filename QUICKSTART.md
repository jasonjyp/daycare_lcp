# Quick Start Guide

## First Time Setup

1. **Install all dependencies:**
   ```bash
   npm run install-all
   ```

2. **Start the application:**
   ```bash
   npm run dev
   ```
   
   This will start:
   - Backend server on http://localhost:5000
   - Frontend app on http://localhost:3000

3. **Login:**
   - Open http://localhost:3000 in your browser
   - Use default credentials:
     - Username: `admin`
     - Password: `admin123`

## Daily Workflow

### Morning (Start of Day)
1. Navigate to **Attendance** page
2. Select today's date
3. Mark clients as "Present" or "Absent"
4. Click "Check In" for present clients

### Throughout the Day
1. From the **Attendance** page, click "Activities" for each present client
2. Track activities from **Appendix A** and **Appendix B**
3. Mark each activity as:
   - **Active** (✓) - Client actively participated
   - **Passive** (○) - Client passively participated
4. Activities are saved automatically and update in real-time

### End of Day (Before 2 PM)
1. Go to **Dashboard** to view completion status
2. Check that all clients have at least one activity recorded
3. Verify completion percentages (should be 100% by end of day)
4. Click on any client to view/edit their activities if needed

## Adding New Clients

1. Navigate to **Clients** page
2. Click "+ Add Client"
3. Fill in:
   - First Name (required)
   - Last Name (required)
   - Client ID (optional)
   - Date of Birth (optional)
4. Click "Create"

## Key Features

- **Real-time Updates**: Changes made by one staff member are immediately visible to others
- **Mobile Friendly**: Works on tablets and phones for floor staff
- **Activity Tracking**: All Appendix A and B activities are tracked with participation type
- **Completion Tracking**: Dashboard shows which clients need activities completed

## Troubleshooting

- **Can't login**: Make sure the backend server is running on port 5000
- **No data showing**: Check that clients have been added and attendance has been marked
- **Real-time not working**: Ensure WebSocket connection is established (check browser console)


