# Login and Payment API Integrations

A learning project for practicing user authentication with Supabase and payment checkout with PayFast.

## What it includes

- Sign up, sign in, sign out, password reset, and Google OAuth flows with Supabase Auth
- A payment form that requests PayFast checkout details from a Supabase Edge Function
- Payment success and cancellation pages
- Responsive styling with plain HTML, CSS, and JavaScript

## Services and setup

This is a static front end; it does not include the backend configuration needed to run the integrations.

1. Create a Supabase project and configure the required authentication providers and redirect URLs.
2. Update the Supabase project URL and publishable key in `supabaseClient.js`.
3. Configure the database tables, access policies, and any profile trigger used by your project.
4. Deploy a Supabase Edge Function named `initialize-payfast`. It must securely create the PayFast checkout fields and return `payment_url` and `fields` to the front end. Keep PayFast credentials and signing secrets in server-side environment variables, never in browser code.
5. Serve the project with a local web server and open `index.html`. Authentication and payment flows require their corresponding Supabase and PayFast configuration.

## Security notes

The Supabase publishable key is intended for use in browser applications, but it does not replace database access policies. Review and test Row Level Security policies before using a public deployment. Never commit a Supabase service-role key, PayFast secret, or other private credential.

This project is for learning and is not production-ready without appropriate backend validation, access controls, and payment verification.
