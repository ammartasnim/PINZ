import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as orderApi from '../api/orderApi';
import { goBackSafe } from '../utils/navigation';
import XPToast from '../components/XPToast';
import ordersIcon from '../assets/My_Computer.png';
import pinIcon from '../assets/pin_icon.png';
import assetUrl from '../lib/assetUrl';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    orderApi.getSingleOrder(id)
      .then((res) => setOrder(res.data))
      .catch(() => setToast({ title: 'Error', message: 'Order not found.', variant: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '20rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Order Details</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            Loading order...
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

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
        .xp-cart-item {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 4px 6px;
          border-radius: 2px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .xp-cart-item:hover {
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
        <div className="window" style={{ width: '40rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={ordersIcon} alt="" className="h-4 w-4" />
              Order Details
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="xp-viewport" style={{ overflowY: 'auto', padding: '6px' }}>
              <div className="mb-3">
                <h1 className="text-sm font-bold m-0 mb-2" style={{ color: '#000000' }}>
                  Order #{order.id}
                </h1>
                <div className="text-[11px] space-y-1" style={{ color: '#444' }}>
                  <p className="m-0">
                    Placed: {new Date(order.created_at).toLocaleString()}
                  </p>
                  <p className="m-0">
                    Status: <span className="font-bold" style={{ color: statusColor(order.order_status) }}>{order.order_status}</span>
                  </p>
                  <p className="m-0">Delivery: {order.delivery_method}</p>
                  <p className="m-0">Address: {order.delivery_address}, {order.delegation}, {order.gouvernorat}</p>
                </div>
              </div>

              {order.items && order.items.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold m-0 mb-1" style={{ color: '#000000' }}>
                    Items
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {order.items.map((item, i) => (
                      <div key={i} className="xp-cart-item">
                        <div
                          className="w-12 h-12 bg-white flex items-center justify-center text-xl overflow-hidden shrink-0"
                          style={{ border: '1px solid #7f9db9' }}
                        >
                          {item.thumbnail ? (
                            <img src={assetUrl(item.thumbnail)} alt={item.pin_label} className="w-full h-full object-cover block" />
                          ) : (
                            <img src={pinIcon} alt={item.pin_label} className="w-6 h-6" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="m-0 text-xs truncate" style={{ color: '#000000' }}>
                            {item.pin_label}
                          </p>
                          <p className="m-0 text-[11px]" style={{ color: '#444' }}>
                            ×{item.quantity} @ {Number(item.price_at_purchase).toFixed(2)} TND
                          </p>
                        </div>
                        <p className="m-0 text-xs font-bold" style={{ color: '#000000' }}>
                          {(Number(item.price_at_purchase) * item.quantity).toFixed(2)} TND
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 pt-2 border-t border-gray-300 flex items-center justify-between">
              <p className="text-xs font-bold m-0" style={{ color: '#000000' }}>
                Total
              </p>
              <p className="text-xs font-bold m-0" style={{ color: '#000000' }}>
                {Number(order.total).toFixed(2)} TND
              </p>
            </div>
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

export default OrderDetail;
