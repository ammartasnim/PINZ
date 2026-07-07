import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../../api/adminApi';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-zinc-400 p-8">Loading dashboard...</div>;

  const d = data || {};
  const recentOrders = d.recentOrders || [];

  return (
    <div className="text-white">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Orders</p>
          <p className="text-3xl font-bold text-pink-400 mt-1">{d.totalOrders || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Revenue</p>
          <p className="text-3xl font-bold text-green-400 mt-1">{Number(d.totalRevenue || 0).toFixed(2)} TND</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Pending</p>
          <p className="text-3xl font-bold text-amber-400 mt-1">{d.pendingOrders || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Unread Support</p>
          <p className="text-3xl font-bold text-red-400 mt-1">{d.unreadContacts || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Confirmed</p>
          <p className="text-3xl font-bold text-blue-400 mt-1">{d.confirmedOrders || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Delivered</p>
          <p className="text-3xl font-bold text-green-400 mt-1">{d.deliveredOrders || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Pending Payments</p>
          <p className="text-3xl font-bold text-amber-400 mt-1">{d.pendingPayments || 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Clients</p>
          <p className="text-3xl font-bold text-zinc-100 mt-1">{d.clientCount || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-pink-500 hover:underline">View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-zinc-500 text-sm">No orders yet.</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  to={`/admin/orders/${order.id}`}
                  className="flex items-center justify-between p-2 rounded hover:bg-zinc-800 text-sm"
                >
                  <div>
                    <span className="font-medium">#{order.id}</span>
                    <span className="text-zinc-500 ml-2">{order.customer_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      order.order_status === 'DELIVERED' ? 'bg-green-500/20 text-green-400' :
                      order.order_status === 'CONFIRMED' ? 'bg-blue-500/20 text-blue-400' :
                      order.order_status === 'CANCELLED' ? 'bg-red-500/20 text-red-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>{order.order_status}</span>
                    <span className="text-pink-400">{Number(order.total).toFixed(2)} TND</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/admin/orders/create" className="p-3 rounded bg-zinc-800 hover:bg-zinc-700 text-sm text-center">
              ➕ New Custom Order
            </Link>
            <Link to="/admin/pins/create" className="p-3 rounded bg-zinc-800 hover:bg-zinc-700 text-sm text-center">
              📌 New Pin
            </Link>
            <Link to="/admin/packs" className="p-3 rounded bg-zinc-800 hover:bg-zinc-700 text-sm text-center">
              📁 Manage Packs
            </Link>
            <Link to="/admin/contacts" className="p-3 rounded bg-zinc-800 hover:bg-zinc-700 text-sm text-center">
              ✉️ Support Desk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
