# Staff workflows in the app

Staff accounts see a "Staff area" on the Account tab. Each queue shows only what the account may act on. Permission keys are defined in `config/permissions.php` in the Laravel project and are checked on every request.

| Queue or screen | Permission that opens it | Actions |
|---|---|---|
| Preparation | `orders.manage` or `weighing.perform` | Fulfilment steps the server lists in `available_actions` |
| Weighing | `weighing.perform` | Record weights in grams; a reason is required when variance is high |
| Finalise weighing | `weighing.finalize` | Lock the weighed total and request payment |
| Awaiting payment | `payments.view` | View orders waiting on payment |
| Deliveries | `deliveries.operate` (riders see only their own orders) or `deliveries.manage` (all) | Assign rider (`deliveries.manage`), dispatch and deliver |
| Pickup collection | `pickups.collect` or `pickups.manage` | Confirm collection |
| Low stock and goods received | `inventory.manage` | View low-stock variants; record goods received |
| Reports | `reports.view` | Period summary, daily totals, CSV export of orders and payments |
| Purchasing | `inventory.manage` | Suppliers (list, add) and goods-received history. Purchase orders are not part of the backend |

- Queues paginate 30 orders at a time. Pull to refresh, or they refresh when realtime events arrive.
- Every action is re-checked on the server; a 403 or 422 shows the server message.
- The app shows only the actions the server lists in `available_actions`.
