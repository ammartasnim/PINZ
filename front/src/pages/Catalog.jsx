import { useState, useEffect, useRef, useMemo } from 'react';
import PinCard from '../components/PinCard';
import * as pinApi from '../api/pinApi';
import { goBackSafe } from '../utils/navigation';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Pagination from '../components/Pagination';
import XPToast from '../components/XPToast';
import pinIcon from '../assets/pin_icon.png';

const LIMIT = 20;

const Catalog = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedPackId, setSelectedPackId] = useState('');
  const [packSearch, setPackSearch] = useState('');
  const [packOpen, setPackOpen] = useState(false);
  const packRef = useRef(null);
  const [allTags, setAllTags] = useState([]);
  const [allPacks, setAllPacks] = useState([]);
  const [tagSearch, setTagSearch] = useState('');
  const [likedIds, setLikedIds] = useState(new Set());
  const [favoritedIds, setFavoritedIds] = useState(new Set());
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTagIds = useMemo(() => {
    const raw = searchParams.get('tag_ids');
    return raw ? raw.split(',').map(Number).filter((n) => !isNaN(n)) : [];
  }, [searchParams]);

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

  useEffect(() => {
    const fetchPins = async () => {
      setLoading(true);
      try {
        const params = { page, limit: LIMIT };
        if (search.trim()) params.search = search.trim();
        if (selectedTagIds.length > 0) params.tag_ids = selectedTagIds.join(',');
        if (selectedPackId) params.pack_id = selectedPackId;
        const result = await pinApi.getAllPins(params);
        setPins(result.data || []);
        setTotalPages(result.totalPages || 1);
      } catch {
        setToast({ title: 'Error', message: 'Failed to load pins.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchPins();
  }, [page, search, selectedTagIds, selectedPackId]);

  useEffect(() => {
    if (!user) {
      const id = setTimeout(() => {
        setLikedIds(new Set());
        setFavoritedIds(new Set());
      }, 0);
      return () => clearTimeout(id);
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
    const next = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter((id) => id !== tagId)
      : [...selectedTagIds, tagId];
    const params = new URLSearchParams(searchParams);
    if (next.length > 0) params.set('tag_ids', next.join(','));
    else params.delete('tag_ids');
    setSearchParams(params, { replace: false });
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

  const clearFilters = () => {
    setSearch('');
    setTagSearch('');
    selectPack(null);
    const params = new URLSearchParams(searchParams);
    params.delete('tag_ids');
    setSearchParams(params, { replace: false });
    setPage(1);
  };

  return (
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        marginTop: '1rem',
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

        /* Force thumbnail images into a full-width 1:1 square */
        .xp-pin-card-wrapper img.xp-pin-thumb {
          width: 100% !important;
          height: auto !important;
          aspect-ratio: 1 / 1 !important;
          object-fit: cover !important;
          max-height: none !important;
          display: block;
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

        /* XP Tag Chips (matches admin .xp-chip) */
        .xp-chip {
          display: inline-flex;
          align-items: center;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 10px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 1px 8px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          box-shadow: none;
        }
        .xp-chip:hover {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
        .xp-chip-selected {
          background: #316ac5 !important;
          color: #ffffff !important;
          border-color: #0b5394;
          box-shadow: none;
        }

        /* XP Small Button (matches admin .xp-btn-sm) */
        .xp-btn-sm {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 10px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 1px 6px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          text-decoration: none;
          box-shadow: none;
        }
        .xp-btn-sm:hover:not(:disabled) {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '52rem', height: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={pinIcon} alt="" className="h-4 w-4" /> Catalog Explorer
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            {/* Search + Filters Section */}
            <div className="mb-1 space-y-1">
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={search}
                    onChange={handleSearchChange}
                    placeholder="Search pins..."
                    className="xp-input w-full"
                    style={{ paddingRight: '22px' }}
                  />
                  {/* Clear Filters (overlayed on the search input) */}
                  {(search.trim() || tagSearch.trim() || selectedPackId || selectedTagIds.length > 0) && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="xp-btn-sm"
                      style={{
                        position: 'absolute',
                        right: '3px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '4rem',
                        height: '16px',
                        padding: 0,
                        fontSize: '10px',
                        lineHeight: 0.9,
                        justifyContent: 'center',
                      }}
                      title="Clear search, pack and tag filters"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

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
                <div
                  className="flex items-center gap-1"
                  style={{ overflowX: 'auto', whiteSpace: 'nowrap', paddingBottom: '4px' }}
                >
                  {/* <span className="font-bold mr-1" style={{ fontSize: '11px', color: '#444' }}>Tags:</span> */}
                  <input
                    type="text"
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    placeholder="Search tags..."
                    className="xp-input"
                    style={{ width: '5rem', height: '1.6rem', padding: '1px 5px', fontSize: '10px' }}
                  />
                  {allTags
                    .filter((t) => !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase()))
                    .map((tag) => {
                      const isSelected = selectedTagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={() => toggleTag(tag.id)}
                          className={`xp-chip ${isSelected ? 'xp-chip-selected' : ''}`}
                        >
                          {tag.name}
                        </button>
                      );
                    })}
                  {tagSearch.trim() && allTags.filter((t) => !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase())).length === 0 && (
                    <span style={{ fontSize: '10px', color: '#555' }}>No tags match &ldquo;{tagSearch}&rdquo;</span>
                  )}
                </div>
              )}
            </div>

            {/* Status Line */}
            <div 
              style={{ 
                fontSize: '11px', 
                color: '#444', 
                marginBottom: '2px', 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0 2px' 
              }}
            >
              <span>Search Results</span>
              <button
                type="button"
                onClick={() => navigate('/custom-pin')}
                className="xp-btn-sm"
                title="Create a custom pin from your own image"
              >
                Create Custom Pin
              </button>
            </div>

            {/* Main Content Viewport */}
            <div 
              className="xp-viewport" 
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}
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
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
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