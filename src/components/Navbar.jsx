import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useCart } from '../context/CartContext';
import { useState, useRef, useEffect } from 'react';
import bottomBarImg from '../assets/bottom-bar.png';
import bottomRightImg from '../assets/bottom right.png';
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

const Navbar = () => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const { cartCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [startOpen, setStartOpen] = useState(false);
  const startRef = useRef(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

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

  const closeStart = () => setStartOpen(false);
  const toggleNotif = () => setNotifOpen(p => !p);
  const closeNotif = () => setNotifOpen(false);

  const formatTimeAgo = (dateStr) => {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diff = now - then;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 select-none">
      <div className="relative flex items-end h-8 bg-cover bg-center" style={{ backgroundImage: `url(${bottomBarImg})` }}>
        
        {/* START BUTTON AREA */}
        <div ref={startRef} className="relative self-end mr-2">
          <button onClick={() => setStartOpen(p => !p)} className="flex items-center">
            <img src={startOpen ? startBtnPressedImg : startBtnImg} alt="Start" className="h-8 block" />
          </button>
          {startOpen && (
            <div className="absolute bottom-full left-0 bg-white text-black shadow-xl py-1 w-48 border border-gray-200">
              {user?.role !== 'ADMIN' && (
                <>
                  <Link to="/home" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Home</Link>
                  <Link to="/catalog" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Catalog</Link>
                  <Link to="/contact" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Contact</Link>
                  <Link to="/cart" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Cart</Link>
                  <button onClick={async () => { await logout(); closeStart(); navigate('/'); }} className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Landing</button>
                  {user && <Link to="/favorites" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Wishlist</Link>}
                  {user && <Link to="/orders" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Orders</Link>}
                  {user && <Link to="/profile" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Profile</Link>}
                </>
              )}
              {user?.role === 'ADMIN' && (
                <>
                  <div className="border-t border-gray-200 my-1" />
                  <div className="px-4 py-1 text-xs text-gray-400 uppercase">Admin</div>
                  <Link to="/admin" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={dashboardIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Dashboard</Link>
                  <Link to="/admin/orders" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={ordersIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Orders</Link>
                  <Link to="/admin/orders/create" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={newOrderIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />New Order</Link>
                  <Link to="/admin/pins" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={pinsIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Pins</Link>
                  <Link to="/admin/packs" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={packsIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Packs</Link>
                  <Link to="/admin/tags" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">🏷️ Tags</Link>
                  <Link to="/admin/clients" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={clientsIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Clients</Link>
                  <Link to="/admin/payments" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">💳 Payments</Link>
                  <Link to="/admin/contacts" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm"><img src={supportIcon} alt="" className="h-3.5 w-3.5 inline-block mr-1" />Support</Link>
                  <div className="border-t border-gray-200 my-1" />
                  <button onClick={async () => { await logout(); closeStart(); navigate('/'); }} className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Landing</button>
                </>
              )}
              <div className="border-t border-gray-200 my-1" />
              {!user && <Link to="/login" onClick={closeStart} className="block px-4 py-2 hover:bg-gray-100 text-sm">Sign In</Link>}
              {user && <button onClick={async () => { await logout(); closeStart(); navigate('/'); }} className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Logout ({user.username})</button>}
            </div>
          )}
        </div>

        {/* MIDDLE RUNNING TABS INTERFACE */}
        <div className="flex items-center gap-px flex-1 self-stretch">
          {user?.role === 'ADMIN' ? (
            <>
              <TabButton to="/admin" active={location.pathname === '/admin'}>Dashboard</TabButton>
              <TabButton to="/admin/orders" active={location.pathname.startsWith('/admin/orders')}>Orders</TabButton>
              <TabButton to="/admin/pins" active={location.pathname.startsWith('/admin/pins')}>Pins</TabButton>
              <TabButton to="/admin/contacts" active={location.pathname.startsWith('/admin/contacts')}>Support</TabButton>
            </>
          ) : (
            <>
              <TabButton to="/home" active={location.pathname === '/home'}>Home</TabButton>
              <TabButton to="/catalog" active={location.pathname === '/catalog'}>Catalog</TabButton>
              <TabButton to="/contact" active={location.pathname === '/contact'}>Contact</TabButton>
              <TabButton to="/cart" badge={cartCount} active={location.pathname === '/cart'}><img src={cartImg} alt="Cart" className="h-4 w-4" /></TabButton>
              {user && <TabButton to="/favorites" active={location.pathname === '/favorites'}>Wishlist</TabButton>}
              {user && <TabButton to="/profile" active={location.pathname === '/profile'}>Profile</TabButton>}
              {user && (
                <div ref={notifRef} className="relative inline-block select-none">
                  <TabButton onClick={toggleNotif} badge={unreadCount} badgeColor="bg-red-600" active={notifOpen}>🔔</TabButton>
                  {notifOpen && (
                    <div className="absolute bottom-full right-0 bg-white text-black shadow-xl border border-gray-200 w-80 max-h-96 flex flex-col mb-0.5">
                      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50 rounded-t">
                        <span className="font-bold text-sm">Notifications</span>
                        {unreadCount > 0 && (
                          <button onClick={markAllAsRead} className="text-xs text-blue-600 hover:underline">Mark all read</button>
                        )}
                      </div>
                      <div className="overflow-y-auto flex-1">
                        {loading ? (
                          <div className="px-4 py-8 text-center text-gray-400 text-sm">Loading...</div>
                        ) : notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-gray-400 text-sm">No notifications yet</div>
                        ) : (
                          notifications.map(n => (
                            <button
                              key={n.id}
                              onClick={() => { markAsRead(n.id); }}
                              className={`w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 ${!n.is_read ? 'bg-blue-50/60' : ''}`}
                            >
                              <div className="flex items-start gap-2.5">
                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />}
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm leading-tight ${!n.is_read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{n.message}</p>
                                  <p className="text-xs text-gray-400 mt-1">{formatTimeAgo(n.created_at)}</p>
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        
        {/* Your original background image placement */}
        <img src={bottomRightImg} alt="" className="h-8 pointer-events-none" />
        
        {/* Your original side button absolute container */}
        <div className="absolute right-0 top-0 h-full z-10">
          <div className="h-full group">
            <button onClick={() => navigate('/home')} className="h-full flex items-center">
              <img src={brBtnImg} alt="" className="h-full group-hover:hidden" />
              <img src={brBtnHoveredImg} alt="" className="h-full hidden group-hover:block" />
            </button>
          </div>
        </div>

        {/* 🛠️ CIRCLE TWEAK: Changed right from 175px to 170px (moved right) and added translate-y-[2px] (moved down) */}
        <div className="absolute right-[170px] top-0 bottom-0 my-auto translate-y-[2px] h-[23px] w-[23px] z-10 group">
          <button className="h-full w-full flex items-center justify-center">
            <img src={circleImg} alt="" className="h-full w-full group-hover:hidden" />
            <img src={circleHoveredImg} alt="" className="h-full w-full hidden group-hover:block" />
          </button>
        </div>

        {/* 🛠️ TIMER TWEAK: Changed right from 45px to 54px (moved left), bumped size to 15px, and used absolute centering + translate-y to drop it lower */}
        <div className="absolute right-[54px] top-0 bottom-0 my-auto h-fit translate-y-[2.5px] z-10 font-bsod text-white text-[15px] tracking-wider select-none pointer-events-none">
          {time}
        </div>

      </div>
    </nav>
  );
};

export default Navbar;