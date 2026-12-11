import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { extractText, getDocumentProxy } from 'unpdf';
import { db, initDb } from './db.js';
import { matchJobs } from './match.js';
import { sendMail } from './mail.js';

const { JWT_SECRET, PORT = 5000 } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env');

const app = express();
app.use(express.json({ limit: '100kb' }));

const fail = (res, status, error) => res.status(status).json({ error });
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Only lets logged-in users (optionally of one role) through.
const auth = (role) => (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
  } catch {
    return fail(res, 401, 'Please log in');
  }
  if (role && req.user.role !== role) return fail(res, 403, `Only a ${role} can do this`);
  next();
};

const session = (u) => {
  const user = { id: u.id, name: u.name, email: u.email, role: u.role };
  return { user, token: jwt.sign(user, JWT_SECRET, { expiresIn: '1d' }) };
};

app.post('/api/register', async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = req.body.role === 'recruiter' ? 'recruiter' : 'seeker';
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Enter a name and a valid email');
  if (password.length < 8) return fail(res, 400, 'Password must be at least 8 characters');
  try {
    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, hash, role]);
    res.status(201).json(session({ id: r.insertId, name, email, role }));
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return fail(res, 409, 'This email is already registered');
    throw e;
  }
});

app.post('/api/login', async (req, res) => {
  const [[u]] = await db.execute('SELECT * FROM users WHERE email = ?',
    [clean(req.body.email).toLowerCase()]);
  const ok = u && await bcrypt.compare(String(req.body.password ?? ''), u.password_hash);
  if (!ok) return fail(res, 401, 'Wrong email or password');
  res.json(session(u));
});

app.get('/api/jobs', async (req, res) => {
  const search = `%${clean(req.query.search)}%`;
  const sector = clean(req.query.sector);
  const [rows] = await db.execute(
    `SELECT * FROM jobs
     WHERE (title LIKE ? OR company LIKE ? OR location LIKE ? OR skills LIKE ?)
       AND (? = '' OR sector = ?)
     ORDER BY id DESC`,
    [search, search, search, search, sector, sector]);
  res.json(rows);
});

app.post('/api/jobs', auth('recruiter'), async (req, res) => {
  const [title, company, location, salary, skills] =
    ['title', 'company', 'location', 'salary', 'skills'].map((k) => clean(req.body[k]));
  const sector = req.body.sector === 'govt' ? 'govt' : 'private';
  if (!title || !company || !location || !skills) return fail(res, 400, 'Fill all required fields');
  const [r] = await db.execute(
    `INSERT INTO jobs (title, company, location, salary, sector, skills, posted_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title, company, location, salary, sector, skills, req.user.id]);
  res.status(201).json({ id: r.insertId });
});

app.delete('/api/jobs/:id', auth('recruiter'), async (req, res) => {
  const [r] = await db.execute('DELETE FROM jobs WHERE id = ? AND posted_by = ?',
    [req.params.id, req.user.id]);
  if (!r.affectedRows) return fail(res, 404, 'Job not found');
  res.status(204).end();
});

app.post('/api/jobs/:id/apply', auth('seeker'), async (req, res) => {
  const [phone, education, skills, experience, resumeLink] =
    ['phone', 'education', 'skills', 'experience', 'resumeLink'].map((k) => clean(req.body?.[k]));
  if (!/^\+?[\d\s-]{10,15}$/.test(phone)) return fail(res, 400, 'Enter a valid phone number');
  if (!education || !skills) return fail(res, 400, 'Enter your education and skills');
  if (resumeLink && !/^https?:\/\//i.test(resumeLink)) {
    return fail(res, 400, 'Resume link must start with http:// or https://');
  }
  try {
    await db.execute(
      `INSERT INTO applications (job_id, user_id, phone, education, skills, experience, resume_link)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.params.id, req.user.id, phone, education, skills, experience, resumeLink]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return fail(res, 409, 'You have already applied');
    if (e.code === 'ER_NO_REFERENCED_ROW_2') return fail(res, 404, 'Job not found');
    if (e.code === 'ER_DATA_TOO_LONG') return fail(res, 400, 'One of the fields is too long');
    throw e;
  }
  res.status(201).json({ ok: true });

  // Tell the recruiter (demo jobs have none). Sent after replying so the user never waits.
  const [[job]] = await db.execute(
    'SELECT j.title, u.email FROM jobs j JOIN users u ON u.id = j.posted_by WHERE j.id = ?',
    [req.params.id]);
  if (job) {
    sendMail(job.email, `New application for ${job.title}`,
      `${req.user.name} (${req.user.email}) applied for ${job.title}. Log in to see the details.`);
  }
});

