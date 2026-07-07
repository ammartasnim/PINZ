import { useState, useEffect } from 'react';
import { getAllContacts, toggleRead, archiveEntry, replyToContact, deleteContact } from '../../api/contactApi';
import Pagination from '../../components/Pagination';

const statusColors = {
  UNREAD: 'text-red-400 bg-red-500/10',
  READ: 'text-blue-400 bg-blue-500/10',
  ARCHIVED: 'text-zinc-500 bg-zinc-700/30',
};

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
    setLoading(true);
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
    } catch {}
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading contacts...</div>;

  return (
    <div className="text-white">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Support Desk</h1>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
            <option value="">All</option>
            <option value="UNREAD">Unread</option>
            <option value="READ">Read</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <span className="text-sm text-zinc-500 self-center">{total} entries</span>
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">No contact entries found.</div>
      ) : (
        <>
          <div className="space-y-3">
            {contacts.map((entry) => (
              <div key={entry.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded ${statusColors[entry.status] || 'bg-zinc-700 text-zinc-300'}`}>
                        {entry.status}
                      </span>
                      <span className="font-medium">{entry.name}</span>
                      <span className="text-xs text-zinc-500">{entry.email}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{new Date(entry.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => handleToggleRead(entry.id)}
                      className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">
                      {entry.status === 'UNREAD' ? 'Mark Read' : 'Mark Unread'}
                    </button>
                    {entry.status !== 'ARCHIVED' && (
                      <button onClick={() => handleArchive(entry.id)}
                        className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">
                        Archive
                      </button>
                    )}
                    <button onClick={() => setReplyModal(entry.id)}
                      className="rounded bg-blue-700 px-2 py-1 text-xs hover:bg-blue-600">
                      Reply
                    </button>
                    <button onClick={() => handleDelete(entry.id)}
                      className="rounded bg-red-700 px-2 py-1 text-xs hover:bg-red-600">
                      Delete
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-300">{entry.subject}</p>
                  <p className="text-sm text-zinc-400 mt-1 whitespace-pre-wrap">{entry.message}</p>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {/* Reply Modal */}
      {replyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-lg border border-zinc-800 bg-zinc-900 p-6">
            <h3 className="font-semibold mb-4">Reply to Contact</h3>
            <form onSubmit={handleReply}>
              <textarea value={replyMsg} onChange={(e) => setReplyMsg(e.target.value)} rows={4} required
                placeholder="Type your reply..."
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
              <div className="flex gap-2 mt-4">
                <button type="submit" disabled={!replyMsg.trim()}
                  className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500 disabled:opacity-50">
                  Send Reply
                </button>
                <button type="button" onClick={() => { setReplyModal(null); setReplyMsg(''); }}
                  className="rounded bg-zinc-700 px-4 py-2 text-sm hover:bg-zinc-600">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContacts;
