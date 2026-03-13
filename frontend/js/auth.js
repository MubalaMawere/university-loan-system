// frontend/js/auth.js

const API_BASE_URL = 'http://localhost:5000/api';

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');
    
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
            credentials: 'include'
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Store user info in session storage
            sessionStorage.setItem('user', JSON.stringify({
                username: data.username,
                role: data.role,
                bank_name: data.bank_name,
                student_id: data.student_id
            }));
            
            // Redirect based on role
            switch(data.role) {
                case 'student':
                    window.location.href = 'student-dashboard.html';
                    break;
                case 'bank':
                    window.location.href = 'bank-dashboard.html';
                    break;
                case 'admin':
                    window.location.href = 'admin-dashboard.html';
                    break;
                default:
                    errorDiv.textContent = 'Unknown user role';
            }
        } else {
            errorDiv.textContent = data.error || 'Login failed';
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error. Please try again.';
        console.error('Login error:', error);
    }
}

function logout() {
    fetch(`${API_BASE_URL}/logout`, {
        method: 'POST',
        credentials: 'include'
    }).finally(() => {
        sessionStorage.removeItem('user');
        window.location.href = 'index.html';
    });
}

// Check if user is authenticated
function checkAuth() {
    const user = JSON.parse(sessionStorage.getItem('user'));
    if (!user) {
        window.location.href = 'index.html';
    }
    return user;
}

// Get current user
function getCurrentUser() {
    return JSON.parse(sessionStorage.getItem('user'));
}