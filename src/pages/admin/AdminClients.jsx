import { useState, useEffect } from 'react';
import { getAllUsersAdmin, updateUser } from '../../api/adminApi';
import Pagination from '../../components/Pagination';

const roleColors = {
  ADMIN: 'bg-purple-500/20 text-purple-400',
  CLIENT: 'bg-blue-500/20 text-blue-400',
  GUEST: 'bg-amber-500/20 text-amber-400',
};

const LIMIT = 20;

const AdminClients = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [roleFilter, setRoleFilter] = useState('');
  const [editUser, setEditUser] = useState(null);
  const [formData, setFormData] = useState({ username: '', email: '', phone: '', secondary_phone: '', full_name: '', address: '', password: '' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = (p, role) => {
    setLoading(true);
    const params = { page: p, limit: LIMIT };
    if (role) params.role = role;
    getAllUsersAdmin(params)
      .then((res) => {
        const allUsers = res.data || [];
        setUsers(allUsers.filter((u) => u.role !== 'ADMIN'));
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(page, roleFilter); }, [page, roleFilter]);

  const openEdit = (user) => {
    setFormData({ username: user.username || '', email: user.email || '', phone: user.phone || '', secondary_phone: user.secondary_phone || '', full_name: user.full_name || '', address: user.address || '', password: '' });
    setEditUser(user);
  };

  const handleSave = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const payload = { ...formData };
      if (editUser.role === 'CLIENT') {
        delete payload.password;
        Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null; });
      } else {
        payload.role = 'CLIENT';
        if (!payload.password) delete payload.password;
        Object.keys(payload).forEach((k) => { if (payload[k] === '' && k !== 'password') payload[k] = null; });
      }
      await updateUser(editUser.id, payload);
      setEditUser(null);
      fetchUsers(page, roleFilter);
    } catch {
      // handled by interceptor
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading clients...</div>;

  return (
    <div className="text-white">
      <h1 className="text-2xl font-bold mb-4">Clients</h1>

      <div className="flex gap-2 mb-4">
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
          <option value="">All Roles</option>
          <option value="CLIENT">Client</option>
          <option value="GUEST">Guest</option>
        </select>
        <span className="text-sm text-zinc-500 self-center">{total} users</span>
      </div>

      {users.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">No users match the filter.</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-zinc-800">
            <table className="w-full text-sm">
              <thead className="bg-zinc-900 text-zinc-400 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Auth Provider</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-zinc-800/50">
                    <td className="px-4 py-3 text-zinc-500">{user.id}</td>
                    <td className="px-4 py-3 font-medium">{user.username}</td>
                    <td className="px-4 py-3 text-zinc-300">{user.email || '-'}</td>
                    <td className="px-4 py-3 text-zinc-400">{user.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${roleColors[user.role] || 'bg-zinc-700 text-zinc-300'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">{user.auth_provider}</td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">
                      {user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => openEdit(user)}
                        className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setEditUser(null)}>
          <div className="bg-zinc-900 rounded-lg border border-zinc-800 w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">
                {editUser.role === 'GUEST' ? 'Convert Guest to Client' : `Edit — ${editUser.username}`}
              </h2>
              <button onClick={() => setEditUser(null)} className="text-zinc-400 hover:text-white text-lg">&times;</button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                <input type="text" value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
              </div>
              {editUser.role === 'CLIENT' && (
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Username</label>
                  <input type="text" value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
                </div>
              )}
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Email</label>
                <input type="email" value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Phone</label>
                <input type="text" value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Secondary Phone</label>
                <input type="text" value={formData.secondary_phone}
                  onChange={(e) => setFormData({ ...formData, secondary_phone: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Address</label>
                <textarea value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600 resize-none" rows="2" />
              </div>

              {editUser.role === 'GUEST' && (
                <>
                  <hr className="border-zinc-800" />
                  <p className="text-xs text-amber-400 font-medium">Convert to Client</p>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Username</label>
                    <input type="text" value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Password</label>
                    <input type="password" value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
                  </div>
                </>
              )}
            </div>
            <div className="flex gap-2 mt-6 justify-end">
              <button onClick={() => setEditUser(null)}
                className="rounded bg-zinc-700 px-4 py-2 text-sm hover:bg-zinc-600">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminClients;
