// frontend/js/api.js
// Use var to avoid "already declared" errors if the script is accidentally loaded twice
var API_BASE_URL = 'http://localhost:5000/api';

async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include'
    };
    
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        const data = await response.json();
        
        if (!response.ok) {
            throw data;
        }
        
        return data;
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

// Student APIs
async function getStudentProfile() {
    return apiCall('/student/profile');
}

async function getStudentTransactions() {
    return apiCall('/student/transactions');
}

// Bank APIs
async function getBankStudents() {
    return apiCall('/bank/students');
}

async function getStudentDetails(studentId) {
    return apiCall(`/bank/student/${studentId}`);
}

async function processTransaction(transactionData) {
    return apiCall('/bank/process-transaction', 'POST', transactionData);
}

// Admin APIs
async function getAllStudents() {
    return apiCall('/admin/all-students');
}

async function getAllTransactions() {
    return apiCall('/admin/all-transactions');
}

async function getAccessLogs() {
    return apiCall('/admin/access-logs');
}