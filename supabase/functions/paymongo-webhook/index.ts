import{createClient}from"https://esm.sh/@supabase/supabase-js@2";
const hex=(b:Uint8Array)=>Array.from(b).map(x=>x.toString(16).padStart(2,"0")).join("");
async function hmac(secret:string,message:string){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message))));}
const safeEqual=(a:string,b:string)=>a.length===b.length&&[...a].reduce((v,c,i)=>v|(c.charCodeAt(0)^b.charCodeAt(i)),0)===0;
async function syncPaidReservation(row:any){
 const url=Deno.env.get("GOOGLE_SHEETS_WEBHOOK_URL")||"",secret=Deno.env.get("BOHOLTRIP_WEBHOOK_SECRET")||"";
 if(!url||!secret)throw new Error("Google Sheets webhook URL/secret not configured");
 const tourName=({ticket:"TICKET ONLY",transfer:"PICK UP & DROP OFF",private:"PRIVATE TOUR",combo:"WHALESHARK+NAPALING"} as Record<string,string>)[row.tour_key]||row.tour_name;
 const payload={secret,website:"BOHOLWHALESHARK",booking:{id:row.id,booking_number:row.booking_code,website:"BOHOLWHALESHARK",customer_name:row.customer_name,representative_name:row.customer_name,guests:row.guests,hotel:row.hotel||"",tour_date:row.tour_date,tours:[{name:tourName,date:row.tour_date}]}};
 const res=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 if(!res.ok)throw new Error("Google Sheets sync HTTP "+res.status);
 const body=await res.text();let parsed:any;try{parsed=JSON.parse(body)}catch{}
 if(!parsed||parsed.ok!==true)throw new Error("Google Sheets endpoint returned an invalid success response: "+body.slice(0,200));
 if(/unauthorized|invalid booking payload|headers mismatch/i.test(body))throw new Error("Google Sheets endpoint rejected sync: "+body.slice(0,200));
}
Deno.serve(async req=>{if(req.method!=="POST")return new Response("Method not allowed",{status:405});try{
 const raw=await req.text(),sig=req.headers.get("Paymongo-Signature")||req.headers.get("paymongo-signature")||"",parts=Object.fromEntries(sig.split(",").map(x=>{const i=x.indexOf("=");return i<0?[x.trim(),""]:[x.slice(0,i).trim(),x.slice(i+1).trim()]})),ts=parts.t||"",event=JSON.parse(raw),livemode=event?.data?.attributes?.livemode===true,provided=livemode?parts.li||"":parts.te||"",secret=Deno.env.get("PAYMONGO_WEBHOOK_SECRET")||"";
 if(!secret||!ts||!provided)return new Response("Webhook signature missing",{status:401});
 const expected=await hmac(secret,ts+"."+raw);if(!safeEqual(expected,provided))return new Response("Invalid webhook signature",{status:401});
 const outer=event?.data?.attributes||event?.data||{},type=outer.type||event?.type||"",resource=outer.data||event?.data?.data||{},attrs=resource?.attributes||{};
 const paid=type==="checkout_session.payment.paid"||type==="payment.paid",failed=type==="payment.failed";
 if(!paid&&!failed)return new Response("Event ignored",{status:200});
 const sessionId=type.startsWith("checkout_session.")?resource.id:"",reference=attrs.reference_number||attrs.metadata?.booking_code||"",intentId=attrs.payment_intent?.id||attrs.payment_intent_id||attrs.payments?.find((p:any)=>p?.attributes?.status==="paid")?.attributes?.payment_intent_id||"";
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
 let q=db.from("reservations").select("*");
 if(sessionId)q=q.eq("checkout_session_id",sessionId);else if(reference)q=q.eq("booking_code",reference);else if(intentId)q=q.eq("payment_intent_id",intentId);else return new Response("No reservation reference",{status:200});
 const {data:row,error:lookupError}=await q.maybeSingle();if(lookupError)throw lookupError;if(!row)return new Response("Reservation not found",{status:200});
 const status=paid?"paid":"failed";
 const {error}=await db.from("reservations").update({payment_status:status,status:paid?"Confirmed":"Payment Failed",...(intentId?{payment_intent_id:intentId}:{}),updated_at:new Date().toISOString()}).eq("id",row.id);
 if(error)throw error;
 if(paid)await syncPaidReservation({...row,payment_status:"paid"});
 return new Response("ok",{status:200});
}catch(e){console.error(e);return new Response("Webhook processing error",{status:500})}});
