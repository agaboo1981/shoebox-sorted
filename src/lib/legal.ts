export interface LegalPage { slug: string; title: string; updated: string; intro: string; sections: { heading: string; body: string[] }[] }

export const LEGAL_PAGES: LegalPage[] = [
  {
    slug: 'terms', title: 'Terms of Service', updated: '21 December 2026',
    intro: 'These terms govern your use of Shoebox Sorted (the “Service”), a browser-based organiser that helps UK sole traders sort bank transactions ahead of Self Assessment. By using the Service you agree to these terms.',
    sections: [
      { heading: '1. What the Service is — and is not', body: [
        'Shoebox Sorted is an organiser. It categorises transactions you import, runs simplified-expenses and related calculators, and produces a summary pack you can use when completing your own tax return or briefing an accountant.',
        'The Service is not filing software, does not submit anything to HMRC, and does not provide tax, accounting or legal advice. Nothing in the Service is a recommendation about your personal tax position. You remain responsible for the accuracy and completeness of any return you file.'] },
      { heading: '2. Your responsibilities', body: [
        'You must check every figure the Service produces against your own records and current GOV.UK guidance before relying on it. Categorisation rules are heuristics: transactions marked “needs review”, and any category the Service suggests, require your judgement.',
        'Complex situations — including VAT, CIS, foreign income, multiple properties, partnerships and limited companies — are outside the scope of the Service. Take advice from a qualified accountant where your affairs are not straightforward.'] },
      { heading: '3. Season pass and payment', body: [
        'The season pass is a one-off payment for access during the 2026/27 Self Assessment season (to 31 March 2027), sold through our merchant of record, who handles payment, VAT and receipts. Prices shown include VAT where applicable. There is no subscription and no automatic renewal.',
        'Your licence key unlocks the pass in your browser. Keep it safe; anyone with the key can use it.'] },
      { heading: '4. Availability and changes', body: [
        'We aim to keep the Service available, particularly in January, but do not guarantee uninterrupted access. Because your data is stored in your own browser, an outage does not delete it. We may update categorisation rules, calculators and these terms; material changes will be noted on this page with a new date.'] },
      { heading: '5. Liability', body: [
        'Nothing in these terms limits liability for fraud or for death or personal injury caused by negligence. Subject to that, and to your statutory rights as a consumer, our total liability arising from the Service is limited to the amount you paid for the season pass. We are not liable for penalties, interest or losses arising from figures you filed without verifying them.'] },
      { heading: '6. Governing law', body: [
        'These terms are governed by the law of England and Wales. If you are a consumer resident elsewhere in the UK, you keep the protection of the mandatory law of your home nation.'] },
    ],
  },
  {
    slug: 'privacy', title: 'Privacy Policy', updated: '21 December 2026',
    intro: 'Short version: your bank data never leaves your browser. This policy explains what that means in practice, in line with UK GDPR and the Data Protection Act 2018.',
    sections: [
      { heading: 'Your financial data', body: [
        'Transactions you import are parsed, categorised and stored entirely on your device, in your browser’s local storage. They are never uploaded to our servers, never sent to analytics, and never shared with third parties. We cannot see them, recover them, or delete them for you.',
        'You can erase everything at any time with “Clear my data from this browser” in the sorter, or by clearing site data in your browser settings. Because data lives on one device, it will not sync between your phone and computer.'] },
      { heading: 'What we do collect', body: [
        'If you buy a season pass, our merchant of record collects the payment and contact details needed to complete the purchase and meet tax obligations, under its own privacy policy. We receive your email address and licence details so we can support you.',
        'Our hosting provider may process standard server logs (IP address, browser type, pages requested) for security and reliability. We do not use advertising trackers or cross-site profiling.'] },
      { heading: 'Cookies and local storage', body: [
        'We set no advertising or analytics cookies. The Service uses local storage only for things you asked it to remember: your imported transactions, category corrections, licence key and dismissal of the storage notice. See the Cookie & Storage Notice for detail.'] },
      { heading: 'Your rights', body: [
        'Under UK GDPR you have rights of access, rectification, erasure, restriction and objection over personal data we hold (essentially your purchase and support records). Contact us via the About & Contact page and we will respond within one month. You may also complain to the Information Commissioner’s Office (ico.org.uk).'] },
      { heading: 'Retention', body: [
        'Purchase records are kept as long as tax law requires. Support emails are kept for up to two years. Your transaction data is retained only on your device, under your control.'] },
    ],
  },
  {
    slug: 'refunds', title: 'Refund Policy', updated: '21 December 2026',
    intro: 'If Shoebox Sorted is not for you, we would rather refund you than argue.',
    sections: [
      { heading: '14-day no-questions refund', body: [
        'You may request a full refund within 14 days of buying a season pass, for any reason, by replying to your receipt email or contacting us via About & Contact. Refunds are issued by our merchant of record to your original payment method, typically within 5–10 working days.'] },
      { heading: 'After 14 days', body: [
        'If the Service has a fault we cannot fix — for example it cannot parse a standard UK bank CSV and we cannot resolve it — we will refund you outside the 14-day window as well. This does not affect your statutory rights.'] },
      { heading: 'What happens to your data', body: [
        'A refund deactivates your licence key. Your imported data stays in your browser until you clear it; we never held a copy.'] },
    ],
  },
  {
    slug: 'cookies', title: 'Cookie & Storage Notice', updated: '21 December 2026',
    intro: 'We keep this deliberately boring: no advertising cookies, no analytics cookies, no cross-site tracking.',
    sections: [
      { heading: 'What is stored on your device', body: [
        'Local storage (not cookies) holds: imported transactions, category corrections the Service has learned from you, your licence key if you entered one, and whether you dismissed the storage notice. All of it stays on your device and exists only so the tool works between visits.'] },
      { heading: 'Third parties', body: [
        'Checkout is handled by our merchant of record on its own pages, which may set cookies needed for payment and fraud prevention under its own policy. Our hosting provider may log requests for security.'] },
      { heading: 'Your control', body: [
        'Clear site data in your browser to remove everything, or use “Clear my data from this browser” in the sorter to remove transactions and learned rules. Blocking local storage will stop the Service remembering your work between visits.'] },
    ],
  },
  {
    slug: 'about', title: 'About & Contact', updated: '21 December 2026',
    intro: 'Shoebox Sorted is built by Agaboo Labs for the millions of UK sole traders who do their books once a year, in January, under deadline pressure.',
    sections: [
      { heading: 'Why we built it', body: [
        'Full accounting software assumes you keep books all year and switch your bank feed on. Many sole traders do neither — they have a shoebox (or a downloads folder) and a 31 January deadline. Shoebox Sorted meets that reality: import the CSV, sort the year in an evening, export figures you can type into HMRC, and keep your bank data on your own device while you do it.'] },
      { heading: 'Contact', body: [
        'Email: support@shoeboxsorted.example — replace with the live support address at launch. We reply within two working days, faster in deadline week. For refunds, replying to your receipt email is quickest.',
        'Please do not email us your bank statements or CSV files. We cannot process them, and your data is safer staying on your device. Describe the problem (bank name, column headings) instead.'] },
      { heading: 'Not tax advice', body: [
        'Shoebox Sorted is an organiser, not an accountant. Rates and rules shown are drawn from GOV.UK simplified-expenses and Self Assessment guidance and linked where used, but your circumstances may differ. Verify figures before filing, and take professional advice for anything complex.'] },
    ],
  },
]

export const legalPage = (slug: string) => LEGAL_PAGES.find(p => p.slug === slug)
