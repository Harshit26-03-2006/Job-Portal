import { useState } from 'react';
import { api } from './api.js';

export default function Feedback() {
  const [status, setStatus] = useState('');

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/feedback', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setStatus('Thank you for your feedback!');
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="card card-body">
      <h4>Feedback</h4>
      {status && <div className="alert alert-info">{status}</div>}
      <input name="email" type="email" className="form-control mb-2" placeholder="Your email" required />
      <textarea name="message" rows="4" className="form-control mb-2" placeholder="Your feedback" required />
      <button className="btn btn-primary">Submit</button>
    </form>
  );
}
