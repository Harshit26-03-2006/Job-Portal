import { useState } from 'react';
import { api } from './api.js';

export default function ApplyForm({ job, user, onDone, onCancel }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api(`/jobs/${job.id}/apply`, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      onDone();
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="card card-body mx-auto" style={{ maxWidth: 600 }}>
      <h4>Apply for {job.title}</h4>
      <p className="text-muted">{job.company} · {user.name} · {user.email}</p>
      {error && <div className="alert alert-danger">{error}</div>}
      <input name="phone" type="tel" className="form-control mb-2" placeholder="Phone number" maxLength="15" required />
      <input name="education" className="form-control mb-2" placeholder="Education (degree, college, year)" maxLength="200" required />
      <input name="skills" className="form-control mb-2" placeholder="Your skills" maxLength="300" required />
      <textarea name="experience" className="form-control mb-2" rows="4" placeholder="Experience or projects (optional)" maxLength="2000" />
      <input name="resumeLink" type="url" className="form-control mb-3" placeholder="Resume link, e.g. Google Drive (optional)" maxLength="300" />
      <button className="btn btn-primary mb-2" disabled={sending}>{sending ? 'Sending...' : 'Submit application'}</button>
      <button type="button" className="btn btn-link" onClick={onCancel}>Cancel</button>
    </form>
  );
}
