import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useAudio } from '../context/AudioContext';
import { useNotifications } from '../context/NotificationContext';
import { useState, useRef, useEffect } from 'react';
import bottomBarImg from '../assets/bottom-bar.png';
import bottomRightImg from '../assets/bottom right 2.png';
import bottomRightOrigImg from '../assets/bottom right.png';
import brBtnImg from '../assets/br btn.png';
import brBtnHoveredImg from '../assets/bt btn hovered.png';
import circleImg from '../assets/circle_.png';
import circleHoveredImg from '../assets/circle hovered.png';
import startBtnImg from '../assets/start btn.png';
import startBtnPressedImg from '../assets/startb btn pressed.png';
import TabButton from './TabButton';
import cartImg from '../assets/cart.png';
import dashboardIcon from '../assets/Administrative Tools.png';
import ordersIcon from '../assets/Windows Journal.png';
import newOrderIcon from '../assets/Add New Programs.png';
import pinsIcon from '../assets/pin icon.png';
import packsIcon from '../assets/Folder View.png';
import clientsIcon from '../assets/User Accounts.png';
import supportIcon from '../assets/OE Inbox.png';
import soundOnImg from '../assets/sound on.png';
import soundOffImg from '../assets/sound off.png';
import batteryImg from '../assets/battery.png';
import tipImg from '../assets/tip of the day.png';
import favoritesIcon from '../assets/Favorites.png';
import tagsIcon from '../assets/Indexing Service.png';
import paymentsIcon from '../assets/Success.png';
import aboutIcon from '../assets/Information.png';
import powerIcon from '../assets/Power.png';
import contactImg from '../assets/contact.png';

// ── Taskbar "windows": routes that share a single tab ────────────────────────
// Order matters: more specific prefixes must come before generic ones.
const WINDOW_GROUPS = [
  { test: (p) => p.startsWith('/admin/orders'), key: 'admin-orders', label: 'Orders', icon: ordersIcon },
  { test: (p) => p.startsWith('/admin/pins'), key: 'admin-pins', label: 'Pins', icon: pinsIcon },
  { test: (p) => p.startsWith('/admin/comments'), key: 'admin-comments', label: 'Comments', icon: contactImg },
  { test: (p) => p === '/admin', key: 'admin-dashboard', label: 'Dashboard', icon: dashboardIcon },
  { test: (p) => p.startsWith('/admin/packs'), key: 'admin-packs', label: 'Packs', icon: packsIcon },
  { test: (p) => p.startsWith('/admin/tags'), key: 'admin-tags', label: 'Tags', icon: tagsIcon },
  { test: (p) => p.startsWith('/admin/clients'), key: 'admin-clients', label: 'Clients', icon: clientsIcon },
  { test: (p) => p.startsWith('/admin/payments'), key: 'admin-payments', label: 'Payments', icon: paymentsIcon },
  { test: (p) => p.startsWith('/admin/contacts'), key: 'admin-support', label: 'Support', icon: supportIcon },
  // Viewing a pin keeps the Catalog window open (drilling into an item)
  { test: (p) => p.startsWith('/pins') || p.startsWith('/catalog'), key: 'catalog', label: 'Catalog', icon: packsIcon },
  // NOTE: /checkout and /order-confirmation intentionally have NO window group —
  // they are transient modal flows that must never linger on the taskbar.
  { test: (p) => p.startsWith('/orders'), key: 'orders', label: 'My Orders', icon: ordersIcon },
  { test: (p) => p.startsWith('/favorites'), key: 'wishlist', label: 'Wishlist', icon: favoritesIcon },
  { test: (p) => p.startsWith('/profile'), key: 'profile', label: 'Profile', icon: clientsIcon },
  { test: (p) => p.startsWith('/notifications'), key: 'notifications', label: 'Notifications', icon: tipImg },
  { test: (p) => p.startsWith('/about'), key: 'about', label: 'About', icon: aboutIcon },
  { test: (p) => p.startsWith('/contact'), key: 'contact', label: 'Contact', icon: supportIcon },
  { test: (p) => p.startsWith('/cart'), key: 'cart', label: 'Cart', icon: cartImg },
  { test: (p) => p.startsWith('/login'), key: 'login', label: 'Sign In', icon: clientsIcon },
  { test: (p) => p.startsWith('/register'), key: 'register', label: 'Register', icon: clientsIcon },
];

