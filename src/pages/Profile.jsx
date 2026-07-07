import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateMyInfo, changeMyPassword } from '../api/userApi';
import LocationSelector from '../components/LocationSelector';

const Profile = () => {
  const { user, refreshUser } = useAuth();

  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    phone: user?.phone || '',
    secondary_phone: user?.secondary_phone || '',
    address: user?.address || '',
    gouvernorat: user?.gouvernorat || '',
    delegation: user?.delegation || '',
  });

  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleLocationChange = (field, value) => setForm({ ...form, [field]: value });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null; });
      await updateMyInfo(payload);
      await refreshUser();
      setMsg({ type: 'success', text: 'Profile updated.' });
    } catch (err) {
      const text = err.response?.data?.message || 'Failed to update profile.';
      setMsg({ type: 'error', text });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    setPwMsg(null);
    try {
      await changeMyPassword(passwordForm.old_password, passwordForm.new_password);
      setPasswordForm({ old_password: '', new_password: '' });
      setPwMsg({ type: 'success', text: 'Password changed.' });
    } catch (err) {
      const text = err.response?.data?.message || 'Failed to change password.';
      setPwMsg({ type: 'error', text });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="text-white max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">My Profile</h1>

      <form onSubmit={handleSave} className="rounded-lg border border-zinc-800 bg-zinc-900 p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Personal Information</h2>

        {msg && (
          <div className={`mb-4 rounded border px-3 py-2 text-sm ${msg.type === 'success' ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`}>
            {msg.text}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Username</label>
            <input type="text" name="username" value={form.username} onChange={handleChange}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Email</label>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Phone</label>
            <input type="text" name="phone" value={form.phone} onChange={handleChange}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Secondary Phone</label>
            <input type="text" name="secondary_phone" value={form.secondary_phone} onChange={handleChange}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">Address</label>
            <textarea name="address" value={form.address} onChange={handleChange} rows="2"
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-none" />
          </div>
          <LocationSelector gouvernorat={form.gouvernorat} delegation={form.delegation} onChange={handleLocationChange} />
        </div>

        <button type="submit" disabled={saving}
          className="mt-6 rounded bg-pink-600 px-6 py-2 text-sm font-medium hover:bg-pink-500 disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {user.auth_provider === 'LOCAL' && (
        <form onSubmit={handlePasswordChange} className="rounded-lg border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-lg font-semibold mb-4">Change Password</h2>

          {pwMsg && (
            <div className={`mb-4 rounded border px-3 py-2 text-sm ${pwMsg.type === 'success' ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`}>
              {pwMsg.text}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-zinc-400">Current Password</label>
              <input type="password" name="old_password" value={passwordForm.old_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-zinc-400">New Password</label>
              <input type="password" name="new_password" value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
          </div>

          <button type="submit" disabled={saving || !passwordForm.old_password || !passwordForm.new_password}
            className="mt-6 rounded bg-zinc-700 px-6 py-2 text-sm font-medium hover:bg-zinc-600 disabled:opacity-50">
            Change Password
          </button>
        </form>
      )}
    </div>
  );
};

export default Profile;
