import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllPinsAdmin } from '../../api/adminApi';
import { deletePin } from '../../api/pinApi';
import Pagination from '../../components/Pagination';
import pinIcon from '../../assets/pin icon.png';

const LIMIT = 20;

const AdminPins = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [publicFilter, setPublicFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchDraft, setSearchDraft] = useState('');

  const applySearch = () => { setSearch(searchDraft.trim()); setPage(1); };

  const fetchPins = (p, isPublic, q) => {
    setLoading(true);
    const params = { page: p, limit: LIMIT };
    if (isPublic !== '') params.is_public = isPublic;
    if (q) params.search = q;
    getAllPinsAdmin(params)
      .then((res) => {
        setPins(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPins(page, publicFilter, search); }, [page, publicFilter, search]);

  const handleDelete = (pinId, label) => {
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    deletePin(pinId)
      .then(() => fetchPins(page, publicFilter, search))
      .catch(() => {});
  };

  if (loading) return <div className="xp-loading">Loading pins...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Filter toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={publicFilter} onChange={(e) => { setPublicFilter(e.target.value); setPage(1); }} className="xp-select">
          <option value="">All</option>
          <option value="true">Public</option>
          <option value="false">Custom</option>
        </select>
        <input
          type="text"
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') applySearch(); }}
          placeholder="Search by label or pack..."
          style={{ padding: '2px 4px', fontSize: '11px', width: '16rem' }}
        />
        <button onClick={applySearch} className="xp-btn-sm" type="button">Search</button>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} pins</span>
        <div style={{ marginLeft: 'auto' }}>
          <Link to="/admin/pins/create" className="xp-btn-sm">+ New Pin</Link>
        </div>
      </div>

      {/* Table viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {pins.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            {publicFilter ? 'No matching pins.' : 'No pins found.'}
          </div>
        ) : (
          <table className="xp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Image</th>
                <th>Label</th>
                <th>Price</th>
                <th>Type</th>
                <th>Pack</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pins.map((pin) => (
                <tr key={pin.id}>
                  <td style={{ color: '#555' }}>{pin.id}</td>
                  <td>
                    <div
                      className="w-10 h-10 flex items-center justify-center overflow-hidden"
                      style={{ background: '#ffffff', border: '1px solid #7f9db9', fontSize: '16px' }}
                    >
                      {pin.thumbnail ? (
                        <img src={pin.thumbnail} alt={pin.label} className="w-full h-full object-cover block" />
                      ) : (
                        <img src={pinIcon} alt={pin.label} className="w-5 h-5" />
                      )}
                    </div>
                  </td>
                  <td className="font-medium">{pin.label}</td>
                  <td className="font-medium">{Number(pin.price).toFixed(2)} TND</td>
                  <td>
                    <span className={`font-medium ${pin.is_public ? 'st-paid' : 'st-cancelled'}`}>
                      {pin.is_public ? 'Public' : 'Custom'}
                    </span>
                  </td>
                  <td style={{ fontSize: '10px', color: '#555' }}>{pin.pack_name || '-'}</td>
                  <td>
                    <div className="flex gap-1">
                      <Link to={`/admin/pins/${pin.id}/edit`} className="xp-btn-sm">Edit</Link>
                      <button onClick={() => handleDelete(pin.id, pin.label)} className="xp-btn-sm">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
};

export default AdminPins;
