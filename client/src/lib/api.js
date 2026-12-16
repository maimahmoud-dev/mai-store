const TOKEN_KEY = 'mai_admin_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const error = new Error(data.error || 'حصل خطأ غير متوقع');
    error.status = res.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export const api = {
  categories: () => request('/categories'),
  products: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  product: (slug) => request(`/products/${slug}`),
  zones: () => request('/shipping/zones'),
  createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
  trackOrder: (number, phone) =>
    request(`/orders/track?number=${encodeURIComponent(number)}&phone=${encodeURIComponent(phone)}`),
  login: (email, password) => request('/admin/login', { method: 'POST', body: { email, password } }),
  me: () => request('/admin/me', { auth: true }),
  demoLogin: () => request('/admin/demo'),
  changePassword: (currentPassword, newPassword) =>
    request('/admin/password', { method: 'POST', body: { currentPassword, newPassword }, auth: true }),
  stats: () => request('/admin/stats', { auth: true }),
  adminProducts: () => request('/admin/products', { auth: true }),
  createProduct: (payload) => request('/admin/products', { method: 'POST', body: payload, auth: true }),
  updateProduct: (id, payload) => request(`/admin/products/${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteProduct: (id) => request(`/admin/products/${id}`, { method: 'DELETE', auth: true }),
  adminCategories: () => request('/admin/categories', { auth: true }),
  createCategory: (payload) => request('/admin/categories', { method: 'POST', body: payload, auth: true }),
  updateCategory: (id, payload) => request(`/admin/categories/${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE', auth: true }),
  adminOrders: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/admin/orders${qs ? `?${qs}` : ''}`, { auth: true });
  },
  adminOrder: (id) => request(`/admin/orders/${id}`, { auth: true }),
  setOrderStatus: (id, status) => request(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status }, auth: true }),
  adminUsers: () => request('/admin/users', { auth: true }),
  createUser: (payload) => request('/admin/users', { method: 'POST', body: payload, auth: true }),
  setUserActive: (id, active) => request(`/admin/users/${id}`, { method: 'PATCH', body: { active }, auth: true }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE', auth: true }),
  adminZones: () => request('/admin/zones', { auth: true }),
  createZone: (payload) => request('/admin/zones', { method: 'POST', body: payload, auth: true }),
  updateZone: (id, payload) => request(`/admin/zones/${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteZone: (id) => request(`/admin/zones/${id}`, { method: 'DELETE', auth: true })
};
