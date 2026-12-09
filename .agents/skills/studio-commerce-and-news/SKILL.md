---
name: studio-commerce-and-news
description: Plan and implement class sign-ups and payments, portrait bust commission deposits, and email newsletter subscriptions for the portfolio using Astro and Cloudflare Workers without compromising static gallery performance. Use when designing class registration, commission deposit flows, checkout endpoints, or newsletter forms.
---

# Studio Classes, Commission Deposits & Newsletter

## Scope & Architecture
1. **Classes & Portrait Bust Deposits:**
   - Support signing up and paying for classes as well as paying a deposit to commission a portrait bust.
   - Start simply (such as hosted checkout links or a clean `/classes` and `/commissions` flow) and expand to server-backed checkout sessions, seat availability, or deposit tracking via Astro endpoints/actions on Cloudflare Workers when needed.
2. **Email News Sign-Up:**
   - Provide a straightforward newsletter signup form (e.g., in the footer and `/about` or dedicated section) backed by a Worker/endpoint and an email/audience provider, protected against spam/bots (such as Cloudflare Turnstile).
3. **Security & Separation:**
   - Keep API keys and webhook/Turnstile secrets strictly on the server/Worker environment—never expose secret keys in client-side TypeScript or HTML.
   - Keep portfolio image galleries fast and unaffected by payment or newsletter scripts.
