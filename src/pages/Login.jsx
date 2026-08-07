// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My Computer.png';

const Login = () => {
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState(searchParams.get('username') || '');
  const [password, setPassword] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);
    setSubmitting(true);

    const result = await login(identifier, password);

    setSubmitting(false);

    if (result.success) {
      navigate(result.user?.role === 'ADMIN' ? '/admin' : '/home');
    } else {
      setToast({ title: 'Error', message: result.message, variant: 'error' });
    }
  };

  return (
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <style>{`
        .login-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .login-form .field-row-stacked input {
          margin-top: 1px;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '24rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={userIcon} alt="" className="h-4 w-4" />
              Sign In
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate('/')} />
              <button aria-label="Maximize" />
              <button aria-label="Close" onClick={() => navigate('/')} />
            </div>
          </div>

          <div className="window-body">
            <form onSubmit={handleSubmit} className="login-form space-y-1">
              <div className="field-row-stacked">
                <label htmlFor="identifier">Username or Email</label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full"
                />
              </div>

              <div className="flex justify-center gap-2 pt-2">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign In'}
                </button>
              </div>
            </form>

            <p
              className="text-center mt-3"
              style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#000' }}
            >
              No account?{' '}
              <Link to="/register" className="text-blue-800 hover:underline">
                Register
              </Link>
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <XPToast
          title={toast.title}
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default Login;
