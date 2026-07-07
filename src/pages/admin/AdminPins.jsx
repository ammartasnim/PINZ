import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllPinsAdmin } from '../../api/adminApi';
import { deletePin } from '../../api/pinApi';
import Pagination from '../../components/Pagination';

const LIMIT = 20;

const AdminPins = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [publicFilter, setPublicFilter] = useState('');

  const fetchPins = (p, isPublic) => {
    setLoading(true);
    const params = { page: p, limit: LIMIT };
    if (isPublic !== '') params.is_public = isPublic;
    getAllPinsAdmin(params)
      .then((res) => {
        setPins(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPins(page, publicFilter); }, [page, publicFilter]);

  const handleDelete = (pinId, label) => {
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    deletePin(pinId)
      .then(() => fetchPins(page, publicFilter))
      .catch(() => {});
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading pins...</div>;

  return (
    <div className="text-white">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Pins</h1>
        <Link to="/admin/pins/create" className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500">
          + New Pin
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        <select value={publicFilter} onChange={(e) => { setPublicFilter(e.target.value); setPage(1); }}
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
          <option value="">All</option>
          <option value="true">Public</option>
          <option value="false">Custom</option>
        </select>
        <span className="text-sm text-zinc-500 self-center">{total} pins</span>
      </div>

      {pins.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">{publicFilter ? 'No matching pins.' : 'No pins found.'}</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-zinc-800">
            <table className="w-full text-sm">
              <thead className="bg-zinc-900 text-zinc-400 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Image</th>
                  <th className="px-4 py-3 font-medium">Label</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Pack</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {pins.map((pin) => (
                  <tr key={pin.id} className="hover:bg-zinc-800/50">
                    <td className="px-4 py-3 text-zinc-500">{pin.id}</td>
                    <td className="px-4 py-3">
                      <div className="w-10 h-10 rounded bg-zinc-800 overflow-hidden">
                        {pin.thumbnail ? (
                          <img src={pin.thumbnail} alt={pin.label} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg">📌</div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{pin.label}</td>
                    <td className="px-4 py-3 text-pink-400">{Number(pin.price).toFixed(2)} TND</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${pin.is_public ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {pin.is_public ? 'Public' : 'Custom'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">{pin.pack_name || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Link to={`/admin/pins/${pin.id}/edit`} className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">
                          Edit
                        </Link>
                        <button onClick={() => handleDelete(pin.id, pin.label)} className="rounded bg-red-700 px-2 py-1 text-xs hover:bg-red-600">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AdminPins;
