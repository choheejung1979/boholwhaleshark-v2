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

let cachedGoogleAccessToken: { token: string; expiresAt: number } | null = null;

function base64UrlEncode(value: string | Uint8Array): string {
  const bytes = typeof value === "string"
    ? new TextEncoder().encode(value)
    : value;

  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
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
  if (
    cachedGoogleAccessToken &&
    cachedGoogleAccessToken.expiresAt > Date.now() + 60_000
  ) {
    return cachedGoogleAccessToken.token;
  }

  const rawServiceAccount = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON") || "";
  if (!rawServiceAccount) {
    throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_JSON Supabase secret");
  }

  let serviceAccount: {
    client_email?: string;
    private_key?: string;
    token_uri?: string;
  };

  try {
    serviceAccount = JSON.parse(rawServiceAccount);
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON");
  }

  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("Google service account JSON is missing client_email or private_key");
  }

  const now = Math.floor(Date.now() / 1000);
  const tokenUri = serviceAccount.token_uri || "https://oauth2.googleapis.com/token";
  const jwtHeader = { alg: "RS256", typ: "JWT" };
  const jwtClaims = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: tokenUri,
    iat: now,
    exp: now + 3600,
  };

  const unsignedJwt =
    base64UrlEncode(JSON.stringify(jwtHeader)) +
    "." +
    base64UrlEncode(JSON.stringify(jwtClaims));

  const signingKey = await crypto.subtle.importKey(
    "pkcs8",
    privateKeyToBytes(serviceAccount.private_key),
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"]
  );

  const signature = new Uint8Array(
    await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      signingKey,
      new TextEncoder().encode(unsignedJwt)
    )
  );

  const assertion = unsignedJwt + "." + base64UrlEncode(signature);
  const tokenResponse = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(15000),
  });

  const tokenBody = await tokenResponse.json();

  if (!tokenResponse.ok || !tokenBody.access_token) {
    throw new Error(
      "Google OAuth token request failed (HTTP " +
      tokenResponse.status +
      "): " +
      JSON.stringify(tokenBody).slice(0, 500)
    );
  }

  cachedGoogleAccessToken = {
    token: tokenBody.access_token,
    expiresAt: Date.now() + Number(tokenBody.expires_in || 3600) * 1000,
  };

  return tokenBody.access_token as string;
}

function formatSheetDate(dateValue: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  if (!match) return dateValue;

  return Number(match[2]) + "/" + Number(match[3]);
}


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
  try {
    const spreadsheetId = Deno.env.get("GOOGLE_SPREADSHEET_ID") || "";
    if (!spreadsheetId) {
      throw new Error("Missing GOOGLE_SPREADSHEET_ID Supabase secret");
    }

    const accessToken = await getGoogleSheetsAccessToken();
    const tourName =
      SHEET_TOUR_NAMES[reservation.tourKey] || reservation.tourName;
    const firstTourDate = formatSheetDate(reservation.tourDate);
    const remarks = firstTourDate + " " + tourName;

    // Match the user's existing A:L booking layout exactly.
    // A DATE, B RESORT, C NAME, D PAX, E blank, F AGENCY,
    // G REMARKS, H blank, I blank, J representative name,
    // K blank, L blank. Columns M onward are untouched.
    const row = [
      firstTourDate,
      reservation.hotel || "",
      reservation.customerName,
      reservation.guests,
      "",
      "BOHOL WHALESHARK",
      remarks,
      "",
      "",
      reservation.customerName,
      "",
      "",
    ];

    const range = encodeURIComponent("'RESERVATIONS'!A:L");
    const appendUrl =
      "https://sheets.googleapis.com/v4/spreadsheets/" +
      encodeURIComponent(spreadsheetId) +
      "/values/" + range +
      ":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS";

    const response = await fetch(appendUrl, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        majorDimension: "ROWS",
        values: [row],
      }),
      signal: AbortSignal.timeout(15000),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        "Google Sheets API append failed (HTTP " +
        response.status +
        "): " +
        JSON.stringify(result).slice(0, 700)
      );
    }

    const updatedRows = Number(result?.updates?.updatedRows || 0);
    if (updatedRows !== 1) {
      throw new Error(
        "Google Sheets API did not confirm exactly one appended row: " +
        JSON.stringify(result?.updates || {}).slice(0, 300)
      );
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
      "Google Sheets API reservation sync succeeded:",
      reservation.bookingCode,
      result?.updates?.updatedRange || ""
    );

    return true;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    console.error(
      "Google Sheets API reservation sync failed:",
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
