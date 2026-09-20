import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { goBackSafe } from '../utils/navigation';
import { pairPrice } from '../utils/pricing';
import cartImg from '../assets/cart.png';
import pinIcon from '../assets/pin_icon.png';
import assetUrl from '../lib/assetUrl';

const Cart = () => {
  const { cartItems, cartCount, cartTotal, updateQuantity, removeFromCart, loading } = useCart();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '20rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Shopping Cart</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            Loading cart...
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
        /* XP Title Bar Controls */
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

        /* XP Sunken Viewport Container */
        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }

        /* XP Cart Item Row */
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

        /* XP Standard Button */
        .xp-button {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: normal !important;
          color: #000000 !important;
          padding: 2px 8px !important;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none !important;
        }

        .xp-qty-btn {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: bold !important;
          color: #000000 !important;
          width: 20px;
          height: 20px;
          padding: 0 !important;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '46rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={cartImg} alt="" className="h-4 w-4" />
              Shopping Cart
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            {/* Header / Counter Line */}
            <div 
              style={{ 
                fontSize: '11px', 
                color: '#444444', 
                marginBottom: '6px', 
                display: 'flex', 
                justifyContent: 'space-between',
                padding: '0 2px' 
              }}
            >
              <span>Items in your cart</span>
              <span>{cartCount} item(s)</span>
            </div>

            {/* Viewport for Cart Items */}
            <div 
              className="xp-viewport" 
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}
            >
              {cartItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px' }}>
                  <p style={{ marginBottom: '8px', color: '#444444' }}>Your cart is empty.</p>
                  <Link to="/catalog" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                    Browse the catalog
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {cartItems.map((item) => (
                    <div key={item.pin_id} className="xp-cart-item">
                      {/* Image Preview Box */}
                      <Link to={`/pins/${item.pin_id}`} className="shrink-0">
                        <div 
                          className="w-12 h-12 bg-white flex items-center justify-center overflow-hidden"
                          style={{
                            border: '1px solid #7f9db9',
                          }}
                        >
                          {item.thumbnail ? (
                            <img src={assetUrl(item.thumbnail)} alt={item.label} className="w-full h-full object-cover block" />
                          ) : (
                            <img src={pinIcon} alt={item.label} className="w-6 h-6" />
                          )}
                        </div>
                      </Link>

                      {/* Details */}
                      <div className="flex-1 min-w-0 text-left">
                        <Link 
                          to={`/pins/${item.pin_id}`} 
                          className="font-normal text-xs truncate block hover:underline"
                          style={{ color: '#000000' }}
                        >
                          {item.label}
                        </Link>
                        <p className="text-[11px] font-bold mt-0.5" style={{ color: '#000000' }}>
                          {Number(item.price).toFixed(2)} TND each
                        </p>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.pin_id, item.quantity - 1)}
                          className="xp-qty-btn"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-xs font-bold" style={{ color: '#000000' }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.pin_id, item.quantity + 1)}
                          className="xp-qty-btn"
                        >
                          +
                        </button>
                      </div>

                      {/* Item Total */}
                      <p className="w-20 text-right text-xs font-bold" style={{ color: '#000000' }}>
                        {pairPrice(item.quantity).toFixed(2)} TND
                      </p>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.pin_id)}
                        className="xp-qty-btn"
                        title="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer / Summary Bar */}
            {cartItems.length > 0 && (
              <div className="mt-3 pt-2 border-t border-gray-300 flex items-end justify-between">
                <div className="flex flex-col gap-0.5">
                  
                  <p className="text-xs font-bold m-0" style={{ color: '#000000' }}>
                    Total: {cartTotal.toFixed(2)} TND
                    {cartCount >= 2 && (
                    <p className="text-[9px] m-0" style={{ color: '#2636a0' }}>
                      Pair offer 2 for 5dt
                    </p>
                  )}
                  </p> 
                  
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/custom-pin')}
                    className="xp-button"
                  >
                    Add Custom Pin
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/checkout')}
                    className="xp-button"
                  >
                    Checkout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;