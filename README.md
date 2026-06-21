Automatic Question Paper Generator 📝

An AI-based system that automatically generates question papers from uploaded study materials. Upload your subject content, and the system extracts text, organizes it by module, and generates exam-ready questions with configurable marks and difficulty levels.

✨ Features
Upload and manage study materials per subject and module
Automatic text extraction from uploaded content
AI-generated questions with assigned marks (5-mark / 10-mark) and difficulty level
Question generation logs to track what was generated and when
Organized subject → module → content → question hierarchy


🛠️ Tech Stack
Frontend: JavaScript, HTML, CSS, React/vanilla
Backend: Python, Flask/FastAPI
Database: Supabase (PostgreSQL)


📁 Project Structure
Automatic-Question-Paper-Generator/
├── backend/             # Server-side logic & question generation
├── frontend/            # User interface
├── database_schema.sql  # Supabase/PostgreSQL schema
└── .gitignore

🗄️ Database Schema
The system uses the following core tables:
subjects — list of subjects (e.g. Java Programming, Database Management)
modules — modules under each subject
study_materials — uploaded files per subject
extracted_content — text extracted from study materials
generated_questions — AI-generated questions with marks and difficulty
generation_logs — history of question paper generation runs


🚀 Getting Started
Prerequisites
Python 3.x
Node.js (if frontend uses npm packages)
A Supabase project (for the database)


Setup
Clone the repository
bash:
   git clone https://github.com/ibrahimx-dev/Automatic-Question-Paper-Generator.git
   cd Automatic-Question-Paper-Generator


Set up the database

Create a Supabase project
Run database_schema.sql in the Supabase SQL editor

Backend setup
   bash   cd backend
   pip install -r requirements.txt
   # add your Supabase URL and API key as environment variables
   python app.py


Frontend setup
bash  
  cd frontend
   # open index.html in a browser, or run your dev server here

(Edit the exact run commands above to match your actual backend entry file and frontend setup.)

🔮 Future Improvements
Export generated question papers as PDF/Word
Support for multiple question types (MCQ, short answer, long answer)
User authentication for teachers/admins

📄 License
This project is open source. Feel free to use and modify it.
