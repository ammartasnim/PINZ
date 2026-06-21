import { useState, useEffect } from 'react';
import PinCard from '../components/PinCard';
import * as pinApi from '../api/pinApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Catalog = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [likedIds, setLikedIds] = useState(new Set());
  const [favoritedIds, setFavoritedIds] = useState(new Set());
  const { user } = useAuth();
  const { addItem } = useCart();

  useEffect(() => {
    const fetchPins = async () => {
      try {
        const result = await pinApi.getAllPins();
        setPins(result.data || []);
      } catch (err) {
        setError('Failed to load pins.');
      } finally {
        setLoading(false);
      }
    };
    fetchPins();
  }, []);

  useEffect(() => {
    if (!user) {
      setLikedIds(new Set());
      setFavoritedIds(new Set());
      return;
    }
    pinApi.getMyLikedPins().then((res) => {
      const ids = (res.data?.pins || []).map((p) => p.id);
      setLikedIds(new Set(ids));
    }).catch(() => {});
    pinApi.getMyFavorites().then((res) => {
      const ids = (res.data?.pins || []).map((p) => p.id);
      setFavoritedIds(new Set(ids));
    }).catch(() => {});
  }, [user]);

  const handleLike = async (pinId) => {
    if (!user) return;
    try {
      const res = await pinApi.togglePinLike(pinId);
      if (res.data.isLiked) {
        setLikedIds((prev) => new Set(prev).add(pinId));
      } else {
        setLikedIds((prev) => { const next = new Set(prev); next.delete(pinId); return next; });
      }
    } catch (err) {
      console.error('Like failed:', err.message);
    }
  };

  const handleFavorite = async (pinId) => {
    if (!user) return;
    try {
      const res = await pinApi.togglePinFavorite(pinId);
      if (res.data.isFavorited) {
        setFavoritedIds((prev) => new Set(prev).add(pinId));
      } else {
        setFavoritedIds((prev) => { const next = new Set(prev); next.delete(pinId); return next; });
      }
    } catch (err) {
      console.error('Favorite failed:', err.message);
    }
  };

  const handleAddToCart = async (pinId) => {
    if (!user) return;
    try {
      await addItem(pinId, 1);
    } catch (err) {
      console.error('Add to cart failed:', err.message);
    }
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading pins...</div>;
  if (error) return <div className="text-red-400 p-8">{error}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Catalog</h1>
      {pins.length === 0 ? (
        <p className="text-zinc-500">No pins available yet.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {pins.map((pin) => (
            <PinCard
              key={pin.id}
              pin={pin}
              onLike={user ? handleLike : null}
              onFavorite={user ? handleFavorite : null}
              onAddToCart={user ? handleAddToCart : null}
              isLiked={likedIds.has(pin.id)}
              isFavorited={favoritedIds.has(pin.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Catalog;
