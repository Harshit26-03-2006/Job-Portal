import { useState } from 'react';
import { api } from './api.js';

export default function AuthForm({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = Object.fromEntries(new FormData(e.target));
    try {
      onLogin(await api(isNew ? '/register' : '/login', { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="card card-body mx-auto" style={{ maxWidth: 420 }}>
      <h4>{isNew ? 'Create account' : 'Login'}</h4>
      {error && <div className="alert alert-danger">{error}</div>}
      {isNew && <input name="name" className="form-control mb-2" placeholder="Full name" required />}
      <input name="email" type="email" className="form-control mb-2" placeholder="Email" required />
      <input name="password" type="password" className="form-control mb-2"
        placeholder="Password" minLength={isNew ? 8 : undefined} required />
      {isNew && (
        <select name="role" className="form-select mb-2">
          <option value="seeker">I am looking for a job</option>
          <option value="recruiter">I am a recruiter</option>
        </select>
      )}
      <button className="btn btn-primary">{isNew ? 'Register' : 'Login'}</button>
      <button type="button" className="btn btn-link" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'Already registered? Login' : 'New user? Register'}
      </button>
    </form>
  );
}
