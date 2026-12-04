import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const P = {
  ticket: { name: "Ticket Only", Filipino: 1250, Foreigner: 1920 },
  transfer: { name: "Pick-up & Drop-off", Filipino: 2150, Foreigner: 2820 },
  private: { name: "Private Tour", Filipino: 3830, Foreigner: 4500 },
  combo: { name: "Whale Shark + Napaling", Filipino: 5330, Foreigner: 6000 },
};

const SHEET_TOUR_NAMES: Record<string, string> = {
  ticket: "TICKET ONLY",
  transfer: "PICK UP & DROP OFF",
  private: "PRIVATE TOUR",
  combo: "WHALESHARK+NAPALING",
};

const getCorsHeaders = (req: Request): Record<string, string> => {
  const origin = req.headers.get("Origin") || "";

  const allowed =
    origin === "https://boholwhaleshark.com" ||
    /^https:\/\/[a-z0-9-]+-boholwhaleshark\.mamderu79\.workers\.dev$/i.test(origin);

  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
};

const out = (
  req: Request,
  value: unknown,
  status = 200
) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      ...getCorsHeaders(req),
      "Content-Type": "application/json",
    },
  });

async function syncReservationToGoogleSheets(
  db: ReturnType<typeof createClient>,
  reservation: {
    id: string;
    bookingCode: string;
    tourKey: string;
    tourName: string;
    rateCategory: string;
    unitPrice: number;
    guests: number;
    totalAmount: number;
    tourDate: string;
    customerName: string;
    hotel: string;
    whatsapp: string;
    email: string;
    specialRequest: string;
  }
) {
  const url = Deno.env.get("GOOGLE_SHEETS_WEBHOOK_URL") || "";
  const secret = Deno.env.get("BOHOLTRIP_WEBHOOK_SECRET") || "";

  try {
    if (!url || !secret) {
      throw new Error(
        "Missing GOOGLE_SHEETS_WEBHOOK_URL or BOHOLTRIP_WEBHOOK_SECRET Supabase secret"
      );
    }

    const sheetTourName =
      SHEET_TOUR_NAMES[reservation.tourKey] || reservation.tourName;

    const payload = {
      secret,
      website: "BOHOLWHALESHARK",
      booking: {
        id: reservation.id,
        booking_number: reservation.bookingCode,
        booking_code: reservation.bookingCode,
        website: "BOHOLWHALESHARK",
        customer_name: reservation.customerName,
        representative_name: reservation.customerName,
        guests: reservation.guests,
        hotel: reservation.hotel,
        tour_date: reservation.tourDate,
        tour_name: sheetTourName,
        tours: [{ name: sheetTourName, date: reservation.tourDate }],
        rate_category: reservation.rateCategory,
        unit_price: reservation.unitPrice,
        total_amount: reservation.totalAmount,
        whatsapp: reservation.whatsapp,
        email: reservation.email,
        special_request: reservation.specialRequest,
        payment_status: "pending",
      },
    };

    // Apps Script ContentService redirects the POST response to a one-time
    // script.googleusercontent.com URL. Do not let fetch rewrite/follow the
    // POST automatically: fetch the redirect target separately with GET.
    const postResponse = await fetch(url, {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    let response = postResponse;

    if (
      postResponse.status >= 300 &&
      postResponse.status < 400
    ) {
      const location = postResponse.headers.get("location");
      if (!location) {
        throw new Error(
          `Apps Script POST returned HTTP ${postResponse.status} without a Location header`
        );
      }

      const responseUrl = new URL(location, url).toString();
      response = await fetch(responseUrl, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
      });
    }

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(
        `Google Sheets POST HTTP ${postResponse.status}; response HTTP ${response.status}: ${responseText.slice(0, 500)}`
      );
    }

    if (
      /Sorry, unable to open the file|accounts\.google\.com|ServiceLogin/i.test(
        responseText
      )
    ) {
      throw new Error(
        `Apps Script response fetch failed (POST HTTP ${postResponse.status}, final HTTP ${response.status}): ${responseText.slice(0, 300)}`
      );
    }

    if (responseText.trim().startsWith("{")) {
      let result: Record<string, unknown> | null = null;
      try {
        result = JSON.parse(responseText);
      } catch {
        result = null;
      }

      if (
        result &&
        (result.ok === false || result.success === false || result.error)
      ) {
        throw new Error(
          String(result.error || result.message || "Apps Script reported a sync failure")
        );
      }
    }

    const { error: stateError } = await db
      .from("reservations")
      .update({
        google_sheets_sync_status: "synced",
        google_sheets_synced_at: new Date().toISOString(),
        google_sheets_sync_error: null,
      })
      .eq("id", reservation.id);

    if (stateError) {
      console.error(
        "Google Sheets succeeded, but sync status could not be saved:",
        stateError.message
      );
    }

    console.log(
      "Google Sheets reservation sync succeeded:",
      reservation.bookingCode,
      "HTTP",
      response.status,
      responseText.slice(0, 300)
    );

    return true;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    console.error(
      "Google Sheets reservation sync failed:",
      reservation.bookingCode,
      message
    );

    const { error: stateError } = await db
      .from("reservations")
      .update({
        google_sheets_sync_status: "failed",
        google_sheets_sync_error: message.slice(0, 1000),
      })
      .eq("id", reservation.id);

    if (stateError) {
      console.error(
        "Could not save Google Sheets sync error:",
        stateError.message
      );
    }

    // Keep the reservation and let the customer continue to payment even if Sheets is down.
    return false;
  }
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin =
    origin === "https://boholwhaleshark.com" ||
    /^https:\/\/[a-z0-9-]+-boholwhaleshark\.mamderu79\.workers\.dev$/i.test(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: cors,
    });
  }

  if (!allowedOrigin) {
    return new Response(JSON.stringify({ error: "Origin not allowed" }), {
      status: 403,
      headers: {
        "Content-Type": "application/json",
        "Vary": "Origin",
      },
    });
  }

  if (req.method !== "POST") {
    return out(req, { error: "Method not allowed" }, 405);
  }

  try {
    const b = await req.json();
    const p = P[b.tour_key as keyof typeof P];
    const r = b.rate_category;
    const n = Number(b.guests);

    if (!p || !["Filipino", "Foreigner"].includes(r)) {
      return out(req, { error: "Invalid tour or rate category" }, 400);
    }

    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 30 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(b.tour_date || "") ||
      !b.customer_name?.trim() ||
      !b.whatsapp?.trim() ||
      !b.email?.trim()
    ) {
      return out(req, { error: "Please complete all required fields" }, 400);
    }

    const unit = p[r as "Filipino" | "Foreigner"];
    const total = unit * n;

    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const code =
      "BWS-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      crypto.randomUUID().slice(0, 6).toUpperCase();

    const { data: row, error } = await db
      .from("reservations")
      .insert({
        booking_code: code,
        tour_key: b.tour_key,
        tour_name: p.name,
        rate_category: r,
        unit_price: unit,
        guests: n,
        total_amount: total,
        tour_date: b.tour_date,
        customer_name: b.customer_name.trim(),
        hotel: b.hotel || "",
        whatsapp: b.whatsapp.trim(),
        email: b.email.trim(),
        contact: b.whatsapp.trim(),
        special_request: b.special_request || "",
        payment_status: "pending",
        status: "Pending",
        google_sheets_sync_status: "pending",
      })
      .select("id")
      .single();

    if (error) throw error;

    // Every new reservation is copied to Google Sheets immediately,
    // before the customer is sent to PayMongo. Payment status remains pending.
    await syncReservationToGoogleSheets(db, {
      id: row.id,
      bookingCode: code,
      tourKey: b.tour_key,
      tourName: p.name,
      rateCategory: r,
      unitPrice: unit,
      guests: n,
      totalAmount: total,
      tourDate: b.tour_date,
      customerName: b.customer_name.trim(),
      hotel: b.hotel || "",
      whatsapp: b.whatsapp.trim(),
      email: b.email.trim(),
      specialRequest: b.special_request || "",
    });

    const payload = {
      data: {
        attributes: {
          line_items: [
            {
              name: p.name + " · " + r + " · " + code,
              amount: total * 100,
              currency: "PHP",
              quantity: 1,
            },
          ],
          payment_method_types: ["card", "gcash", "qrph"],
          success_url:
            "https://boholwhaleshark.com/booking-success.html?booking=" +
            encodeURIComponent(code),
          cancel_url:
            "https://boholwhaleshark.com/booking.html?cancelled=1&booking=" +
            encodeURIComponent(code),
          reference_number: code,
          send_email_receipt: true,
          metadata: {
            reservation_id: row.id,
            booking_code: code,
            rate_category: r,
            tour_date: b.tour_date,
            guests: String(n),
          },
        },
      },
    };

    const paymongoSecret = Deno.env.get("PAYMONGO_SECRET_KEY");

    if (!paymongoSecret) {
      throw new Error("PAYMONGO_SECRET_KEY is not configured");
    }

    const res = await fetch(
      "https://api.paymongo.com/v2/checkout_sessions",
      {
        method: "POST",
        headers: {
          Authorization: "Basic " + btoa(paymongoSecret + ":"),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await res.json();
    const url = result?.data?.attributes?.checkout_url;
    const sid = result?.data?.id;

    if (!res.ok || !url) {
      console.error("PayMongo checkout error:", result);

      await db
        .from("reservations")
        .update({ payment_status: "failed" })
        .eq("id", row.id);

      return out(
        req,
        { error: "PayMongo checkout failed" },
        502
      );
    }

    await db
      .from("reservations")
      .update({
        checkout_session_id: sid,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);

    return out(req, {
      checkout_url: url,
      booking_code: code,
    });
  } catch (e) {
    console.error(e);
    return out(
      req,
      { error: e instanceof Error ? e.message : "Server error" },
      500
    );
  }
});
