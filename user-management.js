
let allUsers = [];

function checkAdminAccess() {
    const auth = requireLogin();
    if (!auth) return;
    const user = auth.user;
    if (!user || user.role !== 'admin') {
        alert('Access Denied: Only administrators can manage users.');
        window.location.href = 'index.html';
        return;
    }
}

async function loadUsers() {
    const res = await authFetch('/api/users');
    if (!res.ok) {
        alert('Failed to load users');
        return;
    }
    allUsers = await res.json();
    displayUsers(allUsers.map(u => ({
        id: 'U' + u.id.toString().padStart(3, '0'),
        fullName: u.name || '',
        username: u.email.split('@')[0],
        email: u.email,
        phone: '',
        role: u.role,
        status: 'active',
        registrationDate: u.created_at,
        lastLogin: null
    })));
    updateStatistics();
}

// Display users in table
function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 40px; color: #666;">No users found. Users can register via the registration page.</td></tr>';
        return;
    }
    
    users.forEach(user => {
        const row = document.createElement('tr');
        
        const regDate = new Date(user.registrationDate).toLocaleDateString();
        const lastLogin = user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never';
        
        // Status badge color
        let statusColor = '#4CAF50';
        let statusText = user.status;
        if (user.status === 'pending') {
            statusColor = '#ff9800';
        } else if (user.status === 'suspended') {
            statusColor = '#f44336';
        }
        
        row.innerHTML = `
            <td>${user.id}</td>
            <td>${user.fullName}</td>
            <td>${user.username}</td>
            <td>${user.email}</td>
            <td>${user.phone}</td>
            <td><span style="background: #e3f2fd; padding: 5px 10px; border-radius: 5px; font-size: 12px; font-weight: 600;">${user.role.toUpperCase()}</span></td>
            <td>${regDate}</td>
            <td>${lastLogin}</td>
            <td><span style="background: ${statusColor}20; color: ${statusColor}; padding: 5px 10px; border-radius: 5px; font-size: 12px; font-weight: 600;">${statusText.toUpperCase()}</span></td>
            <td class="action-btns">
                ${user.status === 'pending' ? `<button class="btn-edit" onclick="approveUser('${user.id}')">Approve</button>` : ''}
                ${user.status === 'active' ? `<button class="btn-delete" onclick="suspendUser('${user.id}')">Suspend</button>` : ''}
                ${user.status === 'suspended' ? `<button class="btn-edit" onclick="activateUser('${user.id}')">Activate</button>` : ''}
                <button class="btn-view" onclick="viewUser('${user.id}')">View</button>
                <button class="btn-delete" onclick="deleteUser('${user.id}')">Delete</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Approve user
function approveUser(userId) {
    if (confirm('Approve this user account?')) {
        if (!confirm('Approve this user account?')) return;
        // userId is like U001 - extract numeric id
        const id = parseInt(userId.replace(/^U/, ''), 10);
        await authFetch(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify({ role: 'user' }) });
        alert('User approved successfully!');
        loadUsers();
    }
}

// Suspend user
function suspendUser(userId) {
    if (confirm('Suspend this user account? The user will not be able to login.')) {
        if (!confirm('Suspend this user account? The user will not be able to login.')) return;
        const id = parseInt(userId.replace(/^U/, ''), 10);
        await authFetch(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify({ role: 'suspended' }) });
        alert('User suspended successfully!');
        loadUsers();
    }
}

// Activate user
function activateUser(userId) {
    if (confirm('Activate this user account?')) {
        if (!confirm('Activate this user account?')) return;
        const id = parseInt(userId.replace(/^U/, ''), 10);
        await authFetch(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify({ role: 'user' }) });
        alert('User activated successfully!');
        loadUsers();
    }
}

// View user details
function viewUser(userId) {
    const id = parseInt(userId.replace(/^U/, ''), 10);
    const res = await authFetch(`/api/users`);
    const users = await res.json();
    const u = users.find(x => x.id === id);
    if (u) {
        const details = `ID: U${u.id}\nName: ${u.name}\nEmail: ${u.email}\nRole: ${u.role}\nCreated: ${u.created_at}`;
        alert(details);
    }
}

// Delete user
function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone!')) return;
    const id = parseInt(userId.replace(/^U/, ''), 10);
    await authFetch(`/api/users/${id}`, { method: 'DELETE' });
    alert('User deleted successfully!');
    loadUsers();
}

// Filter users
function filterUsers() {
    const statusFilter = document.getElementById('filterStatus').value;
    const roleFilter = document.getElementById('filterRole').value;
    let filtered = allUsers;
    if (statusFilter !== 'all') filtered = filtered.filter(u => u.status === statusFilter);
    if (roleFilter !== 'all') filtered = filtered.filter(u => u.role === roleFilter);
    displayUsers(filtered);
}

// Clear filters
function clearFilters() {
    document.getElementById('filterStatus').value = 'all';
    document.getElementById('filterRole').value = 'all';
    displayUsers(allUsers);
}

// Update statistics
function updateStatistics() {
    document.getElementById('totalUsers').textContent = allUsers.length;
    const activeCount = allUsers.filter(u => u.status === 'active').length;
    document.getElementById('activeUsers').textContent = activeCount;
    const pendingCount = allUsers.filter(u => u.status === 'pending').length;
    document.getElementById('pendingUsers').textContent = pendingCount;
    const adminCount = allUsers.filter(u => u.role === 'admin').length;
    document.getElementById('adminUsers').textContent = adminCount;
}

// Log activity
function logActivity(activity) {
    // send to server activity endpoint (best-effort)
    try { authFetch('/api/activity', { method: 'POST', body: JSON.stringify(activity) }); } catch (e) { console.warn('Activity log failed', e); }
}

// Initialize
window.addEventListener('DOMContentLoaded', function() {
    checkAdminAccess();
    loadUsers();
});