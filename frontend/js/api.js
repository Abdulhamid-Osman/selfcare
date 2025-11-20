const API_BASE_URL = 'http://localhost:5000/api';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
}

// Auth API
export const authAPI = {
  register: (userData) => apiCall('/auth/register', { method: 'POST', body: userData }),
  login: (credentials) => apiCall('/auth/login', { method: 'POST', body: credentials }),
  getProfile: () => apiCall('/auth/profile'),
};

// Products API
export const productsAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiCall(`/products?${params}`);
  },
  getById: (id) => apiCall(`/products/${id}`),
  create: (productData) => apiCall('/products', { method: 'POST', body: productData }),
  update: (id, productData) => apiCall(`/products/${id}`, { method: 'PUT', body: productData }),
  delete: (id) => apiCall(`/products/${id}`, { method: 'DELETE' }),
};

// Orders API
// Add to ordersAPI
export const ordersAPI = {
  create: (orderData) => apiCall('/orders', { method: 'POST', body: orderData }),
  getUserOrders: () => apiCall('/orders/myorders'),
  getAll: () => apiCall('/orders'),
  updateStatus: (id, status) => apiCall(`/orders/${id}/status`, { method: 'PUT', body: { orderStatus: status } }),
  verifyPayment: (id) => apiCall(`/orders/${id}/verify-payment`, { method: 'PUT' }),
  completeCashPayment: (id) => apiCall(`/orders/${id}/complete-cash-payment`, { method: 'PUT' }),
  failPayment: (id) => apiCall(`/orders/${id}/fail-payment`, { method: 'PUT' }),
};

// Appointments API
export const appointmentsAPI = {
  book: (appointmentData) => apiCall('/appointments', { method: 'POST', body: appointmentData }),
  getUserAppointments: () => apiCall('/appointments/my'),
  getAll: () => apiCall('/appointments'),
  reschedule: (id, newDate) => apiCall(`/appointments/reschedule/${id}`, { method: 'PUT', body: { scheduledDate: newDate } }),
  updateStatus: (id, status) => apiCall(`/appointments/status/${id}`, { method: 'PUT', body: { status } }),
  cancel: (id) => apiCall(`/appointments/cancel/${id}`, { method: 'PUT' }),
};

// Goals API
export const goalsAPI = {
  create: (goalData) => apiCall('/goals', { method: 'POST', body: goalData }),
  getUserGoals: () => apiCall('/goals/my'),
  updateProgress: (id, progressData) => apiCall(`/goals/progress/${id}`, { method: 'PUT', body: progressData }),
  updateRoutine: (goalId, routineIndex, completed) => 
    apiCall(`/goals/routine/${goalId}/${routineIndex}`, { method: 'PUT', body: { completed } }),
  delete: (id) => apiCall(`/goals/${id}`, { method: 'DELETE' }),
};

// Suppliers API
export const suppliersAPI = {
  create: (supplierData) => apiCall('/suppliers', { method: 'POST', body: supplierData }),
  getAll: () => apiCall('/suppliers'),
  update: (id, supplierData) => apiCall(`/suppliers/${id}`, { method: 'PUT', body: supplierData }),
  delete: (id) => apiCall(`/suppliers/${id}`, { method: 'DELETE' }),
};
// Add to the existing api.js file
export const reportsAPI = {
    getSales: (startDate, endDate) => {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return apiCall(`/reports/sales?${params}`);
    },
    getStock: () => apiCall('/reports/stock'),
    getAppointments: (startDate, endDate) => {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return apiCall(`/reports/appointments?${params}`);
    }
};