// What the sample companies' books say about employees and tenants, the company details known so far, and a made-up web page to test.
// Names, addresses and tracker ids here are invented; every address ends in .example.
export const EXTRA = {
 "vardhan": {
  "emp": {
   "has": true,
   "signals": [
    "Salaries",
    "Salary Payable",
    "Wages",
    "Employer PF Contribution",
    "PF Payable",
    "ESI Payable",
    "Housekeeping & Canteen"
   ],
   "pfesi": true,
   "tds": false,
   "workers": true,
   "data": [
    "Name, address, phone, email and emergency contact",
    "Bank account for salary",
    "Attendance and leave records",
    "Salary and deduction records (amounts stay with payroll)",
    "Aadhaar and UAN / ESIC number for PF and ESI",
    "Nominee and family member details",
    "ESI medical and sickness benefit records",
    "Canteen and welfare records"
   ],
   "shares": [
    "EPFO (provident fund)",
    "ESIC (state insurance)",
    "Bharat General Insurance Co",
    "Mehra & Associates"
   ],
   "agency": [
    "Vendor behind 'Housekeeping & Canteen'"
   ]
  },
  "prof": {
   "legal": "Vardhan Home & Industrial Products Private Limited",
   "kind": "Private limited company",
   "addr": "",
   "reg": "",
   "web": "www.vardhan.example",
   "email": "privacy@vardhan.example",
   "officer": "Finance Head",
   "officerName": "",
   "phone": "",
   "host": "",
   "eff": "2027-04-01"
  },
  "src": {
   "legal": "From the company name in Tally",
   "officer": "From FlowIQ settings (finance head)",
   "web": "A payment gateway ledger shows online sales",
   "email": "Suggested address"
  },
  "site": {
   "url": "https://www.vardhan.example/checkout",
   "html": "<!doctype html><html lang=\"en\"><head><title>Checkout · Vardhan Home & Industrial</title>\n<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-8XK2Q1\"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-8XK2Q1');</script>\n<script>!function(f,b,e,v,n,t,s){n=f.fbq=function(){};t=b.createElement(e);t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','5521');fbq('track','PageView');</script>\n<script src=\"https://checkout.razorpay.com/v1/checkout.js\"></script>\n<script src=\"https://embed.tawk.to/64ab/default\" async></script>\n</head><body><header><a href=\"/\">Vardhan Home & Industrial</a></header>\n<main><h1>Checkout</h1>\n<form action=\"/order\" method=\"post\">\n<label>Full name <input name=\"name\" required></label>\n<label>Mobile <input type=\"tel\" name=\"mobile\" required></label>\n<label>Email <input type=\"email\" name=\"email\"></label>\n<label>Delivery address <textarea name=\"address\"></textarea></label>\n<label>Pincode <input name=\"pincode\"></label>\n<label>GSTIN (for business invoice) <input name=\"gstin\"></label>\n<label><input type=\"checkbox\" name=\"offers\" checked> Send me offers and updates on WhatsApp, SMS and email</label>\n<label><input type=\"checkbox\" name=\"agree\" required> I agree to the Terms of Use and Privacy Policy</label>\n<button>Pay with Razorpay</button></form></main>\n<footer><a href=\"/terms\">Terms</a> · <a href=\"/privacy-policy\">Privacy Policy</a> · <a href=\"https://wa.me/910000000000\">WhatsApp us</a> · Contact: sales@vardhan.example</footer></body></html>",
   "policy": "<html><body><h1>Privacy Policy</h1><p>This policy is published in accordance with the Information Technology Act, 2000 and the IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011.</p>\n<p>We collect your name, phone, email and address when you place an order. We may share your information with our partners for marketing.</p><p>By using this website you consent to this policy. We may change it at any time.</p><p>Questions: sales@vardhan.example</p></body></html>",
   "runtime": {
    "cookies": [
     "_ga",
     "_ga_8XK2Q1",
     "_fbp",
     "__tawkuuid"
    ],
    "hosts": [
     "www.googletagmanager.com",
     "www.google-analytics.com",
     "connect.facebook.net",
     "checkout.razorpay.com",
     "embed.tawk.to"
    ],
    "ls": [
     "tawk_64ab"
    ]
   },
   "note": "Sample site built from the Tally answers"
  }
 },
 "aanya": {
  "emp": {
   "has": true,
   "signals": [
    "Salaries & Wages"
   ],
   "pfesi": false,
   "tds": false,
   "workers": true,
   "data": [
    "Name, address, phone, email and emergency contact",
    "Bank account for salary",
    "Attendance and leave records",
    "Salary and deduction records (amounts stay with payroll)"
   ],
   "shares": [],
   "agency": []
  },
  "prof": {
   "legal": "Aanya Kitchen & Home Essentials Private Limited",
   "kind": "Private limited company",
   "addr": "",
   "reg": "",
   "web": "",
   "email": "privacy@aanyakitchen.example",
   "officer": "Finance Head",
   "officerName": "",
   "phone": "",
   "host": "",
   "eff": "2027-04-01"
  },
  "src": {
   "legal": "From the company name in Tally",
   "officer": "From FlowIQ settings (finance head)",
   "email": "Suggested address"
  },
  "site": {
   "url": "https://www.aanyakitchen.example/",
   "html": "<!doctype html><html lang=\"en\"><head><title>Aanya Kitchen & Home — shop on Amazon</title>\n<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-AANYA1\"></script>\n<script src=\"https://cdn-cookieyes.com/client_data/abc/script.js\"></script>\n</head><body><div id=\"cookie-banner\" class=\"cky-consent-container\"><p>We use cookies to give you the best experience.</p><button class=\"cky-btn-accept\">Accept all</button></div>\n<main><h1>Steel and ceramic kitchenware</h1><a href=\"https://www.amazon.in/stores/AanyaKitchen\">Shop on Amazon</a>\n<h2>Join our list</h2><form action=\"https://aanya.us21.list-manage.com/subscribe/post\" method=\"post\"><input type=\"email\" name=\"EMAIL\" placeholder=\"Email\"><input type=\"text\" name=\"FNAME\" placeholder=\"First name\"><input type=\"date\" name=\"BIRTHDAY\"><button>Subscribe</button></form>\n</main><footer><a href=\"/privacy\">Privacy</a> · Write to us: hello@aanyakitchen.example</footer></body></html>",
   "policy": "<html><body><h1>Privacy notice</h1><p>Aanya Kitchen & Home Essentials Private Limited respects your privacy under the Digital Personal Data Protection Act, 2023.</p><p>We collect your email and first name to send you newsletters. You can withdraw consent by clicking unsubscribe in any email.</p><p>You have the right to access, correct and erase your personal data. Write to hello@aanyakitchen.example.</p></body></html>",
   "runtime": {
    "cookies": [
     "_ga",
     "_ga_AANYA1",
     "cookieyes-consent"
    ],
    "hosts": [
     "www.googletagmanager.com",
     "www.google-analytics.com",
     "cdn-cookieyes.com"
    ],
    "ls": []
   },
   "note": "No website in Tally. A sample brand page for an Amazon seller"
  }
 },
 "kaveri": {
  "emp": {
   "has": true,
   "signals": [
    "Factory Wages",
    "Salaries - Staff",
    "Salary Payable",
    "TDS Payable - Salary",
    "Employer PF Contribution",
    "PF Payable",
    "ESI Payable",
    "Employer ESI Contribution",
    "Advance to Staff",
    "Canteen Expenses",
    "Staff Welfare"
   ],
   "pfesi": true,
   "tds": true,
   "workers": true,
   "data": [
    "Name, address, phone, email and emergency contact",
    "Bank account for salary",
    "Attendance and leave records",
    "Salary and deduction records (amounts stay with payroll)",
    "Aadhaar and UAN / ESIC number for PF and ESI",
    "Nominee and family member details",
    "ESI medical and sickness benefit records",
    "PAN and tax-saving declarations",
    "Staff advance and recovery records",
    "Canteen and welfare records",
    "CCTV footage at the workplace"
   ],
   "shares": [
    "EPFO (provident fund)",
    "ESIC (state insurance)",
    "Income Tax Department (TDS on salary)",
    "Adv. Sanjay Malik",
    "Mehta & Associates",
    "New India Assurance Co"
   ],
   "agency": [
    "Sentinel Security Services"
   ]
  },
  "prof": {
   "legal": "Kaveri Pumps & Valves Private Limited",
   "kind": "Private limited company",
   "addr": "",
   "reg": "",
   "web": "",
   "email": "privacy@kaveripumps.example",
   "officer": "Finance Head",
   "officerName": "",
   "phone": "",
   "host": "",
   "eff": "2027-04-01"
  },
  "src": {
   "legal": "From the company name in Tally",
   "officer": "From FlowIQ settings (finance head)",
   "email": "Suggested address"
  },
  "site": {
   "url": "http://www.kaveripumps.example/dealer",
   "html": "<!doctype html><html><head><title>Become a Kaveri dealer</title>\n<script>(function(h,o,t,j,a,r){h.hj=h.hj||function(){};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.src='https://static.hotjar.com/c/hotjar-'+3311+'.js';a.appendChild(r);})(window,document);</script>\n<script src=\"http://cdn.kaveripumps.example/js/jquery.min.js\"></script>\n</head><body><h1>Dealer registration</h1>\n<form action=\"https://docs.google.com/forms/d/e/1FAIpQL/formResponse\" method=\"post\">\n<input name=\"name\" placeholder=\"Proprietor name\"><input name=\"father\" placeholder=\"Father's name\"><input type=\"date\" name=\"dob\">\n<input name=\"mobile\" type=\"tel\" placeholder=\"Mobile\"><input name=\"email\" type=\"email\" placeholder=\"Email\">\n<input name=\"pan\" placeholder=\"PAN\"><input name=\"aadhaar\" placeholder=\"Aadhaar number\">\n<input type=\"file\" name=\"photo\"><textarea name=\"shop_address\"></textarea>\n<button>Submit</button></form>\n<iframe src=\"https://www.youtube.com/embed/xyz\"></iframe>\n<footer>Kaveri Pumps & Valves · info@kaveripumps.example · +91 98xxxxxx</footer></body></html>",
   "policy": "",
   "runtime": {
    "cookies": [
     "_hjSessionUser_3311",
     "_hjSession_3311"
    ],
    "hosts": [
     "static.hotjar.com",
     "docs.google.com",
     "www.youtube.com",
     "cdn.kaveripumps.example"
    ],
    "ls": [
     "_hjLocalStorageTest"
    ]
   },
   "note": "No website in Tally. A sample dealer page"
  }
 },
 "aravali": {
  "emp": {
   "has": true,
   "signals": [
    "Salaries & Wages - Society Staff",
    "Employer PF & ESI Contribution"
   ],
   "pfesi": true,
   "tds": false,
   "workers": true,
   "data": [
    "Name, address, phone, email and emergency contact",
    "Bank account for salary",
    "Attendance and leave records",
    "Salary and deduction records (amounts stay with payroll)",
    "Aadhaar and UAN / ESIC number for PF and ESI",
    "Nominee and family member details",
    "ESI medical and sickness benefit records",
    "CCTV footage at the workplace"
   ],
   "shares": [
    "EPFO (provident fund)",
    "ESIC (state insurance)",
    "Bharat General Insurance Co Ltd"
   ],
   "agency": [
    "AquaPure STP Operators Pvt Ltd",
    "CleanSphere Facility Services Pvt Ltd",
    "PestShield Services",
    "PowerGen DG Services",
    "Rakshak Guarding Services",
    "SkyLink Towers Pvt Ltd"
   ]
  },
  "tenant": [
   "Amenity Booking Income",
   "Move-in / Move-out Charges",
   "Tenant Registration Fee"
  ],
  "prof": {
   "legal": "Aravali Heights Apartment Owners Association",
   "kind": "Apartment owners association (registered society)",
   "addr": "",
   "reg": "",
   "web": "www.aravaliheights.example",
   "email": "privacy@aravaliheights.example",
   "officer": "Hon. Secretary, Managing Committee",
   "officerName": "",
   "phone": "",
   "host": "",
   "eff": "2027-04-01"
  },
  "src": {
   "legal": "From the company name in Tally",
   "officer": "Usual office bearer under the bye-laws",
   "web": "A payment gateway ledger shows online sales",
   "email": "Suggested address"
  },
  "site": {
   "url": "https://www.aravaliheights.example/residents",
   "html": "<!doctype html><html lang=\"en\"><head><title>Aravali Heights — Residents</title>\n<script src=\"https://cdn-cookieyes.com/client_data/aravali/script.js\"></script>\n<script>(function(c,l,a,r,i,t,y){t=l.createElement(r);t.src=\"https://www.clarity.ms/tag/\"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,\"clarity\",\"script\",\"k2a\");</script>\n<script src=\"https://checkout.payu.in/js/bolt.min.js\"></script>\n<link rel=\"alternate\" hreflang=\"hi\" href=\"/hi/residents\">\n</head><body><div class=\"cky-consent-container\"><p>We use cookies for site analytics.</p><button class=\"cky-btn-accept\">Accept</button><button class=\"cky-btn-reject\">Reject</button><button class=\"cky-btn-customize\">Customise</button></div>\n<nav><a href=\"/hi/residents\">हिन्दी</a></nav>\n<h1>Resident services</h1>\n<h2>Register a tenant</h2><form action=\"/tenant\" method=\"post\"><input name=\"tenant_name\"><input name=\"mobile\" type=\"tel\"><input name=\"aadhaar\" placeholder=\"Aadhaar number\"><input type=\"file\" name=\"police_verification\"><input name=\"flat\"><label><input type=\"checkbox\" name=\"agree\"> I have read the <a href=\"/privacy\">privacy notice</a></label><button>Submit</button></form>\n<h2>Pre-approve a visitor</h2><form action=\"/visitor\" method=\"post\"><input name=\"visitor_name\"><input name=\"vehicle\"><input name=\"child_name\" placeholder=\"Child's name (for school pick-up)\"><input name=\"child_age\"><button>Approve</button></form>\n<p><a href=\"https://chat.whatsapp.com/Aravali\">Join the residents' WhatsApp group</a></p>\n<footer><a href=\"/privacy\">Privacy notice</a> · <a href=\"/privacy-request\">Privacy requests</a> · Grievance officer: Hon. Secretary, secretary@aravaliheights.example</footer></body></html>",
   "policy": "<html><body><h1>Privacy notice for members and residents</h1><p>Aravali Heights Apartment Owners Association processes personal data under the Digital Personal Data Protection Act, 2023.</p>\n<p>We collect names, flat numbers, phone numbers, tenant details and visitor logs to run the society, collect maintenance and keep residents safe. We share data with our security agency, facility vendors and payment gateway.</p>\n<p>You can access, correct or erase your data, withdraw consent for the WhatsApp group at any time, and nominate a person to act for you. Contact the grievance officer: Hon. Secretary, secretary@aravaliheights.example. We reply within 30 days.</p></body></html>",
   "runtime": {
    "cookies": [
     "cookieyes-consent"
    ],
    "hosts": [
     "cdn-cookieyes.com",
     "checkout.payu.in"
    ],
    "ls": []
   },
   "note": "Sample site built from the Tally answers"
  }
 }
};
