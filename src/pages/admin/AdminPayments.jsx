import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllPaymentsAdmin } from '../../api/adminApi';
import { approveManualPayment } from '../../api/paymentApi';
import Pagination from '../../components/Pagination';

const statusColors = {
  PAID: 'text-green-400 bg-green-500/10',
  PENDING: 'text-amber-400 bg-amber-500/10',
  FAILED: 'text-red-400 bg-red-500/10',
  CANCELLED: 'text-red-400 bg-red-500/10',
};

const LIMIT = 20;

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchPayments = (p, status) => {
    setLoading(true);
    const params = { page: p, limit: LIMIT };
    if (status) params.payment_status = status;
    getAllPaymentsAdmin(params)
      .then((res) => {
        setPayments(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPayments(page, statusFilter); }, [page, statusFilter]);

  const handleApprove = (orderId) => {
    if (!window.confirm('Approve this payment? The order will be confirmed.')) return;
    approveManualPayment(orderId)
      .then(() => fetchPayments(page, statusFilter))
      .catch(() => {});
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading payments...</div>;

  const pendingCount = total;

  return (
    <div className="text-white">
      <h1 className="text-2xl font-bold mb-4">Payments</h1>

      <div className="flex items-center gap-3 mb-4">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
          <option value="">All statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <span className="text-sm text-zinc-500">{total} payment{total !== 1 ? 's' : ''}</span>
      </div>

      {payments.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">{statusFilter ? 'No matching payments.' : 'No payments recorded.'}</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-zinc-800">
            <table className="w-full text-sm">
              <thead className="bg-zinc-900 text-zinc-400 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Payment ID</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Proof</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-800/50">
                    <td className="px-4 py-3 text-zinc-500">#{p.id}</td>
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${p.order_id}`} className="text-pink-400 hover:underline">
                        #{p.order_id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div>{p.customer_name || '-'}</div>
                      <div className="text-xs text-zinc-500">{p.customer_number || ''}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">{Number(p.amount).toFixed(2)} TND</td>
                    <td className="px-4 py-3">
                      <span className="text-xs">{p.payment_method}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${statusColors[p.payment_status] || 'bg-zinc-700 text-zinc-300'}`}>
                        {p.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {p.proof ? (
                        <a href={p.proof} target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:underline text-xs">
                          View
                        </a>
                      ) : (
                        <span className="text-zinc-600 text-xs">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {p.payment_status === 'PENDING' && p.payment_method !== 'KONNECT' && (
                        <button onClick={() => handleApprove(p.order_id)}
                          className="rounded bg-green-700 px-2 py-1 text-xs hover:bg-green-600">
                          Approve
                        </button>
                      )}
                      {p.payment_status === 'PAID' && (
                        <span className="text-xs text-green-500">Approved</span>
                      )}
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

export default AdminPayments;
