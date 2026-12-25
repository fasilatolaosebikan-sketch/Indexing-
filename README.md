# Indexing-
SETUP (test keys first: a live key charges real money)
1. Supabase > SQL Editor: run supabase/setup.sql.
   If a payments table already exists, check it has: reference (unique), matriculation_number, user_id, paid_at.
2. In this folder, in a terminal:
   npx supabase login
   npx supabase link --project-ref trguwbxlrjbsjfkhsggf
   npx supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx SITE_URL=https://YOUR-SITE
   npx supabase functions deploy paystack-init
   npx supabase functions deploy paystack-webhook --no-verify-jwt
3. Paystack > Settings > API Keys & Webhooks, webhook URL (test and live):
   https://trguwbxlrjbsjfkhsggf.supabase.co/functions/v1/paystack-webhook
4. Upload your current index.html (unchanged) with the new payments.js, in the same folder.
5. Supabase > Authentication > URL Configuration: set Site URL to your site.

TEST
- Sign up, add that student's matriculation number from the admin account, verify it, then pay with a Paystack test card.
- You should return to the site and see the ticket (reload after a few seconds if not). Admin sees the payment.
- Not working? Supabase > Edge Functions > Logs, and Paystack > webhook delivery logs.

GO LIVE
   npx supabase secrets set PAYSTACK_SECRET_KEY=sk_live_xxx
The secret key must be from the same Paystack account as your pk_live key.
Never put a secret key in index.html or payments.js, or send it in chat.
Delete test rows from the payments table first.
