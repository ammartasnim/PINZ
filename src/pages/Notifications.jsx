import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import { goBackSafe } from '../utils/navigation';
import tipImg from '../assets/Tip of the day.png';
import settingsImg from '../assets/Additional Settings.png';

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const Notifications = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, fetchNotifications, markAsRead, markAllAsRead } = useNotifications();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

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

        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }

        .xp-notif-item {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 6px 8px;
          border-radius: 2px;
          display: block;
          width: 100%;
          text-align: left;
          cursor: default;
          font-family: Tahoma, 'Segoe UI', sans-serif;
        }
        .xp-notif-item:hover {
          background: #e1e8f5;
          border-color: #316ac5;
        }
        .xp-notif-item.unread {
          background: #fff5d7;
          border-color: #d9c53a;
        }
        .xp-notif-item.unread:hover {
          background: #ffe9a8;
          border-color: #316ac5;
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
          style={{ width: '40rem', maxHeight: 'calc((100dvh - 6rem) / 1.5)', display: 'flex', flexDirection: 'column' }}
        >
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={tipImg} alt="" className="h-4 w-4" />
              Notifications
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
                fontSize: '11px',
                color: '#444',
                marginBottom: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0 2px',
              }}
            >
              <span>
                {loading ? 'Loading...' : `${notifications.length} notification(s) · ${unreadCount} unread`}
              </span>
              <span className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="xp-pagination-btn"
                    style={{
                      fontFamily: "Tahoma, 'Segoe UI', sans-serif",
                      fontSize: '11px',
                      color: '#000000',
                      background: '#ece9d8',
                      border: '1px solid #aca899',
                      padding: '2px 8px',
                      cursor: 'pointer',
                      borderRadius: 0,
                    }}
                  >
                    Mark all as read
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Preferences"
                  title="Notification Preferences"
                  onClick={() => navigate('/notifications/preferences')}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    lineHeight: 0,
                    marginTop: '-4px',
                    marginRight: '4px',
                  }}
                >
                  <img
                    src={settingsImg}
                    alt=""
                    className="h-6 w-6"
                    style={{ display: 'block' }}
                  />
                </button>
              </span>
            </div>

            <div
              className="xp-viewport"
              style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}
            >
              {loading ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px', color: '#444' }}>
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: '12px', color: '#444' }}>
                  No notifications.
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`xp-notif-item ${n.is_read ? '' : 'unread'}`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <p className="m-0 text-xs" style={{ color: '#000000' }}>
                          {n.message || n.title}
                        </p>
                        {!n.is_read && (
                          <span
                            className="shrink-0"
                            style={{
                              fontSize: '10px',
                              color: '#7f6000',
                              background: '#fff3cd',
                              border: '1px solid #d9c53a',
                              padding: '1px 4px',
                            }}
                          >
                            New
                          </span>
                        )}
                      </div>
                      <div className="flex justify-between items-center mt-0.5">
                        <p className="m-0 text-[11px]" style={{ color: '#666' }}>
                          {formatTimeAgo(n.created_at)}
                        </p>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => markAsRead(n.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 0,
                              fontSize: '11px',
                              color: '#0050ee',
                              textDecoration: 'underline',
                              borderRadius: 0,
                            }}
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
