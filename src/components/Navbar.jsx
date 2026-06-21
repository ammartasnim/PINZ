import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();

  return (
    <nav className="flex items-center justify-between bg-zinc-900 p-4 text-white border-b border-zinc-800">
      <div className="flex gap-4 items-center">
        <Link to="/" className="font-bold text-pink-500">PINZ</Link>
        <Link to="/catalog">Catalog</Link>
        <Link to="/contact">Contact</Link>
        {user && <Link to="/favorites">Wishlist</Link>}
        {user && (
          <Link to="/notifications" className="relative">
            🔔
            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-3 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        )}
        {user?.role === 'ADMIN' && <Link to="/admin" className="text-amber-400">Dashboard</Link>}
      </div>
      <div>
        {user ? (
          <button
            onClick={logout}
            className="rounded bg-red-600 px-3 py-1 text-sm font-medium hover:bg-red-500"
          >
            Logout ({user.username})
          </button>
        ) : (
          <Link
            to="/login"
            className="rounded bg-pink-600 px-3 py-1 text-sm font-medium hover:bg-pink-500"
          >
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
