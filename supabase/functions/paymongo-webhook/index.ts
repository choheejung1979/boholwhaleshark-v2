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

const hex = (bytes: Uint8Array) =>
  Array.from(bytes).map(value => value.toString(16).padStart(2, "0")).join("");

async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  return hex(new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message))
  ));
}

const safeEqual = (a: string, b: string) =>
  a.length === b.length &&
  [...a].reduce((value, char, index) =>
    value | (char.charCodeAt(0) ^ b.charCodeAt(index)), 0) === 0;

function formatSheetDate(dateValue: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  return match ? Number(match[2]) + "/" + Number(match[3]) : dateValue;
}

let cachedGoogleAccessToken: { token: string; expiresAt: number } | null = null;

function base64UrlEncode(value: string | Uint8Array): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function privateKeyToBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  const binary = atob(base64);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function getGoogleSheetsAccessToken(): Promise<string> {
  if (cachedGoogleAccessToken && cachedGoogleAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedGoogleAccessToken.token;
  }

  const raw = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON") || "";
  if (!raw) throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_JSON Supabase secret");

  const serviceAccount = JSON.parse(raw);
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("Google service account JSON is missing client_email or private_key");
  }

  const now = Math.floor(Date.now() / 1000);
  const tokenUri = serviceAccount.token_uri || "https://oauth2.googleapis.com/token";
  const unsignedJwt =
    base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    base64UrlEncode(JSON.stringify({
      iss: serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }));

  const signingKey = await crypto.subtle.importKey(
    "pkcs8",
    privateKeyToBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    signingKey,
    new TextEncoder().encode(unsignedJwt)
  ));

  const tokenResponse = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: unsignedJwt + "." + base64UrlEncode(signature),
    }),
    signal: AbortSignal.timeout(15000),
  });

  const tokenBody = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenBody.access_token) {
    throw new Error("Google OAuth token request failed (HTTP " + tokenResponse.status + "): " +
      JSON.stringify(tokenBody).slice(0, 500));
  }

  cachedGoogleAccessToken = {
    token: tokenBody.access_token,
    expiresAt: Date.now() + Number(tokenBody.expires_in || 3600) * 1000,
  };
  return tokenBody.access_token as string;
}

