# backend/chinese_wall.py
from models import Student, AccessLog, db
from datetime import datetime

class ChineseWallEnforcer:
    """
    Implements Chinese Wall security model:
    - Banks can only access students from their own bank
    - Once a bank accesses a student from a bank, they cannot access students from other banks
    - All access attempts are logged
    """
    
    def __init__(self, bank_name):
        self.bank_name = bank_name
        self.accessed_banks = set()
    
    def can_access_student(self, student_id):
        """
        Check if bank can access a specific student based on Chinese Wall rules
        """
        student = Student.query.get(student_id)
        
        if not student:
            return False, "Student not found"
        
        # If bank hasn't accessed any students yet, they can access their own students
        if not self.accessed_banks:
            if student.bank_name == self.bank_name:
                self.accessed_banks.add(student.bank_name)
                return True, "Access granted"
            else:
                return False, "Cannot access students from other banks initially"
        
        # If bank has accessed students, they can only access students from the same bank
        if student.bank_name in self.accessed_banks:
            return True, "Access granted"
        else:
            return False, "Chinese Wall violation: Cannot access students from multiple banks"
    
    def log_access_attempt(self, student_id, access_type, allowed, reason):
        """
        Log all access attempts for auditing
        """
        log = AccessLog(
            bank_name=self.bank_name,
            student_id=student_id,
            access_type=access_type,
            allowed=allowed,
            reason=reason,
            timestamp=datetime.utcnow()
        )
        db.session.add(log)
        db.session.commit()