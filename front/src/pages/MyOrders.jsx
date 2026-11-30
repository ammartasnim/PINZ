import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as orderApi from '../api/orderApi';
import Pagination from '../components/Pagination';
import { goBackSafe } from '../utils/navigation';
import XPToast from '../components/XPToast';
import ordersIcon from '../assets/My_Computer.png';

const LIMIT = 20;

const MyOrders = () => {
  const navigate = useNavigate();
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

  if (loading) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '20rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">My Orders</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            Loading orders...
          </div>
        </div>
      </div>
    );
  }

  const statusColor = (status) => {
    switch (status) {
      case 'DELIVERED': return '#3a8a00';
      case 'CONFIRMED': return '#0b5394';
      case 'CANCELLED': return '#cc0000';
      default: return '#b45309';
    }
  };

  return (
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "Tahoma, 'Segoe UI', sans-serif",
      }}
    >
      <style>{`
        .title-bar {
          display: flex;
          align-items: center;
          padding: 3px 6px;
        }
        .title-bar-controls {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .title-bar-controls button {
          margin: 1px 0;
        }

        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }

        .xp-order-item {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 6px 8px;
          border-radius: 2px;
          display: block;
          text-decoration: none !important;
        }
        .xp-order-item:hover {
          background: #e1e8f5;
          border-color: #316ac5;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div
          className="window"
          style={{ width: '40rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}
        >
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={ordersIcon} alt="" className="h-4 w-4" />
              My Orders
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                fontSize: '11px',
                color: '#444',
                marginBottom: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0 2px',
              }}
            >
              <span>Order History</span>
              <span>{total} order(s)</span>
            </div>

            <div
              className="xp-viewport"
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}
            >
              {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px' }}>
                  <p style={{ marginBottom: '8px', color: '#444' }}>No orders yet.</p>
                  <Link to="/catalog" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                    Start shopping
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {orders.map((order) => (
                    <Link
                      key={order.id}
                      to={`/orders/${order.id}`}
                      className="xp-order-item"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="m-0 font-medium text-xs" style={{ color: '#000000' }}>
                            Order #{order.id}
                          </p>
                          <p className="m-0 text-[11px]" style={{ color: '#444' }}>
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="m-0 text-xs font-bold" style={{ color: '#000000' }}>
                            {Number(order.total).toFixed(2)} TND
                          </p>
                          <p className="m-0 text-[11px] font-bold" style={{ color: statusColor(order.order_status) }}>
                            {order.order_status}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {!loading && totalPages > 1 && (
              <div className="mt-2">
                <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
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

export default MyOrders;
