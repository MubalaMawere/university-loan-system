// frontend/js/student-dashboard.js

const user = checkAuth();
if (user.role !== 'student') {
    window.location.href = 'index.html';
}

document.getElementById('studentName').textContent = user.username;

document.addEventListener('DOMContentLoaded', () => {
    loadStudentProfile();
    loadStudentTransactions();
});

async function loadStudentProfile() {
    try {
        const profile = await getStudentProfile();
        displayStudentProfile(profile);
    } catch (error) {
        console.error('Error loading profile:', error);
        showNotification('Failed to load profile', 'error');
    }
}

async function loadStudentTransactions() {
    try {
        const transactions = await getStudentTransactions();
        displayStudentTransactions(transactions);
    } catch (error) {
        console.error('Error loading transactions:', error);
        showNotification('Failed to load transactions', 'error');
    }
}

function displayStudentProfile(profile) {
    document.getElementById('studentName').textContent = profile.name;
    document.getElementById('bankName').textContent = profile.bank_name;
    document.getElementById('monthlyAllowance').textContent = `$${profile.monthly_allowance.toFixed(2)}`;
    document.getElementById('totalLoan').textContent = `$${profile.total_loan.toFixed(2)}`;
    document.getElementById('assignedBank').textContent = profile.bank_name;
    
    document.getElementById('profileName').textContent = profile.name;
    document.getElementById('profileStudentId').textContent = profile.student_id;
    document.getElementById('profileEmail').textContent = profile.email;
    document.getElementById('profileBank').textContent = profile.bank_name;
    document.getElementById('profileAllowance').textContent = `$${profile.monthly_allowance.toFixed(2)}`;
    document.getElementById('profileLoan').textContent = `$${profile.total_loan.toFixed(2)}`;
}

function displayStudentTransactions(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    if (!transactions || transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No transactions found</td></tr>`;
        return;
    }
    const allowanceCount = transactions.filter(t => t.transaction_type === 'allowance').length;
    const loanCount = transactions.filter(t => t.transaction_type === 'loan').length;
    document.getElementById('allowanceCount').textContent = `Allowances: ${allowanceCount}`;
    document.getElementById('loanCount').textContent = `Loans: ${loanCount}`;
    document.getElementById('totalTransactionsCount').textContent = `Total Transactions: ${transactions.length}`;
    
    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td>${new Date(t.timestamp).toLocaleString()}</td>
            <td><span class="badge bg-${t.transaction_type === 'allowance' ? 'success' : 'warning'}">${t.transaction_type.toUpperCase()}</span></td>
            <td>${t.bank_name}</td>
            <td class="${t.transaction_type === 'allowance' ? 'text-success' : 'text-warning'}">$${t.amount.toFixed(2)}</td>
            <td>${t.description || '-'}</td>
            <td><span class="badge bg-success">Completed</span></td>
        </tr>
    `).join('');
    
    document.getElementById('lastUpdated').textContent = new Date().toLocaleString();
}