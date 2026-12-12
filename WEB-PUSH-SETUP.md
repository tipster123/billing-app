# Bill notifications on the PWA — one-time setup (no Firebase)

When this is done, a new bill on any device sends a phone message to every
phone that turned notifications on — even when the app is closed.

The phone is the **PWA in Chrome** (the installed web app), not the APK.
The APK already has its own notifications.

You do these steps once, in your Supabase project (the same project the app
already uses). About 15 minutes.

---

## 1. Create the phone-address table

1. Open your project at [supabase.com](https://supabase.com) → **SQL Editor**.
2. Paste the SQL below and press **Run**.

```sql
create table if not exists public.push_subscriptions (
  id text primary key,
  shop text,
  endpoint text,
  subscription jsonb not null,
  device text,
  updated_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "app all" on public.push_subscriptions;
create policy "app all" on public.push_subscriptions for all to anon using (true) with check (true);
```

## 2. Add the send function (notify-bills)

1. In Supabase open **Edge Functions → Create a function**, name it exactly
   `notify-bills`.
2. Open the file `supabase/functions/notify-bills/index.ts` from this repo,
   copy all of it, paste it into the editor, and press **Deploy**.
   (Or with the Supabase CLI: `supabase functions deploy notify-bills`.)

## 3. Add the three keys (Secrets)

In **Edge Functions → notify-bills → Secrets** (or Project Settings → Edge
Functions → Secrets), add these three secret values:

| Name | Value |
|---|---|
| `VAPID_PUBLIC_KEY` | `BNzazsPW7tiAG71Dd_OHX6gL0K3MugRx8cyzvCaZ2Oub3mPqju7GjlnQ-SCOSnLE5NP0aej8BVhtsjOW9pxedZs` |
| `VAPID_PRIVATE_KEY` | `81TOtKUWN_cg52sC0Y2BFnSwEuV2zHWryGwO-bPP4nY` |
| `VAPID_SUBJECT` | `mailto:your-email@example.com` (your own email) |

`VAPID_PUBLIC_KEY` is the same one built into the app. Keep
`VAPID_PRIVATE_KEY` only in Supabase — never share it.

## 4. Tell Supabase to call the function for each new bill

1. Go to **Database → Webhooks → Create a webhook**.
2. Name: `new-bill-notify`. Table: `invoices`. Events: **INSERT** only.
3. Type: **Supabase Edge Functions**. Select `notify-bills`.
4. Press **Create**.

## 5. Turn it on, on each phone (PWA in Chrome)

1. Open the app in **Chrome** (not the APK). If you installed it, open the
   installed app — it is the same PWA.
2. **Settings → Cloud → Bill notifications (this phone)** → tap
   **Turn on notifications** and allow the browser popup.

Done. Now save a bill on one device. The other phones get a message like
“New bill INV-1042 · …”, even with the app closed.

## Good to know

- No Firebase account is needed. Chrome on Android still carries the message
  behind the scenes — you do not manage it and you pay nothing for it.
- A phone with the app **open** may also show the live on-screen message for
  the same bill. That is normal.
- If a phone never gets messages: check the phone allowed notifications,
  the app is opened in Chrome over https (not `file://`), and the bill
  reached Supabase (the Live pill shows Live).
- Turn off any time: **Settings → Cloud → Turn off**.
