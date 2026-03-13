# backend/app.py
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from models import db, User, Student, Transaction, AccessLog
from chinese_wall import ChineseWallEnforcer
from config import Config
from datetime import datetime
import functools
from auth import role_required
import os  # <-- ADDED for directory creation

app = Flask(__name__)
app.config.from_object(Config)

# Ensure the database directory exists
database_dir = os.path.join(os.path.dirname(__file__), 'database')
os.makedirs(database_dir, exist_ok=True)

# Initialize extensions
CORS(app, supports_credentials=True)
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Store active enforcers per bank session
active_enforcers = {}

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create database tables and sample data
@app.before_request  # type: ignore
def create_tables():
    db.create_all()
    
    # Check if data already exists
    if User.query.count() == 0:
        # Create sample data
        create_sample_data()

def create_sample_data():
    # Create students
    students = [
        Student(name='Alice Johnson', student_id='S001', bank_name='Zanaco', 
                monthly_allowance=500.0, total_loan=2000.0, email='alice@university.edu'),
        Student(name='Bob Smith', student_id='S002', bank_name='FNB', 
                monthly_allowance=450.0, total_loan=1500.0, email='bob@university.edu'),
        Student(name='Charlie Brown', student_id='S003', bank_name='Zanaco', 
                monthly_allowance=600.0, total_loan=3000.0, email='charlie@university.edu'),
        Student(name='Diana Prince', student_id='S004', bank_name='FNB', 
                monthly_allowance=550.0, total_loan=2500.0, email='diana@university.edu')
    ]
    
    for student in students:
        db.session.add(student)
    
    db.session.commit()
    
    # Create users
    users = [
        # Admin user
        User(username='admin', role='admin'),
        # Bank users
        User(username='zanaco_bank', role='bank', bank_name='Zanaco'),
        User(username='fnb_bank', role='bank', bank_name='FNB'),
        # Student users
        User(username='alice', role='student', student_id=1),
        User(username='bob', role='student', student_id=2)
    ]
    
    # Set passwords
    users[0].set_password('admin123')
    users[1].set_password('zanaco123')
    users[2].set_password('fnb123')
    users[3].set_password('alice123')
    users[4].set_password('bob123')
    
    for user in users:
        db.session.add(user)
    
    db.session.commit()
    
    # Create sample transactions
    transactions = [
        Transaction(student_id=1, bank_name='Zanaco', transaction_type='allowance', 
                   amount=500.0, description='Monthly allowance - January'),
        Transaction(student_id=1, bank_name='Zanaco', transaction_type='loan', 
                   amount=1000.0, description='Tuition loan'),
        Transaction(student_id=2, bank_name='FNB', transaction_type='allowance', 
                   amount=450.0, description='Monthly allowance - January'),
        Transaction(student_id=2, bank_name='FNB', transaction_type='loan', 
                   amount=1500.0, description='Book loan')
    ]
    
    for transaction in transactions:
        db.session.add(transaction)
    
    db.session.commit()

# Authentication Routes
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    user = User.query.filter_by(username=username).first()
    
    if user and user.check_password(password):
        login_user(user)
        
        # Initialize Chinese Wall enforcer for bank users
        if user.role == 'bank':
            active_enforcers[user.id] = ChineseWallEnforcer(user.bank_name)
        
        return jsonify({
            'success': True,
            'role': user.role,
            'username': user.username,
            'bank_name': user.bank_name if user.role == 'bank' else None,
            'student_id': user.student_id if user.role == 'student' else None
        })
    
    return jsonify({'success': False, 'error': 'Invalid credentials'}), 401

@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    if current_user.role == 'bank' and current_user.id in active_enforcers:
        del active_enforcers[current_user.id]
    logout_user()
    return jsonify({'success': True})

# Student Routes
@app.route('/api/student/profile', methods=['GET'])
@login_required
@role_required('student')
def get_student_profile():
    student = Student.query.get(current_user.student_id)
    if not student:
        return jsonify({'error': 'Student not found'}), 404
    
    return jsonify({
        'id': student.id,
        'name': student.name,
        'student_id': student.student_id,
        'bank_name': student.bank_name,
        'monthly_allowance': student.monthly_allowance,
        'total_loan': student.total_loan,
        'email': student.email
    })

@app.route('/api/student/transactions', methods=['GET'])
@login_required
@role_required('student')
def get_student_transactions():
    transactions = Transaction.query.filter_by(student_id=current_user.student_id)\
                                   .order_by(Transaction.timestamp.desc()).all()
    
    return jsonify([{
        'id': t.id,
        'bank_name': t.bank_name,
        'transaction_type': t.transaction_type,
        'amount': t.amount,
        'description': t.description,
        'timestamp': t.timestamp.isoformat()
    } for t in transactions])

