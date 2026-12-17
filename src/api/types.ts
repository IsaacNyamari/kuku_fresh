/** Shapes mirror the actual Laravel responses in app/Http/Controllers/Api/V1 and CartService::pricedLines. */

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  customer_type: 'retail' | 'business' | null;
  is_staff: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
}

export type PricingModel = 'fixed_package' | 'weight_based';

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  pricing_model: PricingModel;
  base_price_cents: number;
  promo_price_cents: number | null;
  weight: { min_grams: number | null; max_grams: number | null; step_grams: number | null };
  category: { id: number; name: string; slug: string } | null;
  image_url: string | null;
}

export interface ProductVariant {
  id: number;
  name: string;
  sku: string;
}

export interface ProductDetail extends ProductSummary {
  description: string | null;
  storage_instructions: string | null;
  preparation_suggestions: string | null;
  nutrition_information: string | null;
  variants: ProductVariant[];
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface CartLine {
  item_id: number;
  variant_id: number;
  product_id: number;
  product_name: string;
  product_slug: string;
  variant_name: string | null;
  sku: string;
  image_url: string | null;
  pricing_model: PricingModel;
  is_variable_weight: boolean;
  quantity: number;
  requested_weight_grams: number | null;
  weight_min_grams: number | null;
  weight_max_grams: number | null;
  weight_step_grams: number | null;
  unit_price_cents: number;
  estimated_line_cents: number;
  preparation_note: string | null;
  stock_available: number;
}

export interface CartTotals {
  lines: unknown[];
  subtotal_cents: number;
  discount_cents: number;
  coupon_code: string | null;
  coupon_error: string | null;
  delivery_fee_cents: number | null;
  delivery_fee_estimated: boolean;
  delivery_zone: string | null;
  estimated_total_cents: number;
  has_variable_weight: boolean;
  currency: string;
}

export interface CartPayload {
  cart_token: string | null;
  lines: CartLine[];
  totals: CartTotals;
}

export interface ValidationErrors {
  [field: string]: string[];
}

export interface Address {
  id: number;
  label: string | null;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  area: string;
  landmark: string | null;
  city: string;
  is_default: boolean;
}

export interface DeliveryZone {
  id: number;
  name: string;
  areas_description: string | null;
  fee_cents: number;
  free_delivery_threshold_cents: number | null;
  minimum_order_cents: number;
}

export interface PickupLocation {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  pickup_instructions: string | null;
  operating_hours: string | null;
}

export interface SlotOption {
  date: string;
  label: string;
  remaining: number;
  available: boolean;
}

export type OrderStatus =
  | 'pending'
  | 'awaiting_weighing'
  | 'awaiting_payment'
  | 'payment_processing'
  | 'confirmed'
  | 'processing'
  | 'preparing'
  | 'ready_for_dispatch'
  | 'ready_for_collection'
  | 'delivered'
  | 'collected'
  | 'cancelled'
  | 'failed'
  | 'refunded';

export type OrderPaymentStatus = 'unpaid' | 'processing' | 'partially_paid' | 'paid' | 'refunded';

export interface OrderSummary {
  order_number: string;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  fulfilment_method: 'delivery' | 'pickup';
  subtotal_cents: number;
  discount_cents: number;
  delivery_fee_cents: number | null;
  estimated_total_cents: number;
  final_total_cents: number | null;
  amount_paid_cents: number;
  amount_due_cents: number;
  has_variable_weight: boolean;
  placed_at: string | null;
}

export interface OrderItemView {
  product_name: string;
  variant_name: string | null;
  quantity: number;
  requested_weight_grams: number | null;
  actual_weight_grams: number | null;
  line_cents: number;
}

export interface OrderDetail extends OrderSummary {
  items: OrderItemView[];
  pickup_reference: string | null;
}

export interface TrackingPayload {
  order_number: string;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  fulfilment_method: 'delivery' | 'pickup';
  timeline: { status: OrderStatus; at: string | null }[];
}

export type PaymentStatus =
  | 'pending'
  | 'initiated'
  | 'processing'
  | 'successful'
  | 'failed'
  | 'cancelled'
  | 'reversed'
  | 'reconciliation_required';

export interface PaymentRecord {
  reference: string;
  amount_cents: number;
  status: PaymentStatus;
  mpesa_receipt_number: string | null;
  created_at: string | null;
}

export interface BusinessProfile {
  business_name: string;
  business_type: string | null;
  contact_person: string;
  business_phone: string;
  business_email: string;
  business_address: string;
  registration_number: string | null;
  tax_pin: string | null;
  approval_status: 'pending' | 'approved' | 'rejected' | null;
  rejection_reason: string | null;
}

export type StaffQueue = 'preparation' | 'weighing' | 'payment' | 'dispatch' | 'collection';

export interface StaffDashboard {
  role: string;
  queues: Record<StaffQueue, number | null>;
  low_stock_count: number | null;
  can_view_reports: boolean;
  can_manage_inventory: boolean;
}

export interface StaffOrderSummary {
  order_number: string;
  status: OrderStatus;
  fulfilment_method: 'delivery' | 'pickup';
  fulfilment_status: string | null;
  payment_status: OrderPaymentStatus;
  scheduled_date: string | null;
  scheduled_slot_label: string | null;
  has_variable_weight: boolean;
  estimated_total_cents: number;
  final_total_cents: number | null;
  amount_due_cents: number;
  placed_at: string | null;
}

export interface StaffOrderItem {
  item_id: number;
  product_name: string;
  variant_name: string | null;
  quantity: number;
  requested_weight_grams: number | null;
  actual_weight_grams: number | null;
  line_cents: number;
}

export interface StaffOrderDetail extends StaffOrderSummary {
  customer_name: string;
  customer_phone: string | null;
  delivery_address: Record<string, string | null> | null;
  delivery_instructions: string | null;
  customer_notes: string | null;
  pickup_reference: string | null;
  items: StaffOrderItem[];
  available_actions: string[];
}

export interface Rider {
  id: number;
  name: string;
}

export interface LowStockRow {
  variant_id: number;
  product_name: string | null;
  variant_name: string | null;
  on_hand: number;
  reserved: number;
  available: number;
  low_stock_threshold: number;
}

export interface Review {
  id: number;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string;
  created_at: string | null;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
}

export interface Testimonial {
  id: number;
  customer_name: string;
  customer_role: string | null;
  body: string;
  rating: number;
}

export interface ContentPage {
  slug: string;
  title: string;
  body: string;
}

export interface BrandInfo {
  name: string;
  tagline: string;
  support_email: string;
  support_phone: string;
  currency: string;
}

export interface InboxItem {
  id: string;
  title: string | null;
  message: string | null;
  url: string | null;
  order_id: number | null;
  read_at: string | null;
  created_at: string | null;
}

export interface PaymentHistoryItem {
  reference: string;
  amount_cents: number;
  status: PaymentStatus;
  mpesa_receipt_number: string | null;
  created_at: string | null;
}

export interface NotificationPrefs {
  order_updates: { email: boolean; sms: boolean; whatsapp: boolean; in_app: boolean };
  marketing_opt_in: boolean;
}

export interface GuestOrderTrack {
  order_number: string;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  fulfilment_method: 'delivery' | 'pickup';
  estimated_total_cents: number;
  final_total_cents: number | null;
  amount_due_cents: number;
  amount_paid_cents: number;
  timeline: { status: OrderStatus; at: string | null }[];
}

export interface ReportTotals {
  orders: number;
  completed: number;
  cancelled: number;
  gross_cents: number;
  paid_cents: number;
}

export interface ReportSummary {
  from: string;
  to: string;
  totals: ReportTotals;
  daily: { day: string; orders: number; gross_cents: number; paid_cents: number }[];
}

export interface SupplierSummary {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
}

export interface GoodsReceivedRow {
  id: number;
  reference: string | null;
  supplier_name: string | null;
  received_at: string | null;
  batches: number;
  quantity_received: number;
  notes: string | null;
}
