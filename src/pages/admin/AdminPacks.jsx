import { useState, useEffect } from 'react';
import { getAllPacks, createPack, updatePack, deletePack, getPinsByPack, assignPinsToPack, updatePin } from '../../api/pinApi';
import { getAllPinsAdmin } from '../../api/adminApi';
import pinIcon from '../../assets/pin_icon.png';
import assetUrl from '../../lib/assetUrl';

const AdminPacks = () => {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', coverImg: '' });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [viewPack, setViewPack] = useState(null);
  const [packPins, setPackPins] = useState([]);
  const [pinsLoading, setPinsLoading] = useState(false);
  const [showAddPins, setShowAddPins] = useState(false);
  const [allPins, setAllPins] = useState([]);
  const [pinSearch, setPinSearch] = useState('');
  const [selectedPinIds, setSelectedPinIds] = useState([]);
  const [addingPins, setAddingPins] = useState(false);

  const fetchPacks = () => {
    getAllPacks()
      .then((res) => setPacks(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPacks(); }, []);

  const resetForm = () => {
    setForm({ name: '', description: '', coverImg: '' });
    setCoverFile(null);
    setCoverPreview('');
    setEditing(null);
    setShowForm(false);
  };

  const handleEdit = (pack) => {
    setForm({ name: pack.name, description: pack.description || '', coverImg: pack.coverImg || '' });
    setCoverFile(null);
    setCoverPreview('');
    setEditing(pack.id);
    setShowForm(true);
  };

  const handleCover = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return;
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('description', form.description || '');
      if (coverFile) {
        formData.append('coverImg', coverFile);
      } else if (editing) {
        formData.append('coverImg', form.coverImg || '');
      }

      if (editing) {
        await updatePack(editing, formData);
      } else {
        await createPack(formData);
      }
      resetForm();
      fetchPacks();
    } catch { /* pack save failed — form stays open so the user can retry */ }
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
    } catch { /* could not load the pin list for assignment */ }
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
    } catch { /* assign failed — nothing changed */ }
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
    } catch { /* remove from pack failed */ }
  };

  const removeBtnStyle = {
    fontSize: '13px',
    lineHeight: '1',
    color: '#cc0000',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0 2px',
    minWidth: 'unset',
    minHeight: 'unset',
    boxShadow: 'none',
  };

  if (loading) return <div className="xp-loading">Loading packs...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        {/* Toolbar */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: '#444' }}>{packs.length} pack(s)</span>
          <div style={{ marginLeft: 'auto' }}>
            <button onClick={() => { resetForm(); setShowForm(true); }} className="xp-btn-sm">+ New Pack</button>
          </div>
        </div>

        {/* New/Edit pack form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="xp-section">
            <div className="xp-section-title">{editing ? 'Edit Pack' : 'New Pack'}</div>
            <div className="field-row-stacked" style={{ marginBottom: '6px' }}>
              <label>Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="field-row-stacked" style={{ marginBottom: '6px' }}>
              <label>Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
            <div className="field-row-stacked" style={{ marginBottom: '8px' }}>
              <label>Cover Image</label>
              <input type="file" accept="image/*" onChange={handleCover} style={{ padding: '2px' }} />
              {(coverPreview || form.coverImg) && (
                <div style={{ marginTop: '4px' }}>
                  <img src={assetUrl(coverPreview || form.coverImg)} alt="cover preview"
                    style={{ width: '64px', height: '64px', objectFit: 'cover', border: '1px solid #aca899', background: '#fff' }} />
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="submit" className="xp-btn">{editing ? 'Update' : 'Create'}</button>
              <button type="button" onClick={resetForm} className="xp-btn">Cancel</button>
            </div>
          </form>
        )}

        {/* Cards grid */}
        {packs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            No packs created yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {packs.map((pack) => (
              <div key={pack.id} className="xp-card" style={{ padding: '3px 6px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '6px' }}>
                  <div className="font-medium" style={{ fontSize: '11px' }}>{pack.name}</div>
                  {pack.coverImg && (
                    <img src={assetUrl(pack.coverImg)} alt={pack.name}
                      style={{ width: '32px', height: '32px', objectFit: 'cover', border: '1px solid #aca899', background: '#fff' }} />
                  )}
                </div>
                {pack.description && (
                  <p style={{ fontSize: '10px', color: '#555', margin: '2px 0 0' }}>{pack.description}</p>
                )}
                <p style={{ fontSize: '10px', color: '#555', margin: '2px 0 0' }}>{pack.pins_count || 0} pins</p>
                <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                  <button onClick={() => handleViewPack(pack)} className="xp-btn-sm">View</button>
                  <button onClick={() => handleEdit(pack)} className="xp-btn-sm">Edit</button>
                  <button onClick={() => handleDelete(pack.id, pack.name)} className="xp-btn-sm">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* View Pack dialog */}
      {viewPack && (
        <div className="xp-dialog-overlay" onClick={() => setViewPack(null)}>
          <div className="window xp-dialog" style={{ width: '28rem' }} onClick={(e) => e.stopPropagation()}>
            <div className="title-bar">
              <div className="title-bar-text">{viewPack.name} — Pins</div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => setViewPack(null)} />
                <button aria-label="Maximize" />
                <button aria-label="Close" onClick={() => setViewPack(null)} />
              </div>
            </div>
            <div className="window-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#555' }}>{packPins.length} pin(s)</span>
                <button onClick={handleOpenAddPins} className="xp-btn-sm">+ Add Pins</button>
              </div>

              {pinsLoading ? (
                <p className="xp-loading" style={{ textAlign: 'center' }}>Loading pins...</p>
              ) : packPins.length === 0 ? (
                <p style={{ fontSize: '11px', color: '#555', textAlign: 'center', padding: '12px 0' }}>No pins in this pack.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {packPins.map((pin) => (
                    <div key={pin.id} className="xp-list-item flex items-center gap-2">
                      <div style={{ width: '32px', height: '32px', background: '#fff', border: '1px solid #7f9db9', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', fontSize: '14px' }}>
                        {pin.thumbnail ? (
                          <img src={assetUrl(pin.thumbnail)} alt={pin.label} className="w-full h-full object-cover block" />
                        ) : (
                          <img src={pinIcon} alt={pin.label} className="w-5 h-5" />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '11px', fontWeight: '500', margin: 0 }} className="truncate">{pin.label}</p>
                        <p style={{ fontSize: '10px', color: '#444', margin: 0 }}>{Number(pin.price).toFixed(2)} TND</p>
                      </div>
                      <button onClick={() => handleRemoveFromPack(pin.id)} title="Remove from pack" style={removeBtnStyle}>&times;</button>
                    </div>
                  ))}
                </div>
              )}

              {showAddPins && (
                <div style={{ borderTop: '1px solid #aca899', marginTop: '6px', paddingTop: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 'bold' }}>Add Pins to Pack</span>
                    <span style={{ fontSize: '10px', color: '#555' }}>{selectedPinIds.length} selected</span>
                  </div>
                  <input type="text" value={pinSearch} onChange={(e) => setPinSearch(e.target.value)}
                    placeholder="Search pins..." style={{ width: '100%', marginBottom: '4px' }} />
                  <div style={{ maxHeight: '10rem', overflowY: 'auto', border: '1px solid #7f9db9', background: '#fff', padding: '2px' }}>
                    {allPins
                      .filter((p) => !packPins.some((pp) => pp.id === p.id))
                      .filter((p) => !pinSearch || p.label.toLowerCase().includes(pinSearch.toLowerCase()))
                      .map((pin) => (
                        <label key={pin.id} className="flex items-center gap-2" style={{ padding: '2px 4px', cursor: 'pointer', fontSize: '11px' }}>
                          <input type="checkbox" checked={selectedPinIds.includes(pin.id)}
                            onChange={() => toggleAddPin(pin.id)} />
                          <div style={{ width: '24px', height: '24px', background: '#fff', border: '1px solid #7f9db9', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                            {pin.thumbnail ? (
                              <img src={assetUrl(pin.thumbnail)} alt={pin.label} className="w-full h-full object-cover block" />
                            ) : (
                              <img src={pinIcon} alt={pin.label} className="w-4 h-4" />
                            )}
                          </div>
                          <span className="truncate" style={{ flex: 1, minWidth: 0 }}>{pin.label}</span>
                        </label>
                      ))}
                    {allPins.filter((p) => !packPins.some((pp) => pp.id === p.id)).length === 0 && (
                      <p style={{ fontSize: '10px', color: '#555', textAlign: 'center', padding: '8px 0', margin: 0 }}>
                        All pins are already in this pack.
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                    <button onClick={handleAssignPins} disabled={selectedPinIds.length === 0 || addingPins} className="xp-btn">
                      {addingPins ? 'Assigning...' : `Assign (${selectedPinIds.length})`}
                    </button>
                    <button onClick={() => { setShowAddPins(false); setPinSearch(''); setSelectedPinIds([]); }} className="xp-btn">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPacks;
