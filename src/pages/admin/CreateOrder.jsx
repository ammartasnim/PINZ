import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminCreateOrder, getAllPinsAdmin } from '../../api/adminApi';
import LocationSelector from '../../components/LocationSelector';
import XPToast from '../../components/XPToast';

const CreateOrder = () => {
  const navigate = useNavigate();
  const [pins, setPins] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    customerName: '',
    customerNumber: '',
    customerSecondNum: '',
    deliveryMethod: 'HAND_TO_HAND',
    shippingFee: '3',
    deliveryAddress: '',
    gouvernorat: '',
    delegation: '',
  });

  const [orderItems, setOrderItems] = useState([
    { type: 'existing', pinId: '', quantity: 1, label: '', price: '3', file: null, preview: '', pinSearch: '' },
  ]);

  const [pinDropdownOpen, setPinDropdownOpen] = useState({});

  const pinRefs = useRef({});

  useEffect(() => {
    getAllPinsAdmin()
      .then((res) => setPins(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      Object.keys(pinDropdownOpen).forEach((key) => {
        if (pinRefs.current[key] && !pinRefs.current[key].contains(e.target)) {
          setPinDropdownOpen((prev) => ({ ...prev, [key]: false }));
        }
      });
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [pinDropdownOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'deliveryMethod') {
      const feeByMethod = { HAND_TO_HAND: '3', RAPID_POSTE: '5', DELIVERY_SERVICE: '8' };
      setForm((prev) => ({ ...prev, deliveryMethod: value, shippingFee: feeByMethod[value] || prev.shippingFee }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const addItem = () => {
    setOrderItems([...orderItems, { type: 'existing', pinId: '', quantity: 1, label: '', price: '3', file: null, preview: '', pinSearch: '' }]);
  };

  const removeItem = (idx) => {
    setOrderItems(orderItems.filter((_, i) => i !== idx));
  };

  const updateItem = (idx, field, value) => {
    setOrderItems((prev) => prev.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    ));
  };

  const updateItemFields = (idx, fields) => {
    setOrderItems((prev) => prev.map((item, i) =>
      i === idx ? { ...item, ...fields } : item
    ));
  };

  const handleFile = (idx, e) => {
    const file = e.target.files[0];
    if (file) {
      updateItemFields(idx, { file, preview: URL.createObjectURL(file) });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);

    if (!form.customerName || !form.customerNumber) {
      setToast({ title: 'Error', message: 'Please fill in all required customer fields.', variant: 'error' });
      return;
    }

    if (form.deliveryMethod !== 'HAND_TO_HAND' && (!form.deliveryAddress || !form.gouvernorat || !form.delegation)) {
      setToast({ title: 'Error', message: 'Please fill in the delivery address and location.', variant: 'error' });
      return;
    }

    const validItems = orderItems.filter(
      (item) => item.type === 'existing' ? item.pinId : (item.label && item.price)
    );

    if (validItems.length === 0) {
      setToast({ title: 'Error', message: 'Add at least one item to the order.', variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('customerName', form.customerName);
      formData.append('customerNumber', form.customerNumber);
      formData.append('customerSecondNum', form.customerSecondNum || '');
      formData.append('deliveryMethod', form.deliveryMethod);
      formData.append('shippingFee', parseFloat(form.shippingFee) || 0);
      formData.append('deliveryAddress', form.deliveryAddress);
      if (form.deliveryMethod !== 'HAND_TO_HAND') {
        formData.append('gouvernorat', form.gouvernorat);
        formData.append('delegation', form.delegation);
      }

      const itemsPayload = validItems.map((item, idx) => {
        if (item.type === 'existing') {
          const selected = pins.find((p) => p.id === Number(item.pinId));
          return { pinId: Number(item.pinId), quantity: Number(item.quantity), label: selected?.label, price: selected?.price };
        }
        if (item.file) {
          formData.append(`itemImage_${idx}`, item.file);
        }
        return { type: 'custom', label: item.label, price: item.price, quantity: Number(item.quantity) };
      });

      formData.append('items', JSON.stringify(itemsPayload));

      await adminCreateOrder(formData);
      navigate('/admin/orders');
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to create order.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const removeBtnStyle = {
    fontSize: '13px',
    lineHeight: '1',
    color: '#cc0000',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px 4px',
    minWidth: 'unset',
    minHeight: 'unset',
    boxShadow: 'none',
    alignSelf: 'center',
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
     

      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        <form onSubmit={handleSubmit}>
          {/* Customer Information */}
          <div className="xp-section">
            <div className="xp-section-title">Customer Information</div>
            <div className="field-row-stacked">
              <label>Full Name *</label>
              <input type="text" name="customerName" value={form.customerName} onChange={handleChange} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <div className="field-row-stacked">
                <label>Phone *</label>
                <input type="text" name="customerNumber" value={form.customerNumber} onChange={handleChange} required />
              </div>
              <div className="field-row-stacked">
                <label>Alt Phone</label>
                <input type="text" name="customerSecondNum" value={form.customerSecondNum} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Delivery Details */}
          <div className="xp-section">
            <div className="xp-section-title">Delivery Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {form.deliveryMethod === 'HAND_TO_HAND' ? (
                <div className="field-row-stacked" style={{ gridColumn: '1 / -1' }}>
                  <label>Proposed Meetup Time & Location</label>
                  <input
                    type="text"
                    name="deliveryAddress"
                    value={form.deliveryAddress}
                    onChange={handleChange}
                    placeholder="e.g. Saturday 3pm in front of the Saïda Beach gate"
                  />
                </div>
              ) : (
                <>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <LocationSelector
                      gouvernorat={form.gouvernorat}
                      delegation={form.delegation}
                      address={form.deliveryAddress}
                      onChange={(field, value) => handleChange({ target: { name: field, value } })}
                      onAutoDetect={() => {}}
                    />
                  </div>
                  <div className="field-row-stacked" style={{ gridColumn: '1 / -1' }}>
                    <label>Delivery Address *</label>
                    <textarea name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} required rows={2} />
                  </div>
                </>
              )}
              <div className="field-row-stacked">
                <label>Delivery Method</label>
                <select name="deliveryMethod" value={form.deliveryMethod} onChange={handleChange}>
                  <option value="HAND_TO_HAND">Hand to Hand</option>
                  <option value="DELIVERY_SERVICE">Delivery Service</option>
                  <option value="RAPID_POSTE">Rapid Poste</option>
                </select>
              </div>
              <div className="field-row-stacked">
                <label>Shipping Fee (TND)</label>
                <input type="number" name="shippingFee" value={form.shippingFee} onChange={handleChange} min="0" step="0.5" />
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="xp-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div className="xp-section-title" style={{ marginBottom: 0 }}>Order Items</div>
              <button type="button" onClick={addItem} className="xp-btn-sm">+ Add Item</button>
            </div>

            {orderItems.map((item, idx) => (
              <div key={idx} className="xp-list-item" style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                <div style={{ width: '7rem', minWidth: '7rem' }}>
                  <label style={{ fontSize: '10px', color: '#444' }}>Type</label>
                  <select value={item.type} onChange={(e) => updateItem(idx, 'type', e.target.value)} style={{ width: '100%' }}>
                    <option value="existing">From Catalog</option>
                    <option value="custom">New Custom Pin</option>
                  </select>
                </div>

                {item.type === 'existing' ? (
                  <>
                    <div ref={(el) => { pinRefs.current[idx] = el; }} style={{ flex: 2, minWidth: 0, position: 'relative' }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Pin</label>
                      <button type="button" className="loc-field"
                        onClick={() => setPinDropdownOpen((prev) => ({ ...prev, [idx]: !prev[idx] }))}>
                        {pins.find((p) => p.id === Number(item.pinId))?.label || 'Search pins...'}
                      </button>
                      {pinDropdownOpen[idx] && (
                        <div className="loc-menu" style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, right: 0, marginTop: '2px' }}>
                          <input type="text" value={item.pinSearch || ''}
                            onChange={(e) => updateItem(idx, 'pinSearch', e.target.value)}
                            placeholder="Search pins..." autoFocus
                            style={{ width: '100%', marginBottom: '2px', boxSizing: 'border-box' }} />
                          <div style={{ maxHeight: '9rem', overflowY: 'auto' }}>
                            {pins.filter((p) => {
                              const s = (item.pinSearch || '').toLowerCase();
                              return !s || p.label.toLowerCase().includes(s);
                            }).map((p) => (
                              <button key={p.id} type="button"
                                onClick={() => { updateItemFields(idx, { pinId: String(p.id), pinSearch: '' }); setPinDropdownOpen((prev) => ({ ...prev, [idx]: false })); }}
                                className={`loc-item ${Number(item.pinId) === p.id ? 'loc-item-selected' : ''}`}>
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ width: '3.5rem', minWidth: '3.5rem' }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Qty</label>
                      <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} style={{ width: '100%' }} />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Label *</label>
                      <input type="text" value={item.label} onChange={(e) => updateItem(idx, 'label', e.target.value)} placeholder="Custom pin name" style={{ width: '100%' }} />
                    </div>
                    <div style={{ width: '4.5rem', minWidth: '4.5rem' }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Price *</label>
                      <input type="number" min="0" step="0.5" value={item.price} onChange={(e) => updateItem(idx, 'price', e.target.value)} placeholder="3.00" style={{ width: '100%' }} />
                    </div>
                    <div style={{ width: '3.5rem', minWidth: '3.5rem' }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Qty</label>
                      <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} style={{ width: '100%' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '10px', color: '#444' }}>Image</label>
                      <input type="file" accept="image/*" onChange={(e) => handleFile(idx, e)} style={{ padding: '2px', width: '100%', boxSizing: 'border-box' }} />
                      {item.preview && (
                        <img src={item.preview} alt="preview" style={{ marginTop: '2px', width: '32px', height: '32px', objectFit: 'cover', border: '1px solid #aca899', background: '#fff' }} />
                      )}
                    </div>
                  </>
                )}

                <button type="button" onClick={() => removeItem(idx)} title="Remove item" style={removeBtnStyle}>✕</button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button type="submit" disabled={submitting} className="xp-btn">
              {submitting ? 'Creating Order...' : 'Create Custom Order'}
            </button>
            <button type="button" onClick={() => navigate('/admin/orders')} className="xp-btn">Cancel</button>
          </div>
        </form>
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

export default CreateOrder;
