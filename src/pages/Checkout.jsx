import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import * as orderApi from '../api/orderApi';
import LocationSelector from '../components/LocationSelector';
import XPToast from '../components/XPToast';
import cartImg from '../assets/cart.png';
import { pairPrice, pairItemsSubtotal } from '../utils/pricing';

const DELIVERY_OPTIONS = [
  { value: 'DELIVERY_SERVICE', label: 'Delivery Service', tagline: 'Cash or D17 · full address' },
  { value: 'RAPID_POSTE', label: 'Rapid Poste', tagline: 'Pre-paid via D17 · full address' },
  { value: 'HAND_TO_HAND', label: 'Hand to hand', tagline: 'No address · meet at a pickup point' },
];

const cardStyle = (active) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: '1px',
  minWidth: 0,
  minHeight: 0,
  height: 'auto',
  padding: '4px 5px',
  margin: 0,
  fontFamily: "Tahoma, 'Segoe UI', sans-serif",
  textAlign: 'left',
  lineHeight: '1.2',
  cursor: 'pointer',
  background: active ? '#316ac5' : '#f4f0e8',
  color: active ? '#ffffff' : '#000000',
  border: '1px solid #0a0a0a',
  boxShadow: 'inset -1px -1px #ffffff, inset 1px 1px #0a0a0a, inset -2px -2px #dfdfdf, inset 2px 2px #808080',
});

