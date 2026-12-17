import { api } from './client';
import type {
  Address,
  BusinessProfile,
  CartTotals,
  DeliveryZone,
  LowStockRow,
  OrderDetail,
  OrderSummary,
  Paginated,
  PaymentRecord,
  PickupLocation,
  Rider,
  SlotOption,
  StaffDashboard,
  StaffOrderDetail,
  StaffOrderSummary,
  StaffQueue,
  TrackingPayload,
  Review,
  Banner,
  Testimonial,
  ContentPage,
  BrandInfo,
  InboxItem,
  PaymentHistoryItem,
  NotificationPrefs,
  GuestOrderTrack,
  User,
  ReportSummary,
  SupplierSummary,
  GoodsReceivedRow,
} from './types';

export interface CheckoutSummaryBody {
  fulfilment: 'delivery' | 'pickup';
  delivery_zone_id?: number | null;
  coupon_code?: string | null;
}

export interface PlaceOrderBody {
  name: string;
  email: string;
  phone: string;
  fulfilment: 'delivery' | 'pickup';
  delivery_zone_id?: number | null;
  address_id?: number | null;
  address?: {
    recipient_name?: string;
    phone?: string;
    line1: string;
    line2?: string;
    area: string;
    landmark?: string;
    city: string;
    save?: boolean;
  };
  pickup_location_id?: number | null;
  scheduled_date: string;
  scheduled_slot_label: string;
  delivery_instructions?: string;
  customer_notes?: string;
  coupon_code?: string | null;
}

export interface PlacedOrder {
  order_number: string;
  status: string;
  estimated_total_cents: number;
  tracking_token: string | null;
  pickup_reference: string | null;
}

export const checkoutApi = {
  deliveryZones: () => api.get<{ data: DeliveryZone[] }>('/checkout/delivery-zones').then((r) => r.data.data),

  deliverySlots: (zoneId: number) =>
    api.get<{ data: SlotOption[] }>(`/checkout/delivery-zones/${zoneId}/slots`).then((r) => r.data.data),

  pickupLocations: () => api.get<{ data: PickupLocation[] }>('/checkout/pickup-locations').then((r) => r.data.data),

  pickupSlots: (locationId: number) =>
    api.get<{ data: SlotOption[] }>(`/checkout/pickup-locations/${locationId}/slots`).then((r) => r.data.data),

  summary: (body: CheckoutSummaryBody) =>
    api.post<{ data: CartTotals }>('/checkout/summary', body).then((r) => r.data.data),

  /** The idempotency key is generated once per checkout attempt and reused on any retry of that attempt. */
  placeOrder: (body: PlaceOrderBody, idempotencyKey: string) =>
    api
      .post<{ data: PlacedOrder }>('/checkout', body, { headers: { 'Idempotency-Key': idempotencyKey } })
      .then((r) => r.data.data),
};

export const addressApi = {
  list: () => api.get<{ data: Address[] }>('/addresses').then((r) => r.data.data),

  create: (body: Omit<Address, 'id' | 'is_default'> & { is_default?: boolean }) =>
    api.post<{ data: Address }>('/addresses', body).then((r) => r.data.data),
};

export const orderApi = {
  list: (page: number) => api.get<Paginated<OrderSummary>>('/orders', { params: { page } }).then((r) => r.data),

  show: (orderNumber: string) =>
    api.get<{ data: OrderDetail }>(`/orders/${orderNumber}`).then((r) => r.data.data),

  track: (orderNumber: string) =>
    api.get<{ data: TrackingPayload }>(`/orders/${orderNumber}/track`).then((r) => r.data.data),

  cancel: (orderNumber: string) =>
    api.post<{ data: OrderSummary }>(`/orders/${orderNumber}/cancel`).then((r) => r.data.data),

  reorder: (orderNumber: string) =>
    api.post<{ added: number; skipped: number }>(`/orders/${orderNumber}/reorder`).then((r) => r.data),

  startPayment: (orderNumber: string, phone: string) =>
    api
      .post<{ data: PaymentRecord }>(`/orders/${orderNumber}/payments`, { phone })
      .then((r) => r.data.data),

  payments: (orderNumber: string) =>
    api.get<{ data: PaymentRecord[] }>(`/orders/${orderNumber}/payments`).then((r) => r.data.data),

  payment: (reference: string) =>
    api.get<{ data: PaymentRecord }>(`/payments/${reference}`).then((r) => r.data.data),
};

