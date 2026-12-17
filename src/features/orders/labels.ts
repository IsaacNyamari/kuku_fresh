import type { OrderPaymentStatus, OrderStatus, PaymentStatus } from '@/api/types';
import { t } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';

export const TERMINAL_ORDER_STATUSES: OrderStatus[] = ['delivered', 'collected', 'cancelled', 'failed', 'refunded'];



const PAYMENT_LABELS: Record<OrderPaymentStatus, string> = {
  unpaid: 'Unpaid',
  processing: 'Processing',
  partially_paid: 'Partly paid',
  paid: 'Paid',
  refunded: 'Refunded',
};

export function orderStatusLabel(status: OrderStatus): string {
  return t(`orderStatus.${status}` as MessageKey);
}

export function paymentStatusLabel(status: OrderPaymentStatus): string {
  return t(PAYMENT_LABELS[status] ?? status);
}

export function isTerminalOrder(status: OrderStatus): boolean {
  return TERMINAL_ORDER_STATUSES.includes(status);
}

const PAYMENT_RECORD_LABELS: Record<PaymentStatus, string> = {
  pending: 'Waiting for your M-Pesa prompt',
  initiated: 'Waiting for your M-Pesa prompt',
  processing: 'Confirming with M-Pesa',
  successful: 'Payment received',
  failed: 'Payment failed or was cancelled',
  cancelled: 'Payment cancelled',
  reversed: 'Payment reversed',
  reconciliation_required: 'Payment under review. Our team will contact you.',
};

export function paymentRecordLabel(status: PaymentStatus): string {
  return t(PAYMENT_RECORD_LABELS[status] ?? status);
}

/** Payment is still moving; keep checking. Terminal states stop the polling. */
export function isOpenPayment(status: PaymentStatus | undefined): boolean {
  return status === 'pending' || status === 'initiated' || status === 'processing';
}
