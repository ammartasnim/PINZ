import { useState, useEffect } from 'react';
import { getAllUsersAdmin, updateUser } from '../../api/adminApi';
import Pagination from '../../components/Pagination';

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

  const roleClass = (r) => {
    switch (r) {
      case 'ADMIN': return 'st-confirmed';
      case 'CLIENT': return 'st-paid';
      case 'GUEST': return 'st-pending';
      default: return '';
    }
  };

  if (loading) return <div className="xp-loading">Loading clients...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Filter toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={roleFilter} onChange={(e) => { setLoading(true); setRoleFilter(e.target.value); setPage(1); }} className="xp-select">
          <option value="">All Roles</option>
          <option value="CLIENT">Client</option>
          <option value="GUEST">Guest</option>
        </select>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} users</span>
      </div>

      {/* Table viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            No users match the filter.
          </div>
        ) : (
          <table className="xp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Auth Provider</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td style={{ color: '#555' }}>{user.id}</td>
                  <td className="font-medium">{user.username}</td>
                  <td>{user.email || '-'}</td>
                  <td style={{ color: '#444' }}>{user.phone || '-'}</td>
                  <td>
                    <span className={`font-medium ${roleClass(user.role)}`}>{user.role}</span>
                  </td>
                  <td style={{ fontSize: '10px', color: '#555' }}>{user.auth_provider}</td>
                  <td style={{ fontSize: '10px', color: '#555' }}>
                    {user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                  </td>
                  <td>
                    <button onClick={() => openEdit(user)} className="xp-btn-sm">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => { setLoading(true); setPage(p); }} />

      {/* Edit / Convert dialog */}
      {editUser && (
        <div className="xp-dialog-overlay" onClick={() => setEditUser(null)}>
          <div className="window xp-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="title-bar">
              <div className="title-bar-text">
                {editUser.role === 'GUEST' ? 'Convert Guest to Client' : `Edit — ${editUser.username}`}
              </div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => setEditUser(null)} />
                <button aria-label="Maximize" />
                <button aria-label="Close" onClick={() => setEditUser(null)} />
              </div>
            </div>
            <div className="window-body">
              <div className="space-y-2">
                <div className="field-row-stacked">
                  <label>Full Name</label>
                  <input type="text" value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
                </div>
                {editUser.role === 'CLIENT' && (
                  <div className="field-row-stacked">
                    <label>Username</label>
                    <input type="text" value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
                  </div>
                )}
                <div className="field-row-stacked">
                  <label>Email</label>
                  <input type="email" value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="field-row-stacked">
                  <label>Phone</label>
                  <input type="text" value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div className="field-row-stacked">
                  <label>Secondary Phone</label>
                  <input type="text" value={formData.secondary_phone}
                    onChange={(e) => setFormData({ ...formData, secondary_phone: e.target.value })} />
                </div>
                <div className="field-row-stacked">
                  <label>Address</label>
                  <textarea value={formData.address} rows={2}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                </div>

                {editUser.role === 'GUEST' && (
                  <>
                    <div style={{ borderTop: '1px solid #aca899', margin: '6px 0' }} />
                    <p style={{ fontSize: '11px', color: '#b45309', fontWeight: 'bold' }}>Convert to Client</p>
                    <div className="field-row-stacked">
                      <label>Username</label>
                      <input type="text" value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
                    </div>
                    <div className="field-row-stacked">
                      <label>Password</label>
                      <input type="password" value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '10px', justifyContent: 'flex-end' }}>
                <button onClick={() => setEditUser(null)} className="xp-btn">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="xp-btn">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminClients;
