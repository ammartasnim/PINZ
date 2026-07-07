import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const Cart = () => {
  const { cartItems, cartCount, cartTotal, updateQuantity, removeFromCart, loading } = useCart();

  if (loading) return <div className="text-zinc-400 p-8">Loading cart...</div>;

  return (
    <div className="text-white max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Shopping Cart ({cartCount})</h1>

      {cartItems.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">
          <p className="text-lg mb-2">Your cart is empty.</p>
          <Link to="/catalog" className="text-pink-500 hover:underline">Browse the catalog</Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {cartItems.map((item) => (
              <div key={item.pin_id} className="flex items-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900 p-3">
                <Link to={`/pins/${item.pin_id}`} className="shrink-0">
                  <div className="w-16 h-16 rounded bg-zinc-800 flex items-center justify-center text-2xl overflow-hidden">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt={item.label} className="w-full h-full object-cover" />
                    ) : '📌'}
                  </div>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/pins/${item.pin_id}`} className="font-medium truncate block hover:text-pink-500">
                    {item.label}
                  </Link>
                  <p className="text-pink-400 text-sm">{Number(item.price).toFixed(2)} TND each</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.pin_id, item.quantity - 1)}
                    className="w-8 h-8 rounded bg-zinc-800 text-white hover:bg-zinc-700"
                  >−</button>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.pin_id, item.quantity + 1)}
                    className="w-8 h-8 rounded bg-zinc-800 text-white hover:bg-zinc-700"
                  >+</button>
                </div>
                <p className="w-20 text-right font-medium">{Number(item.item_total ?? item.price * item.quantity).toFixed(2)} TND</p>
                <button
                  onClick={() => removeFromCart(item.pin_id)}
                  className="text-zinc-500 hover:text-red-400 text-sm"
                >✕</button>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-4">
            <p className="text-xl font-bold">Total: {cartTotal.toFixed(2)} TND</p>
            <Link
              to="/checkout"
              className="rounded bg-pink-600 px-6 py-2 font-medium text-white hover:bg-pink-500"
            >
              Proceed to Checkout
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
