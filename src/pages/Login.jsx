// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';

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
    <div className="flex min-h-[80vh] items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg border border-zinc-800 bg-zinc-900 p-6"
      >
        <h1 className="mb-6 text-xl font-bold text-white">Sign in</h1>

        <label className="mb-1 block text-sm text-zinc-400">Username or Email</label>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
          className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <label className="mb-1 block text-sm text-zinc-400">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mb-6 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-pink-600 py-2 font-medium text-white hover:bg-pink-500 disabled:opacity-50"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="mt-4 text-center text-sm text-zinc-500">
          No account?{' '}
          <Link to="/register" className="text-pink-500 hover:underline">
            Register
          </Link>
        </p>
      </form>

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