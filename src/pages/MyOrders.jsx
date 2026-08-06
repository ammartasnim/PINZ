import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as orderApi from '../api/orderApi';
import Pagination from '../components/Pagination';
import XPToast from '../components/XPToast';

const LIMIT = 20;

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    orderApi.getMyOrders({ page, limit: LIMIT })
      .then((res) => {
        setOrders(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => setToast({ title: 'Error', message: 'Failed to load orders.', variant: 'error' }))
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) return <div className="text-zinc-400 p-8">Loading orders...</div>;

  return (
    <div className="text-white max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">
          <p className="text-lg mb-2">No orders yet.</p>
          <Link to="/catalog" className="text-pink-500 hover:underline">Start shopping</Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="block rounded-lg border border-zinc-800 bg-zinc-900 p-4 hover:border-zinc-700"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Order #{order.id}</p>
                    <p className="text-sm text-zinc-400">{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-pink-400 font-bold">{Number(order.total).toFixed(2)} TND</p>
                    <p className={`text-sm ${
                      order.order_status === 'DELIVERED' ? 'text-green-400' :
                      order.order_status === 'CONFIRMED' ? 'text-blue-400' :
                      order.order_status === 'CANCELLED' ? 'text-red-400' : 'text-amber-400'
                    }`}>{order.order_status}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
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

export default MyOrders;
