from flask import Flask, render_template, jsonify, request, Response
import cv2
import random
from datetime import datetime, date
from supabase import create_client, Client
import os
import threading
import time

app = Flask(__name__)

# Supabase configuration
SUPABASE_URL = os.getenv('SUPABASE_URL','https://mcibplfhupxgzldnmpwc.supabase.co')
SUPABASE_KEY = os.getenv('SUPABASE_KEY','yJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jaWJwbGZodXB4Z3psZG5tcHdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNjI4NzgsImV4cCI6MjA4MjkzODg3OH0.ewCWOkRdjNF5e4ZQZF8q5b0d9CBo9IE0zn8zjd7wX9E')

# Initialize Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL != 'YOUR_SUPABASE_URL' else None

# Global camera object
camera = None
camera_lock = threading.Lock()
face_cascade = None

def init_camera():
    """Initialize camera for OpenCV"""
    global camera, face_cascade
    try:
        camera = cv2.VideoCapture(0)
        if not camera.isOpened():
            # If no camera available, use dummy mode
            return False
        
        # Load face cascade classifier
        try:
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        except:
            # Try alternative path
            face_cascade = cv2.CascadeClassifier('haarcascade_frontalface_default.xml')
        
        return True
    except:
        return False

def detect_faces(frame):
    """Detect faces in a frame using OpenCV"""
    global face_cascade
    if face_cascade is None:
        return frame, []
    
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    
    # Draw rectangles around faces
    for (x, y, w, h) in faces:
        cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
        cv2.putText(frame, 'Face Detected', (x, y-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
    
    return frame, faces

def generate_frames():
    """Generate camera frames for video stream with face detection"""
    global camera
    while True:
        with camera_lock:
            if camera is None or not camera.isOpened():
                # Generate a dummy frame
                frame = cv2.zeros((480, 640, 3), dtype=cv2.uint8)
                cv2.putText(frame, 'Camera Not Available', (150, 220), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
                cv2.putText(frame, 'Please connect a webcam', (140, 260), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 2)
                ret, buffer = cv2.imencode('.jpg', frame)
                frame_bytes = buffer.tobytes()
            else:
                success, frame = camera.read()
                if not success:
                    break
                
                # Detect faces in the frame
                frame, faces = detect_faces(frame)
                
                # Add face count text
                cv2.putText(frame, f'Faces: {len(faces)}', (10, 30), 
                      cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
                
                ret, buffer = cv2.imencode('.jpg', frame)
                frame_bytes = buffer.tobytes()
        
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        time.sleep(0.033)  # ~30 FPS

@app.route('/')
def index():
    """Home page with navigation"""
    return render_template('index.html')

@app.route('/admin/cctv')
def admin_cctv():
    """Admin CCTV page"""
    return render_template('admin_cctv.html')

@app.route('/faculty')
def faculty_portal():
    """Faculty portal"""
    return render_template('faculty.html')

@app.route('/student')
def student_portal():
    """Student portal"""
    return render_template('student.html')

@app.route('/video_feed')
def video_feed():
    """Video streaming route"""
    return Response(generate_frames(),
                    mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/api/simulate_cctv', methods=['POST'])
def simulate_cctv():
    """Simulate CCTV face detection and mark attendance"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        # Try to capture a frame and detect faces
        faces_detected = 0
        with camera_lock:
            if camera is not None and camera.isOpened():
                success, frame = camera.read()
                if success:
                    frame, faces = detect_faces(frame)
                    faces_detected = len(faces)
        
        # Get all students
        students_response = supabase.table('students').select('id, name, roll_no').execute()
        
        if not students_response.data:
            return jsonify({'error': 'No students found'}), 404
        
        # If faces detected, randomly select a student; otherwise return info message
        if faces_detected > 0:
            student = random.choice(students_response.data)
            student_id = student['id']
            
            # Check if attendance already marked today
            today = date.today().isoformat()
            existing = supabase.table('attendance').select('id').eq('student_id', student_id).eq('date', today).execute()
            
            if existing.data:
                return jsonify({
                    'message': f'Face detected! Attendance already marked for {student["name"]} today',
                    'student': student,
                    'faces_detected': faces_detected
                }), 200
            
            # Insert attendance
            attendance_data = {
                'student_id': student_id,
                'date': today,
                'status': 'Present',
                'source': 'CCTV'
            }
            
            result = supabase.table('attendance').insert(attendance_data).execute()
            
            return jsonify({
                'message': f'Face detected! Attendance marked for {student["name"]}',
                'student': student,
                'attendance': result.data[0] if result.data else None,
                'faces_detected': faces_detected
            }), 200
        else:
            # No faces detected, still simulate for demo purposes
            student = random.choice(students_response.data)
            student_id = student['id']
            
            today = date.today().isoformat()
            existing = supabase.table('attendance').select('id').eq('student_id', student_id).eq('date', today).execute()
            
            if existing.data:
                return jsonify({
                    'message': f'Simulated detection: Attendance already marked for {student["name"]} today',
                    'student': student,
                    'faces_detected': 0
                }), 200
            
            attendance_data = {
                'student_id': student_id,
                'date': today,
                'status': 'Present',
                'source': 'CCTV'
            }
            
            result = supabase.table('attendance').insert(attendance_data).execute()
            
            return jsonify({
                'message': f'Simulated detection: Attendance marked for {student["name"]}',
                'student': student,
                'attendance': result.data[0] if result.data else None,
                'faces_detected': 0
            }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/student/<student_id>/attendance')
def get_student_attendance(student_id):
    """Get attendance for a specific student"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        response = supabase.table('attendance').select('*, students(name, roll_no)').eq('student_id', student_id).order('date', desc=True).execute()
        return jsonify(response.data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/student/<student_id>/activities')
def get_student_activities(student_id):
    """Get activities for a specific student"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        response = supabase.table('activities').select('*').eq('student_id', student_id).order('date', desc=True).execute()
        return jsonify(response.data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/<faculty_id>/curriculum')
def get_faculty_curriculum(faculty_id):
    """Get curriculum for a faculty member"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        response = supabase.table('curriculum').select('*').eq('faculty_id', faculty_id).order('id', desc=True).execute()
        return jsonify(response.data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/curriculum/update', methods=['POST'])
def update_curriculum():
    """Update curriculum topic completion status"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        data = request.json
        curriculum_id = data.get('id')
        completed = data.get('completed', False)
        
        result = supabase.table('curriculum').update({'completed': completed}).eq('id', curriculum_id).execute()
        return jsonify(result.data[0] if result.data else {}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/curriculum/add', methods=['POST'])
def add_curriculum():
    """Add new curriculum topic"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        data = request.json
        result = supabase.table('curriculum').insert({
            'subject': data.get('subject'),
            'topic': data.get('topic'),
            'faculty_id': data.get('faculty_id'),
            'completed': False
        }).execute()
        return jsonify(result.data[0] if result.data else {}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/activity/add', methods=['POST'])
def add_activity():
    """Add new student activity"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        data = request.json
        result = supabase.table('activities').insert({
            'student_id': data.get('student_id'),
            'event': data.get('event'),
            'date': data.get('date', date.today().isoformat())
        }).execute()
        return jsonify(result.data[0] if result.data else {}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/attendance/today')
def get_today_attendance():
    """Get today's attendance list"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        today = date.today().isoformat()
        response = supabase.table('attendance').select('*, students(name, roll_no)').eq('date', today).order('created_at', desc=True).execute()
        return jsonify(response.data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/students')
def get_all_students():
    """Get all students"""
    if supabase is None:
        return jsonify({'error': 'Supabase not configured'}), 500
    
    try:
        response = supabase.table('students').select('*').execute()
        return jsonify(response.data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Try to initialize camera
    init_camera()
    app.run(debug=True, host='0.0.0.0', port=5000)

