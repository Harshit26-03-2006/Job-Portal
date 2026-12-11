import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export default function Dashboard({ user }) {
  const recruiter = user.role === 'recruiter';
  const [rows, setRows] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await api(recruiter ? '/applicants' : '/my-applications'));
      if (recruiter) setMyJobs((await api('/jobs')).filter((j) => j.posted_by === user.id));
    } catch (e) {
      setMessage(e.message);
    }
  }, [recruiter, user.id]);

  useEffect(() => { load(); }, [load]);

  async function postJob(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/jobs', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setMessage('Job posted');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function decide(id, status) {
    if (!window.confirm(`Mark this application as ${status}? This cannot be changed.`)) return;
    setMessage('Saving...');
    try {
      const { emailed } = await api(`/applications/${id}`, { method: 'PATCH', body: { status } });
      setMessage(`Application ${status}. ${emailed ? 'Email sent.' : 'Email was not sent.'}`);
      load();
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this job and its applications?')) return;
    try {
      await api(`/jobs/${id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <>
      <h4>Welcome, {user.name}</h4>
      {message && <div className="alert alert-info">{message}</div>}
      {recruiter && (
        <>
          <form onSubmit={postJob} className="card card-body mb-4">
            <h5>Post a job</h5>
            <input name="title" className="form-control mb-2" placeholder="Job title" required />
            <input name="company" className="form-control mb-2" placeholder="Company" required />
            <input name="location" className="form-control mb-2" placeholder="Location" required />
            <input name="salary" className="form-control mb-2" placeholder="Salary (optional)" />
            <input name="skills" className="form-control mb-2" placeholder="Skills, separated by commas" required />
            <select name="sector" className="form-select mb-2">
              <option value="private">Private IT</option>
              <option value="govt">Government</option>
            </select>
            <button className="btn btn-primary">Post job</button>
          </form>
          <h5>Your jobs</h5>
          <ul className="list-group mb-4">
            {myJobs.map((j) => (
              <li key={j.id} className="list-group-item d-flex justify-content-between">
                <span>{j.title} at {j.company}</span>
                <button className="btn btn-sm btn-outline-danger" onClick={() => remove(j.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <h5>{recruiter ? 'Applicants' : 'Your applications'}</h5>
      {rows.length === 0 && <p>Nothing here yet.</p>}
      <ul className="list-group">
        {rows.map((r) => (
          <li key={r.id} className="list-group-item">
            <strong>{r.title}</strong>
            {recruiter ? ` · ${r.name} (${r.email})` : ` · ${r.company}`}
            <span className="text-muted"> · {new Date(r.applied_at).toLocaleDateString()}</span>
            <span className={`badge ms-2 bg-${{ accepted: 'success', rejected: 'danger' }[r.status] || 'secondary'}`}>
              {r.status}
            </span>
            {recruiter && (
              <div className="small mt-1">
                <div>Phone: {r.phone || '-'}</div>
                <div>Education: {r.education || '-'}</div>
                <div>Skills: {r.skills || '-'}</div>
                <div>Experience: {r.experience || '-'}</div>
                {r.resume_link && <a href={r.resume_link} target="_blank" rel="noreferrer">Open resume</a>}
                {r.status === 'pending' && (
                  <div className="mt-2">
                    <button className="btn btn-sm btn-success me-2" onClick={() => decide(r.id, 'accepted')}>Accept</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => decide(r.id, 'rejected')}>Reject</button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
