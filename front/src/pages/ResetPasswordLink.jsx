import { useState } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My_Computer.png';

const ResetPassword = () => {
  const { token } = useParams();
  const location = useLocation();
  const code = location.state?.code || null;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);

    if (newPassword !== confirmPassword) {
      setToast({ title: 'Error', message: 'Passwords do not match.', variant: 'error' });
      return;
    }

    setSubmitting(true);

    const payload = { new_password: newPassword };
    if (code) {
      payload.code = code;
    } else if (token) {
      payload.token = token;
    }

    const result = await resetPassword(payload);

    setSubmitting(false);

    if (result.success) {
      navigate('/login', { state: { passwordReset: true } });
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
        .reset-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .reset-form .field-row-stacked input {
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
              Set New Password
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate('/login')} />
              <button aria-label="Maximize" />
              <button aria-label="Close" onClick={() => navigate('/login')} />
            </div>
          </div>

          <div className="window-body">
            <form onSubmit={handleSubmit} className="reset-form space-y-1">
              <p style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#555', marginBottom: '8px' }}>
                Choose a new password for your account.
              </p>
              <div className="field-row-stacked">
                <label htmlFor="newPassword">New Password</label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full"
                />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full"
                />
              </div>

              <div className="flex justify-center gap-2 pt-2">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Resetting…' : 'Reset Password'}
                </button>
              </div>
            </form>

            <p
              className="text-center mt-3"
              style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#000' }}
            >
              <Link to="/forgot-password" className="text-blue-800 hover:underline">
                Use a code instead
              </Link>
              {' · '}
              <Link to="/login" className="text-blue-800 hover:underline">
                Back to Sign In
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

export default ResetPassword;
