# FlowIQ Automation · Workshop app (Next.js)

- **/** FlowIQ Agent page: how the agent works, the use cases (counted from `lib/companies/catalogue.json` and the society checks) and each product. A product's button opens the sign-in page as `/login?product=<address name>`. Footer links, the Call and WhatsApp buttons and the phone number are in `lib/contact.js`. **/privacy**, **/terms** and **/refund** are our own copies of the main FlowIQ site's policies, word for word, in `lib/legal.js`; update them there when the main site changes. The Privacy Policy also has a section of its own on the Tally data the FlowIQ Agent reads (section 2). The old address `/agent` redirects here.
- **/login** Sign-in page and form. Each submission is saved to the **FlowIQ Workshop Contacts** Google Sheet through that sheet's own Apps Script web app. After sign-in the chosen product opens (the choice is saved as `flowiq:workspace:<user>`, the same record the product switch writes); a page opened while signed out comes back as `&next=`. Old links `/?product=<key>` redirect here.
- **Products, each at its own address:** `/cfo` CFO Dashboard, `/bi` Business Intelligence, `/dpdp` DPDP Execution, `/aoa` AOA & RWA, `/cpa` CPA & Advisory, `/audit` Internal Audit & Controls; `/products` is the product page (the six products). Pages inside a product are named after their menu item (`/cfo/cash-flow`, `/bi/profitability`, `/aoa/vendors`, `/dpdp/do-next`); a business area's checks are `/<product>/checks/<area>`. The rules are in `lib/routes.js` and tested in `tests/routes.test.mjs`. Back, Forward and refresh keep the page; an address that names no page shows "Page not found"; capitals redirect to lower case. The old `/dashboard` (and its `#` links) opens the same page at its new address.
- **Sample companies:** three, picked from the dropdown in the header: Vardhan Home & Industrial (UC1–UC8), Kaveri Pumps & Valves (40 use cases, UC1–UC42 except UC9/UC35) and Aanya Kitchen & Home (UC9 Amazon reconciliation). Editable numbers, live KPIs and charts, the analysis behind every finding, approvals that show their impact, and test copies by email / WhatsApp.
- **Download reports** (header): each company's MIS report (PDF: daily, weekly, monthly) and Actionable report (Excel: weekly, monthly), exactly as built by the FlowIQ Automation pipeline (`report_center.py`). Files live in `public/reports/<company>/`.
- **?demo=1** on any product address (`/cfo?demo=1`, or the old `/dashboard?demo=1`): rehearsal mode. No sign-in, and no emails are sent.

- **Products and roles:** the first visit asks for a product (CFO Dashboard, Business Intelligence, AOA & RWA, CPA & Advisory, Internal Audit) and a role. Menus, roles and planned pages are defined in `lib/workspaces.js`. Only the owner and finance manager roles can approve. The role switch is for demonstration; it is not a login.
- **Financial overview and Business impact:** `lib/cfo.js` builds both pages and their PDF / Excel exports (`lib/cfoExport.js`) from the same books as the financial statements. `npm test` checks that they agree.
- **DPDP Execution** (`/dpdp`): a product of its own, without roles for now (`STANDALONE` in `lib/workspaces.js`). It opens on a **Do next** queue: every open item has an owner, a date, one button and a proof.
  - Rules, queue, actions and reports: `lib/dpdp/model.js`. Message, notice and report texts: `lib/dpdp/texts.js`. Tally file scan (CSV or Masters XML, read in the browser, never uploaded): `lib/dpdp/scan.js`. Screens: `components/dpdp/` (`pages.js`, side panels in `panels.js`).
  - **Documents, Website check, Company details** (`components/dpdp/library.js`): 29 pre-filled DPDP documents (`lib/dpdp/library.js`), a check of a web page against DPDP duties that runs in the browser (`lib/dpdp/site.js`), and the details both use. Documents are view only: `VIEW_ONLY` in `components/dpdp/library.js`. `NEXT_PUBLIC_FLOWIQ_CONTACT` shows the "Ask the FlowIQ team" button.
  - Sample companies (`lib/dpdp/companies.json`): WhatsApp, Zoho Sign and requests are simulated and labelled so. A scanned company: nothing is simulated; FlowIQ opens each message in the user's own WhatsApp or mail and the user confirms it went.
  - Records stay in the browser (`flowiq:dpdp2:<user>`), with backup and restore in Settings. There is no server storage for this dashboard.
