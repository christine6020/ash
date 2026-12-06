# ASH NOVEL'S LIBRARY
*Every Story Has a Place.*

A novel-link directory (links only, no hosted chapters), built with React, Vite, Tailwind CSS, Lucide React, and Supabase.

## Local Supabase setup

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run the contents of [`supabase/schema.sql`](./supabase/schema.sql). This creates the tables, signup profile trigger, and row-level security policies.
3. Copy `.env.example` to `.env` and set values from **Project Settings → API**:

   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```

   The frontend key is public by design; row-level security protects the database. **Never add a `service_role` key to `.env` or frontend code.**
4. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:5173` and add it to the Redirect URLs. Add your production domain there before deployment.
5. In **Authentication → Providers → Email**, enable email/password sign-up and email confirmation. The app validates passwords at 8+ characters with uppercase, lowercase, and number; set the Supabase minimum length to at least 8.
6. Restart Vite after saving `.env`:

   ```powershell
   npm install
   npm run dev
   ```

## Configure Resend for auth emails

Resend is the SMTP provider for Supabase Auth; email sending stays server-side.

1. Verify a sending domain in Resend and create an API key.
2. In Supabase, open **Authentication → SMTP Settings** (the exact menu label may vary) and enable custom SMTP.
3. Use host `smtp.resend.com`, port `465` (SSL) or `587` (TLS), username `resend`, and the Resend API key as the SMTP password. Choose a verified sender address on your domain.
4. Test signup and confirmation using a real address, and check both Supabase Auth logs and Resend delivery logs.

Do not expose the Resend API key in Vite environment variables or browser code.

## Make the first admin

Register through the website first. Then, in the Supabase SQL Editor, promote that account using its exact email:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('your-admin@example.com')
);
```

The app reads the role from `profiles`; database policies also enforce admin-only moderation.
If the admin account is already signed in, sign out and back in (or reload the app) after promoting it so the updated role is fetched.

## Data and migrations

Authentication and shared library data live in Supabase. Existing accounts and records in browser `localStorage` are not automatically imported; they remain in that browser's storage but are no longer used by the app. New users must register through Supabase.

For an existing database, run the SQL in [`supabase/migrations/20261204_add_rejected_novel_state.sql`](./supabase/migrations/20261204_add_rejected_novel_state.sql) in the Supabase SQL Editor before deploying this update. It allows rejected submissions to be retained and shown to their submitter.

The app requires the SQL schema above and configured project URL/key. The Vite client uses only the publishable/anon key; access is controlled by row-level security.
