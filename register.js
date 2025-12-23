// Handle Registration (calls backend)
async function handleRegistration(event) {
    event.preventDefault();

    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const agreeTerms = document.getElementById('agreeTerms').checked;

    removeMessage();

    if (password !== confirmPassword) {
        showErrorMessage('Passwords do not match!');
        return;
    }

    if (password.length < 6) {
        showErrorMessage('Password must be at least 6 characters long!');
        return;
    }

    if (!agreeTerms) {
        showErrorMessage('You must agree to the Terms and Conditions!');
        return;
    }

    const roleSelect = document.getElementById('regRole');
    const role = roleSelect ? roleSelect.value : '';

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: fullName, email, password, role })
        });

        const data = await res.json();
        if (!res.ok) {
            showErrorMessage(data.error || 'Registration failed');
            return;
        }

        showSuccessMessage('Registration successful! Redirecting to login...');
        setTimeout(() => { window.location.href = 'login.html'; }, 2000);
    } catch (err) {
        showErrorMessage('Network error. Please try again.');
        console.error(err);
    }
}

// Show error message
function showErrorMessage(message) {
    removeMessage();
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message show';
    errorDiv.textContent = message;
    
    const form = document.getElementById('registerForm');
    form.insertBefore(errorDiv, form.firstChild);
}

// Show success message
function showSuccessMessage(message) {
    removeMessage();
    
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message show';
    successDiv.style.background = '#d4edda';
    successDiv.style.color = '#155724';
    successDiv.style.borderColor = '#c3e6cb';
    successDiv.textContent = message;
    
    const form = document.getElementById('registerForm');
    form.insertBefore(successDiv, form.firstChild);
}

// Remove messages
function removeMessage() {
    const existingMessage = document.querySelector('.error-message');
    if (existingMessage) {
        existingMessage.remove();
    }
}

// Log activity
function logActivity(activity) {
    const activities = JSON.parse(localStorage.getItem('activityLog') || '[]');
    activities.push(activity);
    localStorage.setItem('activityLog', JSON.stringify(activities));
}

// Password strength indicator
document.addEventListener('DOMContentLoaded', function() {
    const passwordInput = document.getElementById('regPassword');
    
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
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