- **Website DPDP Readiness Assessment:** opening DPDP (`/dpdp`) shows two options (`components/dpdp/Home.js`): the dashboard above (`/dpdp/dashboard` and its pages), or a check of the user's own website (`/dpdp/readiness`). See [section 5](#5-website-dpdp-readiness-assessment).
- **Ledger-level data:** `lib/companies/books/<company>.json` holds statements, balances and check status for the same books date. `npm test` checks it against the dashboard figures.

**Each user is isolated.** Every registration gets its own user ID and its own dashboard. Edited values, approvals and charts are stored only in that user's browser, under that ID, so nothing is shared between users. Two people registering on the same laptop also get separate dashboards; use **Sign out** between them. Emails go only to the address the user registered with, which is guaranteed by a signed session token. Each user can send up to 15 emails.

## 1. Contacts sheet + Apps Script (about 5 minutes)

The sheet already exists: **FlowIQ Workshop Contacts**, with a `Contacts` tab and the columns Registered at, Name, Mobile, Email, Company, Consent, User ID.

1. Open the sheet and go to **Extensions → Apps Script**.
2. Replace `Code.gs` with `apps-script/Code.gs` from this project and save.
3. Go to **Project Settings (gear icon) → Script properties → Add script property**. Name it `SHARED_SECRET` and give it a long random value. Use the same value for `CONTACTS_WEBHOOK_SECRET` in Vercel.
4. Go to **Deploy → New deployment → Web app**, set Execute as **Me** and Who has access **Anyone**, then click **Deploy** and **Allow**.
5. Copy the URL that ends in `/exec`. This is `CONTACTS_WEBHOOK_URL`.

"Anyone" is safe here. The script only appends a row when the secret matches, and it never returns data.

## 2. Brevo (about 3 minutes)

1. In Brevo, go to **Senders, Domains & Dedicated IPs → Senders** and add and verify the sender address (for example 121@taxlegit.com). For best delivery, also authenticate the taxlegit.com domain there (DKIM/DMARC).
2. Go to **Settings → SMTP & API → API keys → Generate a new API key**. This is `BREVO_API_KEY`.
3. Check your plan's daily limit. The free plan sends **300 emails a day**. For 100 attendees each sending the MIS report plus a few test copies, use a paid plan on workshop day, or lower the email cap (`MAX_EMAILS` in `app/dashboard/page.js`).

The key lives only in Vercel's environment variables, never in the code.

## Mailchimp (optional)

Each sign-up is added to a Mailchimp audience, or updated if the email is already there (`lib/mailchimp.js`). Set `MAILCHIMP_API_KEY`, `MAILCHIMP_LIST_ID` (the audience ID) and `MAILCHIMP_SERVER` (for example `us21`). `MAILCHIMP_SIGNUP_TAG` is optional; Mailchimp creates the tag if no tag has that exact name.

| Mailchimp field | Merge tag | From the form |
|---|---|---|
| Email Address | `EMAIL` | Email |
| First Name | `FNAME` | Full name |
| Last Name | `LNAME` | Sent blank |
| Phone Number | `PHONE` | Mobile, as +91XXXXXXXXXX |

A contact is `subscribed` only when the consent box is ticked. Someone who unsubscribed earlier stays unsubscribed. If Mailchimp fails, the person still gets the dashboard and the reason is in the server log.

