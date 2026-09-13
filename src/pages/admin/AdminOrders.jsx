import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as orderApi from '../../api/orderApi';
import Pagination from '../../components/Pagination';
import XPToast from '../../components/XPToast';

const LIMIT = 20;

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [toast, setToast] = useState(null);

  const fetchOrders = (p, status, source) => {
    setLoading(true);
    const params = { page: p, limit: LIMIT };
    if (status) params.order_status = status;
    if (source) params.order_source = source;
    orderApi.getAllOrdersAdmin(params)
      .then((res) => {
        setOrders(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(page, statusFilter, sourceFilter); }, [page, statusFilter, sourceFilter]);

  const handleStatusChange = (orderId, newStatus) => {
    orderApi.updateOrderStatus(orderId, newStatus)
      .then(() => {
        fetchOrders(page, statusFilter, sourceFilter);
        setToast({
          title: 'Status Updated',
          message: `Order #${orderId} is now ${newStatus.replace(/_/g, ' ').toLowerCase()}.`,
        });
      })
      .catch((err) => {
        setToast({
          title: 'Error',
          message: err.response?.data?.message || 'Failed to update order status.',
          variant: 'error',
        });
      });
  };

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const orderStatusClass = (s) => {
    switch (s) {
      case 'DELIVERED': return 'st-delivered';
      case 'CONFIRMED': return 'st-confirmed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  const paymentStatusClass = (s) => {
    switch (s) {
      case 'PAID': return 'st-paid';
      case 'FAILED': return 'st-failed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  if (loading) return <div className="xp-loading">Loading orders...</div>;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Filter toolbar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={statusFilter} onChange={(e) => handleFilterChange(setStatusFilter, e.target.value)} className="xp-select">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <select value={sourceFilter} onChange={(e) => handleFilterChange(setSourceFilter, e.target.value)} className="xp-select">
          <option value="">All Sources</option>
          <option value="WEBSITE">Website</option>
          <option value="CUSTOM">Custom</option>
        </select>
        <span style={{ fontSize: '11px', color: '#444' }}>{total} order{total !== 1 ? 's' : ''}</span>
        <div style={{ marginLeft: 'auto' }}>
          <Link to="/admin/orders/create" className="xp-btn-sm">+ New Custom Order</Link>
        </div>
      </div>

      {/* Table viewport */}
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '11px', color: '#444' }}>
            No orders match the filters.
          </div>
        ) : (
          <table className="xp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Source</th>
                <th>Payment</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <Link to={`/admin/orders/${order.id}`} className="font-medium">#{order.id}</Link>
                  </td>
                  <td>
                    <div>{order.customer_name}</div>
                    <div style={{ fontSize: '10px', color: '#555' }}>{order.customer_number}</div>
                  </td>
                  <td className="font-medium">{Number(order.total).toFixed(2)} TND</td>
                  <td>
                    <select
                      value={order.order_status || 'PENDING'}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className="xp-select"
                      style={{ fontSize: '10px', height: '19px', padding: '0 2px' }}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <span className={order.order_source === 'CUSTOM' ? 'st-confirmed font-medium' : ''}>
                      {order.order_source}
                    </span>
                  </td>
                  <td>
                    <span className={`font-medium ${paymentStatusClass(order.payment_status)}`}>
                      {order.payment_status || 'N/A'}
                    </span>
                  </td>
                  <td style={{ fontSize: '10px', color: '#555' }}>
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <Link to={`/admin/orders/${order.id}`} className="xp-btn-sm">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {toast && (
        <XPToast
          title={toast.title}
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default AdminOrders;
