// frontend/js/main.js

// Main initialization file for shared functionality

// Check authentication and get current user
const currentUser = checkAuth();

// Initialize based on user role
document.addEventListener('DOMContentLoaded', function() {
    // Update UI based on current page
    const path = window.location.pathname;
    
    if (path.includes('student-dashboard')) {
        initStudentDashboard();
    } else if (path.includes('bank-dashboard')) {
        initBankDashboard();
    } else if (path.includes('admin-dashboard')) {
        initAdminDashboard();
    }
});

// Student Dashboard Functions
async function initStudentDashboard() {
    if (currentUser.role !== 'student') {
        window.location.href = 'index.html';
        return;
    }
    
    try {
        // Load student profile
        const profile = await getStudentProfile();
        displayStudentProfile(profile);
        
        // Load transactions
        const transactions = await getStudentTransactions();
        displayStudentTransactions(transactions);
        
        // Update welcome banner
        updateWelcomeBanner(profile);
        
        // Show success message
        showNotification('Dashboard loaded successfully', 'success');
    } catch (error) {
        console.error('Error loading student dashboard:', error);
        showNotification('Failed to load dashboard data', 'error');
    }
}

function displayStudentProfile(profile) {
    // Update navbar
    document.getElementById('studentName').textContent = profile.name;
    document.getElementById('bankName').textContent = profile.bank_name;
    
    // Update stats cards
    document.getElementById('monthlyAllowance').textContent = 
        `$${profile.monthly_allowance.toFixed(2)}`;
    document.getElementById('totalLoan').textContent = 
        `$${profile.total_loan.toFixed(2)}`;
    document.getElementById('assignedBank').textContent = profile.bank_name;
    
    // Update profile table
    document.getElementById('profileName').textContent = profile.name;
    document.getElementById('profileStudentId').textContent = profile.student_id;
    document.getElementById('profileEmail').textContent = profile.email;
    document.getElementById('profileBank').textContent = profile.bank_name;
    document.getElementById('profileAllowance').textContent = 
        `$${profile.monthly_allowance.toFixed(2)}`;
    document.getElementById('profileLoan').textContent = 
        `$${profile.total_loan.toFixed(2)}`;
}

function displayStudentTransactions(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    
    if (!transactions || transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted">
                    <i class="bi bi-inbox"></i> No transactions found
                </td>
            </tr>
        `;
        return;
    }
    
    // Calculate counts
    const allowanceCount = transactions.filter(t => t.transaction_type === 'allowance').length;
    const loanCount = transactions.filter(t => t.transaction_type === 'loan').length;
    
    // Update summary badges
    document.getElementById('allowanceCount').textContent = `Allowances: ${allowanceCount}`;
    document.getElementById('loanCount').textContent = `Loans: ${loanCount}`;
    document.getElementById('totalTransactionsCount').textContent = 
        `Total Transactions: ${transactions.length}`;
    
    // Build table rows
    tbody.innerHTML = transactions.map(transaction => {
        const date = new Date(transaction.timestamp);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
        
        const typeClass = transaction.transaction_type === 'allowance' ? 'success' : 'warning';
        const typeIcon = transaction.transaction_type === 'allowance' ? 'bi-gift' : 'bi-bank';
        
        return `
            <tr>
                <td><i class="bi bi-calendar3"></i> ${formattedDate}</td>
                <td>
                    <span class="badge bg-${typeClass}">
                        <i class="bi ${typeIcon}"></i> 
                        ${transaction.transaction_type.toUpperCase()}
                    </span>
                </td>
                <td><span class="badge bg-info">${transaction.bank_name}</span></td>
                <td class="${transaction.transaction_type === 'allowance' ? 'text-success' : 'text-warning'} fw-bold">
                    $${transaction.amount.toFixed(2)}
                </td>
                <td>${transaction.description || 'No description'}</td>
                <td><span class="badge bg-success">Completed</span></td>
            </tr>
        `;
    }).join('');
    
    // Update last updated timestamp
    document.getElementById('lastUpdated').textContent = new Date().toLocaleString();
}

function updateWelcomeBanner(profile) {
    const banner = document.getElementById('welcomeBanner');
    banner.innerHTML = `
        <i class="bi bi-info-circle-fill"></i> 
        Welcome back, ${profile.name}! Your monthly allowance is $${profile.monthly_allowance.toFixed(2)} 
        and your total loan stands at $${profile.total_loan.toFixed(2)}.
        <button class="btn btn-sm btn-info float-end" onclick="refreshDashboard()">
            <i class="bi bi-arrow-clockwise"></i> Refresh
        </button>
    `;
}

// Bank Dashboard Functions
async function initBankDashboard() {
    if (currentUser.role !== 'bank') {
        window.location.href = 'index.html';
        return;
    }
    
    // These functions are already in bank-dashboard.js
    console.log('Bank dashboard initialized');
}

// Admin Dashboard Functions
async function initAdminDashboard() {
    if (currentUser.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    
    // These functions are already in admin-dashboard.js
    console.log('Admin dashboard initialized');
}

// Utility Functions

// Refresh current dashboard
function refreshDashboard() {
    const path = window.location.pathname;
    
    if (path.includes('student-dashboard')) {
        initStudentDashboard();
    } else if (path.includes('bank-dashboard')) {
        if (typeof loadStudents === 'function') {
            loadStudents();
        }
    } else if (path.includes('admin-dashboard')) {
        if (typeof loadAllData === 'function') {
            loadAllData();
        }
    }
    
    showNotification('Dashboard refreshed', 'info');
}

// Show notification messages
// Show notification messages
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
    notification.style.zIndex = '9999';
    notification.innerHTML = `
        <i class="bi bi-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

// Export data to CSV (for admin)
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(key => JSON.stringify(row[key] || '')).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    window.URL.revokeObjectURL(url);
    showNotification('Data exported successfully', 'success');
}

// Print current page
function printPage() {
    window.print();
}

// Toggle dark mode (future enhancement)
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    showNotification(`${isDark ? 'Dark' : 'Light'} mode enabled`, 'info');
}

// Check network status
window.addEventListener('online', () => {
    showNotification('You are back online', 'success');
    refreshDashboard();
});

window.addEventListener('offline', () => {
    showNotification('You are offline. Some features may be unavailable.', 'warning');
});

// Auto-refresh student dashboard every 30 seconds (if active)
let refreshInterval;

function startAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    
    refreshInterval = setInterval(() => {
        if (document.visibilityState === 'visible' && 
            window.location.pathname.includes('student-dashboard')) {
            initStudentDashboard();
        }
    }, 30000);
}

function stopAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
}

// Start auto-refresh when page is visible
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        startAutoRefresh();
    } else {
        stopAutoRefresh();
    }
});

// Initialize auto-refresh on page load
if (window.location.pathname.includes('student-dashboard')) {
    startAutoRefresh();
}

// Handle page unload
window.addEventListener('beforeunload', () => {
    stopAutoRefresh();
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + R to refresh
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        refreshDashboard();
    }
    
    // Ctrl/Cmd + P to print
    if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        printPage();
    }
});