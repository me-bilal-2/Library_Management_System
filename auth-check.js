// Simple auth check helper used by pages to ensure user is logged in
function getStoredAuth() {
    const local = localStorage.getItem('libraryUser');
    const sess = sessionStorage.getItem('libraryUser');
    return JSON.parse(local || sess || 'null');
}

function requireLogin(redirect = true) {
    const auth = getStoredAuth();
    if (!auth || !auth.token) {
        if (redirect) window.location.href = 'login.html';
        return null;
    }
    return auth;
}

function authFetch(url, opts = {}) {
    const auth = getStoredAuth();
    const headers = opts.headers || {};
    if (auth && auth.token) headers['Authorization'] = `Bearer ${auth.token}`;
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    return fetch(url, Object.assign({}, opts, { headers }));
}

window.requireLogin = requireLogin;
window.authFetch = authFetch;
