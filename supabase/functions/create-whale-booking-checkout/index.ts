const P = {
  ticket: { name: "Ticket Only", Filipino: 1800, Foreigner: 1800 },
  transfer: { name: "Pick-up & Drop-off", Filipino: 3000, Foreigner: 3000 },
  private: { name: "Private Tour", Filipino: 4500, Foreigner: 4500 },
  combo: { name: "Whale Shark + Napaling", Filipino: 6000, Foreigner: 6000 },
};

// Pre-payment gate: stays false until the official reopening is announced.
// Flip to true together with window.BW_BOOKING_OPEN in whaleshark-config.js, then redeploy this function.
const BOOKING_OPEN = false;

const getCorsHeaders = (req: Request): Record<string, string> => {
  const origin = req.headers.get("Origin") || "";
  const allowed =
    origin === "https://boholwhaleshark.com" ||
    /^https:\/\/[a-z0-9-]+-boholwhaleshark\.mamderu79\.workers\.dev$/i.test(origin);

  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
};

const out = (req: Request, value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
  });

const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const origin = req.headers.get("Origin") || "";
  const allowedOrigin =
    origin === "https://boholwhaleshark.com" ||
    /^https:\/\/[a-z0-9-]+-boholwhaleshark\.mamderu79\.workers\.dev$/i.test(origin);

  if (!allowedOrigin) {
    return new Response(JSON.stringify({ error: "Origin not allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Vary": "Origin" },
    });
  }

  if (req.method !== "POST") return out(req, { error: "Method not allowed" }, 405);

  if (!BOOKING_OPEN) {
    return out(req, { error: "Booking is paused until the official reopening is announced." }, 503);
  }

  try {
    const b = await req.json();
    const tourKey = String(b.tour_key || "");
    const rateCategory = String(b.rate_category || "");
    const pricing = P[tourKey as keyof typeof P];

    const guests = Number(b.guests);
    const tourDate = String(b.tour_date || "");
    const customerName = String(b.customer_name || "").trim();
    const hotel = String(b.hotel || "").trim();
    const whatsapp = String(b.whatsapp || "").trim();
    const email = String(b.email || "").trim();
    const contact = String(b.contact || "").trim();
    const contactMethod = String(b.contact_method || "").trim();
    const specialRequest = String(b.special_request || "").trim();

    if (!pricing || !["Filipino", "Foreigner"].includes(rateCategory)) {
      return out(req, { error: "Invalid tour or rate category" }, 400);
    }

    if (
      !Number.isInteger(guests) || guests < 1 || guests > 30 ||
      !validDate(tourDate) ||
      !customerName || customerName.length > 200 ||
      whatsapp.length > 254 ||
      !contact || contact.length > 254 ||
      !["KakaoTalk","WhatsApp","WeChat","Viber","Email","Phone Call"].includes(contactMethod) ||
      (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
      !hotel || hotel.length > 500 ||
      specialRequest.length > 500
    ) {
      const failed = {
        tour_or_rate: !pricing || !["Filipino", "Foreigner"].includes(rateCategory),
        guests: !Number.isInteger(guests) || guests < 1 || guests > 30,
        tour_date: !validDate(tourDate),
        customer_name: !customerName || customerName.length > 200,
        legacy_whatsapp_field_length: whatsapp.length > 254,
        contact_value: !contact || contact.length > 254,
        contact_method: !["KakaoTalk","WhatsApp","WeChat","Viber","Email","Phone Call"].includes(contactMethod),
        email: !!email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
        hotel: !hotel || hotel.length > 500,
        special_request: specialRequest.length > 500,
      };
      console.error("Checkout validation failed", failed, {
        tour_key: tourKey, rate_category: rateCategory,
        contact_method: contactMethod,
      });
      return out(req, { error: "Validation failed", failed }, 400);
    }

    const unitPrice = pricing[rateCategory as "Filipino" | "Foreigner"];
    const totalAmount = unitPrice * guests;
    const bookingCode =
      "BWS-" + Date.now().toString(36).toUpperCase() +
      "-" + crypto.randomUUID().slice(0, 6).toUpperCase();

    // Keep checkout details in PayMongo metadata only.
    // No row is created in Supabase until a signed paid webhook is received.
    const metadata = {
      booking_code: bookingCode,
      tour_key: tourKey,
      rate_category: rateCategory,
      unit_price: String(unitPrice),
      guests: String(guests),
      tour_date: tourDate,
      customer_name: customerName,
      hotel,
      whatsapp,
      contact,
      contact_method: contactMethod,
      email,
      special_request: specialRequest,
    };

    const payload = {
      data: {
        attributes: {
          line_items: [{
            name: pricing.name + " · " + rateCategory + " · " + bookingCode,
            amount: totalAmount * 100,
            currency: "PHP",
            quantity: 1,
          }],
          payment_method_types: ["card", "gcash", "qrph"],
          success_url:
            "https://boholwhaleshark.com/booking-success.html?booking=" +
            encodeURIComponent(bookingCode),
          cancel_url:
            "https://boholwhaleshark.com/booking.html?cancelled=1",
          reference_number: bookingCode,
          send_email_receipt: true,
          metadata,
        },
      },
    };

    const paymongoSecret = Deno.env.get("PAYMONGO_SECRET_KEY");
    if (!paymongoSecret) return out(req, { error: "PAYMONGO_SECRET_KEY is not configured" }, 503);

    const response = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
      method: "POST",
      headers: {
        Authorization: "Basic " + btoa(paymongoSecret + ":"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });

    const result = await response.json();
    const checkoutUrl = result?.data?.attributes?.checkout_url;

    if (!response.ok || !checkoutUrl) {
      console.error("PayMongo checkout error:", result);
      return out(req, { error: "Unable to create PayMongo checkout. Please try again." }, 502);
    }

    return out(req, {
      checkout_url: checkoutUrl,
      booking_code: bookingCode,
      amount: totalAmount,
    });
  } catch (error) {
    console.error("Checkout session creation failed:", error);
    return out(req, {
      error: error instanceof Error ? error.message : "Server error",
    }, 500);
  }
});
