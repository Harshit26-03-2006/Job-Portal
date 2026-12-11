import { useState } from 'react';
import { api } from './api.js';

export default function SkillMatch() {
  const [text, setText] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    setError('');
    setResults(null);
    if (file.size > 2 * 1024 * 1024) return setError('File must be smaller than 2 MB');
    try {
      const res = await fetch('/api/match-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf' },
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setResults(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function check(e) {
    e.preventDefault();
    setError('');
    try {
      setResults(await api('/match', { method: 'POST', body: { text } }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h4>Skill Match</h4>
      <p>Upload your resume or paste your skills to see which jobs match them.</p>
      <label className="form-label">Resume (PDF, up to 2 MB)</label>
      <input type="file" accept="application/pdf" className="form-control mb-3" onChange={upload} />
      <p className="text-muted">Or paste text:</p>
      <form onSubmit={check}>
        <textarea className="form-control mb-2" rows="6" value={text}
          onChange={(e) => setText(e.target.value)} required />
        <button className="btn btn-primary">Find matching jobs</button>
      </form>
      {error && <div className="alert alert-danger mt-3">{error}</div>}
      {results?.length === 0 && <p className="mt-3">No matching jobs found.</p>}
      {results?.map((j) => (
        <div className="card card-body mt-3" key={j.id}>
          <h5>{j.title} at {j.company} <span className="badge bg-success">{j.score}% match</span></h5>
          <div>You have: {j.matched.join(', ')}</div>
          {j.missing.length > 0 && <div className="text-muted">Missing: {j.missing.join(', ')}</div>}
        </div>
      ))}
    </>
  );
}
