import { Link, useLocation, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: '📊' },
  { to: '/admin/orders', label: 'Orders', icon: '📦' },
  { to: '/admin/orders/create', label: 'New Order', icon: '➕' },
  { to: '/admin/pins', label: 'Pins', icon: '📌' },
  { to: '/admin/packs', label: 'Packs', icon: '📁' },
  { to: '/admin/tags', label: 'Tags', icon: '🏷️' },
  { to: '/admin/clients', label: 'Clients', icon: '👥' },
  { to: '/admin/payments', label: 'Payments', icon: '💳' },
  { to: '/admin/contacts', label: 'Support', icon: '✉️' },
];

const AdminLayout = () => {
  const location = useLocation();

  return (
    <div className="flex gap-4 min-h-[calc(100vh-8rem)]">
      <aside className="w-56 shrink-0">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 text-sm font-semibold text-zinc-300">
            Admin Panel
          </div>
          <nav className="p-2 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to ||
                (item.to !== '/admin' && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors ${
                    isActive
                      ? 'bg-pink-600/20 text-pink-400'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
