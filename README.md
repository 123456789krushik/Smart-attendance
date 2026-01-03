# Smart Curriculum Activity & Attendance System

A prototype web application for managing curriculum, student activities, and automated attendance tracking using CCTV simulation.

## Tech Stack

- **Backend**: Python + Flask
- **AI/CCTV Simulation**: OpenCV (Python)
- **Frontend**: HTML, CSS, JavaScript
- **Database & Realtime**: Supabase

## Features

### Admin CCTV Portal
- Real-time camera feed preview (using device webcam)
- Simulate face detection and mark attendance
- Live dashboard showing today's present students
- Real-time attendance count

### Faculty Portal
- Manage curriculum topics (add, mark as completed)
- Add student activities
- Read-only attendance view
- Real-time updates

### Student Portal
- View attendance history with percentage
- View activities participated in
- Real-time attendance updates

## Setup Instructions

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Supabase

1. Create a Supabase project at https://supabase.com

2. Run the database setup script:
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Copy and paste the contents of `database_setup.sql`
   - Execute the script to create all tables and sample data

   Alternatively, you can manually create tables using the SQL in `database_setup.sql`

3. Get your Supabase credentials:
   - Go to Settings > API
   - Copy your Project URL (SUPABASE_URL)
   - Copy your anon/public key (SUPABASE_KEY)

4. Enable Realtime (for real-time updates):
   - Go to Database > Replication
   - Enable replication for: `attendance`, `curriculum`, and `activities` tables

### 3. Configure Backend (Flask)

Create a `.env` file in the project root:

```
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key
```

Or set them directly in `app.py` (lines 13-14) for quick testing.

### 4. Configure Frontend (Optional - for real-time subscriptions)

For real-time Supabase subscriptions in the frontend:

1. Copy `config.js.example` to `static/js/config.js`
2. Fill in your Supabase credentials
3. Add this line to each HTML template before the main JS files:
   ```html
   <script src="{{ url_for('static', filename='js/config.js') }}"></script>
   ```

**Note**: If you don't configure frontend Supabase, the app will use polling (updates every 5 seconds) as a fallback.

### 5. Update Student/Faculty IDs

After running the database setup, get the actual IDs:

1. Go to Supabase Table Editor
2. Copy a student UUID and update `STUDENT_ID` in `static/js/student.js`
3. Copy a faculty UUID and update `FACULTY_ID` in `static/js/faculty.js`

Or modify the code to get IDs from login/session.

### 6. Run the Application

```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Project Structure

```
smart/
├── app.py                 # Flask backend
├── requirements.txt       # Python dependencies
├── templates/            # HTML templates
│   ├── index.html
│   ├── admin_cctv.html
│   ├── faculty.html
│   └── student.html
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── admin.js
│       ├── faculty.js
│       └── student.js
└── README.md
```

## Quick Start

1. Install dependencies: `pip install -r requirements.txt`
2. Set up Supabase database using `database_setup.sql`
3. Configure `.env` file with Supabase credentials
4. Run: `python app.py`
5. Open browser: `http://localhost:5000`

## Usage

1. **Admin CCTV**: Navigate to `/admin/cctv` to see the camera feed with real-time face detection and simulate attendance marking
2. **Faculty Portal**: Navigate to `/faculty` to manage curriculum and activities
3. **Student Portal**: Navigate to `/student` to view attendance and activities

## Face Detection Feature

The system uses OpenCV's Haar Cascade classifier for real-time face detection:
- Camera feed shows detected faces with green rectangles
- Face count is displayed on the video feed
- When you click "Simulate Face Detection", it captures the current frame and detects faces
- If faces are detected, attendance is automatically marked for a random student
- The system works with your device's webcam

## Notes

- The CCTV simulation randomly selects a student and marks attendance
- Real-time updates use polling (every 5 seconds) as a fallback
- For production, implement proper authentication and Supabase real-time subscriptions
- Camera feed uses OpenCV - if no camera is available, a placeholder is shown

## Production Considerations

- Implement proper authentication (Supabase Auth)
- Use Supabase real-time subscriptions instead of polling
- Add proper error handling and validation
- Implement actual face recognition for attendance
- Add security measures and input validation
- Use environment variables for all sensitive data

