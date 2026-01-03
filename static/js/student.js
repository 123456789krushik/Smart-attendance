// Student Portal JavaScript

const STUDENT_ID = 'student-1'; // Dummy student ID - in production, get from login

// Load student attendance
async function loadAttendance() {
    try {
        const response = await fetch(`/api/student/${STUDENT_ID}/attendance`);
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading attendance:', data.error);
            return;
        }
        
        updateAttendanceTable(data);
        calculateAttendancePercentage(data);
    } catch (error) {
        console.error('Error fetching attendance:', error);
    }
}

// Update attendance table
function updateAttendanceTable(attendanceList) {
    const tbody = document.getElementById('attendance-tbody');
    tbody.innerHTML = '';
    
    if (attendanceList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No attendance records</td></tr>';
        return;
    }
    
    attendanceList.forEach(record => {
        const row = document.createElement('tr');
        const date = new Date(record.date).toLocaleDateString();
        
        row.innerHTML = `
            <td>${date}</td>
            <td>${record.status || 'Present'}</td>
            <td>${record.source || 'N/A'}</td>
        `;
        tbody.appendChild(row);
    });
}

// Calculate attendance percentage
function calculateAttendancePercentage(attendanceList) {
    if (attendanceList.length === 0) {
        document.getElementById('attendance-percentage').textContent = '0%';
        return;
    }
    
    const presentCount = attendanceList.filter(a => a.status === 'Present').length;
    const percentage = Math.round((presentCount / attendanceList.length) * 100);
    
    document.getElementById('attendance-percentage').textContent = `${percentage}%`;
}

// Load student activities
async function loadActivities() {
    try {
        const response = await fetch(`/api/student/${STUDENT_ID}/activities`);
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading activities:', data.error);
            return;
        }
        
        updateActivitiesTable(data);
    } catch (error) {
        console.error('Error fetching activities:', error);
    }
}

// Update activities table
function updateActivitiesTable(activitiesList) {
    const tbody = document.getElementById('activities-tbody');
    tbody.innerHTML = '';
    
    if (activitiesList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" class="empty-state">No activities recorded</td></tr>';
        return;
    }
    
    activitiesList.forEach(activity => {
        const row = document.createElement('tr');
        const date = new Date(activity.date).toLocaleDateString();
        
        row.innerHTML = `
            <td>${activity.event || 'N/A'}</td>
            <td>${date}</td>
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
            .channel('student-updates')
            .on('postgres_changes',
                { 
                    event: '*', 
                    schema: 'public', 
                    table: 'attendance',
                    filter: 'student_id=eq.' + STUDENT_ID
                },
                (payload) => {
                    loadAttendance();
                }
            )
            .on('postgres_changes',
                { 
                    event: '*', 
                    schema: 'public', 
                    table: 'activities',
                    filter: 'student_id=eq.' + STUDENT_ID
                },
                (payload) => {
                    loadActivities();
                }
            )
            .subscribe();
    } else {
        // Fallback: Poll every 5 seconds for updates
        setInterval(() => {
            loadAttendance();
            loadActivities();
        }, 5000);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadAttendance();
    loadActivities();
    setupRealtimeUpdates();
});

