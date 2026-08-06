import { useState, useEffect, useRef } from 'react';
import PinCard from '../components/PinCard';
import * as pinApi from '../api/pinApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Pagination from '../components/Pagination';
import XPToast from '../components/XPToast';

const LIMIT = 20;

const Catalog = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [selectedPackId, setSelectedPackId] = useState('');
  const [packSearch, setPackSearch] = useState('');
  const [packOpen, setPackOpen] = useState(false);
  const packRef = useRef(null);
  const [allTags, setAllTags] = useState([]);
  const [allPacks, setAllPacks] = useState([]);
  const [likedIds, setLikedIds] = useState(new Set());
  const [favoritedIds, setFavoritedIds] = useState(new Set());
  const { user } = useAuth();
  const { addToCart } = useCart();

  useEffect(() => {
    pinApi.getAllTags().then((res) => setAllTags(res.data || [])).catch(() => {});
    pinApi.getAllPacks().then((res) => setAllPacks(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (packRef.current && !packRef.current.contains(e.target)) setPackOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const buildParams = () => {
    const params = { page, limit: LIMIT };
    if (search.trim()) params.search = search.trim();
    if (selectedTagIds.length > 0) params.tag_ids = selectedTagIds.join(',');
    if (selectedPackId) params.pack_id = selectedPackId;
    return params;
  };

  useEffect(() => {
    const fetchPins = async () => {
      setLoading(true);
      try {
        const result = await pinApi.getAllPins(buildParams());
        setPins(result.data || []);
        setTotal(result.total || 0);
        setTotalPages(result.totalPages || 1);
      } catch (err) {
        setToast({ title: 'Error', message: 'Failed to load pins.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchPins();
  }, [page, search, selectedTagIds, selectedPackId]);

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

  const handleLike = async (pin) => {
    const pinId = pin.id ?? pin;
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

  const handleFavorite = async (pin) => {
    const pinId = pin.id ?? pin;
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

  const handleAddToCart = async (pin) => {
    try {
      await addToCart(pin, 1);
    } catch (err) {
      console.error('Add to cart failed:', err.message);
    }
  };

  const toggleTag = (tagId) => {
    setPage(1);
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSearchChange = (e) => {
    setPage(1);
    setSearch(e.target.value);
  };

  const selectPack = (pack) => {
    setPage(1);
    if (pack) {
      setSelectedPackId(String(pack.id));
      setPackSearch(pack.name);
    } else {
      setSelectedPackId('');
      setPackSearch('');
    }
    setPackOpen(false);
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

        /* XP Sunken Viewport */
        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }

        /* XP Pin Card Wrapper */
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

        /* Input Controls Restyling */
        .xp-input {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
          font-family: Tahoma, 'Segoe UI', sans-serif;
          font-size: 11px;
          color: #000000;
          padding: 2px 4px;
          outline: none;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.25)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '56rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <span>📌</span> Catalog Explorer
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" />
              <button aria-label="Maximize" />
              <button aria-label="Close" />
            </div>
          </div>

          <div className="window-body">
            {/* Search + Filters Section */}
            <div className="mb-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Search pins..."
                  className="xp-input w-full"
                />

                {/* Pack Filter Dropdown */}
                <div ref={packRef} className="relative w-64">
                  <input
                    type="text"
                    value={packSearch}
                    onChange={(e) => { setPackSearch(e.target.value); setPackOpen(true); }}
                    onFocus={() => setPackOpen(true)}
                    placeholder="Filter by pack..."
                    className="xp-input w-full"
                  />
                  {selectedPackId && !packOpen && (
                    <div className="absolute right-2 top-1 text-xs text-zinc-500 pointer-events-none">
                      {allPacks.find((p) => p.id === Number(selectedPackId))?.name || ''}
                    </div>
                  )}
                  {packOpen && (
                    <div 
                      className="absolute z-30 w-full mt-1 bg-white border border-gray-400 shadow-md max-h-36 overflow-y-auto"
                      style={{ fontSize: '11px', fontFamily: 'Tahoma, sans-serif' }}
                    >
                      <button
                        type="button"
                        onClick={() => selectPack(null)}
                        className={`w-full text-left px-2 py-1 border-none cursor-pointer ${!selectedPackId ? 'bg-blue-100 font-bold' : 'hover:bg-gray-100'}`}
                      >
                        All Packs
                      </button>
                      {allPacks
                        .filter((p) => !packSearch || p.name.toLowerCase().includes(packSearch.toLowerCase()))
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => selectPack(p)}
                            className={`w-full text-left px-2 py-1 border-none cursor-pointer ${Number(selectedPackId) === p.id ? 'bg-blue-100 font-bold' : 'hover:bg-gray-100'}`}
                          >
                            {p.name}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Tags Filter */}
              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="font-bold mr-1" style={{ fontSize: '11px', color: '#444' }}>Tags:</span>
                  {allTags.map((tag) => {
                    const isSelected = selectedTagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        style={{
                          fontSize: '10px',
                          padding: '1px 3px',
                          fontFamily: "Tahoma, sans-serif",
                          fontWeight: isSelected ? 'bold' : 'normal',
                          backgroundColor: isSelected ? '#376dc5' : undefined,
                          color: isSelected ? '#465fff' : '#000000',
                        }}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Status Line */}
            <div 
              style={{ 
                fontSize: '11px', 
                color: '#444', 
                marginBottom: '3px', 
                display: 'flex', 
                justifyContent: 'space-between',
                padding: '0 2px' 
              }}
            >
              <span>Search Results</span>
              <span>{total} pin(s) found</span>
            </div>

            {/* Main Content Viewport */}
            <div 
              className="xp-viewport" 
              style={{ maxHeight: '48vh', minHeight: '220px', overflowY: 'auto', padding: '6px' }}
            >
              {loading ? (
                <p style={{ fontSize: '12px', padding: '8px', color: '#555' }}>Loading catalog items...</p>
              ) : pins.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px' }}>
                  <p style={{ color: '#444' }}>No pins found matching your filters.</p>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '6px',
                  }}
                >
                  {pins.map((pin) => (
                    <div key={pin.id} className="xp-pin-card-wrapper">
                      <PinCard
                        pin={pin}
                        onLike={user ? handleLike : null}
                        onFavorite={user ? handleFavorite : null}
                        onAddToCart={handleAddToCart}
                        isLiked={likedIds.has(pin.id)}
                        isFavorited={favoritedIds.has(pin.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
              <div className="mt-2 flex justify-center">
                <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
              </div>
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

export default Catalog;