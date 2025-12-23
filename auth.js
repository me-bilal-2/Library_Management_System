// Authentication helper for frontend
async function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const remember = document.getElementById('rememberMe').checked;

    // map non-email usernames to email (simple fallback)
    let email = username;
    if (!email.includes('@')) {
        email = `${username}@example.com`;
    }

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Login failed');
            return;
        }

        const user = data.user;
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem('libraryUser', JSON.stringify({ token: data.token, user }));

        // Redirect by role
        if (user && user.role === 'admin') {
            window.location.href = 'admin-dashboard.html';
        } else if (user && user.role === 'student') {
            window.location.href = 'student-dashboard.html';
        } else {
            // default / librarian or other roles
            window.location.href = 'index.html';
        }
    } catch (err) {
        console.error(err);
        alert('Network error');
    }
}

function getCurrentUser() {
    const local = localStorage.getItem('libraryUser');
    const sess = sessionStorage.getItem('libraryUser');
    const raw = local || sess;
    return raw ? JSON.parse(raw) : null;
}

function logout() {
    localStorage.removeItem('libraryUser');
    sessionStorage.removeItem('libraryUser');
    window.location.href = 'login.html';
}

// Attach to window for inline handlers
window.handleLogin = handleLogin;
window.getCurrentUser = getCurrentUser;
window.logout = logout;
