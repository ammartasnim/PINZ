import { useState, useEffect } from 'react';
import { getAllTags, createTag, deleteTag } from '../../api/pinApi';

const AdminTags = () => {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [search, setSearch] = useState('');

  const fetchTags = () => {
    setLoading(true);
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
    } catch {}
  };

  const handleDelete = (id, name) => {
    if (!window.confirm(`Delete tag "${name}"?`)) return;
    deleteTag(id).then(() => fetchTags()).catch(() => {});
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading tags...</div>;

  return (
    <div className="text-white max-w-xl">
      <h1 className="text-2xl font-bold mb-4">Tags</h1>

      <form onSubmit={handleCreate} className="flex gap-2 mb-6">
        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New tag name..."
          className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
        <button type="submit" disabled={!newName.trim()}
          className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500 disabled:opacity-50">
          Add Tag
        </button>
      </form>

      <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tags..."
        className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 mb-4" />

      {(() => {
        const filtered = search ? tags.filter((t) => t.name.toLowerCase().includes(search.toLowerCase())) : tags;
        if (filtered.length === 0) return <div className="text-center py-16 text-zinc-500">{search ? 'No matching tags.' : 'No tags created yet.'}</div>;
        return (
          <div className="space-y-2">
            {filtered.map((tag) => (
            <div key={tag.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
              <span className="font-medium">{tag.name}</span>
              <button onClick={() => handleDelete(tag.id, tag.name)} className="rounded bg-red-700 px-3 py-1 text-xs hover:bg-red-600">
                Delete
              </button>
            </div>
          ))}
        </div>
      );
      })()}
    </div>
  );
};

export default AdminTags;
