import { useState, useEffect } from 'react';
import { getAllContacts, toggleRead, archiveEntry, replyToContact, deleteContact } from '../../api/contactApi';
import Pagination from '../../components/Pagination';

const LIMIT = 20;

const AdminContacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [replyModal, setReplyModal] = useState(null);
  const [replyMsg, setReplyMsg] = useState('');

  const fetchContacts = (p, status) => {
    const params = { page: p, limit: LIMIT };
    if (status) params.status = status;
    getAllContacts(params)
      .then((res) => {
        setContacts(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchContacts(page, statusFilter); }, [page, statusFilter]);

  const handleToggleRead = (id) => {
    toggleRead(id).then(() => fetchContacts(page, statusFilter)).catch(() => {});
  };

  const handleArchive = (id) => {
    archiveEntry(id).then(() => fetchContacts(page, statusFilter)).catch(() => {});
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this contact entry?')) return;
    deleteContact(id).then(() => fetchContacts(page, statusFilter)).catch(() => {});
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyMsg.trim() || !replyModal) return;
    try {
      await replyToContact(replyModal, replyMsg.trim());
      setReplyModal(null);
      setReplyMsg('');
      fetchContacts(page, statusFilter);
    } catch { /* reply send failed — keep the modal open so the message isn't lost */ }
  };

  const statusClass = (s) => {
    switch (s) {
      case 'UNREAD': return 'st-unread';
      case 'READ': return 'st-read';
      case 'ARCHIVED': return 'st-archived';
      default: return '';
    }
  };

  if (loading) return <div className="xp-loading">Loading contacts...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Filter toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
        <select value={statusFilter} onChange={(e) => { setLoading(true); setStatusFilter(e.target.value); setPage(1); }} className="xp-select">
          <option value="">All</option>
          <option value="UNREAD">Unread</option>
          <option value="READ">Read</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} entries</span>
      </div>

      {/* List viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        {contacts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            No contact entries found.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {contacts.map((entry) => (
              <div key={entry.id} className="xp-card">
                <div className="flex items-start justify-between mb-1" style={{ gap: '8px' }}>
                  <div className="flex items-center gap-2" style={{ fontSize: '11px', flexWrap: 'wrap' }}>
                    <span className={`font-medium ${statusClass(entry.status)}`}>{entry.status}</span>
                    <span className="font-medium">{entry.name}</span>
                    <span style={{ color: '#555' }}>{entry.email}</span>
                  </div>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    <button onClick={() => handleToggleRead(entry.id)} className="xp-btn-sm">
                      {entry.status === 'UNREAD' ? 'Mark Read' : 'Mark Unread'}
                    </button>
                    {entry.status !== 'ARCHIVED' && (
                      <button onClick={() => handleArchive(entry.id)} className="xp-btn-sm">Archive</button>
                    )}
                    <button onClick={() => setReplyModal(entry.id)} className="xp-btn-sm">Reply</button>
                    <button onClick={() => handleDelete(entry.id)} className="xp-btn-sm">Delete</button>
                  </div>
                </div>
                <p className="m-0 font-medium" style={{ fontSize: '11px' }}>{entry.subject}</p>
                <p className="m-0" style={{ fontSize: '11px', color: '#444', whiteSpace: 'pre-wrap', marginTop: '2px' }}>
                  {entry.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => { setLoading(true); setPage(p); }} />

      {/* Reply dialog */}
      {replyModal && (
        <div className="xp-dialog-overlay">
          <div className="window xp-dialog">
            <div className="title-bar">
              <div className="title-bar-text">Reply to Contact</div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => { setReplyModal(null); setReplyMsg(''); }} />
                <button aria-label="Maximize" />
                <button aria-label="Close" onClick={() => { setReplyModal(null); setReplyMsg(''); }} />
              </div>
            </div>
            <div className="window-body">
              <form onSubmit={handleReply}>
                <textarea value={replyMsg} onChange={(e) => setReplyMsg(e.target.value)} rows={4} required
                  placeholder="Type your reply..." style={{ width: '100%' }} />
                <div style={{ display: 'flex', gap: '6px', marginTop: '8px', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={!replyMsg.trim()} className="xp-btn">Send Reply</button>
                  <button type="button" onClick={() => { setReplyModal(null); setReplyMsg(''); }} className="xp-btn">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContacts;
