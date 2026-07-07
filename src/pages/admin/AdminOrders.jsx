import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as orderApi from '../../api/orderApi';
import * as paymentApi from '../../api/paymentApi';
import Pagination from '../../components/Pagination';

const statusColors = {
  PENDING: 'text-amber-400 bg-amber-500/10',
  CONFIRMED: 'text-blue-400 bg-blue-500/10',
  DELIVERED: 'text-green-400 bg-green-500/10',
  CANCELLED: 'text-red-400 bg-red-500/10',
};

const LIMIT = 20;

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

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
      .then(() => fetchOrders(page, statusFilter, sourceFilter))
      .catch(() => {});
  };

  const handleApprovePayment = (orderId) => {
    paymentApi.approveManualPayment(orderId)
      .then(() => fetchOrders(page, statusFilter, sourceFilter))
      .catch(() => {});
  };

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading orders...</div>;

  return (
    <div className="text-white">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Orders</h1>
        <Link to="/admin/orders/create" className="rounded bg-pink-600 px-4 py-2 text-sm font-medium hover:bg-pink-500">
          + New Custom Order
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        <select value={statusFilter} onChange={(e) => handleFilterChange(setStatusFilter, e.target.value)}
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <select value={sourceFilter} onChange={(e) => handleFilterChange(setSourceFilter, e.target.value)}
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500">
          <option value="">All Sources</option>
          <option value="WEBSITE">Website</option>
          <option value="CUSTOM">Custom</option>
        </select>
        <span className="text-sm text-zinc-500 self-center">{total} order{total !== 1 ? 's' : ''}</span>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">No orders match the filters.</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-zinc-800">
            <table className="w-full text-sm">
              <thead className="bg-zinc-900 text-zinc-400 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-zinc-800/50">
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${order.id}`} className="text-pink-400 hover:underline font-medium">
                        #{order.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div>{order.customer_name}</div>
                      <div className="text-xs text-zinc-500">{order.customer_number}</div>
                    </td>
                    <td className="px-4 py-3 text-pink-400 font-medium">{Number(order.total).toFixed(2)} TND</td>
                    <td className="px-4 py-3">
                      <select
                        value={order.order_status || 'PENDING'}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className={`rounded px-2 py-1 text-xs font-medium border-0 outline-none cursor-pointer ${statusColors[order.order_status] || 'text-zinc-400 bg-zinc-800'}`}
                      >
                        <option value="PENDING">Pending</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${order.order_source === 'CUSTOM' ? 'bg-purple-500/20 text-purple-400' : 'bg-zinc-700 text-zinc-300'}`}>
                        {order.order_source}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        order.payment_status === 'PAID' ? 'bg-green-500/20 text-green-400' :
                        order.payment_status === 'FAILED' ? 'bg-red-500/20 text-red-400' :
                        'bg-amber-500/20 text-amber-400'
                      }`}>
                        {order.payment_status || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Link to={`/admin/orders/${order.id}`} className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">
                          View
                        </Link>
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

export default AdminOrders;