export interface AddressInput {
  label?: string | null;
  recipient_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  area: string;
  landmark?: string | null;
  city: string;
  is_default?: boolean;
}

export const addressBook = {
  list: () => api.get<{ data: Address[] }>('/addresses').then((r) => r.data.data),
  create: (body: AddressInput) => api.post<{ data: Address }>('/addresses', body).then((r) => r.data.data),
  update: (id: number, body: Partial<AddressInput>) =>
    api.patch<{ data: Address }>(`/addresses/${id}`, body).then((r) => r.data.data),
  remove: (id: number) => api.delete(`/addresses/${id}`),
};

export interface BusinessInput {
  business_name: string;
  business_type?: string | null;
  contact_person: string;
  business_phone: string;
  business_email: string;
  business_address: string;
  registration_number?: string | null;
  tax_pin?: string | null;
}

export const businessApi = {
  show: () => api.get<{ data: BusinessProfile | null }>('/customer/business').then((r) => r.data.data),
  save: (body: BusinessInput) => api.put<{ data: BusinessProfile | null }>('/customer/business', body).then((r) => r.data.data),
};

export const staffApi = {
  dashboard: () => api.get<{ data: StaffDashboard }>('/staff/dashboard').then((r) => r.data.data),
  queue: (queue: StaffQueue, page: number) =>
    api.get<Paginated<StaffOrderSummary>>('/staff/orders', { params: { queue, page } }).then((r) => r.data),
  order: (orderNumber: string) =>
    api.get<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}`).then((r) => r.data.data),
  fulfilment: (orderNumber: string, action: string) =>
    api.post<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}/fulfilment`, { action }).then((r) => r.data.data),
  assignRider: (orderNumber: string, riderId: number) =>
    api.post<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}/assign-rider`, { rider_id: riderId }).then((r) => r.data.data),
  collect: (orderNumber: string, body: { collected_by_name: string; phone?: string; identification?: string; notes?: string }) =>
    api.post<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}/collect`, body).then((r) => r.data.data),
  recordWeights: (orderNumber: string, weights: Record<number, number>, reasons: Record<number, string>) =>
    api.post<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}/weights`, { weights, reasons }).then((r) => r.data.data),
  finalizeWeights: (orderNumber: string) =>
    api.post<{ data: StaffOrderDetail }>(`/staff/orders/${orderNumber}/finalize`, { confirmed: true }).then((r) => r.data.data),
  riders: () => api.get<{ data: Rider[] }>('/staff/riders').then((r) => r.data.data),
  lowStock: () => api.get<{ data: LowStockRow[] }>('/staff/inventory/low-stock').then((r) => r.data.data),
};

export const reviewApi = {
  list: (slug: string, page: number) =>
    api.get<Paginated<Review>>(`/products/${slug}/reviews`, { params: { page } }).then((r) => r.data),
  create: (slug: string, body: { rating: number; title?: string; body: string }) =>
    api.post<{ data: { id: number; is_approved: boolean }; message: string }>(`/products/${slug}/reviews`, body).then((r) => r.data),
};

export const accountApi = {
  updateProfile: (body: { name?: string; phone?: string }) =>
    api.patch<{ user: User }>('/customer/profile', body).then((r) => r.data),
  changePassword: (body: { current_password: string; password: string; password_confirmation: string }) =>
    api.patch<{ message: string }>('/customer/password', body).then((r) => r.data.message),
  payments: (page: number) => api.get<Paginated<PaymentHistoryItem>>('/payments', { params: { page } }).then((r) => r.data),
  notificationPrefs: () => api.get<NotificationPrefs>('/customer/notification-preferences').then((r) => r.data),
  saveNotificationPrefs: (body: NotificationPrefs) =>
    api.put<NotificationPrefs>('/customer/notification-preferences', body).then((r) => r.data),
};

export const inboxApi = {
  list: (page: number) => api.get<Paginated<InboxItem>>('/notifications', { params: { page } }).then((r) => r.data),
  unread: () => api.get<{ data: { unread: number } }>('/notifications/unread-count').then((r) => r.data.data.unread),
  markAllRead: () => api.post('/notifications/read-all'),
  markRead: (id: string) => api.post(`/notifications/${id}/read`),
};

export const contentApi = {
  banners: () => api.get<{ data: Banner[] }>('/content/banners').then((r) => r.data.data),
  testimonials: () => api.get<{ data: Testimonial[] }>('/content/testimonials').then((r) => r.data.data),
  page: (slug: string) => api.get<{ data: ContentPage }>(`/content/pages/${slug}`).then((r) => r.data.data),
  brand: () => api.get<{ data: BrandInfo }>('/content/brand').then((r) => r.data.data),
};

/** Guest orders: every call carries the tracking token from checkout in X-Tracking-Token. */
export const guestApi = {
  track: (orderNumber: string, token: string) =>
    api
      .get<{ data: GuestOrderTrack }>(`/guest-orders/${orderNumber}/track`, { headers: { 'X-Tracking-Token': token } })
      .then((r) => r.data.data),
  startPayment: (orderNumber: string, token: string, phone: string) =>
    api
      .post<{ data: PaymentHistoryItem }>(`/guest-orders/${orderNumber}/payments`, { phone }, { headers: { 'X-Tracking-Token': token } })
      .then((r) => r.data.data),
  paymentStatus: (orderNumber: string, token: string, reference: string) =>
    api
      .get<{ data: PaymentHistoryItem }>(`/guest-orders/${orderNumber}/payments/${reference}`, { headers: { 'X-Tracking-Token': token } })
      .then((r) => r.data.data),
};

export const goodsApi = {
  receive: (body: { variant_id: number; quantity: number; batch_code: string; supplier_id?: number; expires_on?: string; unit_cost_cents?: number }) =>
    api.post<{ data: { batch_id: number; batch_code: string; variant_id: number; quantity: number } }>('/staff/inventory/receive', body).then((r) => r.data.data),
};


export const closureApi = {
  close: (body: { password: string; confirm: string }) =>
    api.post<{ message: string }>('/customer/account/close', body).then((r) => r.data.message),
};

export const reportsApi = {
  summary: (from: string, to: string) =>
    api.get<{ data: ReportSummary }>('/staff/reports/summary', { params: { from, to } }).then((r) => r.data.data),
};

export const purchasingApi = {
  suppliers: () => api.get<{ data: SupplierSummary[] }>('/staff/suppliers').then((r) => r.data.data),
  createSupplier: (body: { name: string; contact_person?: string; phone?: string; email?: string; address?: string }) =>
    api.post<{ data: { id: number; name: string } }>('/staff/suppliers', body).then((r) => r.data.data),
  goodsReceived: (page: number, supplierId?: number) =>
    api
      .get<Paginated<GoodsReceivedRow>>('/staff/goods-received', { params: { page, supplier_id: supplierId } })
      .then((r) => r.data),
};

export interface InventoryRow {
  variant_id: number;
  product_name: string | null;
  variant_name: string | null;
  sku: string | null;
  on_hand: number;
  reserved: number;
  available: number;
  low_stock_threshold: number;
  low: boolean;
  allow_negative: boolean;
  valuation_cents: number;
}

export interface InventoryPageResponse {
  data: InventoryRow[];
  current_page: number;
  last_page: number;
  total: number;
  total_valuation_cents: number;
}

export interface MovementRow {
  id: number;
  variant_id: number;
  type: string | null;
  quantity: number;
  on_hand_after: number;
  reason: string | null;
  user_name: string | null;
  created_at: string | null;
}

export const stockApi = {
  list: (page: number, search: string, lowOnly: boolean) =>
    api
      .get<InventoryPageResponse>('/staff/inventory', { params: { page, search: search || undefined, low_only: lowOnly ? 1 : undefined } })
      .then((r) => r.data),
  movements: (page: number, variantId?: number) =>
    api.get<Paginated<MovementRow>>('/staff/inventory/movements', { params: { page, variant_id: variantId } }).then((r) => r.data),
  adjust: (variantId: number, body: { delta: number; reason: string; waste?: boolean }) =>
    api.post<{ data: { variant_id: number; on_hand: number } }>(`/staff/inventory/${variantId}/adjust`, body).then((r) => r.data.data),
};
