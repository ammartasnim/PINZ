import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as orderApi from '../../api/orderApi';
import * as paymentApi from '../../api/paymentApi';
import XPToast from '../../components/XPToast';

const AdminOrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      orderApi.getSingleOrder(id),
      paymentApi.getPaymentByOrder(id).catch(() => null),
    ])
      .then(([orderRes, paymentRes]) => {
        setOrder(orderRes.data);
        setPayment(paymentRes?.data || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleStatusChange = (newStatus) => {
    orderApi.updateOrderStatus(id, newStatus)
      .then((res) => {
        setOrder(res.data);
        setToast({ title: 'Success', message: `Status updated to ${newStatus}`, variant: 'success' });
      })
      .catch(() => setToast({ title: 'Error', message: 'Failed to update status', variant: 'error' }));
  };

  const handleApprovePayment = () => {
    paymentApi.approveManualPayment(id)
      .then(() => {
        setToast({ title: 'Success', message: 'Payment approved!', variant: 'success' });
        fetchData();
      })
      .catch(() => setToast({ title: 'Error', message: 'Failed to approve payment', variant: 'error' }));
  };

  const handleCreatePayment = () => {
    paymentApi.initiatePayment(id, Number(order.total), paymentMethod)
      .then(() => {
        setToast({ title: 'Success', message: 'Payment created!', variant: 'success' });
        fetchData();
      })
      .catch((err) => setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to create payment', variant: 'error' }));
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading order...</div>;
  if (!order) return <div className="text-red-400 p-8">Order not found.</div>;

  return (
    <div className="text-white max-w-4xl">
      <Link to="/admin/orders" className="text-pink-500 hover:underline text-sm">&larr; Back to orders</Link>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
            <h1 className="text-xl font-bold">Order #{order.id}</h1>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-zinc-500">Status:</span>{' '}
                <span className={`font-medium ${
                  order.order_status === 'DELIVERED' ? 'text-green-400' :
                  order.order_status === 'CONFIRMED' ? 'text-blue-400' :
                  order.order_status === 'CANCELLED' ? 'text-red-400' : 'text-amber-400'
                }`}>{order.order_status}</span>
              </div>
              <div><span className="text-zinc-500">Source:</span> <span className="font-medium">{order.order_source}</span></div>
              <div><span className="text-zinc-500">Date:</span> <span className="font-medium">{new Date(order.created_at).toLocaleString()}</span></div>
              <div><span className="text-zinc-500">Delivery:</span> <span className="font-medium">{order.delivery_method}</span></div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
            <h2 className="font-semibold mb-3">Customer Info</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-zinc-500">Name:</span> {order.customer_name}</div>
              <div><span className="text-zinc-500">Email:</span> {order.customer_email}</div>
              <div><span className="text-zinc-500">Phone:</span> {order.customer_number}</div>
              <div><span className="text-zinc-500">Alt Phone:</span> {order.customer_second_num || '-'}</div>
              <div className="col-span-2"><span className="text-zinc-500">Address:</span> {order.delivery_address}, {order.delegation}, {order.gouvernorat}</div>
            </div>
          </div>

          {order.items && order.items.length > 0 && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
              <h2 className="font-semibold mb-3">Items</h2>
              <div className="space-y-2">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-sm py-1 border-b border-zinc-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt={item.pin_label} className="w-full h-full object-cover" />
                        ) : '📌'}
                      </div>
                      <div>
                        <p className="font-medium">{item.pin_label}</p>
                        <p className="text-xs text-zinc-500">×{item.quantity} @ {Number(item.price_at_purchase).toFixed(2)} TND</p>
                      </div>
                    </div>
                    <p className="font-medium">{(Number(item.price_at_purchase) * item.quantity).toFixed(2)} TND</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-zinc-800 mt-3 pt-3 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-pink-400">{Number(order.total).toFixed(2)} TND</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
            <h2 className="font-semibold mb-3">Actions</h2>
            <div className="space-y-2">
              <button onClick={() => handleStatusChange('CONFIRMED')} disabled={order.order_status === 'CONFIRMED' || order.order_status === 'DELIVERED' || order.order_status === 'CANCELLED'}
                className="w-full rounded bg-blue-600 px-3 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-40">
                Confirm Order
              </button>
              <button onClick={() => handleStatusChange('DELIVERED')} disabled={order.order_status === 'DELIVERED' || order.order_status === 'CANCELLED'}
                className="w-full rounded bg-green-600 px-3 py-2 text-sm font-medium hover:bg-green-500 disabled:opacity-40">
                Mark Delivered
              </button>
              <button onClick={() => handleStatusChange('CANCELLED')} disabled={order.order_status === 'CANCELLED' || order.order_status === 'DELIVERED'}
                className="w-full rounded bg-red-600 px-3 py-2 text-sm font-medium hover:bg-red-500 disabled:opacity-40">
                Cancel Order
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
            <h2 className="font-semibold mb-3">Payment</h2>
            {payment ? (
              <div className="text-sm space-y-2">
                <div><span className="text-zinc-500">Method:</span> {payment.payment_method}</div>
                <div>
                  <span className="text-zinc-500">Status:</span>{' '}
                  <span className={`font-medium ${
                    payment.payment_status === 'PAID' ? 'text-green-400' :
                    payment.payment_status === 'FAILED' ? 'text-red-400' : 'text-amber-400'
                  }`}>{payment.payment_status}</span>
                </div>
                <div><span className="text-zinc-500">Amount:</span> {Number(payment.amount).toFixed(2)} TND</div>
                {payment.proof && (
                  <div>
                    <span className="text-zinc-500">Proof:</span>{' '}
                    <a href={payment.proof} target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:underline text-xs">View receipt</a>
                  </div>
                )}
                {payment.payment_status === 'PENDING' && payment.payment_method !== 'KONNECT' && (
                  <button onClick={handleApprovePayment}
                    className="w-full rounded bg-green-600 px-3 py-2 text-sm font-medium hover:bg-green-500 mt-2">
                    Approve Payment
                  </button>
                )}
              </div>
            ) : (
              <div className="text-sm space-y-3">
                <p className="text-zinc-500">No payment record.</p>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Method</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500">
                    <option value="CASH">Cash</option>
                    <option value="D17_MANUAL">D17</option>
                  </select>
                </div>
                <button onClick={handleCreatePayment}
                  className="w-full rounded bg-pink-600 px-3 py-2 text-sm font-medium hover:bg-pink-500">
                  Create Payment
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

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

export default AdminOrderDetail;
