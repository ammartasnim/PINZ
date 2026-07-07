import { useLocation, Link } from 'react-router-dom';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const { order, payment, redirectUrl, paymentInstructions, paymentMethod } = state || {};

  if (!order) {
    return (
      <div className="text-center py-16 text-zinc-500">
        <p className="text-lg mb-2">No order information found.</p>
        <Link to="/catalog" className="text-pink-500 hover:underline">Browse the catalog</Link>
      </div>
    );
  }

  return (
    <div className="text-white max-w-xl mx-auto text-center">
      <div className="text-5xl mb-4">🎉</div>
      <h1 className="text-2xl font-bold mb-2">Order Placed!</h1>
      <p className="text-zinc-400 mb-6">Order #{order.id}</p>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4 text-left">
        <p className="text-sm text-zinc-400">Total: <span className="text-white font-bold">{Number(order.total).toFixed(2)} TND</span></p>
        <p className="text-sm text-zinc-400">Payment: <span className="text-white">{paymentMethod}</span></p>
        <p className="text-sm text-zinc-400">Status: <span className="text-amber-400">{order.order_status}</span></p>
      </div>

      {paymentMethod === 'KONNECT' && redirectUrl && (
        <div className="rounded-lg border border-blue-800 bg-blue-900/20 p-4 mb-4">
          <p className="text-sm mb-3">Redirecting you to Konnect to complete payment.</p>
          <a
            href={redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded bg-blue-600 px-6 py-2 font-medium text-white hover:bg-blue-500"
          >
            Pay with Konnect
          </a>
        </div>
      )}

      {paymentMethod === 'D17_MANUAL' && (
        <div className="rounded-lg border border-amber-800 bg-amber-900/20 p-4 mb-4">
          <p className="text-sm text-zinc-300">{paymentInstructions || 'Please transfer the total to our D17 account.'}</p>
        </div>
      )}

      <div className="flex gap-3 justify-center mt-4">
        <Link to="/catalog" className="text-pink-500 hover:underline">Continue Shopping</Link>
        {order.user_id && (
          <Link to="/orders" className="text-pink-500 hover:underline">View My Orders</Link>
        )}
      </div>
    </div>
  );
};

export default OrderConfirmation;
