# Booking system deployment

## Reservation storage and Google Sheets sync
1. Run `supabase/migrations/20261115_create_reservations.sql` in the Supabase SQL Editor if it has not already been applied.
2. Run `supabase/migrations/20261204_google_sheets_sync_status.sql` in the Supabase SQL Editor.
3. In Supabase Edge Function Secrets, configure:
   - `PAYMONGO_SECRET_KEY`
   - `GOOGLE_SERVICE_ACCOUNT_JSON` (the complete JSON key file contents for the service account)
   - `GOOGLE_SPREADSHEET_ID` (the spreadsheet ID)
4. Enable Google Sheets API in the Google Cloud project.
5. Share the spreadsheet with the service account email as an Editor. Do not make the spreadsheet public.
6. Deploy `create-whale-booking-checkout`.

Each new booking is inserted into `public.reservations` first. The Edge Function then authenticates with the Google service account and appends one row to the `RESERVATIONS` tab through the Google Sheets API before returning the PayMongo checkout URL.

The sheet mapping is:
- A: first tour date (M/D)
- B: resort / hotel
- C: customer name
- D: guest count
- E: blank
- F: `BOHOL WHALESHARK`
- G: tour date and tour name
- H: blank
- I: blank
- J: representative name (currently the customer name)
- K: blank
- L: blank
- M onward: not written

If Google Sheets sync fails, the Supabase reservation remains saved and the customer can still continue to PayMongo checkout. The reservation row records the delivery result in `google_sheets_sync_status`, `google_sheets_synced_at`, and `google_sheets_sync_error`.

The service account JSON and PayMongo secret stay in Supabase Secrets. Never commit them to this repository or place them in browser code.

## PayMongo payment status webhook
1. Deploy the webhook function: `supabase functions deploy paymongo-webhook --no-verify-jwt`.
2. Set `PAYMONGO_WEBHOOK_SECRET` to the PayMongo webhook signing secret.
3. In PayMongo, subscribe to `checkout_session.payment.paid` and `checkout_session.payment.failed`.
4. Deploy `get-whale-booking-status` if it has not already been deployed.

The PayMongo webhook only updates payment status. It is deliberately separate from the Google Sheets reservation sync.

Prices are per person and recalculated server-side: Ticket 1250/1920; Transfer 2150/2820; Private 3830/4500; Combo 5330/6000 (Filipino/Foreigner).
