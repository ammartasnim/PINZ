import { useState, useEffect } from 'react';
import { getAllPacks, createPack, updatePack, deletePack, getPinsByPack, assignPinsToPack, updatePin } from '../../api/pinApi';
import { getAllPinsAdmin } from '../../api/adminApi';

const AdminPacks = () => {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', cover_img: '' });
  const [viewPack, setViewPack] = useState(null);
  const [packPins, setPackPins] = useState([]);
  const [pinsLoading, setPinsLoading] = useState(false);
  const [showAddPins, setShowAddPins] = useState(false);
  const [allPins, setAllPins] = useState([]);
  const [pinSearch, setPinSearch] = useState('');
  const [selectedPinIds, setSelectedPinIds] = useState([]);
  const [addingPins, setAddingPins] = useState(false);

  const fetchPacks = () => {
    setLoading(true);
    getAllPacks()
      .then((res) => setPacks(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPacks(); }, []);

  const resetForm = () => {
    setForm({ name: '', description: '', cover_img: '' });
    setEditing(null);
    setShowForm(false);
  };

  const handleEdit = (pack) => {
    setForm({ name: pack.name, description: pack.description || '', cover_img: pack.cover_img || '' });
    setEditing(pack.id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return;
    try {
      if (editing) {
        await updatePack(editing, form);
      } else {
        await createPack(form);
      }
      resetForm();
      fetchPacks();
    } catch {}
  };

  const handleDelete = (id, name) => {
    if (!window.confirm(`Delete pack "${name}"?`)) return;
    deletePack(id).then(() => fetchPacks()).catch(() => {});
  };

  const handleViewPack = (pack) => {
    setViewPack(pack);
    setShowAddPins(false);
    setPinSearch('');
    setSelectedPinIds([]);
    setPinsLoading(true);
    getPinsByPack(pack.id)
      .then((res) => setPackPins(res.data || []))
      .catch(() => setPackPins([]))
      .finally(() => setPinsLoading(false));
  };

  const handleOpenAddPins = async () => {
    setShowAddPins(true);
    setPinSearch('');
    setSelectedPinIds([]);
    try {
      const res = await getAllPinsAdmin({ limit: 999 });
      setAllPins(res.data || []);
    } catch {}
  };

  const handleAssignPins = async () => {
    if (selectedPinIds.length === 0 || !viewPack) return;
    setAddingPins(true);
    try {
      await assignPinsToPack(viewPack.id, selectedPinIds);
      setShowAddPins(false);
      setPinSearch('');
      setSelectedPinIds([]);
      const res = await getPinsByPack(viewPack.id);
      setPackPins(res.data || []);
      fetchPacks();
    } catch {}
    setAddingPins(false);
  };

  const toggleAddPin = (pinId) => {
    setSelectedPinIds((prev) =>
      prev.includes(pinId) ? prev.filter((id) => id !== pinId) : [...prev, pinId]
    );
  };

  const handleRemoveFromPack = async (pinId) => {
    try {
      await updatePin(pinId, { pack_id: null });
      setPackPins((prev) => prev.filter((p) => p.id !== pinId));
      fetchPacks();
    } catch {}
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading packs...</div>;

  return (
    <div className="text-white">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Pin Packs</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500">
          + New Pack
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4 space-y-3">
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Cover Image URL</label>
            <input type="text" value={form.cover_img} onChange={(e) => setForm({ ...form, cover_img: e.target.value })}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500">
              {editing ? 'Update' : 'Create'}
            </button>
            <button type="button" onClick={resetForm} className="rounded bg-zinc-700 px-4 py-2 text-sm hover:bg-zinc-600">
              Cancel
            </button>
          </div>
        </form>
      )}

      {packs.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">No packs created yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packs.map((pack) => (
            <div key={pack.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
              {pack.cover_img && (
                <img src={pack.cover_img} alt={pack.name} className="w-full h-32 object-cover rounded mb-3" />
              )}
              <h3 className="font-semibold">{pack.name}</h3>
              {pack.description && <p className="text-sm text-zinc-400 mt-1">{pack.description}</p>}
              <p className="text-xs text-zinc-500 mt-2">{pack.pins_count || 0} pins</p>
              <div className="flex gap-2 mt-3">
                <button onClick={() => handleViewPack(pack)} className="rounded bg-zinc-700 px-3 py-1 text-xs hover:bg-zinc-600">
                  View
                </button>
                <button onClick={() => handleEdit(pack)} className="rounded bg-zinc-700 px-3 py-1 text-xs hover:bg-zinc-600">
                  Edit
                </button>
                <button onClick={() => handleDelete(pack.id, pack.name)} className="rounded bg-red-700 px-3 py-1 text-xs hover:bg-red-600">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewPack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setViewPack(null)}>
          <div className="bg-zinc-900 rounded-lg border border-zinc-800 w-full max-w-lg max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{viewPack.name} — Pins</h2>
              <div className="flex items-center gap-2">
                <button onClick={handleOpenAddPins} className="rounded bg-pink-600 px-3 py-1 text-xs font-medium hover:bg-pink-500">
                  + Add Pins
                </button>
                <button onClick={() => setViewPack(null)} className="text-zinc-400 hover:text-white text-lg">&times;</button>
              </div>
            </div>
            {pinsLoading ? (
              <p className="text-zinc-500 text-sm">Loading pins...</p>
            ) : packPins.length === 0 ? (
              <p className="text-zinc-500 text-sm">No pins in this pack.</p>
            ) : (
              <div className="space-y-2 mb-4">
                {packPins.map((pin) => (
                  <div key={pin.id} className="flex items-center gap-3 rounded bg-zinc-800 p-2">
                    <div className="w-10 h-10 rounded bg-zinc-700 overflow-hidden shrink-0">
                      {pin.thumbnail ? (
                        <img src={pin.thumbnail} alt={pin.label} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm">📌</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{pin.label}</p>
                      <p className="text-xs text-zinc-400">{Number(pin.price).toFixed(2)} TND</p>
                    </div>
                    <button onClick={() => handleRemoveFromPack(pin.id)} title="Remove from pack"
                      className="text-zinc-500 hover:text-red-400 text-sm leading-none">&times;</button>
                  </div>
                ))}
              </div>
            )}

            {showAddPins && (
              <div className="border-t border-zinc-800 pt-4 mt-2">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">Add Pins to Pack</h3>
                  <span className="text-xs text-zinc-500">{selectedPinIds.length} selected</span>
                </div>
                <input type="text" value={pinSearch} onChange={(e) => setPinSearch(e.target.value)}
                  placeholder="Search pins..."
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600 mb-3" />
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {allPins
                    .filter((p) => !packPins.some((pp) => pp.id === p.id))
                    .filter((p) => !pinSearch || p.label.toLowerCase().includes(pinSearch.toLowerCase()))
                    .map((pin) => (
                      <label key={pin.id} className="flex items-center gap-3 rounded px-2 py-1.5 hover:bg-zinc-800 cursor-pointer">
                        <input type="checkbox" checked={selectedPinIds.includes(pin.id)}
                          onChange={() => toggleAddPin(pin.id)}
                          className="rounded border-zinc-700 bg-zinc-950 text-pink-600 focus:ring-pink-500" />
                        <div className="w-8 h-8 rounded bg-zinc-700 overflow-hidden shrink-0">
                          {pin.thumbnail ? (
                            <img src={pin.thumbnail} alt={pin.label} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs">📌</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate">{pin.label}</p>
                          <p className="text-xs text-zinc-500">{Number(pin.price).toFixed(2)} TND</p>
                        </div>
                      </label>
                    ))}
                  {allPins.filter((p) => !packPins.some((pp) => pp.id === p.id)).length === 0 && (
                    <p className="text-xs text-zinc-500 text-center py-4">All pins are already in this pack.</p>
                  )}
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={handleAssignPins} disabled={selectedPinIds.length === 0 || addingPins}
                    className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500 disabled:opacity-50">
                    {addingPins ? 'Assigning...' : `Assign (${selectedPinIds.length})`}
                  </button>
                  <button onClick={() => { setShowAddPins(false); setPinSearch(''); setSelectedPinIds([]); }}
                    className="rounded bg-zinc-700 px-4 py-2 text-sm hover:bg-zinc-600">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPacks;