app.patch('/api/applications/:id', auth('recruiter'), async (req, res) => {
  const status = req.body?.status;
  if (!['accepted', 'rejected'].includes(status)) return fail(res, 400, 'Invalid status');
  // A recruiter can only decide on pending applications for their own jobs.
  const [r] = await db.execute(
    `UPDATE applications a JOIN jobs j ON j.id = a.job_id
     SET a.status = ? WHERE a.id = ? AND j.posted_by = ? AND a.status = 'pending'`,
    [status, req.params.id, req.user.id]);
  if (!r.affectedRows) return fail(res, 404, 'No pending application found');

  const [[info]] = await db.execute(
    `SELECT u.name, u.email, j.title, j.company FROM applications a
     JOIN users u ON u.id = a.user_id JOIN jobs j ON j.id = a.job_id WHERE a.id = ?`,
    [req.params.id]);
  const emailed = await sendMail(info.email, `Your application was ${status}`,
    `Hi ${info.name},\n\nYour application for ${info.title} at ${info.company} was ${status}.`);
  res.json({ status, emailed });
});

app.get('/api/my-applications', auth('seeker'), async (req, res) => {
  const [rows] = await db.execute(
    `SELECT a.id, a.job_id, a.applied_at, a.status, j.title, j.company
     FROM applications a JOIN jobs j ON j.id = a.job_id
     WHERE a.user_id = ? ORDER BY a.id DESC`, [req.user.id]);
  res.json(rows);
});

app.get('/api/applicants', auth('recruiter'), async (req, res) => {
  const [rows] = await db.execute(
    `SELECT a.id, a.applied_at, a.status, a.phone, a.education, a.skills, a.experience,
            a.resume_link, j.title, u.name, u.email
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN users u ON u.id = a.user_id
     WHERE j.posted_by = ? ORDER BY a.id DESC`, [req.user.id]);
  res.json(rows);
});

app.post('/api/match', async (req, res) => {
  const [jobs] = await db.query('SELECT * FROM jobs');
  res.json(matchJobs(clean(req.body.text), jobs));
});

// Reads the text of an uploaded PDF resume and matches it. The file is not saved.
app.post('/api/match-pdf', express.raw({ type: 'application/pdf', limit: '2mb' }), async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !req.body.length) return fail(res, 400, 'Choose a PDF file');
  let text;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(req.body));
    ({ text } = await extractText(pdf, { mergePages: true }));
  } catch {
    return fail(res, 400, 'Could not read this PDF');
  }
  if (!text.trim()) return fail(res, 422, 'No text found. A scanned image PDF will not work');
  const [jobs] = await db.query('SELECT * FROM jobs');
  res.json(matchJobs(text, jobs));
});

app.post('/api/feedback', async (req, res) => {
  const email = clean(req.body.email);
  const message = clean(req.body.message);
  if (!email || !message) return fail(res, 400, 'Enter your email and message');
  await db.execute('INSERT INTO feedback (email, message) VALUES (?, ?)', [email, message]);
  res.status(201).json({ ok: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  fail(res, err.status || 500, err.status ? 'Invalid request' : 'Something went wrong');
});

await initDb();
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
