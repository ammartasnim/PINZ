import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as notifApi from '../api/notificationApi';
import { goBackSafe } from '../utils/navigation';
import XPToast from '../components/XPToast';
import tipImg from '../assets/Tip of the day.png';

const defaultPrefs = {
  email_on_order_update: false,
  site_on_order_update: true,
  email_on_new_pin: false,
  site_on_new_pin: true,
  email_on_offers: false,
  site_on_offers: true,
};

const groups = [
  {
    title: 'Order updates',
    keys: [
      { key: 'site_on_order_update', label: 'Site (in-app notifications)' },
      { key: 'email_on_order_update', label: 'Email' },
    ],
  },
  {
    title: 'New pins',
    keys: [
      { key: 'site_on_new_pin', label: 'Site (in-app notifications)' },
      { key: 'email_on_new_pin', label: 'Email' },
    ],
  },
  {
    title: 'Offers',
    keys: [
      { key: 'site_on_offers', label: 'Site (in-app notifications)' },
      { key: 'email_on_offers', label: 'Email' },
    ],
  },
];

const NotificationPreferences = () => {
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const navTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await notifApi.getMyPreferences();
        const p = result.data?.preferences || {};
        if (cancelled) return;
        setPrefs({
          email_on_order_update: !!p.email_on_order_update,
          site_on_order_update: !!p.site_on_order_update,
          email_on_new_pin: !!p.email_on_new_pin,
          site_on_new_pin: !!p.site_on_new_pin,
          email_on_offers: !!p.email_on_offers,
          site_on_offers: !!p.site_on_offers,
        });
      } catch (error) {
        if (cancelled) return;
        setToast({ variant: 'error', title: 'Load failed', message: error?.message || 'Could not load preferences.' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await notifApi.updateMyPreferences({
        email_on_order_update: prefs.email_on_order_update,
        site_on_order_update: prefs.site_on_order_update,
        email_on_new_pin: prefs.email_on_new_pin,
        site_on_new_pin: prefs.site_on_new_pin,
        email_on_offers: prefs.email_on_offers,
        site_on_offers: prefs.site_on_offers,
      });
      setToast({ variant: 'success', title: 'Preferences saved', message: 'Your notification settings were updated.' });
      navTimerRef.current = setTimeout(() => navigate('/notifications', { replace: true }), 800);
    } catch (error) {
      setToast({ variant: 'error', title: 'Save failed', message: error?.message || 'Could not save preferences.' });
    } finally {
      setSaving(false);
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
        fontFamily: "Tahoma, 'Segoe UI', sans-serif",
      }}
    >
      <style>{`
        .pref-title-bar {
          display: flex;
          align-items: center;
          padding: 3px 6px;
        }
        .pref-title-bar-controls {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .pref-title-bar-controls button {
          margin: 1px 0;
        }
        .pref-group {
          background: #fff;
          border: 1px solid #7f9db9;
          padding: 6px 8px;
          border-radius: 2px;
        }
        .pref-group-title {
          font-size: 11px;
          font-weight: bold;
          color: #000;
          margin: 0 0 4px 0;
          padding-bottom: 2px;
          border-bottom: 1px solid #d4d0c8;
        }
        .pref-check {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 2px 0;
          cursor: pointer;
          font-size: 11px;
          color: #000;
          user-select: none;
        }
        /* Override xp.css's hidden/native-hidden checkbox styles to show plain
           native checkboxes for these preference toggles. */
        .pref-check input[type=checkbox] {
          appearance: auto;
          -webkit-appearance: auto;
          -moz-appearance: auto;
          margin: 0;
          opacity: 1;
          position: static;
          background: initial;
          width: auto;
          height: auto;
          accent-color: #316ac5;
          pointer-events: auto;
        }
        .pref-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 2px 0;
        }
        .pref-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 2px 10px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          box-shadow: none;
        }
        .pref-btn:hover:not(:disabled) {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
        .pref-btn:disabled {
          color: #808080 !important;
          cursor: default;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div
          className="window"
          style={{ width: '28rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}
        >
          <div className="title-bar pref-title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={tipImg} alt="" className="h-4 w-4" />
              Notification Preferences
            </div>
            <div className="title-bar-controls pref-title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', padding: '4px' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px', color: '#444' }}>
                Loading preferences...
              </div>
            ) : (
              groups.map((group) => (
                <div key={group.title} className="pref-group">
                  <p className="pref-group-title">{group.title}</p>
                  <div className="flex flex-col">
                    {group.keys.map((item) => (
                      <label key={item.key} className="pref-check">
                        <input
                          type="checkbox"
                          checked={prefs[item.key]}
                          onChange={() => toggle(item.key)}
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))
            )}

            <div className="flex items-center justify-end" style={{ gap: '8px', padding: '2px 2px 0' }}>
              <button
                type="button"
                onClick={() => navigate('/notifications', { replace: true })}
                className="pref-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || loading}
                className="pref-btn"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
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

export default NotificationPreferences;
