import { useLocation, Link, useNavigate } from 'react-router-dom';
import successIcon from '../assets/Success.png';
import { goBackSafe } from '../utils/navigation';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  // `state` is the primary source; a hard refresh loses it, so fall back to
  // the copy Checkout stored in sessionStorage before navigating here.
  let restored = state || null;
  if (!restored) {
    try {
      const saved = sessionStorage.getItem('pinz_last_order');
      if (saved) restored = JSON.parse(saved);
    } catch {
      restored = null;
    }
  }
  const { order, paymentInstructions, paymentMethod } = restored || {};

  if (!order) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '22rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Order Confirmation</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            <div style={{ textAlign: 'center', fontSize: '12px' }}>
              <p style={{ marginBottom: '8px', color: '#444' }}>No order information found.</p>
              <Link to="/catalog" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                Browse the catalog
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        .xp-button {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: normal !important;
          color: #000000 !important;
          padding: 3px 10px !important;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .xp-info-box {
          background: #ece9d8;
          border: 1px solid #d4d0c8;
          padding: 6px;
          font-size: 11px;
          color: #000000;
          margin-bottom: 6px;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '32rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={successIcon} alt="" className="h-4 w-4" /> Order Confirmation
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body">
            <div style={{ textAlign: 'center' }}>
              <h1
                className="text-base font-bold m-0"
                style={{ color: '#000000' }}
              >
                Order Placed!
              </h1>
              <p className="text-xs mt-1 mb-3" style={{ color: '#444' }}>
                Order #{order.id}
              </p>
            </div>

            <div className="xp-info-box">
              <p className="m-0 text-xs" style={{ color: '#000000' }}>
                Total: <span className="font-bold">{Number(order.total).toFixed(2)} TND</span>
              </p>
              <p className="m-0 text-xs mt-1" style={{ color: '#000000' }}>
                Payment: <span>{paymentMethod}</span>
              </p>
              {order.delivery_method === 'HAND_TO_HAND' && (
                <p className="m-0 text-xs mt-1" style={{ color: '#000000' }}>
                  Meetup: <span className="font-bold">{order.delivery_address}</span>
                </p>
              )}
              <p className="m-0 text-xs mt-1" style={{ color: '#000000' }}>
                Status: <span className="font-bold" style={{ color: '#b45309' }}>{order.order_status}</span>
              </p>
            </div>

            {paymentMethod === 'D17_MANUAL' && (
              <div className="xp-info-box">
                <p className="m-0 text-xs" style={{ color: '#000000' }}>
                  {paymentInstructions || 'Please transfer the total to our D17 account.'}
                </p>
              </div>
            )}

            <div className="flex gap-3 justify-center mt-3">
              <Link to="/catalog" className="text-xs" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                Continue Shopping
              </Link>
              {order.user_id && (
                <Link to="/orders" className="text-xs" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                  View My Orders
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
