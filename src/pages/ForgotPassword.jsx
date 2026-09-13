import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { verifyResetCode } from '../api/userApi';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My Computer.png';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const { forgotPassword } = useAuth();
  const navigate = useNavigate();

  const handleSendCode = async (e) => {
    e.preventDefault();
    setToast(null);
    setSubmitting(true);

    const result = await forgotPassword(email);

    setSubmitting(false);

    if (result.success) {
      setSent(true);
    } else {
      setToast({ title: 'Error', message: result.message, variant: 'error' });
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setToast(null);
    setVerifying(true);

    try {
      await verifyResetCode(code);
      navigate('/reset-password', { state: { code } });
    } catch (error) {
      setToast({
        title: 'Error',
        message: error.response?.data?.message || 'Invalid or expired code.',
        variant: 'error'
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    setToast(null);
    setResending(true);

    const result = await forgotPassword(email);

    setResending(false);

    if (result.success) {
      setToast({ title: 'Success', message: 'A new code has been sent to your email.', variant: 'success' });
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
        .forgot-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .forgot-form .field-row-stacked input {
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
              Reset Password
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate('/login')} />
              <button aria-label="Maximize" />
              <button aria-label="Close" onClick={() => navigate('/login')} />
            </div>
          </div>

          <div className="window-body">
            {sent ? (
              <form onSubmit={handleVerifyCode} className="forgot-form space-y-1">
                <p style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#555', marginBottom: '4px' }}>
                  Check your inbox for a 6-digit code, then enter it below.
                </p>
                <div className="field-row-stacked">
                  <label htmlFor="code">6-Digit Code</label>
                  <input
                    id="code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    required
                    className="w-full"
                    placeholder="000000"
                    autoFocus
                  />
                </div>

                <div className="flex justify-center gap-2 pt-2">
                  <button type="submit" disabled={verifying || code.length !== 6}>
                    {verifying ? 'Verifying…' : 'Verify Code'}
                  </button>
                  <button type="button" onClick={handleResendCode} disabled={resending || submitting}>
                    {resending ? 'Sending…' : 'Resend Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSendCode} className="forgot-form space-y-1">
                <p style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#555', marginBottom: '0px' }}>
                  Enter your email and we'll send you a reset code.
                </p>
                <div className="field-row-stacked">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full"
                  />
                </div>

                <div className="flex justify-center gap-2 pt-2">
                  <button type="submit" disabled={submitting}>
                    {submitting ? 'Sending…' : 'Send Reset Code'}
                  </button>
                </div>
              </form>
            )}

            <p
              className="text-center mt-3"
              style={{ fontSize: '11px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", color: '#000' }}
            >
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

export default ForgotPassword;
