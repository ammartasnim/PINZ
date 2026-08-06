import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as orderApi from '../api/orderApi';
import XPToast from '../components/XPToast';

const OrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    orderApi.getSingleOrder(id)
      .then((res) => setOrder(res.data))
      .catch(() => setToast({ title: 'Error', message: 'Order not found.', variant: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-zinc-400 p-8">Loading order...</div>;
  if (!order) return null;

  return (
    <div className="text-white max-w-3xl mx-auto">
      <Link to="/orders" className="text-pink-500 hover:underline text-sm">&larr; Back to orders</Link>

      <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
        <h1 className="text-xl font-bold">Order #{order.id}</h1>
        <div className="mt-2 text-sm text-zinc-400 space-y-1">
          <p>Placed: {new Date(order.created_at).toLocaleString()}</p>
          <p>Status: <span className={`${
            order.order_status === 'DELIVERED' ? 'text-green-400' :
            order.order_status === 'CONFIRMED' ? 'text-blue-400' :
            order.order_status === 'CANCELLED' ? 'text-red-400' : 'text-amber-400'
          }`}>{order.order_status}</span></p>
          <p>Delivery: {order.delivery_method}</p>
          <p>Address: {order.delivery_address}, {order.delegation}, {order.gouvernorat}</p>
        </div>
      </div>

      {order.items && order.items.length > 0 && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <h2 className="font-semibold mb-3">Items</h2>
          <div className="space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-12 h-12 rounded bg-zinc-800 flex items-center justify-center text-xl overflow-hidden shrink-0">
                  {item.thumbnail ? (
                    <img src={item.thumbnail} alt={item.pin_label} className="w-full h-full object-cover" />
                  ) : '📌'}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.pin_label}</p>
                  <p className="text-xs text-zinc-400">×{item.quantity} @ {Number(item.price_at_purchase).toFixed(2)} TND</p>
                </div>
                <p className="text-sm">{(Number(item.price_at_purchase) * item.quantity).toFixed(2)} TND</p>
              </div>
            ))}
          </div>
          <div className="border-t border-zinc-800 mt-3 pt-3 flex justify-between font-bold">
            <span>Total</span>
            <span className="text-pink-400">{Number(order.total).toFixed(2)} TND</span>
          </div>
        </div>
      )}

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

export default OrderDetail;
