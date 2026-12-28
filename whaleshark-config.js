// Supabase project connection settings.
// This file uses public browser keys only. Never put a secret/service_role key here.
window.BW_SUPABASE_CONFIG = {
  url: "https://xpgudpilikuqzsdouxgb.supabase.co",
  anonKey: "sb_publishable_inX8Ag4GUi4ONCSkIbPNJw_bKQL_5Xk",
  paymongoPublicKey: ""
};

// Live field report switch (public pages only; admin.html uploads are unaffected).
// false = hide the Today/History live field reports on the public site (Supabase data is kept).
// true  = show the live field reports again exactly as before.
window.BW_SHOW_LIVE_FIELD_REPORT = false;

// Online booking switch for booking.html (payment button).
// false = lock the payment button while reopening is pending (reopening date not yet confirmed).
// true  = show the booking form as open again (the server-side gate in the checkout edge function must match).
window.BW_BOOKING_OPEN = false;
