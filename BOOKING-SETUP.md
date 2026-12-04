# Booking system deployment

## Reservation storage and Google Sheets sync
1. Run `supabase/migrations/20261115_create_reservations.sql` in the Supabase SQL Editor if it has not already been applied.
2. Run `supabase/migrations/20261204_google_sheets_sync_status.sql` in the Supabase SQL Editor.
3. Set these Supabase Edge Function secrets:
   - `PAYMONGO_SECRET_KEY`
   - `GOOGLE_SHEETS_WEBHOOK_URL` (the deployed Google Apps Script web-app URL ending in `/exec`)
   - `BOHOLTRIP_WEBHOOK_SECRET` (must match the Apps Script Script Property with the same name)
4. Deploy `create-whale-booking-checkout`.

Every new reservation is inserted into `public.reservations` first, then sent to Google Sheets with payment status `pending`, and only then is the PayMongo checkout URL returned. A Google Sheets delivery failure does not delete the Supabase reservation or block payment checkout; it is recorded in `google_sheets_sync_status` and `google_sheets_sync_error`.

The public booking form never receives the PayMongo secret, Google Sheets webhook URL, Google Sheets shared secret, or Supabase service-role key.

## PayMongo payment status webhook
1. Deploy the webhook function: `supabase functions deploy paymongo-webhook --no-verify-jwt`.
2. Set `PAYMONGO_WEBHOOK_SECRET` to the PayMongo webhook signing secret.
3. In PayMongo, subscribe to `checkout_session.payment.paid` and `checkout_session.payment.failed`.
4. Deploy `get-whale-booking-status` if it has not already been deployed.

The payment webhook only updates payment status. It is deliberately separate from the Google Sheets reservation sync.

Prices are per person and recalculated server-side: Ticket 1250/1920; Transfer 2150/2820; Private 3830/4500; Combo 5330/6000 (Filipino/Foreigner).
