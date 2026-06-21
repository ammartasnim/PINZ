import API from './axios';

// Protected: Initiate a payment session (Konnect or D17)
// Creates a pending payment record and starts the gateway session if using Konnect
export const initiatePayment = async (orderId, amount, method) => {
  const response = await API.post('/payments', { orderId, amount, method });
  return response.data; // Shape: { status: 'success', data: payment, payUrl?: '...' }
};

// Protected: Fetch payment status for an order
// Retrieves the current payment record to check status (PENDING, PAID, FAILED)
export const getPaymentByOrder = async (orderId) => {
  const response = await API.get(`/payments/order/${orderId}`);
  return response.data; // Shape: { status: 'success', data: payment }
};

// Protected: Upload D17 receipt image for manual verification
// Attaches payment proof image for admin to review and verify the manual transfer
export const uploadPaymentProof = async (orderId, file) => {
  const formData = new FormData();
  formData.append('proof', file);
  const response = await API.post(`/payments/upload-proof/${orderId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data; // Shape: { status: 'success', message: '...', data: payment }
};

// Admin Protected: Approve manual D17 payment receipt
// Verifies the D17 transfer receipt and marks payment as PAID + confirms the order
export const approveManualPayment = async (orderId) => {
  const response = await API.post(`/payments/admin/approve/${orderId}`);
  return response.data; // Shape: { status: 'success', message: '...' }
};
