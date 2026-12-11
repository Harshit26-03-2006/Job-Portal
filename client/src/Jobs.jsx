import { useEffect, useState } from 'react';
import { api } from './api.js';
import ApplyForm from './ApplyForm.jsx';

export default function Jobs({ user, onNeedLogin }) {
  const [jobs, setJobs] = useState(null);
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [applied, setApplied] = useState([]);
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState(null); // job being applied to

  useEffect(() => {
    let current = true; // ignore replies to older searches
    api(`/jobs?${new URLSearchParams({ search, sector })}`)
      .then((data) => current && setJobs(data))
      .catch((e) => current && setMessage(e.message));
    return () => { current = false; };
  }, [search, sector]);

  useEffect(() => {
    if (user?.role === 'seeker') {
      api('/my-applications').then((a) => setApplied(a.map((x) => x.job_id))).catch((e) => setMessage(e.message));
    }
  }, [user]);

  function apply(job) {
    if (!user) return onNeedLogin();
    setMessage('');
    setSelected(job);
    window.scrollTo(0, 0);
  }

  if (selected) {
    return (
      <ApplyForm job={selected} user={user} onCancel={() => setSelected(null)}
        onDone={() => {
          setApplied((ids) => [...ids, selected.id]);
          setMessage(`Applied to ${selected.title} at ${selected.company}`);
          setSelected(null);
        }} />
    );
  }

  return (
    <>
      <div className="row g-2 mb-3">
        <div className="col-md-8">
          <input className="form-control" placeholder="Search by title, company, city or skill"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="col-md-4">
          <select className="form-select" value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">All sectors</option>
            <option value="govt">Government</option>
            <option value="private">Private IT</option>
          </select>
        </div>
      </div>
      {message && <div className="alert alert-info">{message}</div>}
      {jobs === null && <p>Loading...</p>}
      {jobs?.length === 0 && <p>No jobs found.</p>}
      <div className="row g-3">
        {jobs?.map((job) => (
          <div className="col-md-6" key={job.id}>
            <div className="card h-100">
              <div className="card-body">
                <h5>{job.title}</h5>
                <p className="mb-1 text-muted">{job.company} · {job.location}</p>
                <p className="mb-1">{job.salary}</p>
                <p className="small">Skills: {job.skills}</p>
                {user?.role !== 'recruiter' && (
                  <button className="btn btn-primary btn-sm" disabled={applied.includes(job.id)}
                    onClick={() => apply(job)}>
                    {applied.includes(job.id) ? 'Applied' : 'Apply'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
