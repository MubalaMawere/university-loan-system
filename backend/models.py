# backend/models.py
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from flask_login import UserMixin
import bcrypt

db = SQLAlchemy()

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # 'student', 'bank', 'admin'
    bank_name = db.Column(db.String(50), nullable=True)  # Only for bank users
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=True)  # Only for student users
    
    def set_password(self, password):
        salt = bcrypt.gensalt()
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')
    
    def check_password(self, password):
        return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))

class Student(db.Model):
    __tablename__ = 'students'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    student_id = db.Column(db.String(20), unique=True, nullable=False)
    bank_name = db.Column(db.String(50), nullable=False)
    monthly_allowance = db.Column(db.Float, default=0.0)
    total_loan = db.Column(db.Float, default=0.0)
    email = db.Column(db.String(100), unique=True)
    
    # Relationships
    transactions = db.relationship('Transaction', backref='student', lazy=True)
    access_logs = db.relationship('AccessLog', backref='student', lazy=True)

class Transaction(db.Model):
    __tablename__ = 'transactions'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    bank_name = db.Column(db.String(50), nullable=False)
    transaction_type = db.Column(db.String(20), nullable=False)  # 'allowance', 'loan'
    amount = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(200))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    processed_by = db.Column(db.Integer, db.ForeignKey('users.id'))

class AccessLog(db.Model):
    __tablename__ = 'access_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    bank_name = db.Column(db.String(50), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    access_type = db.Column(db.String(50))  # 'view', 'process_allowance', 'process_loan'
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    allowed = db.Column(db.Boolean, default=True)
    reason = db.Column(db.String(200))