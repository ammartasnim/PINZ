// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My Computer.png';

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
              <button aria-label="Close" onClick={() => navigate('/')} />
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
