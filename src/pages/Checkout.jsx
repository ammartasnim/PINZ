import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import * as orderApi from '../api/orderApi';
import LocationSelector from '../components/LocationSelector';
import XPToast from '../components/XPToast';

const pairPrice = (q) => Math.floor(q / 2) * 5 + (q % 2) * 3;

const Checkout = () => {
  const { cartItems, cartTotal, clearCart, loading: cartLoading } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const getShippingFee = (method) => {
    if (method === 'RAPID_POSTE') return 5;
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
    if (user) {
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
    }
  }, [user]);

  const shippingFee = getShippingFee(form.deliveryMethod);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'deliveryMethod') {
      setForm((prev) => ({
        ...prev,
        deliveryMethod: value,
        paymentMethod: value === 'RAPID_POSTE' && prev.paymentMethod === 'CASH' ? 'D17_MANUAL' : prev.paymentMethod,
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
        gouvernorat: form.gouvernorat,
        delegation: form.delegation,
        items: cartItems.map((i) => ({ pinId: i.pin_id, quantity: i.quantity })),
        orderSource: 'WEBSITE',
        paymentMethod: form.paymentMethod,
      };

      const res = await orderApi.createOrder(payload);
      const { order, payment, redirectUrl, paymentInstructions } = res.data;

      await clearCart();

      navigate('/order-confirmation', {
        state: { order, payment, redirectUrl, paymentInstructions, paymentMethod: form.paymentMethod },
      });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Checkout failed. Please try again.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (cartLoading) return <div className="text-zinc-400 p-8">Loading cart...</div>;
  if (cartItems.length === 0) {
    return (
      <div className="text-center py-16 text-zinc-500">
        <p className="text-lg mb-2">Your cart is empty.</p>
        <Link to="/catalog" className="text-pink-500 hover:underline">Browse the catalog</Link>
      </div>
    );
  }

  return (
    <div className="text-white max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
          <h2 className="font-semibold mb-3">Shipping Information</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Full Name</label>
              <input type="text" name="customerName" value={form.customerName} onChange={handleChange} required
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Phone</label>
              <input type="text" name="customerNumber" value={form.customerNumber} onChange={handleChange} required
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Secondary Phone</label>
              <input type="text" name="customerSecondNum" value={form.customerSecondNum} onChange={handleChange}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Email</label>
              <input type="email" name="customerEmail" value={form.customerEmail} onChange={handleChange} required
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <LocationSelector
              gouvernorat={form.gouvernorat}
              delegation={form.delegation}
              address={form.deliveryAddress}
              onChange={(field, value) => handleChange({ target: { name: field, value } })}
            />
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Delivery Address</label>
              <textarea name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} required rows={2}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
          <h2 className="font-semibold mb-3">Delivery & Payment</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Delivery Method</label>
              <select name="deliveryMethod" value={form.deliveryMethod} onChange={handleChange}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500">
                <option value="RAPID_POSTE">Rapid Poste</option>
                <option value="DELIVERY_SERVICE">Delivery Service</option>
                <option value="PERSONAL_DELIVERY">Personal Delivery</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Shipping Fee (TND)</label>
              <div className="w-full rounded border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-white text-sm">
                {shippingFee}.00 TND
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Payment Method</label>
              <select name="paymentMethod" value={form.paymentMethod} onChange={handleChange}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500">
                {form.deliveryMethod === 'RAPID_POSTE' ? (
                  <>
                    <option value="D17_MANUAL">D17 Bank Transfer</option>
                    <option value="KONNECT">Konnect Card Payment</option>
                  </>
                ) : (
                  <>
                    <option value="CASH">Cash on Delivery</option>
                    <option value="D17_MANUAL">D17 Bank Transfer</option>
                    <option value="KONNECT">Konnect Card Payment</option>
                  </>
                )}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-6">
          <h2 className="font-semibold mb-3">Order Summary</h2>
          {cartItems.map((item) => (
            <div key={item.pin_id} className="flex justify-between text-sm py-1">
              <span>{item.label} × {item.quantity}</span>
              <span>{pairPrice(item.quantity)}.00 TND</span>
            </div>
          ))}
          <div className="border-t border-zinc-800 mt-2 pt-2 flex justify-between font-bold">
            <span>Total</span>
            <span className="text-pink-400">{(cartTotal + shippingFee).toFixed(2)} TND</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-pink-600 py-3 font-medium text-white hover:bg-pink-500 disabled:opacity-50"
        >
          {submitting ? 'Processing...' : `Place Order — ${(cartTotal + shippingFee).toFixed(2)} TND`}
        </button>
      </form>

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
