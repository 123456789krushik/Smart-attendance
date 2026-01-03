# Quick Setup Guide

## Step-by-Step Setup

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Set Up Supabase Database

1. Go to https://supabase.com and create a new project
2. Wait for the project to be ready (takes 1-2 minutes)
3. Go to SQL Editor in your Supabase dashboard
4. Copy the entire contents of `database_setup.sql`
5. Paste and run it in the SQL Editor
6. Verify tables are created: Go to Table Editor and check for:
   - students
   - faculty
   - attendance
   - curriculum
   - activities

### 3. Get Supabase Credentials

1. In Supabase dashboard, go to **Settings** > **API**
2. Copy the **Project URL** (looks like: `https://xxxxx.supabase.co`)
3. Copy the **anon/public key** (long string starting with `eyJ...`)

### 4. Configure Backend

Create a `.env` file in the project root:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key-here
```

**OR** edit `app.py` directly (lines 13-14):

```python
SUPABASE_URL = 'https://your-project.supabase.co'
SUPABASE_KEY = 'your-anon-key-here'
```

### 5. Enable Realtime (Optional but Recommended)

1. In Supabase dashboard, go to **Database** > **Replication**
2. Enable replication for:
   - `attendance` table
   - `curriculum` table
   - `activities` table

This enables real-time updates. Without it, the app will use polling (updates every 5 seconds).

### 6. Update Student/Faculty IDs

1. Go to Supabase **Table Editor** > **students**
2. Copy a student's `id` (UUID)
3. Open `static/js/student.js`
4. Replace `'student-1'` with the actual UUID:
   ```javascript
   const STUDENT_ID = 'copied-uuid-here';
   ```

5. Go to **Table Editor** > **faculty**
6. Copy a faculty member's `id` (UUID)
7. Open `static/js/faculty.js`
8. Replace `'faculty-1'` with the actual UUID:
   ```javascript
   const FACULTY_ID = 'copied-uuid-here';
   ```

### 7. Run the Application

```bash
python app.py
```

The server will start at `http://localhost:5000`

### 8. Test the Application

1. Open `http://localhost:5000` in your browser
2. Click **Admin CCTV** - you should see your webcam feed
3. Click **Simulate Face Detection** - it should mark attendance
4. Check **Faculty Portal** and **Student Portal** - they should show the data

## Troubleshooting

### Camera Not Working
- Make sure your webcam is connected and not being used by another application
- Grant camera permissions in your browser
- The app will show a placeholder if the camera is unavailable

### Supabase Connection Errors
- Verify your SUPABASE_URL and SUPABASE_KEY are correct
- Check that you've run the database setup script
- Ensure your Supabase project is active (not paused)

### Real-time Updates Not Working
- Make sure you've enabled Realtime replication in Supabase
- Check browser console for errors
- The app will fall back to polling if real-time is unavailable

### No Data Showing
- Verify sample data was inserted (check Supabase Table Editor)
- Update STUDENT_ID and FACULTY_ID in JavaScript files
- Check browser console for API errors

## Next Steps

- Implement proper authentication
- Add more students and faculty
- Customize the UI
- Add more features as needed

