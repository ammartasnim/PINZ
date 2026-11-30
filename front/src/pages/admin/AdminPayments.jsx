import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllPaymentsAdmin } from '../../api/adminApi';
import { approveManualPayment } from '../../api/paymentApi';
import Pagination from '../../components/Pagination';
import assetUrl from '../../lib/assetUrl';

const LIMIT = 20;

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchPayments = (p, status) => {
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

  const statusClass = (s) => {
    switch (s) {
      case 'PAID': return 'st-paid';
      case 'FAILED': return 'st-failed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  if (loading) return <div className="xp-loading">Loading payments...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Filter toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={statusFilter} onChange={(e) => { setLoading(true); setStatusFilter(e.target.value); setPage(1); }} className="xp-select">
          <option value="">All statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} payment{total !== 1 ? 's' : ''}</span>
      </div>

      {/* Table viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {payments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            {statusFilter ? 'No matching payments.' : 'No payments recorded.'}
          </div>
        ) : (
          <table className="xp-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Order</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Proof</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td style={{ color: '#555' }}>#{p.id}</td>
                  <td>
                    <Link to={`/admin/orders/${p.order_id}`}>#{p.order_id}</Link>
                  </td>
                  <td>
                    <div>{p.customer_name || '-'}</div>
                    <div style={{ fontSize: '10px', color: '#555' }}>{p.customer_number || ''}</div>
                  </td>
                  <td className="font-medium">{Number(p.amount).toFixed(2)} TND</td>
                  <td>{p.payment_method}</td>
                  <td>
                    <span className={`font-medium ${statusClass(p.payment_status)}`}>
                      {p.payment_status}
                    </span>
                  </td>
                  <td>
                    {(p.proof || p.proofUrl) ? (
                      <a href={p.proofUrl || assetUrl(p.proof)} target="_blank" rel="noopener noreferrer">View</a>
                    ) : (
                      <span style={{ color: '#808080' }}>-</span>
                    )}
                  </td>
                  <td>
                    {p.payment_status === 'PENDING' && (
                      <button onClick={() => handleApprove(p.order_id)} className="xp-btn-sm">Approve</button>
                    )}
                    {p.payment_status === 'PAID' && (
                      <span className="st-paid font-medium">Approved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => { setLoading(true); setPage(p); }} />
    </div>
  );
};

export default AdminPayments;
