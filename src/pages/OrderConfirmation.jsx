import { useLocation, Link, useNavigate } from 'react-router-dom';
import successIcon from '../assets/Success.png';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { order, payment, redirectUrl, paymentInstructions, paymentMethod } = state || {};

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
              <button aria-label="Minimize" onClick={() => navigate(-1)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" onClick={() => navigate(-1)} />
            </div>
          </div>

          <div className="window-body">
            <div style={{ textAlign: 'center' }}>
              <div className="text-3xl mb-2">🎉</div>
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
              <p className="m-0 text-xs mt-1" style={{ color: '#000000' }}>
                Status: <span className="font-bold" style={{ color: '#b45309' }}>{order.order_status}</span>
              </p>
            </div>

            {paymentMethod === 'KONNECT' && redirectUrl && (
              <div className="xp-info-box" style={{ textAlign: 'center' }}>
                <p className="m-0 text-xs mb-3" style={{ color: '#000000' }}>
                  Redirecting you to Konnect to complete payment.
                </p>
                <a
                  href={redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="xp-button"
                  style={{ backgroundColor: '#cdd7e6' }}
                >
                  Pay with Konnect
                </a>
              </div>
            )}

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
