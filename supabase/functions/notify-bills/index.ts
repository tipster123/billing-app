// notify-bills — sends a Web Push message to every phone of this shop when a
// new bill arrives in Supabase. No Firebase account is needed: the phone's own
// browser push service carries the message, and this function signs it with
// the shop's VAPID keys.
//
// How it is called: a database webhook on public.invoices (INSERT) sends the
// new row here. See WEB-PUSH-SETUP.md in the repo root for the one-time steps.
//
// Secrets this function needs (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@shop.com)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase itself.

import webpush from 'npm:web-push@3.6.7';

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

function money(n) {
  const v = Number(n) || 0;
  return '₹ ' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const pub = Deno.env.get('VAPID_PUBLIC_KEY') || '';
  const priv = Deno.env.get('VAPID_PRIVATE_KEY') || '';
  const subject = Deno.env.get('VAPID_SUBJECT') || 'mailto:billing@example.com';
  if (!pub || !priv) return json({ error: 'VAPID keys are not set' }, 500);
  webpush.setVapidDetails(subject, pub, priv);

  let payload = {};
  try { payload = await req.json(); } catch (e) { /* empty body is fine */ }

  // Database webhooks send { record: {...}, ... }; a plain bill row works too.
  const rec = (payload && payload.record) || payload || {};
  const bill = (rec && rec.data) || rec || {};
  const shop = String(rec.shop || '');
  const billNo = String(bill.no || rec.no || '');
  const total = Number(bill.total != null ? bill.total : rec.total) || 0;
  const lines = Array.isArray(bill.lines) ? bill.lines.length : 0;
  let customer = String(bill.customerName || rec.customer_name || '');
  if (!customer && bill.customerId) customer = 'Customer';
  const due = Math.max(0, total - (Number(bill.paid != null ? bill.paid : rec.paid) || 0));

  const title = 'New bill ' + (billNo || '');
  const body = [customer, lines ? lines + ' item' + (lines === 1 ? '' : 's') : '', money(total),
    due > 0.009 ? money(due) + ' due' : 'fully paid'].filter(Boolean).join(' · ');

  const url = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !serviceKey) return json({ error: 'Supabase service key is not set' }, 500);

  const rest = url.replace(/\/+$/, '') + '/rest/v1/push_subscriptions?select=*';
  const listRes = await fetch(rest, {
    headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
  });
  if (!listRes.ok) return json({ error: 'could not read push_subscriptions' }, 500);
  const subs = await listRes.json();

  const deviceText = JSON.stringify({ title: title, body: body, invoiceId: String(bill.id || rec.id || '') });
  let sent = 0, removed = 0;
  for (const row of subs) {
    if (shop && row.shop && row.shop !== shop) continue;
    const sub = row.subscription || {};
    if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) continue;
    try {
      await webpush.sendNotification(sub, deviceText, { TTL: 86400, urgency: 'high' });
      sent++;
    } catch (e) {
      const code = e && e.statusCode;
      if (code === 404 || code === 410) {
        removed++;
        await fetch(url.replace(/\/+$/, '') + '/rest/v1/push_subscriptions?id=eq.' + encodeURIComponent(row.id), {
          method: 'DELETE',
          headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }
        }).catch(() => {});
      }
    }
  }
  return json({ sent: sent, removed: removed });
});
