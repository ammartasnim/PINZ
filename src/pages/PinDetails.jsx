import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as pinApi from '../api/pinApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import XPToast from '../components/XPToast';
import heartsImg from '../assets/Hearts.png';
import favoritesImg from '../assets/Favorites.png';
import cartImg from '../assets/cart.png';

const PinDetails = () => {
  const { id } = useParams();
  const [pin, setPin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [tags, setTags] = useState([]);
  const { user } = useAuth();
  const { addToCart } = useCart();

  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await pinApi.getPinDetails(id);
        setPin(result.data);
        if (user) {
          pinApi.getMyLikedPins().then((res) => {
            const ids = (res.data?.pins || []).map((p) => p.id);
            setIsLiked(ids.includes(Number(id)));
          }).catch(() => {});
          pinApi.getMyFavorites().then((res) => {
            const ids = (res.data?.pins || []).map((p) => p.id);
            setIsFavorited(ids.includes(Number(id)));
          }).catch(() => {});
        }
        pinApi.getTagsByPin(id).then((res) => {
          setTags(res.data || []);
        }).catch(() => {});
      } catch (err) {
        setToast({ title: 'Error', message: 'Pin not found.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id, user]);

  const handleLike = async () => {
    if (!user) return;
    try {
      const res = await pinApi.togglePinLike(id);
      setIsLiked(res.data.isLiked);
    } catch (err) {
      console.error('Like failed:', err.message);
    }
  };

  const handleFavorite = async () => {
    if (!user) return;
    try {
      const res = await pinApi.togglePinFavorite(id);
      setIsFavorited(res.data.isFavorited);
    } catch (err) {
      console.error('Favorite failed:', err.message);
    }
  };

  const handleAddToCart = async () => {
    try {
      await addToCart(pin, 1);
    } catch (err) {
      console.error('Add to cart failed:', err.message);
    }
  };

  if (loading) return <div className="text-zinc-400 p-8">Loading pin...</div>;
  if (!pin) return null;

  return (
    <div className="text-white max-w-3xl mx-auto">
      <Link to="/catalog" className="text-pink-500 hover:underline text-sm">&larr; Back to catalog</Link>
      <div className="mt-4 grid md:grid-cols-2 gap-8">
        <div className="aspect-square bg-zinc-800 rounded-lg flex items-center justify-center text-6xl">
          {pin.thumbnail ? (
            <img src={pin.thumbnail} alt={pin.label} className="w-full h-full object-cover rounded-lg" />
          ) : (
            '📌'
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold">{pin.label}</h1>
          <p className="text-pink-400 text-2xl font-bold mt-2">{Number(pin.price).toFixed(2)} TND</p>
          {pin.description && <p className="text-zinc-400 mt-4">{pin.description}</p>}
          {tags.length > 0 && (
            <div className="mt-4 flex gap-2 flex-wrap">
              {tags.map((t) => (
                <span key={t.id} className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-sm">{t.name}</span>
              ))}
            </div>
          )}
          <div className="mt-6 flex gap-2">
            {user && (
              <>
                <button
                  onClick={handleLike}
                  className={`px-4 py-2 rounded text-sm font-medium inline-flex items-center gap-1 ${isLiked ? 'bg-pink-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
                >
                  <img src={heartsImg} alt="" className="h-4 w-4" />
                  {isLiked ? 'Liked' : 'Like'}
                </button>
                <button
                  onClick={handleFavorite}
                  className={`px-4 py-2 rounded text-sm font-medium inline-flex items-center gap-1 ${isFavorited ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
                >
                  <img src={favoritesImg} alt="" className="h-4 w-4" />
                  {isFavorited ? 'Saved' : 'Save'}
                </button>
              </>
            )}
            <button
              onClick={handleAddToCart}
              className="px-4 py-2 rounded text-sm font-medium inline-flex items-center gap-1 bg-pink-600 text-white hover:bg-pink-500"
            >
              <img src={cartImg} alt="" className="h-4 w-4" />
              Add to Cart
            </button>
            {!user && (
              <Link to="/login" className="text-pink-500 hover:underline text-sm ml-2 self-center">Sign in to like or save</Link>
            )}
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

export default PinDetails;
