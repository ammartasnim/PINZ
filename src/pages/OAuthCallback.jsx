import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAudio } from '../context/AudioContext';
import API from '../api/axios';
import supabase from '../lib/supabase';
import userIcon from '../assets/My Computer.png';

const OAuthCallback = () => {
  const { refreshUser } = useAuth();
  const { play } = useAudio();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const finalize = async () => {
      try {
        // On redirect back, Supabase may pass a `code` (PKCE) or handle the
        // session itself via the URL hash (implicit). Cover both cases.
        const code = new URLSearchParams(window.location.search).get('code');

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session?.access_token) throw new Error('No Supabase session found');

        // Tell the backend to verify this Google identity, create/link the
        // local user, and set our own httpOnly cookie JWT pair.
        const res = await API.post('/users/auth/supabase/verify', {
          accessToken: session.access_token,
        });
        if (!res.data?.success) throw new Error('Backend verification failed');

        const success = await refreshUser();
        if (success) {
          play('logon');
          navigate('/home', { replace: true });
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('OAuth finalize error:', err.message);
        setError(true);
      }
    };

    finalize();
  }, [refreshUser, navigate, play]);

  if (error) {
    return (
      <div
        className="xp-scope"
        style={{
          height: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="window" style={{ width: '22rem' }}>
          <div className="title-bar">
            <div className="title-bar-text">Sign In Failed</div>
            <div className="title-bar-controls">
              <button aria-label="Close" onClick={() => navigate('/login')} />
            </div>
          </div>
          <div className="window-body" style={{ padding: '1.5rem', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontFamily: "Tahoma, 'Segoe UI', sans-serif", marginBottom: '12px' }}>
              Something went wrong during Google sign-in.
            </p>
            <button onClick={() => navigate('/login')}>Back to Sign In</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="xp-scope"
      style={{
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '18rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={userIcon} alt="" className="h-4 w-4" />
              Signing In
            </div>
          </div>
          <div className="window-body" style={{ padding: '1.5rem', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
              Completing Google sign-in...
            </p>
            <div style={{ marginTop: '12px' }}>
              <div
                style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #ccc',
                  borderTopColor: '#316ac5',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                  margin: '0 auto',
                }}
              />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OAuthCallback;