# Bank Routes
@app.route('/api/bank/students', methods=['GET'])
@login_required
@role_required('bank')
def get_bank_students():
    # Bank can only see students from their bank (Chinese Wall enforced)
    students = Student.query.filter_by(bank_name=current_user.bank_name).all()
    
    # Log this access
    enforcer = active_enforcers.get(current_user.id)
    if enforcer:
        for student in students:
            enforcer.log_access_attempt(
                student.id, 
                'view_students', 
                True, 
                f"Viewing all {current_user.bank_name} students"
            )
    
    return jsonify([{
        'id': s.id,
        'name': s.name,
        'student_id': s.student_id,
        'monthly_allowance': s.monthly_allowance,
        'total_loan': s.total_loan,
        'email': s.email
    } for s in students])

@app.route('/api/bank/student/<int:student_id>', methods=['GET'])
@login_required
@role_required('bank')
def get_student_details(student_id):
    # Check Chinese Wall access
    enforcer = active_enforcers.get(current_user.id)
    if not enforcer:
        enforcer = ChineseWallEnforcer(current_user.bank_name)
        active_enforcers[current_user.id] = enforcer
    
    can_access, reason = enforcer.can_access_student(student_id)
    
    # Log the access attempt
    enforcer.log_access_attempt(student_id, 'view_details', can_access, reason)
    
    if not can_access:
        return jsonify({
            'error': 'Chinese Wall violation',
            'message': reason,
            'blocked': True
        }), 403
    
    student = Student.query.get(student_id)
    if not student:
        return jsonify({'error': 'Student not found'}), 404
    
    # Get student transactions
    transactions = Transaction.query.filter_by(student_id=student_id).all()
    
    return jsonify({
        'student': {
            'id': student.id,
            'name': student.name,
            'student_id': student.student_id,
            'bank_name': student.bank_name,
            'monthly_allowance': student.monthly_allowance,
            'total_loan': student.total_loan,
            'email': student.email
        },
        'transactions': [{
            'id': t.id,
            'bank_name': t.bank_name,
            'transaction_type': t.transaction_type,
            'amount': t.amount,
            'description': t.description,
            'timestamp': t.timestamp.isoformat()
        } for t in transactions]
    })

@app.route('/api/bank/process-transaction', methods=['POST'])
@login_required
@role_required('bank')
def process_transaction():
    data = request.json
    student_id = data.get('student_id')
    transaction_type = data.get('transaction_type')
    amount = float(data.get('amount', 0))
    description = data.get('description', '')
    
    # Check Chinese Wall access
    enforcer = active_enforcers.get(current_user.id)
    if not enforcer:
        enforcer = ChineseWallEnforcer(current_user.bank_name)
        active_enforcers[current_user.id] = enforcer
    
    can_access, reason = enforcer.can_access_student(student_id)
    enforcer.log_access_attempt(student_id, f'process_{transaction_type}', can_access, reason)
    
    if not can_access:
        return jsonify({
            'error': 'Chinese Wall violation',
            'message': reason,
            'blocked': True
        }), 403
    
    student = Student.query.get(student_id)
    if not student:
        return jsonify({'error': 'Student not found'}), 404
    
    # Process transaction
    if transaction_type == 'allowance':
        student.monthly_allowance += amount
    elif transaction_type == 'loan':
        student.total_loan += amount
    else:
        return jsonify({'error': 'Invalid transaction type'}), 400
    
    # Create transaction record
    transaction = Transaction(
        student_id=student_id,
        bank_name=current_user.bank_name,
        transaction_type=transaction_type,
        amount=amount,
        description=description,
        processed_by=current_user.id
    )
    
    db.session.add(transaction)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': f'{transaction_type.capitalize()} processed successfully',
        'new_balance': student.monthly_allowance if transaction_type == 'allowance' else student.total_loan
    })

# Admin Routes
@app.route('/api/admin/all-students', methods=['GET'])
@login_required
@role_required('admin')
def get_all_students():
    students = Student.query.all()
    return jsonify([{
        'id': s.id,
        'name': s.name,
        'student_id': s.student_id,
        'bank_name': s.bank_name,
        'monthly_allowance': s.monthly_allowance,
        'total_loan': s.total_loan,
        'email': s.email
    } for s in students])

@app.route('/api/admin/all-transactions', methods=['GET'])
@login_required
@role_required('admin')
def get_all_transactions():
    transactions = Transaction.query.order_by(Transaction.timestamp.desc()).all()
    return jsonify([{
        'id': t.id,
        'student_name': t.student.name,
        'student_id': t.student.student_id,
        'bank_name': t.bank_name,
        'transaction_type': t.transaction_type,
        'amount': t.amount,
        'description': t.description,
        'timestamp': t.timestamp.isoformat()
    } for t in transactions])

@app.route('/api/admin/access-logs', methods=['GET'])
@login_required
@role_required('admin')
def get_access_logs():
    logs = AccessLog.query.order_by(AccessLog.timestamp.desc()).limit(100).all()
    return jsonify([{
        'id': l.id,
        'bank_name': l.bank_name,
        'student_name': l.student.name if l.student else 'Unknown',
        'student_id': l.student.student_id if l.student else 'Unknown',
        'access_type': l.access_type,
        'timestamp': l.timestamp.isoformat(),
        'allowed': l.allowed,
        'reason': l.reason
    } for l in logs])

if __name__ == '__main__':
    app.run(debug=True, port=5000)