// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My_Computer.png';
import supabase from '../lib/supabase';

const GoogleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" style={{ verticalAlign: 'middle' }}>
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    phone: '',
    full_name: '',
  });
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);
    setSubmitting(true);

    const result = await register(formData);

    setSubmitting(false);

    if (result.success) {
      // Registration doesn't auto-login (no token returned), send them to log in
      navigate('/login');
    } else {
      setToast({ title: 'Error', message: result.message, variant: 'error' });
    }
  };

  const handleGoogleSignIn = async () => {
    setToast(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/oauth/callback` },
    });
    if (error) {
      setToast({ title: 'Error', message: error.message, variant: 'error' });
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
        .register-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .register-form .field-row-stacked input {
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
              Create Account
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate('/')} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => navigate('/')} />
            </div>
          </div>

          <div className="window-body">
            <form onSubmit={handleSubmit} className="register-form space-y-1">
              <div className="field-row-stacked">
                <label htmlFor="full_name">Full Name (optional)</label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="phone">Phone (optional)</label>
                <input
                  id="phone"
                  name="phone"
                  type="text"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  className="w-full"
                />
              </div>

              <div className="flex justify-center gap-2 pt-2">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Creating account…' : 'Create Account'}
                </button>
              </div>
            </form>

            <div className="flex items-center gap-2 my-3" style={{ fontSize: '11px', color: '#666' }}>
              <div style={{ flex: 1, height: '1px', background: '#999' }} />
              <span>or</span>
              <div style={{ flex: 1, height: '1px', background: '#999' }} />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <GoogleIcon /> Continue with Google
            </button>

            <p
              className="text-center mt-3"
              style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#000' }}
            >
              Already have an account?{' '}
              <Link to="/login" className="text-blue-800 hover:underline">
                Sign in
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

export default Register;
