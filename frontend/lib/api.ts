// lib/api.ts
import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("ci_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("ci_token");
      localStorage.removeItem("ci_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  signup: (d: any) => api.post("/api/auth/signup", d),
  login: (d: any) => api.post("/api/auth/login", d),
  forgotPassword: (email: string) => api.post("/api/auth/forgot-password", { email }),
  resetPassword: (d: any) => api.post("/api/auth/reset-password", d),
  me: () => api.get("/api/auth/me"),
};

// ── Products ─────────────────────────────────────────────────────────────────
export const productsApi = {
  list: (params?: any) => api.get("/api/products", { params }),
  get: (id: number) => api.get(`/api/products/${id}`),
  create: (d: any) => api.post("/api/products", d),
  update: (id: number, d: any) => api.put(`/api/products/${id}`, d),
  delete: (id: number) => api.delete(`/api/products/${id}`),
  categories: () => api.get("/api/products/categories/all"),
  createCategory: (d: any) => api.post("/api/products/categories", d),
  reorderSuggestions: () => api.get("/api/products/reorder/suggestions"),
};

// ── Receipts ──────────────────────────────────────────────────────────────────
export const receiptsApi = {
  list: (params?: any) => api.get("/api/receipts", { params }),
  get: (id: number) => api.get(`/api/receipts/${id}`),
  create: (d: any) => api.post("/api/receipts", d),
  validate: (id: number, quantities: any[]) => api.post(`/api/receipts/${id}/validate`, quantities),
  cancel: (id: number) => api.delete(`/api/receipts/${id}`),
  downloadPdf: (id: number) => `${API_BASE}/api/invoices/receipt/${id}`,
};

// ── Deliveries ────────────────────────────────────────────────────────────────
export const deliveriesApi = {
  list: (params?: any) => api.get("/api/deliveries", { params }),
  get: (id: number) => api.get(`/api/deliveries/${id}`),
  create: (d: any) => api.post("/api/deliveries", d),
  validate: (id: number) => api.post(`/api/deliveries/${id}/validate`),
  downloadInvoice: (id: number) => `${API_BASE}/api/invoices/delivery/${id}`,
};

// ── Transfers ─────────────────────────────────────────────────────────────────
export const transfersApi = {
  list: (params?: any) => api.get("/api/transfers", { params }),
  get: (id: number) => api.get(`/api/transfers/${id}`),
  create: (d: any) => api.post("/api/transfers", d),
  validate: (id: number) => api.post(`/api/transfers/${id}/validate`),
};

// ── Adjustments ───────────────────────────────────────────────────────────────
export const adjustmentsApi = {
  list: (params?: any) => api.get("/api/adjustments", { params }),
  create: (d: any) => api.post("/api/adjustments", d),
  validate: (id: number) => api.post(`/api/adjustments/${id}/validate`),
};

// ── Move History ──────────────────────────────────────────────────────────────
export const movementsApi = {
  list: (params?: any) => api.get("/api/movements", { params }),
};

// ── Dashboard & Analytics ─────────────────────────────────────────────────────
export const dashboardApi = {
  get: () => api.get("/api/dashboard"),
};

export const analyticsApi = {
  stockChart: (days?: number) => api.get("/api/analytics/stock-movement-chart", { params: { days } }),
  topProducts: () => api.get("/api/analytics/top-products"),
  warehouseDistribution: () => api.get("/api/analytics/warehouse-distribution"),
  heatmap: (warehouse_id: number) => api.get("/api/analytics/heatmap", { params: { warehouse_id } }),
  forecast: (product_id: number) => api.get("/api/analytics/demand-forecast", { params: { product_id } }),
};

// ── Warehouses ────────────────────────────────────────────────────────────────
export const warehousesApi = {
  list: () => api.get("/api/warehouses"),
  create: (d: any) => api.post("/api/warehouses", d),
};

// ── Suppliers ────────────────────────────────────────────────────────────────
export const suppliersApi = {
  list: () => api.get("/api/suppliers"),
  create: (d: any) => api.post("/api/suppliers", d),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsApi = {
  status: () => api.get("/api/notifications/status"),
  testEmail: (to_email: string) => api.post("/api/notifications/test-email", { to_email }),
  testWhatsApp: (to_phone: string) => api.post("/api/notifications/test-whatsapp", { to_phone }),
};
