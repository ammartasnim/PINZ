import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import * as pinApi from '../api/pinApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import XPToast from '../components/XPToast';
import heartsImg from '../assets/Hearts.png';
import favoritesImg from '../assets/Favorites.png';
import cartImg from '../assets/cart.png';
import pinIcon from '../assets/pin icon.png';

const PinDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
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

  if (loading) {
    return (
      <div className="xp-scope flex items-center justify-center h-[calc(100dvh-6rem)]">
        <div className="window" style={{ width: '20rem', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
          <div className="title-bar">
            <div className="title-bar-text">Item Viewer</div>
          </div>
          <div className="window-body text-xs p-4 text-gray-700">
            Loading pin details...
          </div>
        </div>
      </div>
    );
  }

  if (!pin) return null;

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

        /* Standardized XP Button Style */
        .xp-button {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: normal !important;
          color: #000000 !important;
          padding: 3px 10px !important;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '42rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={pinIcon} alt="" className="h-4 w-4" />{pin.label}
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => navigate(-1)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" onClick={() => navigate(-1)} />
            </div>
          </div>

          <div className="window-body">
            {/* Main Content Area */}
            <div className="grid grid-cols-2 gap-4">
              {/* Left Column: Image Container */}
              <div className="w-full aspect-square flex items-center justify-center overflow-hidden bg-white border border-gray-400">
                {pin.thumbnail ? (
                  <img 
                    src={pin.thumbnail} 
                    alt={pin.label} 
                    className="w-full h-full object-cover block" 
                  />
                ) : (
                  <img src={pinIcon} alt={pin.label} className="w-12 h-12" />
                )}
              </div>

              {/* Right Column: Information & Actions */}
              <div className="flex flex-col justify-between text-black">
                <div>
                  <h1 
                    className="text-base font-bold m-0 leading-tight" 
                    style={{ color: '#000000' }}
                  >
                    {pin.label}
                  </h1>

                  <p className="text-sm font-bold mb-3" style={{ color: '#000000' }}>
                    {Number(pin.price).toFixed(2)} TND
                  </p>

                  {/* Description */}
                  {pin.description && (
                    <p className="text-xs leading-normal mb-3" style={{ color: '#000000' }}>
                      {pin.description}
                    </p>
                  )}

                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 items-center mt-2">
                      <span className="text-xs font-bold" style={{ color: '#333333' }}>Tags:</span>
                      {tags.map((t) => (
                        <Link
                          key={t.id}
                          to={`/catalog?tag_ids=${t.id}`}
                          className="text-[10px] bg-gray-200 border border-gray-400 px-1.5 py-0.5 rounded-sm cursor-pointer hover:bg-gray-300 hover:border-gray-500 no-underline"
                          style={{ color: '#000000' }}
                        >
                          {t.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions Row: Fully Centered Horizontal Wrapper */}
                <div className="w-full mt-4 mb-3 flex items-center justify-center gap-2">
                  {user && (
                    <>
                      <button
                        type="button"
                        onClick={handleLike}
                        className="xp-button"
                      >
                        <img src={heartsImg} alt="" className="h-3.5 w-3.5" />
                        {isLiked ? 'Liked' : 'Like'}
                      </button>

                      <button
                        type="button"
                        onClick={handleFavorite}
                        className="xp-button"
                      >
                        <img src={favoritesImg} alt="" className="h-3.5 w-3.5" />
                        {isFavorited ? 'Saved' : 'Save'}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="xp-button"
                  >
                    <img src={cartImg} alt="" className="h-3.5 w-3.5" />
                    Add to Cart
                  </button>

                  {!user && (
                    <Link to="/login" className="text-blue-800 text-[11px] hover:underline">
                      Sign in to like/save
                    </Link>
                  )}
                </div>
              </div>
            </div>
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