// Faculty Portal JavaScript

const FACULTY_ID = 'faculty-1'; // Dummy faculty ID

// Load curriculum
async function loadCurriculum() {
    try {
        const response = await fetch(`/api/faculty/${FACULTY_ID}/curriculum`);
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading curriculum:', data.error);
            return;
        }
        
        updateCurriculumList(data);
    } catch (error) {
        console.error('Error fetching curriculum:', error);
    }
}

// Update curriculum list
function updateCurriculumList(curriculumList) {
    const container = document.getElementById('curriculum-container');
    container.innerHTML = '';
    
    if (curriculumList.length === 0) {
        container.innerHTML = '<p class="empty-state">No curriculum topics yet. Add one above.</p>';
        return;
    }
    
    curriculumList.forEach(item => {
        const div = document.createElement('div');
        div.className = `curriculum-item ${item.completed ? 'completed' : ''}`;
        div.innerHTML = `
            <div class="curriculum-info">
                <strong>${item.subject}</strong> - ${item.topic}
            </div>
            <label class="toggle-switch">
                <input type="checkbox" ${item.completed ? 'checked' : ''} 
                       onchange="toggleCurriculum(${item.id}, this.checked)">
                <span class="slider"></span>
            </label>
        `;
        container.appendChild(div);
    });
}

// Toggle curriculum completion
async function toggleCurriculum(id, completed) {
    try {
        const response = await fetch('/api/faculty/curriculum/update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ id, completed })
        });
        
        const data = await response.json();
        if (data.error) {
            alert('Error updating curriculum: ' + data.error);
            loadCurriculum(); // Reload to revert
        } else {
            loadCurriculum(); // Reload to show updated state
        }
    } catch (error) {
        console.error('Error updating curriculum:', error);
        loadCurriculum(); // Reload to revert
    }
}

// Add new curriculum topic
async function addCurriculum() {
    const subject = document.getElementById('subject-input').value.trim();
    const topic = document.getElementById('topic-input').value.trim();
    
    if (!subject || !topic) {
        alert('Please fill in both subject and topic');
        return;
    }
    
    try {
        const response = await fetch('/api/faculty/curriculum/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                subject,
                topic,
                faculty_id: FACULTY_ID
            })
        });
        
        const data = await response.json();
        if (data.error) {
            alert('Error adding curriculum: ' + data.error);
        } else {
            document.getElementById('subject-input').value = '';
            document.getElementById('topic-input').value = '';
            loadCurriculum();
        }
    } catch (error) {
        console.error('Error adding curriculum:', error);
        alert('Error adding curriculum');
    }
}

// Load students for activity dropdown
async function loadStudents() {
    try {
        const response = await fetch('/api/students');
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading students:', data.error);
            return;
        }
        
        const select = document.getElementById('student-select');
        select.innerHTML = '<option value="">Select Student</option>';
        
        data.forEach(student => {
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = `${student.name} (${student.roll_no})`;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error fetching students:', error);
    }
}

// Add student activity
async function addActivity() {
    const studentId = document.getElementById('student-select').value;
    const event = document.getElementById('activity-event').value.trim();
    const date = document.getElementById('activity-date').value;
    
    if (!studentId || !event) {
        alert('Please select a student and enter an event name');
        return;
    }
    
    try {
        const response = await fetch('/api/faculty/activity/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                student_id: studentId,
                event,
                date: date || new Date().toISOString().split('T')[0]
            })
        });
        
        const data = await response.json();
        if (data.error) {
            alert('Error adding activity: ' + data.error);
        } else {
            document.getElementById('student-select').value = '';
            document.getElementById('activity-event').value = '';
            document.getElementById('activity-date').value = '';
            alert('Activity added successfully!');
        }
    } catch (error) {
        console.error('Error adding activity:', error);
        alert('Error adding activity');
    }
}

// Load attendance (read-only)
async function loadAttendance() {
    try {
        const response = await fetch('/api/attendance/today');
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading attendance:', data.error);
            return;
        }
        
        updateAttendanceTable(data);
    } catch (error) {
        console.error('Error fetching attendance:', error);
    }
}

// Update attendance table
function updateAttendanceTable(attendanceList) {
    const tbody = document.getElementById('attendance-tbody');
    tbody.innerHTML = '';
    
    if (attendanceList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No attendance records</td></tr>';
        return;
    }
    
    attendanceList.forEach(record => {
        const row = document.createElement('tr');
        const student = record.students || {};
        const date = new Date(record.date).toLocaleDateString();
        
        row.innerHTML = `
            <td>${student.name || 'N/A'}</td>
            <td>${student.roll_no || 'N/A'}</td>
            <td>${date}</td>
            <td>${record.status || 'Present'}</td>
        `;
        tbody.appendChild(row);
    });
}

// Setup real-time updates
let realtimeChannel = null;

function setupRealtimeUpdates() {
    // Try to use Supabase real-time if available
    if (typeof supabase !== 'undefined' && window.SUPABASE_URL && window.SUPABASE_KEY) {
        const supabaseClient = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
        
        realtimeChannel = supabaseClient
            .channel('faculty-updates')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'attendance' },
                (payload) => {
                    loadAttendance();
                }
            )
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'curriculum' },
                (payload) => {
                    loadCurriculum();
                }
            )
            .subscribe();
    } else {
        // Fallback: Poll every 5 seconds for updates
        setInterval(() => {
            loadAttendance();
        }, 5000);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadCurriculum();
    loadStudents();
    loadAttendance();
    setupRealtimeUpdates();
    
    document.getElementById('add-topic-btn').addEventListener('click', addCurriculum);
    document.getElementById('add-activity-btn').addEventListener('click', addActivity);
    
    // Set today's date as default for activity date
    document.getElementById('activity-date').value = new Date().toISOString().split('T')[0];
});

