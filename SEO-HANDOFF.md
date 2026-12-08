# OOME Minerals — SEO Launch Handoff

## Canonical public host
Current canonical host: `https://www.oomeminerals.com` (custom domain live; www is canonical, apex redirects)

Replace this host consistently in canonical tags, Open Graph/Twitter URLs, JSON-LD, `robots.txt` and `sitemap.xml` once an approved custom domain is live.

## Live crawl resources
- Homepage: `https://www.oomeminerals.com/`
- Robots: `https://www.oomeminerals.com/robots.txt`
- Sitemap: `https://www.oomeminerals.com/sitemap.xml`

## Search Console (OM-037 baseline — do before further live changes)
1. Sign in using the organisation-controlled Google account.
2. Add a Domain property for `oomeminerals.com` (covers www + apex) and verify by DNS TXT record at the domain registrar; if DNS access is unavailable, add the URL-prefix property `https://www.oomeminerals.com/` and verify by HTML tag (add the meta tag to index.html head in a release).
3. Submit `https://www.oomeminerals.com/sitemap.xml`.
4. Record the baseline: indexed pages, queries, impressions, clicks, top pages, brand vs non-brand split. Export/screenshot into the OM-037 baseline record before P0 fixes deploy.
5. Inspect the homepage, consultancy and gold-trade URLs after each release.

## Bing Webmaster Tools
1. Sign in using the organisation-controlled Microsoft account.
2. Add `https://www.oomeminerals.com/`.
3. Verify ownership through the approved method.
4. Submit the same sitemap.

## Before connecting a custom domain
- Confirm domain ownership and HTTPS on the intended Vercel project.
- Choose one canonical form (`www` or apex) and redirect the other permanently.
- Replace every Vercel-alias reference in public SEO files as one release.
- Add the custom host to Search Console and Bing, then resubmit the sitemap.

## Measurement (OM-037/OM-042)
The site emits privacy-respecting dataLayer events with no personal data: `enquiry_form_view` and `enquiry_submit_success` (parameters: enquiry_interest, enquiry_source). To activate reporting:
1. Create a GA4 property under the organisation-controlled Google account; add the www.oomeminerals.com web stream.
2. Install the Google tag with the property's measurement ID (requires a CSP connect-src addition for googletagmanager.com / google-analytics.com — update vercel.json in the same release).
3. Mark `enquiry_submit_success` as a key event; build the OM-042 weekly view (sessions by landing page, form views, submissions by interest/source, qualified rate from the pipeline log).
4. Keep the privacy notice accurate: update the cookies/analytics section in the same release and obtain consent where required.

## Content programme
Prioritise factual authority material rather than generic keyword pages:
- Responsible gold-trade engagement and buyer qualification.
- Ghana mining transaction readiness and documentation discipline.
- Counterparty diligence and responsible sourcing principles.
- Compliance-approved market insights relevant to qualified B2B audiences.

Do not publish commodity prices, supply claims, licence claims, deal examples or regulatory guidance without evidence and legal/compliance approval.
