import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PRICES = {
  ticket: { name: "Ticket Only", Filipino: 1250, Foreigner: 1920 },
  transfer: { name: "Pick-up & Drop-off", Filipino: 2150, Foreigner: 2820 },
  private: { name: "Private Tour", Filipino: 3830, Foreigner: 4500 },
  combo: { name: "Whale Shark + Napaling", Filipino: 5330, Foreigner: 6000 }
};

const SHEET_TOUR_NAMES = {
  ticket: "TICKET ONLY",
  transfer: "PICK UP & DROP OFF",
  private: "PRIVATE TOUR",
  combo: "WHALESHARK+NAPALING"
};

const getCorsHeaders = (req: Request): Record<string, string> => {
  const origin = req.headers.get("Origin") || "";
  const allowed =
    origin === "https://boholwhaleshark.com" ||
    /^https:\/\/[a-z0-9-]+-boholwhaleshark\.mandmeru79\.workers\.dev$/.test(origin);

  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };
};

const out = (req: Request, value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" }
  });

async function setSheetsSyncState(
  db: ReturnType<typeof createClient>,
  reservationId: string,
  state: "synced" | "failed",
  errorMessage: string | null = null
) {
  const update = state === "synced"
    ? {
        google_sheets_sync_status: "synced",
        google_sheets_synced_at: new Date().toISOString(),
        google_sheets_sync_error: null
      }
    : {
        google_sheets_sync_status: "failed",
        google_sheets_sync_error: (errorMessage || "Unknown Google Sheets error").slice(0, 1000)
      };

  const { error } = await db
    .from("reservations")
    .update(update)
    .eq("id", reservationId);

  if (error) {
    console.error("Could not save Google Sheets sync state:", error.message);
  }
}

async function syncReservationToGoogleSheets(
  db: ReturnType<typeof createClient>,
  reservation: {
    id: string;
    bookingCode: string;
    tourKey: keyof typeof SHEET_TOUR_NAMES;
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
      throw new Error("Missing GOOGLE_SHEETS_WEBHOOK_URL or BOHOLTRIP_WEBHOOK_SECRET Supabase secret");
    }

    const sheetTourName = SHEET_TOUR_NAMES[reservation.tourKey] || reservation.tourName;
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
        payment_status: "pending"
      }
    };

    // Follow the Apps Script web-app response redirect after doPost has processed the request.
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Google Sheets returned HTTP ${response.status}: ${responseText.slice(0, 500)}`);
    }

    if (/Sorry, unable to open the file|accounts\\.google\\.com|Webhook is alive/i.test(responseText)) {
      throw new Error(`Apps Script did not return a doPost success response: ${responseText.slice(0, 300)}`);
    }

    if (responseText.trim().startsWith("{")) {
      try {
        const body = JSON.parse(responseText);
        if (body?.ok === false || body?.success === false || body?.error) {
          throw new Error(body.error || body.message || "Apps Script reported a failed sync");
        }
      } catch (parseError) {
        if (parseError instanceof Error && !/JSON|Unexpected|position|property/i.test(parseError.message)) {
          throw parseError;
        }
      }
    }

    await setSheetsSyncState(db, reservation.id, "synced");
    console.log("Google Sheets reservation sync succeeded:", reservation.bookingCode);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Google Sheets reservation sync failed:", reservation.bookingCode, message);
    await setSheetsSyncState(db, reservation.id, "failed", message);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method !== "POST") return out(req, { error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const price = PRICES[body.tour_key as keyof typeof PRICES];
    const rateCategory = body.rate_category;
    const guests = Number(body.guests);

    if (!price || !["Filipino", "Foreigner"].includes(rateCategory)) {
      return out(req, { error: "Invalid tour or rate category" }, 400);
    }

    if (
      !Number.isInteger(guests) ||
      guests < 1 ||
      guests > 30 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.tour_date || "") ||
      !body.customer_name?.trim() ||
      !body.whatsapp?.trim() ||
      !body.email?.trim()
    ) {
      return out(req, { error: "Please complete all required fields" }, 400);
    }

    const unitPrice = price[rateCategory as "Filipino" | "Foreigner"];
    const totalAmount = unitPrice * guests;
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const bookingCode =
      "BWS-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      crypto.randomUUID().slice(0, 6).toUpperCase();

    // Save the reservation first. Google Sheets is a downstream copy, not the source of truth.
    const { data: row, error: insertError } = await db
      .from("reservations")
      .insert({
        booking_code: bookingCode,
        tour_key: body.tour_key,
        tour_name: price.name,
        rate_category: rateCategory,
        unit_price: unitPrice,
        guests,
        total_amount: totalAmount,
        tour_date: body.tour_date,
        customer_name: body.customer_name.trim(),
        hotel: body.hotel || "",
        whatsapp: body.whatsapp.trim(),
        email: body.email.trim(),
        contact: body.whatsapp.trim(),
        special_request: body.special_request || "",
        payment_status: "pending",
        status: "Pending",
        google_sheets_sync_status: "pending"
      })
      .select("id")
      .single();

    if (insertError) throw insertError;

    // Send every new reservation immediately, before the customer opens the payment page.
    // A Sheets outage must not discard the Supabase reservation or block checkout.
    await syncReservationToGoogleSheets(db, {
      id: row.id,
      bookingCode,
      tourKey: body.tour_key,
      tourName: price.name,
      rateCategory,
      unitPrice,
      guests,
      totalAmount,
      tourDate: body.tour_date,
      customerName: body.customer_name.trim(),
      hotel: body.hotel || "",
      whatsapp: body.whatsapp.trim(),
      email: body.email.trim(),
      specialRequest: body.special_request || ""
    });

    const paymongoPayload = {
      data: {
        attributes: {
          line_items: [{
            name: price.name + " · " + rateCategory + " · " + bookingCode,
            amount: totalAmount * 100,
            currency: "PHP",
            quantity: 1
          }],
          payment_method_types: ["card", "gcash", "qrph"],
          success_url: "https://boholwhaleshark.com/booking-success.html?booking=" + encodeURIComponent(bookingCode),
          cancel_url: "https://boholwhaleshark.com/booking.html?cancelled=1&booking=" + encodeURIComponent(bookingCode),
          reference_number: bookingCode,
          send_email_receipt: true,
          metadata: {
            reservation_id: row.id,
            booking_code: bookingCode,
            rate_category: rateCategory,
            tour_date: body.tour_date,
            guests: String(guests)
          }
        }
      }
    };

    const paymongoResponse = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
      method: "POST",
      headers: {
        Authorization: "Basic " + btoa(Deno.env.get("PAYMONGO_SECRET_KEY") + ":"),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(paymongoPayload)
    });

    const result = await paymongoResponse.json();
    const checkoutUrl = result?.data?.attributes?.checkout_url;
    const checkoutSessionId = result?.data?.id;

    if (!paymongoResponse.ok || !checkoutUrl) {
      await db
        .from("reservations")
        .update({ payment_status: "failed", status: "Payment Failed" })
        .eq("id", row.id);

      return out(req, { error: "PayMongo checkout failed", details: result }, 502);
    }

    const { error: updateError } = await db
      .from("reservations")
      .update({
        checkout_session_id: checkoutSessionId,
        updated_at: new Date().toISOString()
      })
      .eq("id", row.id);

    if (updateError) throw updateError;

    return out(req, { checkout_url: checkoutUrl, booking_code: bookingCode });
  } catch (error) {
    console.error("Booking checkout error:", error);
    return out(req, {
      error: error instanceof Error ? error.message : "Server error"
    }, 500);
  }
});
