import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthPage } from './AuthPage';
import { api, ApiError, sessionExpired } from './api';
import type { Data, User } from './api';
import { Workspace } from './Workspace';
import './styles.css';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    function expire() {
      setUser(null);
      setError('Your session ended. Sign in again to continue.');
    }
    window.addEventListener(sessionExpired, expire);
    return () => window.removeEventListener(sessionExpired, expire);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api<Data<User>>('/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data))
      .catch((failure) => {
        if (!controller.signal.aborted && !(failure instanceof ApiError && failure.status === 401)) {
          setError('Could not verify your session. Reload to retry.');
        }
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function logout() {
    setError('');
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) setUser(null);
      else setError('Could not sign out. Please retry.');
    }
  }

  if (loading) return <main className="auth-page" role="status">Checking your session…</main>;
  if (user) return <Workspace user={user} onLogout={logout} error={error} />;
  return <Routes>
      <Route path="/login" element={<AuthPage key="login" register={false} onAuth={completeAuth} sessionError={error} />} />
      <Route path="/register" element={<AuthPage key="register" register onAuth={completeAuth} sessionError={error} />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>;

  function completeAuth(account: User) {
    setError('');
    setUser(account);
  }
}

const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing.');
createRoot(root).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>);
