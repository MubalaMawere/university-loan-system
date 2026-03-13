# backend/config.py
import os

# Get the absolute path to the directory containing this file
basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = 'your-secret-key-here-change-in-production'
    # Build absolute path to database file
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(basedir, 'database', 'university.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False