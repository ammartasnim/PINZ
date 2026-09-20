import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import * as orderApi from '../../api/orderApi';
import * as paymentApi from '../../api/paymentApi';
import XPToast from '../../components/XPToast';
import pinIcon from '../../assets/pin_icon.png';
import assetUrl from '../../lib/assetUrl';

const AdminOrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');

  const fetchData = useCallback(() => {
    Promise.all([
      orderApi.getSingleOrder(id),
      paymentApi.getPaymentByOrder(id).catch(() => null),
    ])
      .then(([orderRes, paymentRes]) => {
        setOrder(orderRes.data);
        setPayment(paymentRes?.data || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatusChange = (newStatus) => {
    orderApi.updateOrderStatus(id, newStatus)
      .then((res) => {
        setOrder(res.data);
        setToast({ title: 'Success', message: `Status updated to ${newStatus}`, variant: 'success' });
      })
      .catch(() => setToast({ title: 'Error', message: 'Failed to update status', variant: 'error' }));
  };

  const handleApprovePayment = () => {
    paymentApi.approveManualPayment(id)
      .then(() => {
        setToast({ title: 'Success', message: 'Payment approved!', variant: 'success' });
        fetchData();
      })
      .catch(() => setToast({ title: 'Error', message: 'Failed to approve payment', variant: 'error' }));
  };

  const handleCreatePayment = () => {
    paymentApi.initiatePayment(id, Number(order.total), paymentMethod)
      .then(() => {
        setToast({ title: 'Success', message: 'Payment created!', variant: 'success' });
        fetchData();
      })
      .catch((err) => setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to create payment', variant: 'error' }));
  };

  const orderStatusClass = (s) => {
    switch (s) {
      case 'DELIVERED': return 'st-delivered';
      case 'CONFIRMED': return 'st-confirmed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  const paymentStatusClass = (s) => {
    switch (s) {
      case 'PAID': return 'st-paid';
      case 'FAILED': return 'st-failed';
      case 'CANCELLED': return 'st-cancelled';
      default: return 'st-pending';
    }
  };

  if (loading) return <div className="xp-loading">Loading order...</div>;
  if (!order) return <div className="xp-loading" style={{ color: '#cc0000' }}>Order not found.</div>;

  const infoCell = { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 8px', fontSize: '11px' };
  const infoLabel = { color: '#555' };

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        {/* Order summary */}
        <div className="xp-section">
          <div className="xp-section-title">Order #{order.id}</div>
          <div style={infoCell}>
            <span style={infoLabel}>Status:</span><b className={orderStatusClass(order.order_status)}>{order.order_status}</b>
            <span style={infoLabel}>Source:</span><b>{order.order_source}</b>
            <span style={infoLabel}>Date:</span><b>{new Date(order.created_at).toLocaleString()}</b>
            <span style={infoLabel}>Delivery:</span><b>{order.delivery_method}</b>
          </div>
        </div>

        {/* Customer info */}
        <div className="xp-section">
          <div className="xp-section-title">Customer Info</div>
          <div style={infoCell}>
            <span style={infoLabel}>Name:</span><span>{order.customer_name}</span>
            <span style={infoLabel}>Email:</span><span>{order.customer_email}</span>
            <span style={infoLabel}>Phone:</span><span>{order.customer_number}</span>
            <span style={infoLabel}>Alt Phone:</span><span>{order.customer_second_num || '-'}</span>
            {order.delivery_method === 'HAND_TO_HAND' ? (
              <span style={infoLabel}>Meetup:</span>
            ) : (
              <span style={infoLabel}>Address:</span>
            )}
            <span>
              {order.delivery_method === 'HAND_TO_HAND'
                ? order.delivery_address || '—'
                : `${order.delivery_address}, ${order.delegation}, ${order.gouvernorat}`}
            </span>
          </div>
        </div>

        {/* Items */}
        {order.items && order.items.length > 0 && (
          <div className="xp-section">
            <div className="xp-section-title">Items</div>
            <div className="flex flex-col gap-1">
              {order.items.map((item, i) => (
                <div key={i} className="xp-list-item flex items-center gap-2">
                  <div
                    className="w-10 h-10 flex items-center justify-center overflow-hidden shrink-0"
                    style={{ background: '#ffffff', border: '1px solid #7f9db9', fontSize: '16px' }}
                  >
                    {item.thumbnail ? (
                      <img src={assetUrl(item.thumbnail)} alt={item.pin_label} className="w-full h-full object-cover block" />
                    ) : (
                      <img src={pinIcon} alt={item.pin_label} className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="m-0 font-medium" style={{ fontSize: '11px' }}>{item.pin_label}</p>
                    <p className="m-0" style={{ fontSize: '10px', color: '#555' }}>
                      ×{item.quantity} @ {Number(item.price_at_purchase).toFixed(2)} TND
                    </p>
                  </div>
                  <p className="m-0 font-medium" style={{ fontSize: '11px' }}>
                    {(Number(item.price_at_purchase) * item.quantity).toFixed(2)} TND
                  </p>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid #aca899', marginTop: '6px', paddingTop: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 'bold' }}>
              <span>Total</span>
              <span>{Number(order.total).toFixed(2)} TND</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="xp-section">
          <div className="xp-section-title">Actions</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button onClick={() => handleStatusChange('CONFIRMED')} disabled={order.order_status === 'CONFIRMED' || order.order_status === 'DELIVERED' || order.order_status === 'CANCELLED'} className="xp-btn">
              Confirm Order
            </button>
            <button onClick={() => handleStatusChange('DELIVERED')} disabled={order.order_status === 'DELIVERED' || order.order_status === 'CANCELLED'} className="xp-btn">
              Mark Delivered
            </button>
            <button onClick={() => handleStatusChange('CANCELLED')} disabled={order.order_status === 'CANCELLED' || order.order_status === 'DELIVERED'} className="xp-btn">
              Cancel Order
            </button>
          </div>
        </div>

        {/* Payment */}
        <div className="xp-section">
          <div className="xp-section-title">Payment</div>
          {payment ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 8px', fontSize: '11px' }}>
              <span style={infoLabel}>Method:</span><span>{payment.payment_method}</span>
              <span style={infoLabel}>Status:</span><b className={paymentStatusClass(payment.payment_status)}>{payment.payment_status}</b>
              <span style={infoLabel}>Amount:</span><span>{Number(payment.amount).toFixed(2)} TND</span>
              {(payment.proof || payment.proofUrl) && (
                <>
                  <span style={infoLabel}>Proof:</span>
                  <a href={payment.proofUrl || assetUrl(payment.proof)} target="_blank" rel="noopener noreferrer">View receipt</a>
                </>
              )}
              {payment.payment_status === 'PENDING' && (
                <div style={{ gridColumn: '1 / -1', marginTop: '4px' }}>
                  <button onClick={handleApprovePayment} className="xp-btn">Approve Payment</button>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p style={{ fontSize: '11px', color: '#555', margin: '0 0 6px' }}>No payment record.</p>
              <div className="field-row-stacked" style={{ maxWidth: '14rem' }}>
                <label>Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="xp-select">
                  <option value="CASH">Cash</option>
                  <option value="D17_MANUAL">D17</option>
                </select>
              </div>
              <div style={{ marginTop: '6px' }}>
                <button onClick={handleCreatePayment} className="xp-btn">Create Payment</button>
              </div>
            </div>
          )}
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

export default AdminOrderDetail;
