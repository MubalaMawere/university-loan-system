// frontend/js/admin-dashboard.js

const user = checkAuth();
if (user.role !== 'admin') {
    window.location.href = 'index.html';
}

document.getElementById('username').textContent = user.username;

document.addEventListener('DOMContentLoaded', loadAllData);

async function loadAllData() {
    try {
        const [students, transactions, logs] = await Promise.all([
            getAllStudents(),
            getAllTransactions(),
            getAccessLogs()
        ]);
        displayStudents(students);
        displayTransactions(transactions);
        displayLogs(logs);
        document.getElementById('totalStudents').textContent = students.length;
        document.getElementById('totalTransactions').textContent = transactions.length;
        document.getElementById('totalLogs').textContent = logs.length;
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Failed to load dashboard data', 'error');
    }
}

function displayStudents(students) {
    const tbody = document.getElementById('studentsTableBody');
    tbody.innerHTML = '';
    students.forEach(student => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${student.id}</td>
            <td>${student.name}</td>
            <td>${student.student_id}</td>
            <td><span class="badge ${student.bank_name === 'Zanaco' ? 'bank-zanaco' : 'bank-fnb'}">${student.bank_name}</span></td>
            <td>$${student.monthly_allowance.toFixed(2)}</td>
            <td>$${student.total_loan.toFixed(2)}</td>
            <td>${student.email}</td>
        `;
    });
}

function displayTransactions(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '';
    transactions.forEach(t => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(t.timestamp).toLocaleString()}</td>
            <td>${t.student_name} (${t.student_id})</td>
            <td><span class="badge ${t.bank_name === 'Zanaco' ? 'bank-zanaco' : 'bank-fnb'}">${t.bank_name}</span></td>
            <td><span class="badge bg-${t.transaction_type === 'allowance' ? 'success' : 'warning'}">${t.transaction_type}</span></td>
            <td>$${t.amount.toFixed(2)}</td>
            <td>${t.description || '-'}</td>
        `;
    });
}

function displayLogs(logs) {
    const tbody = document.getElementById('logsTableBody');
    tbody.innerHTML = '';
    logs.forEach(log => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(log.timestamp).toLocaleString()}</td>
            <td><span class="badge ${log.bank_name === 'Zanaco' ? 'bank-zanaco' : 'bank-fnb'}">${log.bank_name}</span></td>
            <td>${log.student_name} (${log.student_id})</td>
            <td>${log.access_type}</td>
            <td><span class="badge bg-${log.allowed ? 'success' : 'danger'}">${log.allowed ? 'Allowed' : 'Blocked'}</span></td>
            <td>${log.reason}</td>
        `;
    });
}