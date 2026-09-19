import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PinCard from '../components/PinCard';
import Pagination from '../components/Pagination';
import * as pinApi from '../api/pinApi';
import { goBackSafe } from '../utils/navigation';
import { useCart } from '../context/CartContext';
import XPToast from '../components/XPToast';
import favIcon from '../assets/Internet Hearts.png';

const LIMIT = 20;

const Favorites = () => {
  const navigate = useNavigate();
  const [pins, setPins] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [likedIds, setLikedIds] = useState(() => new Set());
  const { addToCart } = useCart();

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await pinApi.getMyFavorites({ page, limit: LIMIT });
        setPins(res.data?.pins || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch {
        setToast({ title: 'Error', message: 'Failed to load wishlist.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [page]);

  const handleRemove = async (pin) => {
    const pinId = pin.id ?? pin;
    try {
      await pinApi.togglePinFavorite(pinId);
      setPins((prev) => prev.filter((p) => p.id !== pinId));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      console.error('Failed to remove from wishlist:', err.message);
    }
  };

  const handleLike = async (pin) => {
    const pinId = pin.id ?? pin;
    try {
      const res = await pinApi.togglePinLike(pinId);
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (res.data?.isLiked) next.add(pinId);
        else next.delete(pinId);
        return next;
      });
    } catch (err) {
      console.error('Like toggle failed:', err.message);
    }
  };

  const handleAddToCart = async (pin) => {
    try {
      await addToCart(pin, 1);
    } catch (err) {
      console.error('Add to cart failed:', err.message);
    }
  };

  return (
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <style>{`
        /* XP Explorer Title Bar Controls */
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

        /* XP Card Item Wrapper */
        .xp-pin-card-wrapper {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 4px;
          border-radius: 2px;
          transition: background 0.1s ease;
          font-size: 11px;
        }
        .xp-pin-card-wrapper:hover {
          background: #e1e8f5;
          border-color: #316ac5;
        }

        /* Force thumbnail images into a full-width 1:1 square */
        .xp-pin-card-wrapper img.xp-pin-thumb {
          width: 100% !important;
          height: auto !important;
          aspect-ratio: 1 / 1 !important;
          object-fit: cover !important;
          max-height: none !important;
          display: block;
        }

        /* Dark / Black, regular non-bold Tahoma button text */
        .xp-pin-card-wrapper button {
          color: #000000 !important;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-weight: 400 !important;
          font-size: 10px;
          padding: 2px 6px;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '52rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={favIcon} alt="" className="h-4 w-4" />
              My Wishlist
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div 
              style={{ 
                fontFamily: 'Tahoma, sans-serif',
                fontSize: '11px', 
                color: '#444', 
                marginBottom: '3px',
                marginTop: '-3px', 
                display: 'flex', 
                justifyContent: 'space-between',
                padding: '0 2px' 
              }}
            >
              <span>Saved Items</span>
              <span>{total} pin(s)</span>
            </div>

            <div 
              className="xp-viewport" 
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}
            >
              {loading ? (
                <p style={{ fontFamily: 'Tahoma, sans-serif', fontSize: '12px', padding: '8px', color: '#555' }}>Loading wishlist...</p>
              ) : pins.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px', fontFamily: 'Tahoma, sans-serif' }}>
                  <p style={{ marginBottom: '8px', color: '#444' }}>Your wishlist is empty.</p>
                  <Link to="/catalog" style={{ color: '#0000ee', textDecoration: 'underline' }}>
                    Browse the catalog
                  </Link>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: '6px',
                  }}
                >
                  {pins.map((pin) => (
                    <div key={pin.id} className="xp-pin-card-wrapper">
                      <PinCard
                        pin={pin}
                        onLike={handleLike}
                        onFavorite={handleRemove}
                        onAddToCart={handleAddToCart}
                        isLiked={likedIds.has(pin.id)}
                        isFavorited={true}
                      />
                    </div>
                  ))}
                </div>
              )}

              {!loading && totalPages > 1 && (
                <div className="mt-2">
                  <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                </div>
              )}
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

export default Favorites;