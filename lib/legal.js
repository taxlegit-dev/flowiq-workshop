// The FlowIQ policies, word for word as on the main FlowIQ site (Indian version, last updated September 9, 2026),
// except that the Privacy Policy adds the Tally data the FlowIQ Agent reads (section 2), from what the agent's code does.
// Shown at /privacy, /terms and /refund by components/legal/Legal.js. When the main site changes them, change them here too.
// A clause body is a list of blocks: ["p", text], ["h3", text] or ["ul", items], where an item is text or [bold lead, text].
const CO = "TaxLegit Consulting Private Limited";
export const UPDATED = "September 9, 2026";

export const POLICIES = {
  privacy: {
    title: "Privacy Policy",
    updated: "December 22, 2026",
    description: `How ${CO} collects, uses, and protects your information while using the FlowIQ platform.`,
    intro: `This Privacy Policy explains how ${CO} collects, uses, and protects your information while using the FlowIQ platform. ${CO} is committed to protecting the privacy, confidentiality, and security of your organization and user data.`,
    clauses: [
      { h: "1. Information We Collect", body: [["ul", [
        ["Company & Process Data:", "Process flows, subprocess definitions, policy guidelines, operational context, ERP details, and uploaded documentation provided for SOP and RCM generation."],
        ["Tally Data:", "Ledgers, vouchers, masters and party details that the FlowIQ Agent reads from TallyPrime, and the files and folders you choose to share with it, as described in section 2."],
        ["Account Data:", "Names, corporate email addresses, phone numbers, job titles, organization names, and billing metadata necessary to create, authenticate, and manage your account."],
        ["Usage & Telemetry Data:", "Information regarding feature usage, generation runs, credit consumption, and system performance telemetry collected to maintain platform reliability."],
      ]]] },
      { h: "2. Tally Data and the FlowIQ Agent", body: [
        ["p", "When you use the FlowIQ Agent with TallyPrime:"],
        ["ul", [
          ["Where it runs:", "The FlowIQ Agent is a Windows program installed on your computer. It reads your TallyPrime books and the folders you choose, and stores what it reads on your computer."],
          ["Read only by default:", "The agent makes no entries in Tally unless you turn this on for a company."],
          ["Processing for each run:", "For each run, an encrypted copy of the data is sent to FlowIQ's engine to carry out the checks. The results are returned to your computer, and FlowIQ deletes its copy after the run."],
          ["What FlowIQ keeps:", "FlowIQ's own database does not hold amounts or party names from your books."],
          ["AI review:", "Findings are reviewed by an AI model from Anthropic (Claude), used through its API. The data sent may include party names, GSTIN, amounts and narrations; bank account numbers are masked before they are sent. Your data is not used to train AI models."],
          ["Messages to your parties:", "Reminders and queries go out by email or WhatsApp only after you approve each one. Replies to these emails are read to update the item."],
          ["Website readiness check:", "When you ask FlowIQ to check a website, it reads that website's public pages, which the same AI model reviews. The checklist, your answers and your contact details are saved, and the PDF is kept in FlowIQ's Google Drive. Anyone with the link to a PDF can open it."],
        ]],
      ] },
      { h: "3. How We Use Your Data & AI Boundaries", body: [["ul", [
        "Generate requested Standard Operating Procedures (SOPs), Risk Control Matrices (RCMs), and process documentation",
        "Authenticate users, manage tenant workspaces, and enforce role-based access controls",
        "Process billing, maintain your AI credit wallet balance, and deliver customer technical support",
        "Protect against fraud, unauthorized system access, and security threats",
        ["Zero Public AI Model Training:", "We do not sell your data or use your confidential corporate workflows, internal control narratives, or policy documentation to train, fine-tune, or evaluate public or third-party artificial intelligence models."],
      ]]] },
      { h: "4. Enterprise Data Security", body: [
        ["p", "We implement enterprise-grade security controls to safeguard your data, including:"],
        ["ul", [
          ["Encryption at Rest:", "AES-256 field-level encryption for sensitive profile fields and database records"],
          ["Encryption in Transit:", "TLS 1.3 encryption for all data transmitted between your browser and our servers"],
          ["Access Controls & Segregation of Duties:", "Strict logical tenant isolation and role-based permissions (Admin, Member, Reviewer) enforcing organizational segregation of duties"],
          ["Network Security:", "Firewalls, automated vulnerability scanning, and secure API gateways"],
          ["Cloud Hosting Standards:", "ISO 27001-certified cloud infrastructure"],
        ]],
      ] },
      { h: "5. Data Retention & Destruction", body: [
        ["p", "Your workspace data is retained as long as your account remains active. Upon account termination or verified written request, your data is securely purged from our active production databases within 30 days in accordance with applicable data retention protocols. We maintain:"],
        ["ul", [
          "Regular security reviews and access audits",
          "Employee training on data confidentiality and security best practices",
          "Strict confidentiality agreements with all personnel and infrastructure partners",
          "Incident response and security breach notification protocols",
        ]],
      ] },
      { h: "6. Your Privacy Rights", body: [
        ["p", "You have the right to access your organization's data, request data exports in portable formats (Word/Excel), and update or correct inaccurate account information through your settings dashboard or by contacting support."],
      ] },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    description: `Terms for using the FlowIQ platform by ${CO}.`,
    intro: `Please read these terms carefully before using the FlowIQ platform by ${CO}.`,
    clauses: [
      { h: "1. Acceptance of Terms", body: [
        ["p", `By accessing or using the FlowIQ software platform (the "Service"), you agree to be bound by these Terms and Conditions. This agreement is entered into between ${CO} (the "Company", "we", "us", or "our") and the entity or individual accessing the Service (the "User", "you", or "your").`],
        ["p", "If you do not agree to these Terms, you must discontinue use of the Service immediately."],
      ] },
      { h: "2. Scope of AI Service & Regulatory Disclaimers", body: [["ul", [
        ["Purpose:", "The Service utilizes artificial intelligence to assist organizations in documenting, managing, and generating Standard Operating Procedures (SOPs), Risk Control Matrices (RCMs), execution checklists, and process workflows across business departments."],
        ["Human Verification & Not Certified Accounting Advice:", "AI-generated outputs serve as structured initial drafts and assistive documentation. The Service does not constitute formal statutory audit opinions or legal advice. The User remains responsible for reviewing, verifying, and approving all documentation for operational accuracy and regulatory compliance."],
      ]]] },
      { h: "3. User Responsibilities & Oversight", body: [["ul", [
        ["Data Accuracy:", "Users are responsible for providing accurate company context, process descriptions, and reference documentation for the AI to process."],
        ["Internal Review & Approval:", "It is the User's responsibility to review generated SOPs, control mappings, assertions, and risk assessments before implementing them in operations or submitting them to auditors."],
      ]]] },
      { h: "4. Intellectual Property & Content Ownership", body: [["ul", [
        ["Platform Ownership:", `The Service, including all platform software, algorithms, generative prompt structures, workflows, user interfaces, documentation, trademarks, and design systems, remains the exclusive property of ${CO}.`],
        ["Subscriber Content & Generated Artifacts:", "Subscribers retain full ownership rights to all uploaded company data and all finalized generated artifacts (SOPs, RCMs, and export files in DOCX/XLSX). We do not claim ownership over your documents and do not use your confidential company context to train public machine learning models."],
      ]]] },
      { h: "5. Limitation of Liability", body: [
        ["p", "To the maximum extent permitted by applicable law, neither party shall be liable for any indirect, incidental, special, consequential, or punitive damages. The Company's total aggregate liability arising out of or related to this agreement shall not exceed the total amount paid by Subscriber for the Service in the twelve (12) months preceding the claim."],
      ] },
      { h: "6. Governing Law", body: [
        ["p", "These Terms shall be governed by and construed in accordance with the laws of India, and the courts of New Delhi shall have exclusive jurisdiction over any disputes."],
      ] },
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    description: `Subscription terms, credit wallet terms, refund eligibility, and cancellation process for the FlowIQ platform by ${CO}.`,
    intro: `This policy explains the subscription and credit billing terms, refund eligibility, and cancellation process for the FlowIQ platform by ${CO}.`,
    clauses: [
      { h: "1. Billing & Credit Terms", body: [
        ["p", "FlowIQ services are available through subscription plans and pay-as-you-go credit top-ups billed in Indian Rupees (INR):"],
        ["ul", [
          ["Free Evaluation Credits:", "New accounts receive 10 complimentary AI credits upon signup to test SOP and RCM generation."],
          ["AI Credit Top-Up Packs:", "One-time purchases of AI credit packs (Starter ₹2,500, Growth ₹6,000, Scale ₹11,000) added directly to your workspace wallet balance for on-demand generation. Top-up credits do not expire while the account is active."],
          ["Monthly Subscription:", "Billed every 30 days (₹15,000 / month) with recurring monthly credit allowances."],
          ["Enterprise Plans:", "Custom billing, invoicing, and volume terms as agreed in writing."],
        ]],
      ] },
      { h: "2. Refund Eligibility & Consumed Compute", body: [["ul", [
        ["Consumed AI Credits:", "Because generative AI operations incur direct computational and model inference costs, refunds are not provided for credits that have already been consumed for generated SOPs, RCMs, or section regenerations."],
        ["Technical Defect Remediation:", "If a persistent technical defect prevents artifact generation or exports for more than seventy-two (72) consecutive hours and our support team cannot resolve the issue, you may request a wallet credit restoration or a refund for the affected transaction."],
        ["Unused Subscriptions:", "Cancellation stops future automatic renewals. You will retain access to your workspace and any remaining credits through the end of the current paid billing cycle."],
      ]]] },
      { h: "3. Cancellation Process", body: [
        ["p", "Users may cancel their recurring subscription at any time using one of the following methods:"],
        ["ul", [
          ["", "Navigating to **Account Settings > Billing > Manage Subscription**"],
          ["", "Emailing **support@taxlegit.com** with your account details and cancellation request"],
          "Submitting a formal written notice to our corporate business office",
        ]],
      ] },
      { h: "4. Payment Terms & Security", body: [
        ["h3", "Automatic Renewal"],
        ["p", "Subscriptions automatically renew at the end of each billing cycle unless cancelled prior to the renewal date."],
        ["h3", "Payment Processing"],
        ["p", "We accept payments via credit cards, debit cards, net banking, UPI, and other secure payment methods displayed during checkout. All payments are processed through secure, PCI-DSS compliant payment gateways."],
        ["h3", "Failed Transactions"],
        ["p", "If a renewal payment fails, account features and generation capabilities may be temporarily suspended until payment is resolved."],
      ] },
    ],
  },
};
