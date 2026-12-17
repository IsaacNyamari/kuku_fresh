# M-Pesa integration

- Daraja credentials stay on Laravel. The app holds no M-Pesa secret.
- **Start:** `POST /orders/{order}/payments` (signed in) or `POST /guest-orders/{n}/payments` (guest) with the M-Pesa phone number. The server answers 202. The app shows "waiting for M-Pesa"; it does not show the order as paid.
- **Poll:** the app polls the payment every 5 seconds while it is open and in flight, and refetches the order every 15 seconds while the order is not finished.
- **Callback:** Safaricom calls `POST /payments/mpesa/callback/{token}` on the server. Only the server marks a payment successful and records the receipt number.
- **Totals:** the amount comes from the server's payment requirements. The app never computes it.

Sandbox and production credentials, callback URLs and the Daraja go-live checklist are part of the Laravel deployment, not the app build.
