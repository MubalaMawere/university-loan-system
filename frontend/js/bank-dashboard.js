// frontend/js/bank-dashboard.js (enhanced version)

const user = checkAuth();
if (user.role !== 'bank') {
    window.location.href = 'index.html';
}

document.getElementById('username').textContent = user.username;
document.getElementById('bankName').textContent = `${user.bank_name} Bank`;

let selectedStudentId = null;
let bankStudents = [];

// Load students on page load
document.addEventListener('DOMContentLoaded', () => {
    loadStudents();
    // startAutoRefresh(); // REMOVED – handled by main.js
});

async function loadStudents() {
    try {
        bankStudents = await getBankStudents();
        displayStudents(bankStudents);
        updateBankStats(bankStudents);
        showNotification('Students loaded successfully', 'success');
    } catch (error) {
        console.error('Error loading students:', error);
        showNotification('Failed to load students. Please refresh the page.', 'error');
    }
}

function displayStudents(students) {
    const tbody = document.getElementById('studentsTableBody');
    
    if (!students || students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted">
                    <i class="bi bi-inbox"></i> No students found for your bank
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = students.map(student => `
        <tr>
            <td><span class="badge bg-secondary">${student.student_id}</span></td>
            <td><i class="bi bi-person-circle"></i> ${student.name}</td>
            <td class="text-success fw-bold">$${student.monthly_allowance.toFixed(2)}</td>
            <td class="text-warning fw-bold">$${student.total_loan.toFixed(2)}</td>
            <td><i class="bi bi-envelope"></i> ${student.email}</td>
            <td>
                <button class="btn btn-primary btn-sm" onclick="viewStudentDetails(${student.id})">
                    <i class="bi bi-eye"></i> View Details
                </button>
                <button class="btn btn-success btn-sm" onclick="quickProcess(${student.id}, 'allowance')">
                    <i class="bi bi-cash"></i> Quick Allowance
                </button>
            </td>
        </tr>
    `).join('');
}

function updateBankStats(students) {
    const totalAllowances = students.reduce((sum, s) => sum + s.monthly_allowance, 0);
    const totalLoans = students.reduce((sum, s) => sum + s.total_loan, 0);
    const avgAllowance = totalAllowances / students.length || 0;
    
    // Create stats bar
    const statsHtml = `
        <div class="row mb-3">
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body">
                        <h6 class="card-title text-muted">Total Students</h6>
                        <h3 class="card-text">${students.length}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body">
                        <h6 class="card-title text-muted">Total Allowances</h6>
                        <h3 class="card-text text-success">$${totalAllowances.toFixed(2)}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body">
                        <h6 class="card-title text-muted">Total Loans</h6>
                        <h3 class="card-text text-warning">$${totalLoans.toFixed(2)}</h3>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Insert stats before the table
    const tableCard = document.querySelector('.table-card');
    const existingStats = document.querySelector('.bank-stats');
    
    if (existingStats) {
        existingStats.remove();
    }
    
    const statsDiv = document.createElement('div');
    statsDiv.className = 'bank-stats';
    statsDiv.innerHTML = statsHtml;
    tableCard.insertBefore(statsDiv, tableCard.querySelector('h3').nextSibling);
}

async function quickProcess(studentId, type) {
    const student = bankStudents.find(s => s.id === studentId);
    if (!student) return;
    
    const amount = prompt(`Enter ${type} amount for ${student.name}:`, '100');
    if (!amount || isNaN(amount)) return;
    
    const transactionData = {
        student_id: studentId,
        transaction_type: type,
        amount: parseFloat(amount),
        description: `Quick ${type} processed by bank`
    };
    
    try {
        const result = await processTransaction(transactionData);
        showNotification(result.message, 'success');
        loadStudents(); // Refresh the list
    } catch (error) {
        if (error.blocked) {
            showWarning(error.message);
        } else {
            showNotification('Failed to process transaction: ' + (error.message || 'Unknown error'), 'error');
        }
    }
}

async function viewStudentDetails(studentId) {
    selectedStudentId = studentId;
    
    try {
        const data = await getStudentDetails(studentId);
        displayStudentDetails(data);
        
        // Hide any warning messages
        document.getElementById('warningMessage').style.display = 'none';
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('studentModal'));
        modal.show();
    } catch (error) {
        if (error.blocked) {
            showWarning(error.message);
        } else {
            console.error('Error loading student details:', error);
            showNotification('Failed to load student details.', 'error');
        }
    }
}

function displayStudentDetails(data) {
    const student = data.student;
    const transactions = data.transactions;
    
    document.getElementById('studentId').value = student.id;
    
    // Student info card
    let html = `
        <div class="card mb-3">
            <div class="card-header bg-primary text-white">
                <h5 class="mb-0"><i class="bi bi-person-badge"></i> ${student.name}</h5>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Student ID:</strong> ${student.student_id}</p>
                        <p><strong>Bank:</strong> <span class="badge bg-info">${student.bank_name}</span></p>
                        <p><strong>Email:</strong> ${student.email}</p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Monthly Allowance:</strong> 
                            <span class="text-success fw-bold">$${student.monthly_allowance.toFixed(2)}</span>
                        </p>
                        <p><strong>Total Loan:</strong> 
                            <span class="text-warning fw-bold">$${student.total_loan.toFixed(2)}</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Transaction history
    if (transactions && transactions.length > 0) {
        html += '<h5 class="mt-3"><i class="bi bi-clock-history"></i> Transaction History</h5>';
        html += '<div class="table-responsive"><table class="table table-sm table-hover">';
        html += '<thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Description</th></tr></thead><tbody>';
        
        transactions.forEach(t => {
            const typeClass = t.transaction_type === 'allowance' ? 'success' : 'warning';
            html += `
                <tr>
                    <td>${new Date(t.timestamp).toLocaleDateString()}</td>
                    <td><span class="badge bg-${typeClass}">${t.transaction_type}</span></td>
                    <td class="${t.transaction_type === 'allowance' ? 'text-success' : 'text-warning'}">
                        $${t.amount.toFixed(2)}
                    </td>
                    <td>${t.description || '-'}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table></div>';
    } else {
        html += '<p class="text-muted"><i class="bi bi-inbox"></i> No transaction history</p>';
    }
    
    document.getElementById('studentDetails').innerHTML = html;
}

async function processTransaction() {
    const transactionData = {
        student_id: selectedStudentId,
        transaction_type: document.getElementById('transactionType').value,
        amount: parseFloat(document.getElementById('amount').value),
        description: document.getElementById('description').value || 'Transaction processed by bank'
    };
    
    if (!transactionData.amount || transactionData.amount <= 0) {
        showNotification('Please enter a valid amount', 'warning');
        return;
    }
    
    try {
        const result = await processTransaction(transactionData);
        
        // Show success message
        showNotification(result.message, 'success');
        
        // Close modal and refresh data
        bootstrap.Modal.getInstance(document.getElementById('studentModal')).hide();
        loadStudents();
        
        // Clear form
        document.getElementById('transactionForm').reset();
    } catch (error) {
        if (error.blocked) {
            showWarning(error.message);
        } else {
            showNotification('Failed to process transaction: ' + (error.message || 'Unknown error'), 'error');
        }
    }
}

function showWarning(message) {
    const warningDiv = document.getElementById('warningMessage');
    warningDiv.innerHTML = `
        <div class="alert alert-warning alert-dismissible fade show" role="alert">
            <i class="bi bi-exclamation-triangle-fill"></i> 
            <strong>Chinese Wall Violation!</strong> ${message}
            <button type="button" class="btn-close" onclick="this.parentElement.style.display='none'"></button>
        </div>
    `;
    warningDiv.style.display = 'block';
    
    // Hide after 5 seconds
    setTimeout(() => {
        warningDiv.style.display = 'none';
    }, 5000);
}

// REMOVED auto-refresh code block (refreshInterval, startAutoRefresh, stopAutoRefresh, visibilitychange, beforeunload)

// Search functionality
function searchStudents() {
    const searchTerm = document.getElementById('searchStudent').value.toLowerCase();
    const filtered = bankStudents.filter(student => 
        student.name.toLowerCase().includes(searchTerm) ||
        student.student_id.toLowerCase().includes(searchTerm) ||
        student.email.toLowerCase().includes(searchTerm)
    );
    displayStudents(filtered);
}

// Add search input to the dashboard
document.addEventListener('DOMContentLoaded', () => {
    const tableCard = document.querySelector('.table-card');
    const searchDiv = document.createElement('div');
    searchDiv.className = 'mb-3';
    searchDiv.innerHTML = `
        <div class="input-group">
            <span class="input-group-text"><i class="bi bi-search"></i></span>
            <input type="text" class="form-control" id="searchStudent" 
                   placeholder="Search students by name, ID, or email..." 
                   onkeyup="searchStudents()">
            <button class="btn btn-outline-secondary" type="button" onclick="searchStudents()">
                <i class="bi bi-arrow-repeat"></i>
            </button>
        </div>
    `;
    tableCard.insertBefore(searchDiv, tableCard.querySelector('h3').nextSibling);
});