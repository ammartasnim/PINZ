// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';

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
    <div className="flex min-h-[80vh] items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg border border-zinc-800 bg-zinc-900 p-6"
      >
        <h1 className="mb-6 text-xl font-bold text-white">Create account</h1>

        <label className="mb-1 block text-sm text-zinc-400">Full Name (optional)</label>
        <input
          type="text"
          name="full_name"
          value={formData.full_name}
          onChange={handleChange}
          className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <label className="mb-1 block text-sm text-zinc-400">Username</label>
        <input
          type="text"
          name="username"
          value={formData.username}
          onChange={handleChange}
          required
          className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <label className="mb-1 block text-sm text-zinc-400">Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
          className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <label className="mb-1 block text-sm text-zinc-400">Phone (optional)</label>
        <input
          type="text"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <label className="mb-1 block text-sm text-zinc-400">Password</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          required
          minLength={8}
          className="mb-6 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-pink-600 py-2 font-medium text-white hover:bg-pink-500 disabled:opacity-50"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="mt-4 text-center text-sm text-zinc-500">
          Already have an account?{' '}
          <Link to="/login" className="text-pink-500 hover:underline">
            Sign in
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

export default Register;