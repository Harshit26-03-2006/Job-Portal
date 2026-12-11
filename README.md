# Online Job Portal

Full-stack job portal built with React, Node.js, Express and MySQL.

## Features
- Registration and login with bcrypt-hashed passwords and JWT
- Two roles: job seeker and recruiter
- Recruiters post and delete their jobs and see applicants
- Seekers search and filter jobs, apply once per job with their details and track the status
- Recruiters accept or reject applications
- Optional email notifications through Gmail (set MAIL_USER and MAIL_PASS in server/.env)
- Skill match: compares an uploaded PDF resume or pasted text with each job's required skills (keyword matching)

## Run it
Needs Node.js 20.19 or newer and a running MySQL server.

    cd server
    npm install
    cp .env.example .env     # set your MySQL password and a JWT secret
    npm start

In a second terminal:

    cd client
    npm install
    npm run dev              # open http://localhost:5173

The database and tables are created automatically. Seeded jobs are demo data.
