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
    deliveryMethod: 'PERSONAL_DELIVERY',
    shippingFee: '0',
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

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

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

    if (!form.customerName || !form.customerNumber || !form.deliveryAddress || !form.gouvernorat || !form.delegation) {
      setToast({ title: 'Error', message: 'Please fill in all required customer fields.', variant: 'error' });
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
      formData.append('gouvernorat', form.gouvernorat);
      formData.append('delegation', form.delegation);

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

  return (
    <div className="text-white max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Create Custom Order</h1>

      <form onSubmit={handleSubmit}>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
          <h2 className="font-semibold mb-3">Customer Information</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Full Name *</label>
              <input type="text" name="customerName" value={form.customerName} onChange={handleChange} required
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Phone *</label>
              <input type="text" name="customerNumber" value={form.customerNumber} onChange={handleChange} required
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Alt Phone</label>
              <input type="text" name="customerSecondNum" value={form.customerSecondNum} onChange={handleChange}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
          <h2 className="font-semibold mb-3">Delivery Details</h2>
          <div className="grid grid-cols-2 gap-3">
            <LocationSelector
              gouvernorat={form.gouvernorat}
              delegation={form.delegation}
              address={form.deliveryAddress}
              onChange={(field, value) => handleChange({ target: { name: field, value } })}
            />
            <div className="col-span-2">
              <label className="block text-sm text-zinc-400 mb-1">Delivery Address *</label>
              <textarea name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} required rows={2}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Delivery Method</label>
              <select name="deliveryMethod" value={form.deliveryMethod} onChange={handleChange}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500">
                <option value="PERSONAL_DELIVERY">Personal Delivery</option>
                <option value="DELIVERY_SERVICE">Delivery Service</option>
                <option value="RAPID_POSTE">Rapid Poste</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Shipping Fee (TND)</label>
              <input type="number" name="shippingFee" value={form.shippingFee} onChange={handleChange} min="0" step="0.5"
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Order Items</h2>
            <button type="button" onClick={addItem} className="rounded bg-zinc-700 px-3 py-1 text-xs hover:bg-zinc-600">
              + Add Item
            </button>
          </div>

          {orderItems.map((item, idx) => (
            <div key={idx} className="flex items-start gap-2 mb-2 p-2 rounded bg-zinc-800/50">
              <div className="flex-1">
                <label className="block text-xs text-zinc-500 mb-1">Type</label>
                <select value={item.type} onChange={(e) => updateItem(idx, 'type', e.target.value)}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500">
                  <option value="existing">From Catalog</option>
                  <option value="custom">New Custom Pin</option>
                </select>
              </div>

              {item.type === 'existing' ? (
                <>
                  <div ref={(el) => { pinRefs.current[idx] = el; }} className="flex-[2] relative">
                    <label className="block text-xs text-zinc-500 mb-1">Pin</label>
                    {pinDropdownOpen[idx] ? (
                      <>
                        <input type="text" value={item.pinSearch || ''} onChange={(e) => { updateItem(idx, 'pinSearch', e.target.value); }} autoFocus
                          placeholder="Search pins..." className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                        <div className="absolute z-20 w-full mt-1 rounded border border-zinc-700 bg-zinc-950 max-h-40 overflow-y-auto">
                          {pins.filter((p) => { const s = (item.pinSearch || '').toLowerCase(); return !s || p.label.toLowerCase().includes(s); }).map((p) => (
                            <button key={p.id} type="button" onClick={() => { updateItemFields(idx, { pinId: String(p.id), pinSearch: '' }); setPinDropdownOpen((prev) => ({ ...prev, [idx]: false })); }}
                              className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${Number(item.pinId) === p.id ? 'text-pink-400' : 'text-white'}`}>
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : item.pinId ? (
                      <button type="button" onClick={() => setPinDropdownOpen((prev) => ({ ...prev, [idx]: true }))}
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-left text-white hover:border-pink-500">
                        {pins.find((p) => p.id === Number(item.pinId))?.label || 'Unknown pin'}
                      </button>
                    ) : (
                      <input type="text" value={item.pinSearch || ''} onChange={(e) => { updateItem(idx, 'pinSearch', e.target.value); setPinDropdownOpen((prev) => ({ ...prev, [idx]: true })); }}
                        onFocus={() => setPinDropdownOpen((prev) => ({ ...prev, [idx]: true }))} placeholder="Search pins..."
                        className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                    )}
                  </div>
                  <div className="w-20">
                    <label className="block text-xs text-zinc-500 mb-1">Qty</label>
                    <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    <label className="block text-xs text-zinc-500 mb-1">Label *</label>
                    <input type="text" value={item.label} onChange={(e) => updateItem(idx, 'label', e.target.value)} placeholder="Custom pin name"
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                  </div>
                  <div className="w-24">
                    <label className="block text-xs text-zinc-500 mb-1">Price *</label>
                    <input type="number" min="0" step="0.5" value={item.price} onChange={(e) => updateItem(idx, 'price', e.target.value)} placeholder="3.00"
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                  </div>
                  <div className="w-20">
                    <label className="block text-xs text-zinc-500 mb-1">Qty</label>
                    <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-white outline-none focus:border-pink-500" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-zinc-500 mb-1">Image</label>
                    <input type="file" accept="image/*" onChange={(e) => handleFile(idx, e)}
                      className="w-full text-xs text-zinc-400 file:mr-2 file:rounded file:border-0 file:bg-pink-600 file:px-2 file:py-1 file:text-xs file:text-white" />
                    {item.preview && (
                      <img src={item.preview} alt="preview" className="mt-1 w-10 h-10 rounded object-cover border border-zinc-700" />
                    )}
                  </div>
                </>
              )}
              <button type="button" onClick={() => removeItem(idx)} className="p-1.5 text-red-400 hover:text-red-300 text-sm mt-5">
                ✕
              </button>
            </div>
          ))}
        </div>

        <button type="submit" disabled={submitting}
          className="w-full rounded bg-pink-600 py-3 font-medium text-white hover:bg-pink-500 disabled:opacity-50">
          {submitting ? 'Creating Order...' : 'Create Custom Order'}
        </button>
      </form>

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