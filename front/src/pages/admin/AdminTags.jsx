import { useState, useEffect } from 'react';
import { getAllTags, createTag, deleteTag } from '../../api/pinApi';

const AdminTags = () => {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [search, setSearch] = useState('');

  const fetchTags = () => {
    getAllTags()
      .then((res) => setTags(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchTags(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createTag(newName.trim());
      setNewName('');
      fetchTags();
    } catch { /* tag creation failed — user can retry */ }
  };

  const handleDelete = (id, name) => {
    if (!window.confirm(`Delete tag "${name}"?`)) return;
    deleteTag(id).then(() => fetchTags()).catch(() => {});
  };

  if (loading) return <div className="xp-loading">Loading tags...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '6px', marginBottom: '8px', maxWidth: '28rem' }}>
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New tag name..." style={{ flex: 1 }} />
          <button type="submit" disabled={!newName.trim()} className="xp-btn">Add Tag</button>
        </form>

        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tags..." style={{ maxWidth: '28rem', marginBottom: '8px' }} />

        {(() => {
          const filtered = search ? tags.filter((t) => t.name.toLowerCase().includes(search.toLowerCase())) : tags;
          if (filtered.length === 0) {
            return (
              <div style={{ textAlign: 'center', padding: '24px 0', fontSize: '11px', color: '#444' }}>
                {search ? 'No matching tags.' : 'No tags created yet.'}
              </div>
            );
          }
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {filtered.map((tag) => (
                <div key={tag.id} className="xp-list-item flex items-center justify-between" style={{ minWidth: 0 }}>
                  <span className="font-medium truncate" style={{ fontSize: '11px' }}>{tag.name}</span>
                  <button onClick={() => handleDelete(tag.id, tag.name)} className="xp-btn-sm">Delete</button>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default AdminTags;
