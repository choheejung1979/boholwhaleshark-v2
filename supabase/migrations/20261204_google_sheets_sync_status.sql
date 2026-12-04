-- Track the reservation-to-Google-Sheets delivery independently from payment.
alter table public.reservations
  add column if not exists google_sheets_sync_status text not null default 'pending',
  add column if not exists google_sheets_synced_at timestamptz,
  add column if not exists google_sheets_sync_error text;

create index if not exists reservations_google_sheets_sync_status_idx
  on public.reservations (google_sheets_sync_status, created_at desc);
