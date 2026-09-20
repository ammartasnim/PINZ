import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomPins } from '../api/pinApi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import XPToast from '../components/XPToast';
import pinIcon from '../assets/pin_icon.png';
import { UNIT_PRICE, pairPrice } from '../utils/pricing';

const LIMIT = 10;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const CustomPin = () => {
  const navigate = useNavigate();
  const { addToCart, showCartToast } = useCart();
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    const invalid = selected.filter((f) => !ALLOWED_TYPES.includes(f.type) || f.size > MAX_FILE_SIZE);
    if (invalid.length > 0) {
      setToast({ title: 'Invalid File(s)', message: `${invalid.length} file(s) skipped — only PNG, JPG, JPEG or WEBP images up to 10 MB each.`, variant: 'error' });
    }
    const good = selected.filter((f) => ALLOWED_TYPES.includes(f.type) && f.size <= MAX_FILE_SIZE);

    const room = LIMIT - files.length;
    if (room <= 0) {
      setToast({ title: 'Limit Reached', message: `You can add up to ${LIMIT} images at once.`, variant: 'error' });
      return;
    }
    const next = good.slice(0, room);
    if (good.length > room) {
      setToast({ title: 'Limit Reached', message: `Only ${room} more image(s) added (max ${LIMIT}).`, variant: 'error' });
    }
    if (next.length === 0) return;
    setFiles((prev) => [...prev, ...next]);
    setPreviews((prev) => [...prev, ...next.map((f) => URL.createObjectURL(f))]);
  };

  const removeFile = (idx) => {
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[idx]);
      return prev.filter((_, i) => i !== idx);
    });
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const goCatalog = () => navigate('/catalog');

  const handleConfirm = async () => {
    if (files.length === 0 || submitting) return;
    setSubmitting(true);
    setToast(null);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));
      if (user?.username) formData.append('username', user.username);
      const res = await createCustomPins(formData);
      const pins = res.data || [];
      if (pins.length === 0) throw new Error('No pins were created.');
      for (const pin of pins) {
        await addToCart(pin, 1, { silent: true });
      }
      showCartToast('Added to Cart', `${pins.length} pin(s) saved in the cart.`);
      previews.forEach((p) => URL.revokeObjectURL(p));
      navigate('/cart');
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to create your pins. Please try again.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const total = pairPrice(files.length);

  const guest = !user;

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
        .title-bar { display: flex; align-items: center; padding: 3px 6px; }
        .title-bar-controls { display: flex; align-items: center; gap: 2px; }
        .title-bar-controls button { margin: 1px 0; }
        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }
        .xp-cp-thumb {
          width: 72px;
          height: 72px;
          object-fit: cover;
          border: 1px solid #7f9db9;
          background: #fff;
          display: block;
        }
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
          box-shadow: none;
          text-decoration: none;
        }
        .xp-btn-sm:hover:not(:disabled) {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
      `}</style>

      <div style={{ transform: 'scale(1.5)', transformOrigin: 'center center' }}>
        <div className="window" style={{ width: '40rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={pinIcon} alt="" className="h-4 w-4" /> Create Custom Pin
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={goCatalog} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={goCatalog} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <div className="xp-section-title" style={{ fontSize: '11px', fontWeight: 'bold', marginBottom: '4px' }}>
              Upload your design(s)
            </div>
            <p style={{ fontSize: '11px', color: '#444', margin: '0 0 6px', lineHeight: 1.4 }}>
              Pick one or more images for custom pins. Accepted formats: PNG, JPG, JPEG, WEBP. Max size: 10 MB each · up to {LIMIT} images. <br></br>
              Your pins stay private (out of the public catalog) and are added straight to your cart.
            </p>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '8px', cursor: 'pointer' }}>
              <input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={handleFiles} hidden />
              <span className="xp-btn-sm">Choose Images…</span>
              <span style={{ fontSize: '10px', color: '#555' }}>{files.length}/{LIMIT} selected</span>
            </label>

            <div className="xp-viewport" style={{ minHeight: '6rem', padding: '6px', marginBottom: '8px' }}>
              {previews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', fontSize: '11px', color: '#555' }}>
                  No images chosen yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {previews.map((src, idx) => (
                    <div key={src} style={{ position: 'relative' }}>
                      <img src={src} alt={`Design ${idx + 1}`} className="xp-cp-thumb" />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        title="Remove"
                        className="xp-btn-sm"
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          width: '16px',
                          height: '16px',
                          padding: 0,
                          justifyContent: 'center',
                          lineHeight: 1,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="xp-info" style={{ fontSize: '11px', color: '#000', background: '#ece9d8', border: '1px solid #d4d0c8', padding: '6px', marginBottom: '10px' }}>
              <span className="font-bold">{UNIT_PRICE} TND</span> for 1 pin · <span className="font-bold">{pairPrice(2)} TND</span> for 2 pins
              {files.length > 0 && <> — <span className="font-bold">{total} TND</span> for your {files.length} pin(s)</>}
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" onClick={handleConfirm} disabled={submitting || files.length === 0 || guest} title={guest ? 'login to submit custom images' : undefined} className="xp-btn">
                {submitting ? 'Saving…' : 'Confirm'}
              </button>
              <button type="button" onClick={goCatalog} disabled={submitting} className="xp-btn">Cancel</button>
              {submitting && (
                <span style={{ fontSize: '10px', color: '#999', alignSelf: 'center' }}>
                  checking images.. may take a few seconds
                </span>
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

export default CustomPin;