async function syncReservationToGoogleSheets(
  db: ReturnType<typeof createClient>,
  reservation: {
    id: string;
    bookingCode: string;
    tourKey: string;
    tourName: string;
    guests: number;
    tourDate: string;
    customerName: string;
    hotel: string;
    contactMethod: string;
    contactId: string;
  }
) {
  try {
    const spreadsheetId = Deno.env.get("GOOGLE_SPREADSHEET_ID") || "";
    if (!spreadsheetId) throw new Error("Missing GOOGLE_SPREADSHEET_ID Supabase secret");

    const accessToken = await getGoogleSheetsAccessToken();
    const tourName = SHEET_TOUR_NAMES[reservation.tourKey] || reservation.tourName;
    const firstTourDate = formatSheetDate(reservation.tourDate);
    const row = [
      firstTourDate,                         // A - DATE
      reservation.hotel || "",              // B - RESORT
      reservation.customerName,              // C - NAME
      reservation.guests,                    // D - PAX
      "",                                    // E - CHD
      "BOHOL WHALESHARK",                    // F - AGENCY
      firstTourDate + " " + tourName,        // G - REMARKS
      "",                                    // H - deposit
      "",                                    // I - deposit date
      reservation.customerName,              // J - depositor / representative
      "",                                    // K - received by
      "",                                    // L - P
      reservation.contactMethod,             // M - CONTACT METHOD
      reservation.contactId,                 // N - CONTACT ID
    ];

    const baseUrl =
      "https://sheets.googleapis.com/v4/spreadsheets/" +
      encodeURIComponent(spreadsheetId) + "/values/";
    const headers = {
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
    };
    const timeout = 15000;

    // Read actual cell values instead of using Sheets append().
    // append() can treat a formatted/expanded range as a much larger table.
    const readRange = encodeURIComponent("'RESERVATIONS'!A1:N");
    const readResponse = await fetch(
      baseUrl + readRange + "?majorDimension=ROWS&valueRenderOption=FORMATTED_VALUE",
      { method: "GET", headers, signal: AbortSignal.timeout(timeout) },
    );
    const readResult = await readResponse.json();
    if (!readResponse.ok) {
      throw new Error("Google Sheets read failed (HTTP " + readResponse.status + "): " +
        JSON.stringify(readResult).slice(0, 700));
    }

    const sheetRows: any[][] = Array.isArray(readResult?.values) ? readResult.values : [];
    const hasCellValue = (value: any) =>
      value !== null && value !== undefined && String(value).trim() !== "";
    const hasRowValues = (values: any[]) => values.some(hasCellValue);

    // Keep the existing contiguous reservation list beginning at row 2.
    // Write into the first blank row in A:N, ignoring formatting-only rows.
    let nextRow = 2;
    for (let rowNumber = 2; rowNumber <= sheetRows.length + 1; rowNumber++) {
      const existingValues = sheetRows[rowNumber - 1] || [];
      if (!hasRowValues(existingValues)) break;
      nextRow = rowNumber + 1;
    }

    const targetRange = encodeURIComponent(
      "'RESERVATIONS'!A" + nextRow + ":N" + nextRow,
    );
    const response = await fetch(
      baseUrl + targetRange + "?valueInputOption=RAW",
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ majorDimension: "ROWS", values: [row] }),
        signal: AbortSignal.timeout(timeout),
      },
    );

    const result = await response.json();
    if (!response.ok || Number(result?.updatedRows || 0) !== 1) {
      throw new Error("Google Sheets row write failed (HTTP " + response.status + "): " +
        JSON.stringify(result).slice(0, 700));
    }

    const { error } = await db.from("reservations").update({
      google_sheets_sync_status: "synced",
      google_sheets_synced_at: new Date().toISOString(),
      google_sheets_sync_error: null,
    }).eq("id", reservation.id);
    if (error) console.error("Could not save Sheets sync success:", error.message);

    console.log("Google Sheets sync succeeded:", reservation.bookingCode,
      result?.updatedRange || ("RESERVATIONS!A" + nextRow + ":N" + nextRow));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Google Sheets sync failed:", reservation.bookingCode, message);
    const { error: updateError } = await db.from("reservations").update({
      google_sheets_sync_status: "failed",
      google_sheets_sync_error: message.slice(0, 1000),
    }).eq("id", reservation.id);
    if (updateError) console.error("Could not save Sheets sync failure:", updateError.message);
    // Payment stays paid. Sheets can be reconciled separately without changing payment status.
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  try {
    const raw = await req.text();
    const signature = req.headers.get("Paymongo-Signature") || "";
    const parts = Object.fromEntries(signature.split(",").map(part => {
      const index = part.indexOf("=");
      return index < 0
        ? [part.trim(), ""]
        : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
    }));

    const event = JSON.parse(raw);
    const eventAttributes = event?.data?.attributes || {};
    const type = eventAttributes.type || event?.type || "";
    const livemode = eventAttributes.livemode === true;
    const provided = livemode ? parts.li || "" : parts.te || "";
    const timestamp = parts.t || "";
    const signingSecret = Deno.env.get("PAYMONGO_WEBHOOK_SECRET") || "";

    if (!signingSecret || !timestamp || !provided) {
      return new Response("Webhook signature missing", { status: 401 });
    }

    const expected = await hmac(signingSecret, timestamp + "." + raw);
    if (!safeEqual(expected, provided)) {
      return new Response("Invalid webhook signature", { status: 401 });
    }

    const resource = eventAttributes.data || event?.data || {};
    const attributes = resource?.attributes || {};

    // Hosted Checkout sends this event only after a successful payment.
    if (type === "checkout_session.payment.paid") {
      const sessionId = String(resource.id || "");
      const metadata = attributes.metadata || {};
      const bookingCode = String(metadata.booking_code || attributes.reference_number || "");
      const paymentIntentId = String(attributes.payment_intent?.id || "");
      if (!sessionId || !/^BWS-[A-Z0-9-]{8,40}$/.test(bookingCode)) {
        console.error("Paid checkout event missing session or valid booking code", sessionId, bookingCode);
        return new Response("Checkout reference missing", { status: 400 });
      }

      const tourKey = String(metadata.tour_key || "");
      const rateCategory = String(metadata.rate_category || "");
      const pricing = P[tourKey as keyof typeof P];
      const guests = Number(metadata.guests);
      const unitPrice = Number(metadata.unit_price);
      const tourDate = String(metadata.tour_date || "");
      const customerName = String(metadata.customer_name || "").trim();
      const hotel = String(metadata.hotel || "").trim();
      const whatsapp = String(metadata.whatsapp || "").trim();
      const contact = String(metadata.contact || "").trim();
      const contactMethod = String(metadata.contact_method || "").trim();
      const email = String(metadata.email || "").trim();
      const specialRequest = String(metadata.special_request || "").trim();

      if (
        !pricing ||
        !["Filipino", "Foreigner"].includes(rateCategory) ||
        !Number.isInteger(guests) || guests < 1 || guests > 30 ||
        !Number.isInteger(unitPrice) ||
        unitPrice !== pricing[rateCategory as "Filipino" | "Foreigner"] ||
        !/^\d{4}-\d{2}-\d{2}$/.test(tourDate) ||
        !customerName || !contact || contact.length > 254 || !["KakaoTalk","WhatsApp","WeChat","Viber","Email","Phone Call"].includes(contactMethod)
      ) {
        console.error("Paid checkout metadata failed validation:", bookingCode);
        return new Response("Invalid booking metadata", { status: 400 });
      }

      // Verify the signed Checkout Session line items match our server-side price.
      const expectedAmount = unitPrice * guests * 100;
      if (Array.isArray(attributes.line_items) && attributes.line_items.length > 0) {
        const lineItemsAmount = attributes.line_items.reduce((sum: number, item: any) =>
          sum + Number(item.amount || 0) * Number(item.quantity || 1), 0);
        if (lineItemsAmount !== expectedAmount) {
          console.error("Checkout amount mismatch:", bookingCode, lineItemsAmount, expectedAmount);
          return new Response("Checkout amount mismatch", { status: 400 });
        }
      }

      // A signed paid event may be retried. Unique checkout_session_id and booking_code
      // ensure one reservation row per successful Checkout Session.
      const db = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { data: existing, error: lookupError } = await db
        .from("reservations")
        .select("id, booking_code, payment_status")
        .or("checkout_session_id.eq." + sessionId + ",booking_code.eq." + bookingCode)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existing) {
        // Backward compatibility: older sessions already created a pending row before redirect.
        const { error: updateError } = await db.from("reservations").update({
          payment_status: "paid",
          status: "Confirmed",
          checkout_session_id: sessionId,
          ...(paymentIntentId ? { payment_intent_id: paymentIntentId } : {}),
          updated_at: new Date().toISOString(),
        }).eq("id", existing.id);
        if (updateError) throw updateError;

        console.log("Existing reservation marked paid:", existing.booking_code);
        return new Response("ok", { status: 200 });
      }

      const totalAmount = unitPrice * guests;
      const { data: reservation, error: insertError } = await db
        .from("reservations")
        .insert({
          booking_code: bookingCode,
          tour_key: tourKey,
          tour_name: pricing.name,
          rate_category: rateCategory,
          unit_price: unitPrice,
          guests,
          total_amount: totalAmount,
          tour_date: tourDate,
          customer_name: customerName,
          hotel,
          whatsapp: contactMethod === "WhatsApp" ? contact : null,
          email: email || null,
          contact: contactMethod + ": " + contact,
          special_request: specialRequest,
          payment_status: "paid",
          payment_provider: "PayMongo",
          checkout_session_id: sessionId,
          payment_intent_id: paymentIntentId || null,
          status: "Confirmed",
          google_sheets_sync_status: "pending",
        })
        .select("id, booking_code")
        .single();

      if (insertError) {
        // Another delivery may have inserted the same paid session milliseconds earlier.
        if (insertError.code === "23505") {
          console.log("Duplicate paid webhook acknowledged:", bookingCode, sessionId);
          return new Response("ok", { status: 200 });
        }
        throw insertError;
      }

      await syncReservationToGoogleSheets(db, {
        id: reservation.id,
        bookingCode,
        tourKey,
        tourName: pricing.name,
        guests,
        tourDate,
        customerName,
        hotel,
        contactMethod,
        contactId: contact,
      });

      console.log("Paid reservation created:", reservation.id, bookingCode);
      return new Response("ok", { status: 200 });
    }

    // Keep support for legacy Payment Intent events; these only update rows
    // created by the older Payment Intent flow and never create a new reservation.
    if (type === "payment.paid" || type === "payment.failed") {
      const paymentStatus = type === "payment.paid" ? "paid" : "failed";
      const matchId = attributes.payment_intent_id || resource.id || "";
      if (!matchId) return new Response("Payment identifier missing", { status: 400 });

      const db = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      const { error } = await db.from("reservations").update({
        payment_status: paymentStatus,
        status: paymentStatus === "paid" ? "Confirmed" : "Payment Failed",
        updated_at: new Date().toISOString(),
      }).eq("payment_intent_id", matchId);
      if (error) throw error;
      return new Response("ok", { status: 200 });
    }

    console.log("Ignoring unsupported PayMongo event:", type);
    return new Response("Event ignored", { status: 200 });
  } catch (error) {
    console.error("PayMongo webhook processing error:", error);
    return new Response("Webhook processing error", { status: 500 });
  }
});
