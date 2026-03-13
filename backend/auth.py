# backend/auth.py
from functools import wraps
from flask import jsonify
from flask_login import current_user

def role_required(*roles):
    """
    Decorator to restrict access to users with specific roles.
    
    Args:
        *roles: Variable number of allowed roles (e.g., 'admin', 'bank', 'student')
    
    Returns:
        Decorated function that checks authentication and role before execution.
    
    Example:
        @role_required('admin')
        def admin_only_route():
            ...
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Check if user is authenticated
            if not current_user.is_authenticated:
                return jsonify({'error': 'Authentication required'}), 401
            
            # Check if user's role is in allowed roles
            if current_user.role not in roles:
                return jsonify({'error': 'Insufficient permissions'}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def get_current_user():
    """
    Helper to get the currently authenticated user.
    
    Returns:
        User object if authenticated, else None.
    """
    return current_user if current_user.is_authenticated else None

def is_authenticated():
    """Check if a user is authenticated."""
    return current_user.is_authenticated

def has_role(role):
    """
    Check if the current user has a specific role.
    
    Args:
        role (str): Role to check (e.g., 'admin')
    
    Returns:
        bool: True if user has the role, False otherwise.
    """
    return current_user.is_authenticated and current_user.role == role