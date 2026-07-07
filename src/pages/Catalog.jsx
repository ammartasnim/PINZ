import { useState, useEffect, useRef } from 'react';
import PinCard from '../components/PinCard';
import * as pinApi from '../api/pinApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Pagination from '../components/Pagination';

const LIMIT = 20;

const Catalog = () => {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
        setError('Failed to load pins.');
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

  if (loading) return <div className="text-zinc-400 p-8">Loading pins...</div>;
  if (error) return <div className="text-red-400 p-8">{error}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Catalog</h1>

      {/* Search + Filters */}
      <div className="mb-6 space-y-3">
        <input
          type="text" value={search} onChange={handleSearchChange}
          placeholder="Search pins..."
          className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 placeholder-zinc-600"
        />

        <div className="flex flex-wrap items-center gap-2">
          {allTags.length > 0 && (
            <>
              <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider mr-1">Tags</span>
              {allTags.map((tag) => (
                <button key={tag.id} onClick={() => toggleTag(tag.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    selectedTagIds.includes(tag.id)
                      ? 'bg-pink-600 border-pink-500 text-white'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}>
                  {tag.name}
                </button>
              ))}
            </>
          )}
        </div>

        <div ref={packRef} className="relative w-full max-w-xs">
          <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-1 block">Pack</span>
          <input type="text" value={packSearch} onChange={(e) => { setPackSearch(e.target.value); setPackOpen(true); }}
            onFocus={() => setPackOpen(true)} placeholder="Search packs..."
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
          {selectedPackId && !packOpen && (
            <div className="absolute right-2 top-[30px] text-xs text-zinc-400 pointer-events-none">
              {allPacks.find((p) => p.id === Number(selectedPackId))?.name || ''}
            </div>
          )}
          {packOpen && (
            <div className="absolute z-20 w-full mt-1 rounded border border-zinc-700 bg-zinc-950 max-h-40 overflow-y-auto">
              <button type="button" onClick={() => selectPack(null)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${!selectedPackId ? 'text-pink-400' : 'text-zinc-400'}`}>
                All Packs
              </button>
              {allPacks.filter((p) => !packSearch || p.name.toLowerCase().includes(packSearch.toLowerCase())).map((p) => (
                <button key={p.id} type="button" onClick={() => selectPack(p)}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${Number(selectedPackId) === p.id ? 'text-pink-400' : 'text-white'}`}>
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {pins.length === 0 ? (
        <p className="text-zinc-500">No pins found matching your filters.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {pins.map((pin) => (
              <PinCard
                key={pin.id}
                pin={pin}
                onLike={user ? handleLike : null}
                onFavorite={user ? handleFavorite : null}
                onAddToCart={handleAddToCart}
                isLiked={likedIds.has(pin.id)}
                isFavorited={favoritedIds.has(pin.id)}
              />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default Catalog;