// Landing ('/') and Home ('/home') are the desktop itself — they never get a tab.
const resolveWindow = (pathname) => WINDOW_GROUPS.find((g) => g.test(pathname)) || null;

// Relative-time label re-rendered on a timer. Deliberately avoids calling
// Date.now during render: the label is (re)computed inside timer callbacks so
// react-hooks' purity + set-state-in-effect rules are both satisfied.
const TimeAgo = ({ iso }) => {
  const [label, setLabel] = useState('');
  useEffect(() => {
    const fmt = (now) => {
      if (!iso) return '';
      const diff = now - new Date(iso).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'just now';
      if (mins < 60) return `${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h ago`;
      const days = Math.floor(hrs / 24);
      return `${days}d ago`;
    };
    // defer the first tick so the initial setState isn't synchronous-in-effect
    const first = setTimeout(() => setLabel(fmt(Date.now())), 0);
    const tick = setInterval(() => setLabel(fmt(Date.now())), 60000);
    return () => { clearTimeout(first); clearInterval(tick); };
  }, [iso]);
  return <span className="xp-balloon-time text-[9px] text-gray-500 mt-0.5 font-normal">{label}</span>;
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { muted, toggleMute, play } = useAudio();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [startOpen, setStartOpen] = useState(false);
  const startRef = useRef(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const [circleToggled, setCircleToggled] = useState(false);

  // Taskbar window history — ordered oldest → newest (newest = most recently
  // opened/focused, rendered rightmost like XP's z-order). State drives the
  // render; stackRef mirrors it synchronously so close/focus logic always sees
  // up-to-date data with zero async gap. Every mutation funnels through
  // commitTabs, so the two can never diverge.
  const stackRef = useRef([]);
  const [tabs, setTabs] = useState([]);
  // Set by closeTab right before it navigates away from a closed window, so
  // the open effect skips that ONE route change instead of re-adding anything
  // (covers batched navigations where two queued paths would otherwise flush).
  const skipNextOpenRef = useRef(false);
  const commitTabs = (next) => {
    stackRef.current = next;
    setTabs(next);
  };

  // Live Clock State Logic
  const [time, setTime] = useState('');

  useEffect(() => {
    const handleClick = (e) => {
      if (startRef.current && !startRef.current.contains(e.target)) {
        setStartOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Clock Interval Update Loop
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setTime(`${hours}:${minutes}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 60000);
    return () => clearInterval(interval);
  }, []);

  // Opening a window adds it to the history (or brings it to the front if it
  // was already open); leaving it does NOT close it — only × does.
  useEffect(() => {
    // Consume unconditionally (even for non-window paths like '/') so a stale
    // flag can never swallow the NEXT deliberate navigation
    const suppressed = skipNextOpenRef.current;
    skipNextOpenRef.current = false;
    const win = resolveWindow(location.pathname);
    if (!win || suppressed) return;
    commitTabs([
      ...stackRef.current.filter((t) => t.key !== win.key),
      { key: win.key, label: win.label, icon: win.icon, path: location.pathname },
    ]);
  }, [location.pathname]);

  // Account changes close every window — BUT the very first run adopts the
  // current role silently, and a null→role transition (page refresh while
  // logged in: session restores async) must NOT wipe, otherwise every tab
  // opened before auth finished restoring gets murdered. We only wipe on a
  // real transition: logout (role→null) or account switch (role A→role B).
  const prevRoleRef = useRef({ init: false, val: undefined });
  useEffect(() => {
    const role = user?.role ?? null;
    const s = prevRoleRef.current;
    if (!s.init) {
      s.init = true;
      s.val = role;
      return;
    }
    const prev = s.val;
    s.val = role;
    if ((prev !== null && role === null) || (prev !== null && role !== null && prev !== role)) {
      commitTabs([]);
    } else if (prev === null && role !== null) {
      // Just signed in as a guest — the Sign In / Register windows are done,
      // so drop those tabs instead of letting them linger in the taskbar.
      commitTabs(stackRef.current.filter((t) => t.key !== 'login' && t.key !== 'register'));
    }
  }, [user?.role]);

  // Closing a window removes it from the history permanently and synchronously.
  // If it was the focused window, focus the most recently opened one that is
  // STILL open — a closed window can never be focused again.
  const closeTab = (key) => {
    const next = stackRef.current.filter((t) => t.key !== key);
    if (next.length === stackRef.current.length) return;
    commitTabs(next);
    // window.location (not React Router state) — always fresh, so even the
    // native listener's first-render closeTab closure judges focus correctly
    if (resolveWindow(window.location.pathname)?.key === key) {
      if (key === 'login') {
        // Closing Sign In always lands back on the desktop — never on another window.
        skipNextOpenRef.current = true;
        navigate('/', { replace: true });
      } else if (next.length > 0) {
        // replace:true erases the closed route from history so browser Back
        // can never land on it and resurrect the window
        skipNextOpenRef.current = true;
        navigate(next[next.length - 1].path, { replace: true });
      } else {
        // No windows left — return to the desktop proper (/home), not the boot screen.
        skipNextOpenRef.current = true;
        navigate('/home', { replace: true });
      }
    }
  };

  // Native listeners below subscribe once; route them through a ref so they
  // always call the latest closeTab without resubscribing every render.
  const closeTabRef = useRef(closeTab);
  useEffect(() => {
    closeTabRef.current = closeTab;
  });

  const closeStart = () => setStartOpen(false);

  // Native capture-phase listener, independent of React's synthetic events.
  // Belt-and-suspenders over the onClickCapture guardian below: even if React
  // delegation misbehaves, any click on a [data-tab-close] element closes its
  // window and is swallowed. Double-invocation is safe — closeTab early-returns
  // once the key is already gone.
  useEffect(() => {
    const onDocClick = (e) => {
      const el = e.target?.closest?.('[data-tab-close]');
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      const key = el.getAttribute('data-tab-close');
      closeTabRef.current(key);
    };
    document.addEventListener('click', onDocClick, { capture: true });
    return () => document.removeEventListener('click', onDocClick, { capture: true });
  }, []);

  // Window title-bar × buttons ([data-window-close]) behave exactly like the
  // taskbar tab ×: they remove the window from the open tabs, then closeTab
  // navigates away (replace:true) so Back can never resurrect the window.
  // Pages keep their original onClick purely as a fallback for deep links
  // where no taskbar window currently exists (the event isn't swallowed then).
  useEffect(() => {
    const onDocClick = (e) => {
      const el = e.target?.closest?.('[data-window-close]');
      if (!el) return;
      const key = resolveWindow(window.location.pathname)?.key;
      if (!key) return; // no window/tab for this route → let the button's own onClick run
      e.preventDefault();
      e.stopPropagation();
      closeTabRef.current(key);
    };
    document.addEventListener('click', onDocClick, { capture: true });
    return () => document.removeEventListener('click', onDocClick, { capture: true });
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }
    setNotifOpen(false);
    if (notif.link) {
      navigate(notif.link);
    } else if (user?.role === 'ADMIN') {
      navigate('/admin/orders');
    } else {
      navigate('/orders');
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 select-none">
      {/* XP Start Menu Styling (xp-sm- prefix avoids clashing with AdminLayout's .xp-menu-item) */}
      <style>{`
        .xp-sm-container {
          width: 340px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          border-radius: 5px 5px 0 0;
          border: 2px solid #0053e1;
          background: #0053e1;
          box-shadow: 3px 3px 12px rgba(0, 0, 0, 0.5);
          overflow: hidden;
          font-size: 14px;
          font-weight: bold;
        }

        .xp-sm-header {
          background: linear-gradient(to bottom, #0058ee 0%, #388bf6 12%, #0055ea 100%);
          padding: 6px 10px;
          display: flex;
          align-items: center;
          gap: 10px;
          border-bottom: 2px solid #e59700;
        }

        .xp-sm-avatar {
          width: 42px;
          height: 42px;
          border: 2px solid #ffffff;
          border-radius: 3px;
          overflow: hidden;
          background: #388bf6;
          box-shadow: inset 0 0 2px rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .xp-sm-body {
          display: flex;
          background: #ffffff;
        }

        .xp-sm-left {
          width: 53%;
          background: #ffffff;
          padding: 6px 4px;
          display: flex;
          flex-direction: column;
        }

        .xp-sm-right {
          width: 47%;
          background: #d3e5fa;
          border-left: 1px solid #95bdee;
          padding: 6px 4px;
          display: flex;
          flex-direction: column;
        }

        /* must come after .xp-sm-right so admins get a full-width right column */
        .xp-sm-right-full {
          width: 100%;
        }

        .xp-sm-item {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 11px 8px;
          line-height: 1.45;
          border-radius: 2px;
          color: #000000;
          text-decoration: none;
        }

        .xp-sm-item:hover {
          background-color: #316ac5;
          color: #ffffff !important;
        }

        .xp-sm-divider {
          height: 1px;
          background: #d0ccb8;
          margin: 4px 6px;
        }

        .xp-sm-right .xp-sm-divider {
          background: #a6c6f2;
        }

        .xp-sm-footer {
          background: linear-gradient(to bottom, #4282d6 0%, #0055ea 100%);
          padding: 6px 12px;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          border-top: 1px solid #4282d6;
        }

        .xp-sm-footer-btn {
          background: transparent;
          border: none;
          color: white;
          font-size: 14px;
          font-weight: bold;
          display: flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          font-family: Tahoma, sans-serif;
        }

        .xp-sm-footer-btn:hover {
          text-decoration: underline;
        }

        /* ── XP Balloon Notification Popover Styling ──
           no fixed position here: Tailwind's 'absolute' (applied via className)
           anchors the popover to the wrapper of the notification button. */
        .xp-balloon-container {
          width: 310px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          border-radius: 7px;
          border: 1px solid #000000;
          background: #ffffe1;
          box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.4);
          overflow: hidden;
        }

        /* Speech bubble pointer sticking down towards the tray icon */
        .xp-balloon-pointer {
          position: absolute;
          bottom: -10px;
          right: 22px;
          width: 0;
          height: 0;
          border-left: 10px solid transparent;
          border-right: 10px solid transparent;
          border-top: 10px solid #000000;
        }

        .xp-balloon-pointer-inner {
          position: absolute;
          bottom: -8px;
          right: 23px;
          width: 0;
          height: 0;
          border-left: 9px solid transparent;
          border-right: 9px solid transparent;
          border-top: 9px solid #ffffe1;
          z-index: 1;
        }

        .xp-balloon-header {
          padding: 6px 8px 4px 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #000000;
          font-weight: bold;
          font-size: 11px;
        }

        .xp-balloon-close {
          background: transparent;
          border: none;
          font-family: Tahoma, sans-serif;
          font-size: 11px;
          font-weight: bold;
          color: #707070;
          cursor: pointer;
          line-height: 1;
          padding: 0 2px;
        }

        .xp-balloon-close:hover {
          color: #000000;
        }

        .xp-balloon-item {
          display: flex;
          flex-direction: column;
          padding: 6px 10px;
          border-bottom: 1px solid #eaeab8;
          cursor: pointer;
          text-align: left;
          width: 100%;
          background: transparent;
          border-left: none;
          border-right: none;
          border-top: none;
          transition: background-color 0.1s ease;
        }

        .xp-balloon-item:hover {
          background-color: #316ac5;
          color: #ffffff !important;
        }

        .xp-balloon-item:hover .xp-balloon-time {
          color: #d0e0ff !important;
        }

        .xp-balloon-footer {
          background: #fbfba8;
          padding: 4px 10px;
          border-top: 1px solid #e2e29c;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
      `}</style>

      <div className="relative flex items-end h-8 bg-cover bg-center" style={{ backgroundImage: `url(${bottomBarImg})` }}>
        
        {/* START BUTTON AREA */}
        <div ref={startRef} className="relative self-end mr-2">
          <button onClick={() => setStartOpen(p => !p)} className="flex items-center">
            <img src={startOpen ? startBtnPressedImg : startBtnImg} alt="Start" className="h-8 block" />
          </button>
          {startOpen && (
            <div className="absolute bottom-full left-0 mb-0 z-50 xp-sm-container">

              {/* Profile Header */}
              <div className="xp-sm-header">
                <div className="xp-sm-avatar">
                  <img src={clientsIcon} alt="" className="w-8 h-8 object-contain" />
                </div>
                <span className="text-white font-bold text-sm tracking-wide shadow-sm">
                  {user ? user.username : 'Guest'}
                </span>
              </div>

              {/* Menu Body */}
              <div className="xp-sm-body">

                {/* Left Column (Main Store Links) — hidden for admins */}
                {user?.role !== 'ADMIN' && (
                  <div className="xp-sm-left">
                    <Link to="/home" onClick={closeStart} className="xp-sm-item">
                      <img src={pinsIcon} alt="" className="w-5 h-5 object-contain" />
                      <span>Home</span>
                    </Link>

                    <Link to="/catalog" onClick={closeStart} className="xp-sm-item">
                      <img src={packsIcon} alt="" className="w-5 h-5 object-contain" />
                      <span>Catalog</span>
                    </Link>

                    <div className="xp-sm-divider" />

                    <Link to="/cart" onClick={closeStart} className="xp-sm-item">
                      <img src={cartImg} alt="" className="w-5 h-5 object-contain" />
                      <span>Shopping Cart</span>
                    </Link>

                    <Link to="/contact" onClick={closeStart} className="xp-sm-item">
                      <img src={supportIcon} alt="" className="w-5 h-5 object-contain" />
                      <span>Contact Us</span>
                    </Link>

                    <Link to="/about" onClick={closeStart} className="xp-sm-item">
                      <img src={aboutIcon} alt="" className="w-5 h-5 object-contain" />
                      <span>About</span>
                    </Link>
                  </div>
                )}

                {/* Right Column (Account / System Admin Links) */}
                <div className={`xp-sm-right${user?.role === 'ADMIN' ? ' xp-sm-right-full' : ''}`}>
                  {user ? (
                    <>
                      <Link to="/profile" onClick={closeStart} className="xp-sm-item">
                        <img src={clientsIcon} alt="" className="w-5 h-5 object-contain" />
                        <span>My Profile</span>
                      </Link>

                      {user?.role !== 'ADMIN' && (
                        <>
                          <div className="xp-sm-divider" />
                          <Link to="/favorites" onClick={closeStart} className="xp-sm-item">
                            <img src={favoritesIcon} alt="" className="w-5 h-5 object-contain" />
                            <span>Wishlist</span>
                          </Link>
                          <Link to="/orders" onClick={closeStart} className="xp-sm-item">
                            <img src={ordersIcon} alt="" className="w-5 h-5 object-contain" />
                            <span>My Orders</span>
                          </Link>
                        </>
                      )}
                    </>
                  ) : (
                    <Link to="/login" onClick={closeStart} className="xp-sm-item font-bold">
                      <img src={clientsIcon} alt="" className="w-5 h-5 object-contain" />
                      <span>Sign In</span>
                    </Link>
                  )}

                  {user?.role === 'ADMIN' && (
                    <>
                      <div className="xp-sm-divider" />
                      <div className="px-1.5 py-0.5 text-[10px] text-gray-600 uppercase tracking-wider">
                        System Admin
                      </div>

                      <Link to="/admin" onClick={closeStart} className="xp-sm-item">
                        <img src={dashboardIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Dashboard</span>
                      </Link>
                      <Link to="/admin/orders" onClick={closeStart} className="xp-sm-item">
                        <img src={ordersIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Orders</span>
                      </Link>
                      <Link to="/admin/orders/create" onClick={closeStart} className="xp-sm-item">
                        <img src={newOrderIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>New Order</span>
                      </Link>
                      <Link to="/admin/pins" onClick={closeStart} className="xp-sm-item">
                        <img src={pinsIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Pins</span>
                      </Link>
                      <Link to="/admin/comments" onClick={closeStart} className="xp-sm-item">
                        <img src={contactImg} alt="" className="w-4 h-4 object-contain" />
                        <span>Comments</span>
                      </Link>
                      <Link to="/admin/packs" onClick={closeStart} className="xp-sm-item">
                        <img src={packsIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Packs</span>
                      </Link>
                      <Link to="/admin/tags" onClick={closeStart} className="xp-sm-item">
                        <img src={tagsIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Tags</span>
                      </Link>
                      <Link to="/admin/clients" onClick={closeStart} className="xp-sm-item">
                        <img src={clientsIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Clients</span>
                      </Link>
                      <Link to="/admin/payments" onClick={closeStart} className="xp-sm-item">
                        <img src={paymentsIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Payments</span>
                      </Link>
                      <Link to="/admin/contacts" onClick={closeStart} className="xp-sm-item">
                        <img src={supportIcon} alt="" className="w-4 h-4 object-contain" />
                        <span>Support</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Menu Footer */}
              <div className="xp-sm-footer">
                {user ? (
                  <button
                    onClick={async () => {
                      // Leave protected routes BEFORE clearing the user, so
                      // ProtectedRoute can't race us to /login mid-logout.
                      closeStart();
                      navigate('/', { replace: true });
                      play('logoff');
                      await logout();
                    }}
                    className="xp-sm-footer-btn"
                  >
                    <img src={powerIcon} alt="" className="w-5 h-5 object-contain" /> Log Off
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      closeStart();
                      navigate('/');
                    }}
                    className="xp-sm-footer-btn"
                  >
                    <img src={powerIcon} alt="" className="w-5 h-5 object-contain" /> Landing
                  </button>
                )}
              </div>

            </div>
          )}
        </div>

        {/* MIDDLE RUNNING TABS INTERFACE — one tab per open window.
            Close clicks are handled here in CAPTURE phase via data-tab-close:
            one guardian intercepts before any child/link can react, closes the
            window, and swallows the event so a grazing/double click can never
            ALSO fire the tab's link (the resurrection vector). */}
        <div
          className="flex items-center gap-px flex-1 self-stretch overflow-hidden"
          onClickCapture={(e) => {
            const closeEl = e.target.closest?.('[data-tab-close]');
            if (closeEl) {
              e.preventDefault();
              e.stopPropagation();
              const key = closeEl.getAttribute('data-tab-close');
              closeTab(key);
            }
          }}
        >
          {tabs.map((tab) => (
            <TabButton
              key={tab.key}
              to={tab.path}
              active={resolveWindow(location.pathname)?.key === tab.key}
              icon={tab.icon}
              onClose
              closeKey={tab.key}
            >
              {tab.label}
            </TabButton>
          ))}
        </div>
        
        {/* Your original background image placement */}
        <img src={circleToggled ? bottomRightOrigImg : bottomRightImg} alt="" className="h-8 pointer-events-none" />
        
        {/* Your original side button absolute container */}
        <div className="absolute right-0 top-0 h-full z-10">
          <div className="h-full group">
            <button onClick={() => navigate('/home')} className="h-full flex items-center">
              <img src={brBtnImg} alt="" className="h-full group-hover:hidden" />
              <img src={brBtnHoveredImg} alt="" className="h-full hidden group-hover:block" />
            </button>
          </div>
        </div>

        {/* 🛠️ CIRCLE TWEAK: right 245 default; clicking swaps bottom-right
            image to the smaller "bottom right.png", moves the circle back
            to 170 and mirrors it (toggle back to revert) */}
        <div
          className="absolute top-0 bottom-0 my-auto translate-y-[2px] h-[23px] w-[23px] z-10 group"
          style={{ right: circleToggled ? 168 : 215 }}
        >
          <button
            onClick={() => { setCircleToggled(p => !p); setNotifOpen(false); }}
            className="h-full w-full flex items-center justify-center"
            style={{ transform: circleToggled ? 'none' : 'scaleX(-1)' }}
          >
            <img src={circleImg} alt="" className="h-full w-full group-hover:hidden" />
            <img src={circleHoveredImg} alt="" className="h-full w-full hidden group-hover:block" />
          </button>
        </div>

        {/* 🛠️ TIMER TWEAK: right 54px; icons (battery + sound) sit to the left
            of the clock, evenly distributed across the 165px width of the
            "bottom right.png" image (at its 32px display height) */}
        <div className="absolute right-[42px] top-0 bottom-0 my-auto h-fit translate-y-[2.5px] z-10 flex items-center">
          {!circleToggled && (
            <div className="flex items-center justify-evenly" style={{ width: '60px', height: '23px' }}>
              <div ref={notifRef} className="relative flex items-center">
                <button onClick={() => setNotifOpen(p => !p)} className="relative flex items-center" title="Notifications">
                  <img src={tipImg} alt="" className="h-[22px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-700 text-white text-[8px] leading-none px-[3px] py-[1px] rounded-full">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute bottom-full right-[-10px] mb-3 z-50 xp-balloon-container">
                    <div className="xp-balloon-pointer" />
                    <div className="xp-balloon-pointer-inner" />

                    <div className="xp-balloon-header">
                      <div className="flex items-center gap-1.5">
                        <img src={tipImg} alt="" className="w-4 h-4 object-contain" />
                        <span className="text-black font-bold">Notifications</span>
                      </div>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="xp-balloon-close"
                        title="Close"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="max-h-60 overflow-y-auto">
                      {loading ? (
                        <div className="px-3 py-2 text-xs text-gray-600 font-sans">Loading notifications...</div>
                      ) : notifications.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-gray-600 font-sans">No new notifications</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`xp-balloon-item ${n.is_read ? 'text-gray-700 font-normal' : 'font-bold text-black'}`}
                          >
                            <div className="text-[11px] leading-snug break-words">
                              {n.message || n.title}
                            </div>
                            <div className="xp-balloon-time text-[9px] text-gray-500 mt-0.5 font-normal">
                              <TimeAgo iso={n.created_at} />
                            </div>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="xp-balloon-footer">
                      {unreadCount > 0 ? (
                        <button
                          onClick={markAllAsRead}
                          className="text-[10px] text-[#000000] underline hover:text-[#0050ee]"
                        >
                          Mark all as read
                        </button>
                      ) : <span />}
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#000000] text-[10px] font-bold underline hover:text-[#0050ee]"
                      >
                        View all
                      </Link>
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => { if (location.pathname !== '/cart') navigate('/cart'); }} className="relative flex items-center" title="Cart">
                <img src={cartImg} alt="" className="h-[25px]" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-700 text-white text-[8px] leading-none px-[3px] py-[1px] rounded-full">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>
            </div>
          )}
          <div className="flex items-center justify-evenly" style={{ width: '70px', height: '23px' }}>
            <button className="flex items-center" title="Battery">
              <img src={batteryImg} alt="" className="h-[18px]" />
            </button>
            <button onClick={toggleMute} className="flex items-center" title={muted ? 'Unmute' : 'Mute'}>
              <img src={muted ? soundOffImg : soundOnImg} alt="" className="h-[18px]" />
            </button>
          </div>
          <span className="font-bsod text-white text-[15px] tracking-wider select-none pointer-events-none">
            {time}
          </span>
        </div>

      </div>
    </nav>
  );
};

export default Navbar;