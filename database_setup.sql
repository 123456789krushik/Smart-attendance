-- Smart Curriculum Activity & Attendance System
-- Database Setup Script for Supabase

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    roll_no TEXT UNIQUE NOT NULL,
    email TEXT
);

-- Faculty table
CREATE TABLE IF NOT EXISTS faculty (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT
);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id BIGSERIAL PRIMARY KEY,
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status TEXT DEFAULT 'Present',
    source TEXT DEFAULT 'CCTV',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Curriculum table
CREATE TABLE IF NOT EXISTS curriculum (
    id BIGSERIAL PRIMARY KEY,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    completed BOOLEAN DEFAULT false,
    faculty_id UUID REFERENCES faculty(id) ON DELETE CASCADE
);

-- Activities table
CREATE TABLE IF NOT EXISTS activities (
    id BIGSERIAL PRIMARY KEY,
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    event TEXT NOT NULL,
    date DATE NOT NULL
);

-- Insert sample data
INSERT INTO students (name, roll_no, email) VALUES
('John Doe', 'S001', 'john@example.com'),
('Jane Smith', 'S002', 'jane@example.com'),
('Bob Johnson', 'S003', 'bob@example.com'),
('Alice Williams', 'S004', 'alice@example.com'),
('Charlie Brown', 'S005', 'charlie@example.com')
ON CONFLICT (roll_no) DO NOTHING;

-- Insert sample faculty
INSERT INTO faculty (name, email) VALUES
('Dr. Alice Brown', 'alice.brown@college.edu'),
('Prof. David Lee', 'david.lee@college.edu')
ON CONFLICT DO NOTHING;

-- Sample curriculum (get faculty_id from above)
INSERT INTO curriculum (subject, topic, completed, faculty_id)
SELECT 
    'Computer Science',
    'Introduction to Python',
    false,
    id
FROM faculty
WHERE name = 'Dr. Alice Brown'
LIMIT 1;

INSERT INTO curriculum (subject, topic, completed, faculty_id)
SELECT 
    'Computer Science',
    'Data Structures and Algorithms',
    false,
    id
FROM faculty
WHERE name = 'Dr. Alice Brown'
LIMIT 1;

-- Enable Row Level Security (optional - disable for prototype)
-- ALTER TABLE students DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE faculty DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE attendance DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE curriculum DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE activities DISABLE ROW LEVEL SECURITY;

-- Or create policies for public access (for prototype only)
-- DO NOT use in production without proper authentication

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_activities_student_id ON activities(student_id);
CREATE INDEX IF NOT EXISTS idx_curriculum_faculty_id ON curriculum(faculty_id);

