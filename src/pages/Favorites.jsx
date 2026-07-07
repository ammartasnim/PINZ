import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PinCard from '../components/PinCard';
import * as pinApi from '../api/pinApi';
import { useCart } from '../context/CartContext';

const Favorites = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await pinApi.getMyFavorites();
        setPins(res.data?.pins || []);
      } catch (err) {
        setError('Failed to load wishlist.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const handleRemove = async (pin) => {
    const pinId = pin.id ?? pin;
    try {
      await pinApi.togglePinFavorite(pinId);
      setPins((prev) => prev.filter((p) => p.id !== pinId));
    } catch (err) {
      console.error('Failed to remove from wishlist:', err.message);
    }
  };

  const handleAddToCart = async (pin) => {
    try {
      await addToCart(pin, 1);
    } catch (err) {
      console.error('Add to cart failed:', err.message);
    }
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading wishlist...</div>;
  if (error) return <div className="text-red-400 p-8">{error}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">My Wishlist</h1>
      {pins.length === 0 ? (
        <div className="text-zinc-500 text-center py-16">
          <p className="text-lg mb-2">Your wishlist is empty.</p>
          <Link to="/catalog" className="text-pink-500 hover:underline">Browse the catalog</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {pins.map((pin) => (
            <PinCard
              key={pin.id}
              pin={pin}
              onFavorite={handleRemove}
              onAddToCart={handleAddToCart}
              isFavorited={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
