import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import * as pinApi from '../api/pinApi';
import * as commentApi from '../api/commentApi';
import { goBackSafe } from '../utils/navigation';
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
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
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
        commentApi.getCommentsByPin(id).then((res) => {
          setComments(res.data || []);
        }).catch(() => setComments([]));
      } catch {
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

  const handleAddComment = async () => {
    if (!user || commentSubmitting) return;
    const content = commentText.trim();
    if (!content) return;
    setCommentSubmitting(true);
    try {
      const res = await commentApi.addComment(id, content);
      setComments((prev) => [{ ...res.data, username: user.username }, ...prev]);
      setCommentText('');
      setToast({ title: 'Comment', message: 'Comment posted.', variant: 'success' });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Could not post comment.', variant: 'error' });
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleEditStart = (c) => {
    setEditingId(c.id);
    setEditText(c.content);
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleEditSave = async () => {
    const content = editText.trim();
    if (!content || commentSubmitting) return;
    setCommentSubmitting(true);
    try {
      await commentApi.editComment(editingId, content);
      setComments((prev) => prev.map((c) => (c.id === editingId ? { ...c, content } : c)));
      handleEditCancel();
      setToast({ title: 'Comment', message: 'Comment updated.', variant: 'success' });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Could not update comment.', variant: 'error' });
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDeleteComment = async (c) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentApi.deleteComment(c.id);
      setComments((prev) => prev.filter((x) => x.id !== c.id));
      setToast({ title: 'Comment', message: 'Comment deleted.', variant: 'success' });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Could not delete comment.', variant: 'error' });
    }
  };

  const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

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

        /* XP-style thin scrollbar for the comment list */
        .xp-scroll::-webkit-scrollbar {
          width: 8px;
        }
        .xp-scroll::-webkit-scrollbar-track {
          background: #ece9d8;
          border-left: 1px solid #d4d0c8;
        }
        .xp-scroll::-webkit-scrollbar-thumb {
          background: #99aab5;
          border: 1px solid #7f9db9;
        }
        .xp-scroll::-webkit-scrollbar-thumb:hover {
          background: #b8c4cf;
        }

        /* Small link-like action buttons on comment rows */
        .comment-action {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 10px !important;
          color: #0000aa !important;
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          text-decoration: underline;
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
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body">
            {/* Main Content Area */}
            <div className="grid grid-cols-2 gap-4">
              {/* Left Column: Image Container */}
              <div className="w-56 h-56 flex items-center justify-center overflow-hidden bg-white border border-gray-400">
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

            {/* Comments Section */}
            <div className="mt-3 pt-2" style={{ borderTop: '1px solid #d4d0c8' }}>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold" style={{ color: '#0a246a' }}>
                  Comments ({comments.length})
                </span>
                <div className="flex-1" style={{ borderTop: '1px solid #d4d0c8' }} />
              </div>

              <div className="mt-1.5 mb-2">
                {user ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(); }}
                      maxLength={500}
                      placeholder="Write a comment..."
                      disabled={commentSubmitting}
                      className="flex-1 px-1 py-0.5 text-xs"
                      style={{
                        fontFamily: "Tahoma, 'Segoe UI', sans-serif",
                        border: '1px solid #7f9db9',
                        background: '#ffffff',
                        color: '#000000',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddComment}
                      className="xp-button"
                      disabled={commentSubmitting || !commentText.trim()}
                    >
                      Post
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px]" style={{ color: '#404040' }}>
                    <Link to="/login" className="text-blue-800 hover:underline">
                      Sign in
                    </Link>
                    {' '}to comment.
                  </p>
                )}
              </div>

              <div className="xp-scroll flex flex-col" style={{ maxHeight: '11rem', overflowY: 'auto', paddingRight: '2px' }}>
                {comments.length === 0 ? (
                  <p className="text-[11px]" style={{ color: '#808080' }}>
                    No comments yet — be the first!
                  </p>
                ) : (
                  comments.map((c) => {
                    const isMine = user && user.id === c.user_id;
                    const isAdmin = user && user.role === 'ADMIN';
                    const isEditing = editingId === c.id;
                    const canEdit = isMine && !isEditing;
                    const canDelete = (isMine || isAdmin) && !isEditing;
                    return (
                      <div
                        key={c.id}
                        className="py-1.5"
                        style={{ borderBottom: '1px solid #ece9d8' }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold" style={{ color: '#000000' }}>
                              {c.username}
                            </span>
                            {c.is_verified_purchase && (
                              <span
                                className="inline-flex items-center px-1 text-[9px]"
                                style={{ color: '#3a7528', background: '#eef9dd', border: '1px solid #8bc274' }}
                              >
                                ✓ Verified purchase
                              </span>
                            )}
                            <span className="text-[10px]" style={{ color: '#808080' }}>
                              {fmtDate(c.created_at)}
                            </span>
                          </div>
                          {(canEdit || canDelete) && (
                            <div className="flex items-center gap-2 ml-2">
                              {canEdit && (
                                <button type="button" className="comment-action" onClick={() => handleEditStart(c)}>
                                  Edit
                                </button>
                              )}
                              {canDelete && (
                                <button type="button" className="comment-action" onClick={() => handleDeleteComment(c)}>
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="flex items-center gap-1 mt-1">
                            <input
                              type="text"
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleEditSave();
                                if (e.key === 'Escape') handleEditCancel();
                              }}
                              maxLength={500}
                              disabled={commentSubmitting}
                              className="flex-1 px-1 py-0.5 text-xs"
                              style={{
                                fontFamily: "Tahoma, 'Segoe UI', sans-serif",
                                border: '1px solid #7f9db9',
                                background: '#ffffff',
                                color: '#000000',
                                outline: 'none',
                              }}
                            />
                            <button type="button" className="xp-button" onClick={handleEditSave} disabled={commentSubmitting || !editText.trim()}>
                              Save
                            </button>
                            <button type="button" className="comment-action" onClick={handleEditCancel}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs mt-0.5 whitespace-pre-wrap" style={{ color: '#000000' }}>
                            {c.content}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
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