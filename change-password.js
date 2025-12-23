// Handle Password Change
function handlePasswordChange(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    const logoutAllDevices = document.getElementById('logoutAllDevices').checked;
    
    // Remove any existing messages
    removeMessage();
    
    // Get current user
    const currentUser = getCurrentUser();
    if (!currentUser) {
        showErrorMessage('User session not found. Please login again.');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
    
    // Validate new password match
    if (newPassword !== confirmNewPassword) {
        showErrorMessage('New passwords do not match!');
        return;
    }
    
    // Validate password strength
    if (newPassword.length < 6) {
        showErrorMessage('New password must be at least 6 characters long!');
        return;
    }
    
    // Check if new password is same as current
    if (currentPassword === newPassword) {
        showErrorMessage('New password must be different from current password!');
        return;
    }
    
    // Verify current password
    const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    const userIndex = registeredUsers.findIndex(u => u.username === currentUser.username);
    
    if (userIndex === -1) {
        showErrorMessage('User not found in database!');
        return;
    }
    
    const user = registeredUsers[userIndex];
    
    if (user.password !== currentPassword) {
        showErrorMessage('Current password is incorrect!');
        return;
    }
    
    // Update password
    user.password = newPassword;
    user.passwordChangedDate = new Date().toISOString();
    registeredUsers[userIndex] = user;
    localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
    
    // Log activity
    logActivity({
        type: 'password_change',
        username: currentUser.username,
        timestamp: new Date().toISOString(),
        logoutAllDevices: logoutAllDevices
    });
    
    // Show success message
    showSuccessMessage('Password changed successfully!');
    
    // Clear form
    document.getElementById('changePasswordForm').reset();
    
    // Logout if requested
    if (logoutAllDevices) {
        setTimeout(() => {
            alert('Password changed successfully. You will now be logged out from all devices.');
            localStorage.removeItem('libraryUser');
            sessionStorage.removeItem('libraryUser');
            window.location.href = 'login.html';
        }, 2000);
    } else {
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
    }
}

// Show error message
function showErrorMessage(message) {
    removeMessage();
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message show';
    errorDiv.style.background = '#fee';
    errorDiv.style.color = '#c33';
    errorDiv.style.padding = '12px';
    errorDiv.style.borderRadius = '8px';
    errorDiv.style.marginBottom = '20px';
    errorDiv.style.border = '1px solid #fcc';
    errorDiv.textContent = message;
    
    const form = document.getElementById('changePasswordForm');
    form.insertBefore(errorDiv, form.firstChild);
}

// Show success message
function showSuccessMessage(message) {
    removeMessage();
    
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message show';
    successDiv.style.background = '#d4edda';
    successDiv.style.color = '#155724';
    successDiv.style.padding = '12px';
    successDiv.style.borderRadius = '8px';
    successDiv.style.marginBottom = '20px';
    successDiv.style.border = '1px solid #c3e6cb';
    successDiv.textContent = message;
    
    const form = document.getElementById('changePasswordForm');
    form.insertBefore(successDiv, form.firstChild);
}

// Remove messages
function removeMessage() {
    const existingMessage = document.querySelector('.error-message');
    if (existingMessage) {
        existingMessage.remove();
    }
}

// Get current user
function getCurrentUser() {
    const localUser = localStorage.getItem('libraryUser');
    const sessionUser = sessionStorage.getItem('libraryUser');
    
    if (localUser) {
        return JSON.parse(localUser);
    } else if (sessionUser) {
        return JSON.parse(sessionUser);
    }
    
    return null;
}

// Log activity
function logActivity(activity) {
    const activities = JSON.parse(localStorage.getItem('activityLog') || '[]');
    activities.push(activity);
    localStorage.setItem('activityLog', JSON.stringify(activities));
}

// Password strength indicator
document.addEventListener('DOMContentLoaded', function() {
    const newPasswordInput = document.getElementById('newPassword');
    
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function() {
            const password = this.value;
            const strength = calculatePasswordStrength(password);
            
            // Remove existing strength indicator
            const existingIndicator = document.querySelector('.password-strength');
            if (existingIndicator) {
                existingIndicator.remove();
            }
            
            // Add strength indicator
            if (password.length > 0) {
                const strengthDiv = document.createElement('div');
                strengthDiv.className = 'password-strength';
                strengthDiv.style.marginTop = '5px';
                strengthDiv.style.fontSize = '12px';
                
                if (strength === 'weak') {
                    strengthDiv.style.color = '#f44336';
                    strengthDiv.textContent = '⚠️ Weak password';
                } else if (strength === 'medium') {
                    strengthDiv.style.color = '#ff9800';
                    strengthDiv.textContent = '⚡ Medium strength';
                } else {
                    strengthDiv.style.color = '#4caf50';
                    strengthDiv.textContent = '✓ Strong password';
                }
                
                this.parentElement.appendChild(strengthDiv);
            }
        });
    }
});

// Calculate password strength
function calculatePasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]/)) strength++;
    if (password.match(/[A-Z]/)) strength++;
    if (password.match(/[0-9]/)) strength++;
    if (password.match(/[^a-zA-Z0-9]/)) strength++;
    
    if (strength <= 2) return 'weak';
    if (strength <= 3) return 'medium';
    return 'strong';
}