# STRYDE Google sign-in

Set `SUPABASE_URL` (the project API origin) and `SUPABASE_PUBLISHABLE_KEY`
in both the Medusa backend and Next.js storefront server environments.
Use the same Supabase project for both. Use its publishable key or legacy
anon key. The Google client secret belongs in the Supabase dashboard.

Enable Google in Supabase Authentication Providers. In Google Cloud, add
the Supabase callback URL shown by the dashboard to the OAuth client's
authorized redirect URIs. In Supabase Authentication URL Configuration,
allow the storefront callback. For local development, add
`http://localhost:3000/api/auth/google/callback`; add the
corresponding HTTPS URL for production. Set the storefront's `SITE_URL`
to the same origin used in the browser.

First use of Google creates a Supabase Auth identity and a Medusa customer.
Returning users resume the same customer account. Medusa persists customers,
orders, addresses, and wishlists in its configured PostgreSQL database.
If an email already has a password account, sign in with that password.
Account linking is not implicit. Keep the usual PostgreSQL and recovery
email configuration for existing email and password accounts.
