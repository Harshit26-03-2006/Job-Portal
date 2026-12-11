import fs from 'node:fs';
import mysql from 'mysql2/promise';

const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME = 'job_portal' } = process.env;
const config = { host: DB_HOST, user: DB_USER, password: DB_PASSWORD };

export const db = mysql.createPool({ ...config, database: DB_NAME });

// Creates the database and tables on first run, and adds a few demo jobs.
export async function initDb() {
  const conn = await mysql.createConnection({ ...config, multipleStatements: true });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`; USE \`${DB_NAME}\`;`);
  await conn.query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const [columns] = await conn.query("SHOW COLUMNS FROM applications LIKE 'status'");
  if (columns.length === 0) {
    await conn.query(`ALTER TABLE applications
      ADD phone VARCHAR(20), ADD education VARCHAR(200), ADD skills VARCHAR(300),
      ADD experience TEXT, ADD resume_link VARCHAR(300),
      ADD status ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending'`);
  }
  const [[{ count }]] = await conn.query('SELECT COUNT(*) AS count FROM jobs');
  if (count === 0) {
    await conn.query('INSERT INTO jobs (title, company, location, salary, sector, skills) VALUES ?', [[
      ['Frontend Developer', 'Demo Tech', 'Bangalore', '6-9 LPA', 'private', 'React, JavaScript, CSS'],
      ['Full Stack Developer', 'Demo Soft', 'Remote', '8-12 LPA', 'private', 'React, Node, MySQL'],
      ['Data Analyst', 'Demo Analytics', 'Pune', '5-8 LPA', 'private', 'Python, SQL, Excel'],
      ['IT Assistant', 'Demo Govt Department', 'Delhi', '4-6 LPA', 'govt', 'HTML, SQL, Excel'],
    ]]);
  }
  await conn.end();
}
