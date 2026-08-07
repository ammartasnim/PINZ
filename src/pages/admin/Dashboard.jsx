import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../../api/adminApi';
import newOrderIcon from '../../assets/Add New Programs.png';
import pinsIcon from '../../assets/pin icon.png';
import packsIcon from '../../assets/Folder View.png';
import supportIcon from '../../assets/OE Inbox.png';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="xp-loading">Loading dashboard...</div>;

  const d = data || {};
  const recentOrders = d.recentOrders || [];

  const stats = [
    { label: 'Total Orders', value: d.totalOrders || 0, color: '#0b5394' },
    { label: 'Revenue', value: `${Number(d.totalRevenue || 0).toFixed(2)} TND`, color: '#3a8a00' },
    { label: 'Pending', value: d.pendingOrders || 0, color: '#b45309' },
    { label: 'Unread Support', value: d.unreadContacts || 0, color: '#cc0000' },
    { label: 'Confirmed', value: d.confirmedOrders || 0, color: '#0b5394' },
    { label: 'Delivered', value: d.deliveredOrders || 0, color: '#3a8a00' },
    { label: 'Pending Payments', value: d.pendingPayments || 0, color: '#b45309' },
    { label: 'Clients', value: d.clientCount || 0, color: '#000000' },
  ];

  const orderStatusClass = (s) => {
    switch (s) {
      case 'DELIVERED': return 'st-delivered';
      case 'CONFIRMED': return 'st-confirmed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '8px' }}>
          {stats.map((card) => (
            <div key={card.label} className="xp-section" style={{ marginBottom: 0 }}>
              <div style={{ fontSize: '10px', color: '#555', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: card.color, marginTop: '2px' }}>
                {card.value}
              </div>
            </div>
          ))}
        </div>

        {/* Recent orders + quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '6px', alignItems: 'start' }}>
          <div className="xp-section" style={{ marginBottom: 0 }}>
            <div className="xp-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Recent Orders</span>
              <Link to="/admin/orders" className="xp-btn-sm">View all</Link>
            </div>
            {recentOrders.length === 0 ? (
              <p style={{ fontSize: '11px', color: '#555', margin: 0 }}>No orders yet.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    to={`/admin/orders/${order.id}`}
                    className="xp-list-item flex items-center justify-between"
                    style={{ textDecoration: 'none' }}
                  >
                    <div>
                      <span className="font-medium">#{order.id}</span>
                      <span style={{ color: '#555', marginLeft: '6px' }}>{order.customer_name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className={`font-medium ${orderStatusClass(order.order_status)}`}>{order.order_status}</span>
                      <span className="font-medium">{Number(order.total).toFixed(2)} TND</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="xp-section" style={{ marginBottom: 0 }}>
            <div className="xp-section-title">Quick Actions</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              <Link to="/admin/orders/create" className="xp-btn-sm" style={{ justifyContent: 'center' }}><img src={newOrderIcon} alt="" className="h-3.5 w-3.5" />New Custom Order</Link>
              <Link to="/admin/pins/create" className="xp-btn-sm" style={{ justifyContent: 'center' }}><img src={pinsIcon} alt="" className="h-3.5 w-3.5" />New Pin</Link>
              <Link to="/admin/packs" className="xp-btn-sm" style={{ justifyContent: 'center' }}><img src={packsIcon} alt="" className="h-3.5 w-3.5" />Manage Packs</Link>
              <Link to="/admin/contacts" className="xp-btn-sm" style={{ justifyContent: 'center' }}><img src={supportIcon} alt="" className="h-3.5 w-3.5" />Support Desk</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
