import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAllComments, deleteComment } from '../../api/commentApi';
import * as pinApi from '../../api/pinApi';
import Pagination from '../../components/Pagination';
import pinIcon from '../../assets/pin_icon.png';
import assetUrl from '../../lib/assetUrl';

const LIMIT = 20;

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const AdminComments = () => {
  const { id: pinId } = useParams();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [pin, setPin] = useState(null);

  const applyComments = (res) => {
    setComments(res.data || []);
    setTotal(res.total || 0);
    setTotalPages(res.totalPages || 1);
  };

  useEffect(() => {
    let active = true;
    if (!pinId) return;
    pinApi.getPinDetails(pinId)
      .then((res) => {
        if (active) setPin(res.data || null);
      })
      .catch(() => {
        if (active) setPin(null);
      });
    return () => {
      active = false;
    };
  }, [pinId]);

  useEffect(() => {
    let active = true;
    getAllComments({ page, limit: LIMIT, pin_id: pinId || undefined })
      .then((res) => {
        if (active) applyComments(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pinId]);

  const handleDelete = (id) => {
    if (!window.confirm('Delete this comment?')) return;
    deleteComment(id)
      .then(() => getAllComments({ page, limit: LIMIT, pin_id: pinId || undefined }).then(applyComments))
      .catch(() => {});
  };

  if (loading) return <div className="xp-loading">Loading comments...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Pin banner */}
      {pinId && pin && String(pin.id) === String(pinId) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden" style={{ background: '#ffffff', border: '1px solid #7f9db9' }}>
            {pin.thumbnail ? (
              <img src={assetUrl(pin.thumbnail)} alt={pin.label} className="w-full h-full object-cover block" />
            ) : (
              <img src={pinIcon} alt={pin.label} className="w-4 h-4" />
            )}
          </div>
          <span className="font-medium" style={{ fontSize: '11px' }}>{pin.label}</span>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} comments</span>
      </div>

      {/* List viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        {comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            No comments found.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {comments.map((c) => (
              <div key={c.id} className="xp-card" style={{ padding: '3px 6px' }}>
                <div className="flex items-start justify-between" style={{ gap: '8px' }}>
                  <div className="flex items-center gap-2" style={{ fontSize: '11px', flexWrap: 'wrap' }}>
                    <span className="font-medium">{c.username}</span>
                    {c.is_verified_purchase && (
                      <span
                        className="inline-flex items-center px-1 text-[9px]"
                        style={{ color: '#3a7528', background: '#eef9dd', border: '1px solid #8bc274' }}
                      >
                        ✓ Verified purchase
                      </span>
                    )}
                    <span style={{ color: '#808080' }}>{fmtDate(c.created_at)}</span>
                  </div>
                  <button onClick={() => handleDelete(c.id)} className="xp-btn-sm">Delete</button>
                </div>
                {!pinId && (
                  <p className="m-0 font-medium" style={{ fontSize: '11px' }}>
                    <Link to={`/admin/pins/${c.pin_id}/edit`} className="mr-1">{c.pin_label}</Link>
                  </p>
                )}
                <p className="m-0" style={{ fontSize: '11px', color: '#444', whiteSpace: 'pre-wrap', marginTop: '2px' }}>
                  {c.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {pinId && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
          <Link to="/admin/pins" className="xp-btn-sm">Cancel</Link>
        </div>
      )}
    </div>
  );
};

export default AdminComments;