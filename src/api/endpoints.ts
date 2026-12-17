import { api } from './client';
import type {
  AuthResponse,
  Category,
  CartPayload,
  Paginated,
  ProductDetail,
  ProductSummary,
  User,
} from './types';
import { DEVICE_NAME } from '@/store/session';

export const authApi = {
  login: (body: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', { ...body, device_name: DEVICE_NAME }).then((r) => r.data),

  register: (body: { name: string; email: string; phone: string; password: string; password_confirmation: string }) =>
    api.post<AuthResponse>('/auth/register', { ...body, device_name: DEVICE_NAME }).then((r) => r.data),

  me: () => api.get<{ user: User }>('/auth/me').then((r) => r.data.user),

  logout: () => api.post('/auth/logout'),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/auth/forgot-password', { email, client: 'mobile' }).then((r) => r.data.message),

  resetPassword: (body: { token: string; email: string; password: string; password_confirmation: string }) =>
    api.post<{ message: string }>('/auth/reset-password', body).then((r) => r.data.message),
};

export const catalogueApi = {
  categories: () => api.get<{ data: Category[] }>('/categories').then((r) => r.data.data),

  featured: () => api.get<{ data: ProductSummary[] }>('/products/featured').then((r) => r.data.data),

  products: (params: { search?: string; category?: string; page?: number; per_page?: number }) =>
    api.get<Paginated<ProductSummary>>('/products', { params }).then((r) => r.data),

  product: (slug: string) => api.get<{ data: ProductDetail }>(`/products/${slug}`).then((r) => r.data.data),
};

export const cartApi = {
  show: () => api.get<CartPayload>('/cart').then((r) => r.data),

  addItem: (body: { product_variant_id: number; quantity: number; requested_weight_grams?: number }) =>
    api.post<CartPayload>('/cart/items', body).then((r) => r.data),

  updateItem: (itemId: number, body: { quantity?: number; requested_weight_grams?: number }) =>
    api.patch<CartPayload>(`/cart/items/${itemId}`, body).then((r) => r.data),

  removeItem: (itemId: number) => api.delete<CartPayload>(`/cart/items/${itemId}`).then((r) => r.data),

  applyCoupon: (code: string) => api.post<CartPayload>('/cart/coupon', { code }).then((r) => r.data),

  removeCoupon: () => api.delete<CartPayload>('/cart/coupon').then((r) => r.data),
};
