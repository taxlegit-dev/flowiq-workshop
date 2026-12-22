# Plan: footer, contact buttons, routing, main domain

Branch: `feature/clean-routes`. Each phase is ticked when it is built and checked. Nothing is pushed without approval.

Links, taken from the footer of https://app.theflowiq.com/ (kept in one file, `lib/contact.js`):

| Group | Item | Link |
|---|---|---|
| Company | About | https://app.theflowiq.com/about |
| Company | Contact | https://app.theflowiq.com/contact |V
| Company | Pricing | https://app.theflowiq.com/pricing |
| Legal | Privacy Policy | https://app.theflowiq.com/privacy |
| Legal | Terms & Conditions | https://app.theflowiq.com/terms |
| Legal | Refund Policy | https://app.theflowiq.com/refund |
| Social | Instagram, Facebook, LinkedIn, YouTube | TaxLegit accounts, the same as the main site |
| Buttons | Call / WhatsApp | +91 93547 65911 |

## Phase 1: Footer on the Agent page
- [x] One file with every outside link (`lib/contact.js`), so a domain change is one edit
- [x] Footer like the main site: logo and line, Company, Legal, Social; light theme, navy, Open Sans
- [x] Policies open the main site's pages in a new tab; nothing copied
- [x] Columns stack on a phone; the page still fits each section to the screen

## Phase 2: Call and WhatsApp buttons
- [x] Floating Call (bottom left) and WhatsApp (bottom right) on the Agent page
- [x] The same buttons on the sign-in page (both on the right on a computer, so the panel figures stay clear), with Privacy, Terms and Refund under the form
- [x] They do not cover the form or the buttons on a phone
- [x] Not on the dashboard, where they would cover tables and approvals

## Phase 3: Addresses and names
- [ ] Agent page at `/`; sign-in at `/login`; product switch at `/products`
- [ ] Products at `/cfo`, `/bi`, `/dpdp`, `/aoa`, `/cpa`, `/audit`; inner pages by menu name, e.g. `/cfo/cash-flow`
- [ ] Back and refresh keep the page; opening a product signed out goes to sign-in and back
- [ ] Old links redirect: `/agent`, `/dashboard` and its `#` links, `/?product=`, `?demo=1`; capitals go to lower case
- [ ] Unknown address shows a "page not found" screen
- [ ] One name per product: "CFO Dashboard", "DPDP Execution"

## Phase 4: Check everything
- [ ] Tests and build pass
- [ ] Every menu page in all six products, every role, refresh, Back, sign-out, demo mode, old links
- [ ] Every footer link and both buttons, desktop and phone
- [ ] Local review by you, then push and pull request on your go-ahead

## Phase 5: Main domain theflowiq.com (to discuss)
- [ ] Decide what happens to the current main site and which address serves this app
- [ ] Domain, redirects and the final links in `lib/contact.js`
