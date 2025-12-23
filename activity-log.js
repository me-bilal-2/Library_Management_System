let allActivities = [];

// Load and display activities from server
async function loadActivities() {
    const auth = requireLogin();
    if (!auth) return;
    const res = await authFetch('/api/activity');
    if (!res.ok) {
        alert('Failed to load activity log');
        return;
    }
    allActivities = await res.json();
    displayActivities(allActivities);
    updateStatistics();
}

// Display activities in table
function displayActivities(activities) {
    const tbody = document.getElementById('activityTableBody');
    tbody.innerHTML = '';
    
    if (activities.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: #666;">No activities found</td></tr>';
        return;
    }
    
    // Sort by timestamp (newest first)
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    activities.forEach(activity => {
        const row = document.createElement('tr');
        
        const timestamp = new Date(activity.timestamp).toLocaleString();
        const type = activity.type.replace(/_/g, ' ').toUpperCase();
        const username = activity.username || 'N/A';
        const role = activity.role || 'N/A';
        const details = getActivityDetails(activity);
        const ip = activity.ipAddress || '127.0.0.1';
        const status = activity.status || 'completed';
        
        // Color code status
        let statusColor = '#4CAF50';
        if (status === 'failed' || status === 'pending') {
            statusColor = '#f44336';
        } else if (status === 'warning') {
            statusColor = '#ff9800';
        }
        
        row.innerHTML = `
            <td>${timestamp}</td>
            <td><span style="background: #e3f2fd; padding: 5px 10px; border-radius: 5px; font-size: 12px; font-weight: 600;">${type}</span></td>
            <td>${username}</td>
            <td>${role}</td>
            <td>${details}</td>
            <td>${ip}</td>
            <td><span style="color: ${statusColor}; font-weight: 600;">●</span> ${status}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// Get activity details
function getActivityDetails(activity) {
    switch(activity.type) {
        case 'login':
            return `User logged in successfully`;
        case 'logout':
            return `User logged out`;
        case 'registration':
            return `New user registered as ${activity.role}`;
        case 'password_change':
            return activity.logoutAllDevices ? 'Password changed (All devices logged out)' : 'Password changed';
        case 'failed_login':
            return `Failed login attempt - ${activity.reason || 'Invalid credentials'}`;
        case 'book_added':
            return `Book "${activity.bookTitle}" added to system`;
        case 'member_added':
            return `Member "${activity.memberName}" registered`;
        case 'loan_issued':
            return `Book issued to member ${activity.memberId}`;
        default:
            return activity.details || 'Activity performed';
    }
}

// Filter activities
function filterActivities() {
    const typeFilter = document.getElementById('filterType').value;
    const dateFilter = document.getElementById('filterDate').value;
    
    let filtered = allActivities;
    
    // Filter by type
    if (typeFilter !== 'all') {
        filtered = filtered.filter(a => a.type === typeFilter);
    }
    
    // Filter by date
    if (dateFilter) {
        filtered = filtered.filter(a => {
            const activityDate = new Date(a.timestamp).toISOString().split('T')[0];
            return activityDate === dateFilter;
        });
    }
    
    displayActivities(filtered);
}

// Clear filters
function clearFilters() {
    document.getElementById('filterType').value = 'all';
    document.getElementById('filterDate').value = '';
    displayActivities(allActivities);
}

// Update statistics
function updateStatistics() {
    const total = allActivities.length;
    document.getElementById('totalActivities').textContent = total;
    
    // Today's activities
    const today = new Date().toISOString().split('T')[0];
    const todayCount = allActivities.filter(a => {
        const activityDate = new Date(a.timestamp).toISOString().split('T')[0];
        return activityDate === today;
    }).length;
    document.getElementById('todayActivities').textContent = todayCount;
    
    // Unique users
    const uniqueUsers = new Set(allActivities.map(a => a.username).filter(u => u));
    document.getElementById('activeUsers').textContent = uniqueUsers.size;
    
    // Failed logins
    const failedCount = allActivities.filter(a => a.type === 'failed_login').length;
    document.getElementById('failedLogins').textContent = failedCount;
}

// Export log
function exportLog() {
    if (allActivities.length === 0) {
        alert('No activities to export!');
        return;
    }
    
    // Create CSV content
    let csv = 'Timestamp,Activity Type,Username,Role,Details,IP Address,Status\n';
    
    allActivities.forEach(activity => {
        const timestamp = new Date(activity.timestamp).toLocaleString();
        const type = activity.type;
        const username = activity.username || 'N/A';
        const role = activity.role || 'N/A';
        const details = getActivityDetails(activity).replace(/,/g, ';');
        const ip = activity.ipAddress || '127.0.0.1';
        const status = activity.status || 'completed';
        
        csv += `"${timestamp}","${type}","${username}","${role}","${details}","${ip}","${status}"\n`;
    });
    
    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity_log_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    alert('Activity log exported successfully!');
}

// Clear log
async function clearLog() {
    if (!confirm('Are you sure you want to clear the entire activity log? This action cannot be undone!')) return;
    const res = await authFetch('/api/activity', { method: 'DELETE' });
    if (!res.ok) { alert('Failed to clear activity'); return; }
    allActivities = [];
    displayActivities([]);
    updateStatistics();
    alert('Activity log cleared successfully!');
}

// Check admin access
function checkAdminAccess() {
    const auth = requireLogin();
    if (!auth) return;
    const user = auth.user;
    if (!user || user.role !== 'admin') {
        alert('Access Denied: Only administrators can view the activity log.');
        window.location.href = 'index.html';
        return;
    }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', function() {
    checkAdminAccess();
    loadActivities();
});