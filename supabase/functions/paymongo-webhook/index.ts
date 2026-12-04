import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const raw = await req.text();
    const signature =
      req.headers.get("Paymongo-Signature") ||
      req.headers.get("paymongo-signature") ||
      "";

    const parts = Object.fromEntries(signature.split(",").map(part => {
      const index = part.indexOf("=");
      return index < 0
        ? [part.trim(), ""]
        : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
    }));

    const event = JSON.parse(raw);
    const eventAttributes = event?.data?.attributes || {};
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

    const type = eventAttributes.type || event?.type || "";
    const resource = eventAttributes.data || event?.data || {};
    const attributes = resource?.attributes || {};

    let paymentStatus = "";
    let matchColumn = "";
    let matchId = "";

    if (
      type === "checkout_session.payment.paid" ||
      type === "checkout_session.paid"
    ) {
      paymentStatus = "paid";
      matchColumn = "checkout_session_id";
      matchId = resource.id || attributes.checkout_session_id || "";
    } else if (
      type === "checkout_session.payment.failed" ||
      type === "checkout_session.failed"
    ) {
      paymentStatus = "failed";
      matchColumn = "checkout_session_id";
      matchId = resource.id || attributes.checkout_session_id || "";
    } else if (type === "payment.paid") {
      paymentStatus = "paid";
      matchColumn = "payment_intent_id";
      matchId = attributes.payment_intent_id || resource.id || "";
    } else if (type === "payment.failed") {
      paymentStatus = "failed";
      matchColumn = "payment_intent_id";
      matchId = attributes.payment_intent_id || resource.id || "";
    } else {
      console.log("Ignoring unsupported PayMongo event:", type);
      return new Response("Event ignored", { status: 200 });
    }

    if (!matchId) {
      console.error("PayMongo event has no matching payment identifier:", type);
      return new Response("Payment identifier missing", { status: 400 });
    }

    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data, error } = await db
      .from("reservations")
      .update({
        payment_status: paymentStatus,
        status: paymentStatus === "paid" ? "Confirmed" : "Payment Failed",
        updated_at: new Date().toISOString()
      })
      .eq(matchColumn, matchId)
      .select("id, booking_code")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      // Synthetic test events use IDs that are not present in our reservations table.
      console.warn("No reservation matched PayMongo event:", type, matchColumn, matchId);
      return new Response("No matching reservation; event acknowledged", { status: 200 });
    }

    console.log("Reservation payment status updated:", data.id, data.booking_code, paymentStatus);
    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("PayMongo webhook processing error:", error);
    return new Response("Webhook processing error", { status: 500 });
  }
});
