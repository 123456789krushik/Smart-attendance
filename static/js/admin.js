// Admin CCTV Page JavaScript

let supabaseClient = null;
let realtimeChannel = null;

// Initialize Supabase client
function initSupabase() {
    // Get credentials from a config endpoint or set them here
    // For production, these should come from environment variables or a secure endpoint
    const supabaseUrl = window.SUPABASE_URL || 'YOUR_SUPABASE_URL';
    const supabaseKey = window.SUPABASE_KEY || 'YOUR_SUPABASE_KEY';
    
    if (supabaseUrl === 'YOUR_SUPABASE_URL' || supabaseKey === 'YOUR_SUPABASE_KEY') {
        console.warn('Supabase credentials not configured. Using API polling fallback.');
        return null;
    }
    
    if (typeof supabase !== 'undefined') {
        return supabase.createClient(supabaseUrl, supabaseKey);
    }
    return null;
}

// Load today's attendance
async function loadTodayAttendance() {
    try {
        const response = await fetch('/api/attendance/today');
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading attendance:', data.error);
            return;
        }
        
        updateAttendanceTable(data);
        updateAttendanceCount(data.length);
    } catch (error) {
        console.error('Error fetching attendance:', error);
    }
}

// Update attendance table
function updateAttendanceTable(attendanceList) {
    const tbody = document.getElementById('attendance-tbody');
    tbody.innerHTML = '';
    
    if (attendanceList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No attendance recorded today</td></tr>';
        return;
    }
    
    attendanceList.forEach(record => {
        const row = document.createElement('tr');
        const student = record.students || {};
        const time = new Date(record.created_at).toLocaleTimeString();
        
        row.innerHTML = `
            <td>${student.name || 'N/A'}</td>
            <td>${student.roll_no || 'N/A'}</td>
            <td>${time}</td>
        `;
        tbody.appendChild(row);
    });
}

// Update attendance count
function updateAttendanceCount(count) {
    document.getElementById('attendance-count').textContent = count;
}

// Simulate CCTV detection
async function simulateCCTV() {
    const btn = document.getElementById('simulate-btn');
    const statusDiv = document.getElementById('simulate-status');
    
    btn.disabled = true;
    btn.textContent = 'Processing...';
    statusDiv.className = 'status-message';
    statusDiv.textContent = '';
    
    try {
        const response = await fetch('/api/simulate_cctv', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (data.error) {
            statusDiv.className = 'status-message error';
            statusDiv.textContent = 'Error: ' + data.error;
        } else {
            statusDiv.className = 'status-message success';
            statusDiv.textContent = data.message;
            
            // Reload attendance list
            setTimeout(() => {
                loadTodayAttendance();
            }, 500);
        }
    } catch (error) {
        statusDiv.className = 'status-message error';
        statusDiv.textContent = 'Error: ' + error.message;
    } finally {
        btn.disabled = false;
        btn.textContent = 'Simulate Face Detection';
    }
}

// Setup real-time subscription (if Supabase client available)
function setupRealtimeSubscription() {
    if (!supabaseClient) {
        // Fallback: Poll every 5 seconds
        console.log('Using polling fallback for real-time updates');
        setInterval(loadTodayAttendance, 5000);
        return;
    }
    
    // Real-time subscription
    realtimeChannel = supabaseClient
        .channel('attendance-changes')
        .on('postgres_changes', 
            { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'attendance',
                filter: 'date=eq.' + new Date().toISOString().split('T')[0]
            },
            (payload) => {
                console.log('New attendance detected:', payload);
                loadTodayAttendance();
            }
        )
        .on('postgres_changes',
            {
                event: 'UPDATE',
                schema: 'public',
                table: 'attendance'
            },
            (payload) => {
                console.log('Attendance updated:', payload);
                loadTodayAttendance();
            }
        )
        .subscribe((status) => {
            console.log('Realtime subscription status:', status);
        });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    supabaseClient = initSupabase();
    loadTodayAttendance();
    setupRealtimeSubscription();
    
    document.getElementById('simulate-btn').addEventListener('click', simulateCCTV);
});