const Checkout = () => {
  const { cartItems, clearCart, loading: cartLoading } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const lineTotal = cartItems.reduce((sum, i) => sum + pairPrice(i.quantity), 0);
  const itemsSubtotal = pairItemsSubtotal(cartItems);
  const pairDiscount = lineTotal - itemsSubtotal;

  const getShippingFee = (method) => {
    if (method === 'RAPID_POSTE') return 5;
    if (method === 'HAND_TO_HAND') return 3;
    if (method === 'DELIVERY_SERVICE' || method === 'PERSONAL_DELIVERY') return 8;
    return 0;
  };

  const [form, setForm] = useState({
    customerName: '',
    customerNumber: '',
    customerSecondNum: '',
    customerEmail: '',
    deliveryMethod: 'DELIVERY_SERVICE',
    deliveryAddress: '',
    gouvernorat: '',
    delegation: '',
    paymentMethod: 'CASH',
  });

  useEffect(() => {
    if (!user) return;
    const id = setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        customerName: user.full_name || user.username || '',
        customerNumber: user.phone || '',
        customerSecondNum: user.secondary_phone || '',
        customerEmail: user.email || '',
        deliveryAddress: user.address || '',
        gouvernorat: user.gouvernorat || '',
        delegation: user.delegation || '',
      }));
    }, 0);
    return () => clearTimeout(id);
  }, [user]);

  const shippingFee = getShippingFee(form.deliveryMethod);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'deliveryMethod') {
      // Rapid Poste is pre-paid via D17; delivery service and hand-to-hand
      // accept either cash or D17.
      setForm((prev) => ({
        ...prev,
        deliveryMethod: value,
        paymentMethod: value === 'RAPID_POSTE' ? 'D17_MANUAL'
          : (value === 'HAND_TO_HAND' || value === 'DELIVERY_SERVICE')
            ? (prev.paymentMethod === 'CASH' || prev.paymentMethod === 'D17_MANUAL' ? prev.paymentMethod : 'CASH')
            : 'CASH',
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);

    if (cartItems.length === 0) {
      setToast({ title: 'Error', message: 'Your cart is empty.', variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName,
        customerNumber: form.customerNumber,
        customerSecondNum: form.customerSecondNum || undefined,
        customerEmail: form.customerEmail,
        deliveryMethod: form.deliveryMethod,
        shippingFee,
        deliveryAddress: form.deliveryAddress,
        ...(form.deliveryMethod === 'HAND_TO_HAND'
          ? {}
          : {
              gouvernorat: form.gouvernorat,
              delegation: form.delegation,
            }),
        items: cartItems.map((i) => ({ pinId: i.pin_id, quantity: i.quantity })),
        orderSource: 'WEBSITE',
        paymentMethod: form.paymentMethod,
      };

      const res = await orderApi.createOrder(payload);
      const { order, payment, paymentInstructions } = res.data;

      // Persist the confirmation payload so a hard refresh on the confirmation
      // page doesn't blank it — navigate `state` alone dies with the tab.
      try {
        sessionStorage.setItem(
          'pinz_last_order',
          JSON.stringify({ order, payment, paymentInstructions, paymentMethod: form.paymentMethod })
        );
      } catch {
        // storage quota / privacy mode — confirmation still works from state
      }

      await clearCart();

      navigate('/order-confirmation', {
        replace: true,
        state: { order, payment, paymentInstructions, paymentMethod: form.paymentMethod },
      });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Checkout failed. Please try again.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '20rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Checkout</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            Loading cart...
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '22rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Checkout</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            <div style={{ textAlign: 'center', fontSize: '12px' }}>
              <p style={{ marginBottom: '8px', color: '#444' }}>Your cart is empty.</p>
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
        /* Title Bar */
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

        /* XP Section Group */
        .xp-section {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 6px;
          border-radius: 2px;
          margin-bottom: 8px;
        }
        .xp-section-title {
          font-size: 11px;
          font-weight: bold;
          color: #000000;
          margin-bottom: 6px;
        }

        /* Checkout Form Field Labels */
        .checkout-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .checkout-form .field-row-stacked input,
        .checkout-form .field-row-stacked select,
        .checkout-form .field-row-stacked textarea {
          margin-top: 1px;
        }
        .checkout-form .field-row-stacked .xp-field-readonly {
          margin-top: 1px;
        }

        /* XP Read-only Field — a native <select> with a single option so it
           renders through the exact same engine path as the Delivery Method
           select it sits next to (line-height/height never apply to a native
           widget like they do to an <input>, so only an identical element
           guarantees identical vertical position). Beige + no arrow signals
           read-only. */
        select.xp-field-readonly {
          font-family: 'Pixelated MS Sans Serif', Arial;
          font-size: 11px;
          background-color: #ece9d8;
          background-image: none;
          color: #000000;
          height: 23px;
          line-height: 21px;
          padding: 0 4px;
          border-color: #7f9db9;
          cursor: default;
        }
        select.xp-field-readonly:disabled {
          color: #000000;
          background-color: #ece9d8;
        }

        /* Vertically center the select text (xp.css's 3px top padding makes
           it sit low) and pin the height so it matches the fee box */
        .checkout-form select {
          height: 23px;
          padding-top: 0;
          padding-bottom: 0;
          line-height: 21px;
        }

        /* xp.css gives every sibling starting with "field-row" a 6px top
           margin, which nudges the 2nd column's field down off the baseline.
           Reset it so the two selects line up on the same row. */
        .checkout-form .xp-delivery-grid > .field-row-stacked + .field-row-stacked {
          margin-top: 0;
        }

        /* LocationSelector — XP styling (mirrors Profile page) */
        .xp-scope .loc-field {
          display: block;
          width: 100%;
          height: 21px;
          min-width: unset;
          padding: 3px 24px 3px 6px;
          margin: 0;
          font-size: 11px;
          line-height: 15px;
          text-align: left;
          color: #000;
          background: #fff;
          border: none;
          border-radius: 0;
          box-shadow: inset -1px -1px #fff, inset 1px 1px #0a0a0a, inset -2px -2px #dfdfdf, inset 2px 2px grey;
          position: relative;
          cursor: default;
        }
        .xp-scope .loc-field::after {
          content: '\\25be';
          position: absolute;
          right: 4px;
          top: 2px;
          font-size: 10px;
          color: #000;
        }
        .xp-scope .loc-field.loc-disabled {
          background: #ece9d8;
          color: #808080;
        }
        .xp-scope .loc-field.loc-disabled::after {
          content: none;
        }
        .xp-scope .loc-menu {
          border: 1px solid #0a0a0a;
          box-shadow: 1px 1px 0 #000;
          padding: 1px;
        }
        .xp-scope .loc-menu .loc-item {
          display: block;
          width: 100%;
          min-width: unset;
          padding: 2px 6px;
          margin: 0;
          font-size: 11px;
          text-align: left;
          color: #000;
          background: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          cursor: default;
        }
        .xp-scope .loc-menu .loc-item:hover,
        .xp-scope .loc-menu .loc-item-selected {
          background: #316ac5;
          color: #fff;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '48rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={cartImg} alt="" className="h-4 w-4" />
              Checkout
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate('/cart')} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => navigate('/cart')} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <form onSubmit={handleSubmit} className="checkout-form">
              {/* ── Shipping Information ── */}
              <div className="xp-section">
                <div className="xp-section-title">Customer Information</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="field-row-stacked col-span-2">
                    <label htmlFor="customerName">Full Name</label>
                    <input type="text" id="customerName" name="customerName" value={form.customerName} onChange={handleChange} required
                      className="w-full" />
                  </div>
                  <div className="field-row-stacked">
                    <label htmlFor="customerNumber">Phone</label>
                    <input type="text" id="customerNumber" name="customerNumber" value={form.customerNumber} onChange={handleChange} required
                      className="w-full" />
                  </div>
                  <div className="field-row-stacked">
                    <label htmlFor="customerSecondNum">Secondary Phone</label>
                    <input type="text" id="customerSecondNum" name="customerSecondNum" value={form.customerSecondNum} onChange={handleChange}
                      className="w-full" />
                  </div>
                  <div className="field-row-stacked col-span-2">
                    <label htmlFor="customerEmail">Email</label>
                    <input type="email" id="customerEmail" name="customerEmail" value={form.customerEmail} onChange={handleChange} required
                      className="w-full" />
                  </div>
                </div>
              </div>

              {/* ── Delivery & Payment ── */}
              <div className="xp-section">
                <div className="xp-section-title">Delivery & Payment</div>
                <div className="grid grid-cols-2 gap-2 xp-delivery-grid">
                  <div className="field-row-stacked col-span-2">
                    <label htmlFor="deliveryMethod">Delivery Method</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2px' }}>
                      {DELIVERY_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={form.deliveryMethod === opt.value}
                          onClick={() => handleChange({ target: { name: 'deliveryMethod', value: opt.value } })}
                          style={cardStyle(form.deliveryMethod === opt.value)}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', fontWeight: 'bold', lineHeight: '1.2' }}>
                            <span>{opt.label}</span>
                            <span style={{ marginLeft: 'auto', fontWeight: 'normal', opacity: 0.95 }}>{getShippingFee(opt.value)}DT</span>
                          </span>
                          <span style={{ fontSize: '8px', opacity: 0.85, lineHeight: '1.2' }}>{opt.tagline}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {form.deliveryMethod === 'HAND_TO_HAND' ? (
                    <div className="field-row-stacked col-span-2">
                      <label htmlFor="deliveryAddress">Proposed Meetup Time & Location</label>
                      <input
                        type="text"
                        id="deliveryAddress"
                        name="deliveryAddress"
                        value={form.deliveryAddress}
                        onChange={handleChange}
                        placeholder="e.g. Saturday 3pm in front of the Saïda Beach gate"
                        className="w-full"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="field-row-stacked col-span-2">
                        <label htmlFor="deliveryAddress">Delivery Address</label>
                        <textarea id="deliveryAddress" name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} required rows={2}
                          className="w-full" style={{ resize: 'vertical' }} />
                      </div>
                      <div className="col-span-2">
                        <LocationSelector
                          gouvernorat={form.gouvernorat}
                          delegation={form.delegation}
                          address={form.deliveryAddress}
                          onChange={(field, value) => handleChange({ target: { name: field, value } })}
                          onAutoDetect={() => setToast({ title: 'Location Detected', message: 'Location auto-detected from your address.' })}
                        />
                      </div>
                    </>
                  )}

                  <div className="field-row-stacked">
                    <label htmlFor="paymentMethod">Payment Method</label>
                    <select id="paymentMethod" name="paymentMethod" value={form.paymentMethod} onChange={handleChange}
                      className="w-full">
                      {form.deliveryMethod === 'RAPID_POSTE' ? (
                        <option value="D17_MANUAL">D17 Bank Transfer</option>
                      ) : (
                        <>
                          <option value="CASH">Cash on Delivery</option>
                          <option value="D17_MANUAL">D17 Bank Transfer</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="field-row-stacked">
                    <label htmlFor="shippingFee">Shipping Fee (TND)</label>
                    <select id="shippingFee" disabled aria-label="Shipping Fee"
                      className="xp-field-readonly w-full">
                      <option>{shippingFee}.00 TND</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* ── Order Summary ── */}
              <div className="xp-section">
                <div className="xp-section-title">Order Summary</div>
                {cartItems.map((item) => (
                  <div key={item.pin_id} className="flex justify-between text-sm py-1" style={{ color: '#000000' }}>
                    <span>{item.label} × {item.quantity}</span>
                    <span>{pairPrice(item.quantity).toFixed(2)} TND</span>
                  </div>
                ))}
                {pairDiscount > 0 && (
                  <div className="flex justify-between text-sm py-1" style={{ color: '#3a8a00' }}>
                    <span>Pair offer (2 for 5 / 4 for 10)</span>
                    <span>−{pairDiscount.toFixed(2)} TND</span>
                  </div>
                )}
                <div className="flex justify-between text-sm py-1" style={{ color: '#000000' }}>
                  <span>Items Subtotal</span>
                  <span>{itemsSubtotal.toFixed(2)} TND</span>
                </div>
                <div className="flex justify-between text-sm py-1" style={{ color: '#000000' }}>
                  <span>Shipping Fee</span>
                  <span>{shippingFee}.00 TND</span>
                </div>
                <div className="border-t border-gray-300 mt-2 pt-2 flex justify-between font-bold" style={{ color: '#000000' }}>
                  <span>Total</span>
                  <span>{(itemsSubtotal + shippingFee).toFixed(2)} TND</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Processing...' : 'Place Order'}
              </button>
            </form>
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

export default Checkout;
