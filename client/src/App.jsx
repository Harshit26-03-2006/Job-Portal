import { useState } from 'react';
import Jobs from './Jobs.jsx';
import AuthForm from './AuthForm.jsx';
import Dashboard from './Dashboard.jsx';
import SkillMatch from './SkillMatch.jsx';
import Feedback from './Feedback.jsx';

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('session') || 'null'));
  const [page, setPage] = useState('Jobs');
  const user = session?.user;

  function login(data) {
    localStorage.setItem('session', JSON.stringify(data));
    setSession(data);
    setPage('Jobs');
  }
  function logout() {
    localStorage.removeItem('session');
    setSession(null);
    setPage('Jobs');
  }

  const pages = ['Jobs', 'Skill Match', 'Feedback', user ? 'Dashboard' : 'Login'];

  return (
    <>
      <nav className="navbar navbar-dark bg-primary">
        <div className="container">
          <span className="navbar-brand">Online Job Portal</span>
          <div className="d-flex flex-wrap gap-2">
            {pages.map((p) => (
              <button key={p} onClick={() => setPage(p)}
                className={`btn btn-sm ${page === p ? 'btn-light' : 'btn-outline-light'}`}>{p}</button>
            ))}
            {user && <button className="btn btn-sm btn-warning" onClick={logout}>Logout</button>}
          </div>
        </div>
      </nav>
      <main className="container py-4">
        {page === 'Jobs' && <Jobs user={user} onNeedLogin={() => setPage('Login')} />}
        {page === 'Skill Match' && <SkillMatch />}
        {page === 'Feedback' && <Feedback />}
        {page === 'Login' && <AuthForm onLogin={login} />}
        {page === 'Dashboard' && user && <Dashboard user={user} />}
      </main>
    </>
  );
}
