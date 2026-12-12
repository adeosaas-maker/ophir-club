# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Buyers of luxury real estate and prestige cars located in Africa, browsing from anywhere in the world. The site names four buyer groups: the African diaspora (Paris, London, Brussels, Geneva, New York, Montréal, Washington, Houston), international investors (including the Gulf: Dubai, Doha, Riyadh, Abu Dhabi), expatriates, and wealthy local buyers (Dakar, Abidjan, Lagos, Casablanca, Cape Town, Nairobi). Many buy at a distance, without visiting in person first.

Sellers: real-estate agencies, car dealers, and private sellers of exceptional properties or vehicles. Agencies can work as teams.

**Open decision:** which buyer group the site leads with has not been chosen. Until it is, no single group is the primary audience.

## Product Purpose

Ophir Club is a showcase marketplace for African luxury: exceptional villas, penthouses, riads, estates and land, prestige cars, and luxury holiday homes and car rentals across the continent. It gathers high-end listings that are otherwise scattered across general classifieds sites, agencies and messaging apps into one place built for the top of the market. Buyers browse and contact sellers free of charge.

Success: qualified buyers send direct enquiries to sellers, and agencies, dealers and private sellers pay to be listed.

**Current stage: pre-launch.** There are no real listings yet; every listing on the site is a sample. The site has to recruit agencies and sellers while it reassures its first buyers. It must never present sample content as real inventory.

## Positioning

- A curated showcase rather than a general classifieds site: every listing must clear a minimum price (real estate from about $250k, cars from about $80k), have quality photos and accurate information. Partners are selected, and listings that break the rules are removed.
- No commission, ever. Professionals pay a monthly subscription, private sellers pay per listing, and buyers pay nothing.
- Ophir Club is not a party to transactions and never holds money. The buyer deals directly with the agency or seller.
- "Verified agency" badge: Ophir Club has checked the company registration and the identity of its manager. It does not guarantee the property, its price or the transaction.
- Built for buying from abroad: prices shown in the buyer's currency (28 currencies), areas in m² or sq ft, and a safe-buying guide centred on notaries.

## Operating Context

- Buyers search by location, type and price, use filters and a map view, save favourites, create search alerts, and send enquiries from listing pages (name, email, phone with country code).
- Buyers abroad follow a notary-led process: check the title deed with the official registry, get a statement of encumbrances, pay through the notary's account, visit in person or send a trusted proxy, and keep proof of fund transfers for later repatriation. For cars: original registration matching the VIN, customs clearance, service history, no outstanding lien.
- Sellers create an account (email or Google), post listings with photos, receive enquiries with the buyer's contact details in their pro area, and see views, phone reveals and enquiries per listing. They can buy targeted promotion (from $41 a week) and add-on services.
- Newsletter and alerts are synced with Brevo. An admin area moderates listings, agencies and newsletter sync.

## Capabilities and Constraints

- Static HTML, CSS and JavaScript with no build step, hosted on Vercel (serverless functions in `api/`), with Supabase for data and authentication. The redesign keeps this stack.
- Pages include home, real estate, cars, holiday homes, car rentals, listing detail, agencies directory and agency page, magazine and article, sell with us, pricing and checkout, pro area, account, alerts, sign in, contact, FAQ, safe buying, About, legal pages, and admin.
- **Language: English is the reference language** (decided December 2026). The current code is written in French with translations into en, es, de, it and pt in `assets/i18n.js`. Every user-facing string, title and meta description must render fully in the visitor's language, with nothing in another language leaking through.
- Settings for currency, area unit, language and light/dark theme.
- The site has a Content Security Policy (`vercel.json`) that limits scripts to self, jsDelivr and Cloudflare challenges.
- Terminology: "listing" (annonce), "verified agency" (agence vérifiée), "pro area" (espace pro), "targeted promotion" (publicité ciblée).

## Brand Commitments

- Name: Ophir Club. In ancient accounts, Ophir is the distant land from which King Solomon brought gold and precious stones, and many place it on the African coast. The name stands for a rare, sought-after place people travel far to find.
- Contact: contact@ophirclub.com (customer service) and partenaires@ophirclub.com (partners).
- Voice: honest and precise about limits (not a trusted third party, no guarantees, advice is general and does not replace a notary or lawyer).
- The current visual identity is being replaced in a full redesign. Nothing in the current look is binding.

## Evidence on Hand

- Real: the business model, pricing (in `vendre.html` and the `plans` migration), the minimum-price rule, the safe-buying guide (`acheter-en-toute-securite.html`), the FAQ, the Ophir story (`a-propos.html`), and the product features listed above.
- Not available, so never fabricate: real listings, partner or agency logos, testimonials, press, buyer statistics, live counts of countries or listings. The "54 African countries covered" claim is not backed by inventory. Every photo in the repository is temporary Unsplash stock that does not show the places named.

## Product Principles

1. Honesty builds trust: never show placeholders, sample data dressed up as real, or unbacked numbers. Pre-launch is stated plainly.
2. Distance is the default: every decision assumes the buyer may be thousands of kilometres away and sending a large sum.
3. Curation over volume: fewer, better listings, with the selection criteria visible.
4. Direct and free for buyers, with no commission for sellers. The model is part of the pitch.
5. Fully localized: the visitor's language, currency and units everywhere.

## Accessibility & Inclusion

WCAG 2.1 AA. Visitors arrive from many countries, often on mobile and sometimes on slow connections. Six interface languages.