## 3. Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # http://localhost:3000
```

## 4. GitHub → Vercel

```bash
git init && git add . && git commit -m "FlowIQ workshop app"
git branch -M main
git remote add origin https://github.com/<you>/flowiq-workshop.git
git push -u origin main
```

1. In Vercel, go to **Add New → Project**, import the repo and keep the defaults (Next.js).
2. Under **Environment Variables**, add everything from `.env.example`: `CONTACTS_WEBHOOK_URL`, `CONTACTS_WEBHOOK_SECRET`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `BREVO_REPLY_TO`, `SESSION_SECRET`, `MAILCHIMP_API_KEY`, `MAILCHIMP_LIST_ID`, `MAILCHIMP_SERVER`, `CLAUDE_API_KEY`, and optionally `MAILCHIMP_SIGNUP_TAG` and `REGISTRATION_OPEN`.
3. Click **Deploy**. You can add a domain such as `workshop.taxlegit.com` under **Settings → Domains**.

To close registration after the workshop, set `REGISTRATION_OPEN=false` and redeploy.

## 5. Website DPDP Readiness Assessment

The user enters a website address. The server reads up to 25 public pages, Claude compares them with the requirement list, and the user gets a checklist to complete, download as a PDF and share on WhatsApp.

**Set up (once):**

1. Set `CLAUDE_API_KEY` in `.env` and in Vercel.
2. Open the Contacts sheet → **Extensions → Apps Script** and replace `Code.gs` with `apps-script/Code.gs` from this project. Save.
3. Choose the function **setupDpdp** in the toolbar, click **Run** and allow access to Sheets and Drive. **Do this before step 4.** The same script saves sign-ups, and they fail if it is deployed without access.
4. Go to **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. Edit the existing deployment, so that the `/exec` URL stays the same.

**What is kept:** one row for each assessment in the **DPDP Assessments** tab (user, website, scores, checklist, full data, consent date, PDF link), and the PDF in the **FlowIQ DPDP Assessments** folder in Drive. The folder is private; anyone with the link to a PDF can open that PDF. When a user saves answers, the row is updated and gets the link to the new PDF. Earlier PDFs stay in the folder, so links already shared keep working.

**Limits:** three assessments a day for each user (`DPDP_PER_DAY` in `Code.gs`). Failed checks do not count, up to ten tries a day.

| File | What it does |
|---|---|
| `lib/dpdp/site/requirements.js` | The requirement list with its legal references, and the score. Have your DPDP expert review this file |
| `lib/dpdp/site/crawl.js` | Reads the website. Public addresses only; respects robots.txt |
| `lib/dpdp/site/analyse.js` | The Claude request. To change the model, edit `MODEL` and `PRICE` |
| `lib/dpdp/site/pdf.js`, `sheet.js` | The PDF, and saving to the sheet and Drive |
| `app/api/dpdp-site/route.js` | The server route |
| `components/dpdp/Site.js` | The screen |

The AI's reading is checked before it is shown: "in place" and "partly in place" need a quote that is really on one of the pages. Otherwise the item is left for the user to confirm.

## How approvals move the numbers

| Use case | Approving does this |
|---|---|
| UC1 Collections | Cash goes up, receivables go down, overdue buckets shrink from the oldest bill, and DSO is recalculated |
| UC4 Duplicate refund, UC8 Invoice correction | Cash goes up |
| UC6 GST credit, UC7 Debit notes, UC5 Penalties | Adds to "Saved" |
| UC5 Early / late payments | Saves amount × interest rate × days ÷ 365 (the rate is editable) |
| UC2 Credit limits, UC3 Dispatch hold, cash-limit and GRN checks | Adds to "Risk stopped" |

DSO = receivables ÷ net sales of the last 90 days × 90. All inputs can be changed under **Edit numbers**, and every amount can be edited in its row.

## Data

- `lib/seed.json`: Vardhan (unchanged). `lib/companies/kaveri.json`, `lib/companies/aanya.json`: built from the FlowIQ Automation bundle (`Automation_new/dashboard/data.json`) with `scripts/make_company_seed.py <data.json> <company_id> <out.json>`. Every contact (emails, contact mobiles) is removed.
- `lib/companies/index.json`: the dropdown list, totals and the report files offered for each company.
- Each attendee's work is stored per company (`flowiq:state:<user>:<company>`), so switching never mixes records.
- To add a company: build its JSON with `make_company_seed.py`, copy its `reports/download/*` files into `public/reports/<key>/`, and add it to `lib/companies/index.json` and the loaders in `lib/companies.js`.

## US client in CPA & Advisory

Alderbrook Workplace Interiors is a demonstration client with QuickBooks books in US dollars (January to November 2026). It is the only client in CPA & Advisory and appears nowhere else.

- `lib/us/alderbrook.json`: books, findings and records. `lib/us/model.js`: every calculation.
- `components/cpa/`: its pages, drawn with the dashboard's own styles and chart kit.
- `lib/workspaces.js`: `OWN_CLIENTS` ties the client to its product and adds its menu items.
- `tests/cpa.test.mjs`: checks that it is listed nowhere else and that its figures tie.

It does not pass through `lib/engine.js` or `lib/fin.js`, so the Tally companies are not affected.
