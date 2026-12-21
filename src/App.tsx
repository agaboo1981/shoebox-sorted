import { useEffect, useMemo, useRef, useState } from 'react'
import { parseCsv, guessColumns, rowsToTxns, totals, findIssues, exportCsv, mileageClaim, homeOfficeClaim, paymentOnAccount, mtdStatus, SAMPLE_CSV, gbp, EXPENSE_CATEGORIES, type Txn, type Bucket, type ColumnMap } from './lib/core'
import { LEGAL_PAGES, legalPage } from './lib/legal'

const DEADLINE = new Date('2027-01-31T23:59:00Z')
const FREE_ROWS = 50
function useCountdown(){const[now,setNow]=useState(Date.now());useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(i)},[]);return Math.max(0,Math.ceil((DEADLINE.getTime()-now)/86400000))}
const load=(k:string,d:string)=>{try{return localStorage.getItem(k)??d}catch{return d}}
const save=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{/* private mode */}}
function useRoute(){
  const [hash,setHash]=useState(location.hash)
  useEffect(()=>{const f=()=>{setHash(location.hash);if(location.hash.startsWith('#/'))scrollTo(0,0)};addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  return hash.startsWith('#/')?hash.slice(2):''
}

const SAMPLE_ROWS:[string,string,string,string][]=[
  ['12 Apr','STRIPE PAYOUT','+£1,240.00','Trading income'],
  ['18 Apr','ADOBE CREATIVE CLOUD','−£54.98','Software'],
  ['02 May','TRAINLINE','−£86.40','Travel'],
  ['09 May','TESCO STORES','−£63.17','Personal'],
  ['21 May','AMAZON MARKETPLACE','−£219.99','Needs review'],
]

export default function App(){
  const days=useCountdown(); const route=useRoute()
  const [txns,setTxns]=useState<Txn[]>(()=>{try{return JSON.parse(load('ss-txns','[]'))}catch{return[]}})
  const [learned,setLearned]=useState<Record<string,string>>(()=>{try{return JSON.parse(load('ss-learned','{}'))}catch{return{}}})
  const [unlocked,setUnlocked]=useState(load('ss-licence','')!=='')
  const [licence,setLicence]=useState(''); const [filter,setFilter]=useState<'all'|Bucket>('all')
  const [error,setError]=useState(''); const [miles,setMiles]=useState(0); const [hours,setHours]=useState(0)
  const [bill,setBill]=useState(0); const [income,setIncome]=useState(0); const [checked,setChecked]=useState<string[]>([])
  const [notice,setNotice]=useState(load('ss-notice','')==='')
  const fileRef=useRef<HTMLInputElement>(null)
  useEffect(()=>save('ss-txns',JSON.stringify(txns)),[txns])
  useEffect(()=>save('ss-learned',JSON.stringify(learned)),[learned])
  const t=useMemo(()=>totals(txns),[txns]); const issues=useMemo(()=>findIssues(txns),[txns])
  const visible=txns.filter(x=>filter==='all'||x.bucket===filter).slice(0,unlocked?500:FREE_ROWS)

  function ingest(text:string){
    if(text.length>5_000_000){setError('File too large (5MB max). Export a single tax year.');return}
    const rows=parseCsv(text); if(rows.length<2){setError('No transactions found in that file.');return}
    const map:ColumnMap=guessColumns(rows[0])
    if(map.description<0||(map.amount<0&&map.debit<0&&map.credit<0)){setError('Could not find description/amount columns. Headers seen: '+rows[0].join(', '));return}
    const parsed=rowsToTxns(rows,map,learned)
    if(!parsed.length){setError('No valid transactions parsed. Check the amount column.');return}
    setError(''); setTxns(parsed)
    requestAnimationFrame(()=>document.getElementById('sort')?.scrollIntoView({behavior:'smooth'}))
  }
  function onFile(f:File|undefined){ if(!f)return; f.text().then(ingest).catch(()=>setError('Could not read that file.')) }
  function recategorise(txn:Txn,value:string){
    const[bucket,category]=value.split('|')
    setTxns(prev=>prev.map(x=>x.id===txn.id?{...x,bucket:bucket as Bucket,category}:x))
    setLearned(prev=>({...prev,[txn.description.trim().toLowerCase().slice(0,60)]:value}))
  }
  function download(name:string,content:string,type:string){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href)
  }
  function filingPack(){
    const lines=[`SHOEBOX SORTED — FILING PACK (organiser only, not tax advice)`,`Generated ${new Date().toLocaleDateString('en-GB')}`,'',
      `Trading income: ${gbp(t.income)}`,`Allowable expenses: ${gbp(t.expenses)}`,`Profit (before adjustments): ${gbp(t.profit)}`,'','Expenses by category:',
      ...t.byCategory.map(([c,v])=>`  ${c}: ${gbp(v)}`),'',
      `Mileage claim: ${gbp(mileageClaim(miles))} (${miles} miles)`,`Home-office simplified expenses: ${gbp(homeOfficeClaim(hours)*12)}/yr (${hours} hrs/month)`,
      `Needs review (NOT included above): ${t.reviewCount} items, ${gbp(t.review)}`,'',
      'Type these figures into HMRC Self Assessment or hand this pack to your accountant. Verify every figure.']
    download('filing-pack.txt',lines.join('\n'),'text/plain'); download('categorised-transactions.csv',exportCsv(txns),'text/csv')
  }
  const checklist=['Bank statements / CSV for 6 Apr 2025 – 5 Apr 2026','Invoices issued','Receipts for cash expenses','Mileage log','P60/P45 if also employed','Student loan / pension figures if relevant','UTR + Government Gateway login']
  const page=route?legalPage(route):undefined

  const header=<header className="site-head"><div className="wrap head-in">
    <a className="logo" href="#top" aria-label="Shoebox Sorted home"><span className="logo-mark" aria-hidden="true">S</span>Shoebox&nbsp;Sorted</a>
    <nav aria-label="Main">
      <a href="#how">How it works</a><a href="#sort">Sorter</a><a href="#tools">Free tools</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a>
    </nav>
    <div className="head-cta"><p className="deadline"><strong>{days} days</strong><span> to 31 Jan deadline</span></p>
    <a className="btn primary head-btn" href="#pricing">Get the season pass</a></div>
  </div></header>

  const footer=<footer className="site-foot"><div className="wrap">
    <div className="foot-grid">
      <div><p className="logo foot-logo"><span className="logo-mark" aria-hidden="true">S</span>Shoebox&nbsp;Sorted</p>
      <p className="foot-note">A private, browser-based organiser for UK sole traders. Built by Agaboo Labs.</p></div>
      <nav aria-label="Product"><h3>Product</h3><a href="#how">How it works</a><a href="#sort">Transaction sorter</a><a href="#tools">Free tools</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
      <nav aria-label="Legal"><h3>Legal</h3>{LEGAL_PAGES.map(p=><a key={p.slug} href={`#/${p.slug}`}>{p.title}</a>)}</nav>
      <div><h3>Important</h3><p className="foot-note">Organiser only — not filing software, not tax advice. Verify figures against GOV.UK before filing. Complex cases (VAT, CIS, foreign income) need an accountant.</p></div>
    </div>
    <p className="foot-base">© 2026 Agaboo Labs · Your bank data never leaves your browser · <a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a></p>
  </div></footer>

  if(page) return <div id="top">{header}
    <main className="wrap legal"><p className="crumb"><a href="#top">Home</a> / {page.title}</p>
      <h1>{page.title}</h1><p className="updated">Last updated {page.updated}</p>
      <p className="lede">{page.intro}</p>
      {page.sections.map(s=><section key={s.heading}><h2>{s.heading}</h2>{s.body.map((b,i)=><p key={i}>{b}</p>)}</section>)}
    </main>{footer}</div>

  return <div id="top">{header}
    <main>
      <section className="hero"><div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>Self Assessment,<br/>sorted in an evening.</h1>
          <p className="lede">Done no bookkeeping all year? Import your bank CSV and Shoebox Sorted categorises a year of transactions into income, allowable expenses and “needs review” — then exports a filing pack to type into HMRC.</p>
          <div className="cta">
            <button className="primary" onClick={()=>fileRef.current?.click()}>Import bank CSV</button>
            <button onClick={()=>ingest(SAMPLE_CSV)}>Try the sample</button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden aria-label="Upload bank CSV" onChange={e=>onFile(e.target.files?.[0])}/>
          </div>
          <ul className="assurances">
            <li>Bank data never leaves your browser</li>
            <li>No account, no bank login</li>
            <li>£19 one-off — no subscription</li>
          </ul>
          {error&&<p className="error" role="alert">{error}</p>}
          <p className="hero-note">Free preview sorts your first {FREE_ROWS} rows. No card required.</p>
        </div>
        <div className="hero-visual"><figure className="preview" aria-label="Preview of categorised transactions">
          <figcaption className="preview-bar"><span className="dot"/><span className="dot"/><span className="dot"/>
            <span className="preview-url">shoeboxsorted · sorter</span><span className="preview-tag">Sample data</span></figcaption>
          <dl className="preview-summary">
            <div><dt>Income</dt><dd>£1,240.00</dd></div>
            <div><dt>Expenses</dt><dd>£141.38</dd></div>
            <div className="warn"><dt>Review</dt><dd>1 item</dd></div>
          </dl>
          <table><tbody>{SAMPLE_ROWS.map(r=><tr key={r[1]}>
            <td className="p-date">{r[0]}</td><td className="p-desc">{r[1]}</td>
            <td className={`num ${r[2].startsWith('+')?'pos':''}`}>{r[2]}</td>
            <td><span className={`chip ${r[3]==='Needs review'?'chip-warn':r[3]==='Personal'?'chip-mute':'chip-ok'}`}>{r[3]}</span></td>
          </tr>)}</tbody></table>
          <p className="preview-foot"><span>Profit so far <strong>£1,098.62</strong></span><span>1 item needs your judgement</span></p>
        </figure></div>
      </div></section>

      <section className="trust" aria-label="Supported banks"><div className="wrap trust-in">
        <p>CSV exports recognised from</p>
        <ul><li>Monzo</li><li>Starling</li><li>Barclays</li><li>HSBC</li><li>Lloyds</li><li>Nationwide</li></ul>
        <p className="trust-note">…and any bank that exports CSV. No bank login, ever.</p>
      </div></section>

      <section className="strip"><div className="wrap strip-in">
        <p><strong>{days} days</strong> to the 31 January 2027 deadline</p>
        <p>Late filing starts at a <strong>£100 penalty</strong> — even if you owe no tax</p>
        <p>Pay by <strong>Friday 29 January</strong>: the 31st is a Sunday</p>
      </div></section>

      <section id="how" className="section"><div className="wrap">
        <div className="section-head"><h2>From shoebox to filing pack in three steps</h2>
        <p className="lede">Built for the January reality: a year of transactions, no bookkeeping, and a deadline that does not move.</p></div>
        <ol className="steps">
          <li><span className="step-n">1</span><div><h3>Export a CSV from your bank</h3><p>Most UK banks: Statements → Export → CSV, covering 6 April 2025 to 5 April 2026. Monzo, Starling, Barclays, HSBC, Lloyds and Nationwide formats are recognised automatically.</p></div></li>
          <li><span className="step-n">2</span><div><h3>Review what needs judgement</h3><p>Transparent rules sort the obvious — Stripe payouts, Adobe, Trainline, the supermarket shop. Anything ambiguous lands in “needs review” instead of being guessed. Correct one and the tool remembers.</p></div></li>
          <li><span className="step-n">3</span><div><h3>Export your filing pack</h3><p>Income, expenses by category, mileage and home-office claims in one summary, plus a categorised CSV. Type the figures into HMRC, or hand the pack to your accountant.</p></div></li>
        </ol>
        <div className="privacy">
          <h3>Private by architecture, not by promise</h3>
          <div><p>There is no upload step. Your CSV is parsed and stored in your browser’s local storage on your device; our servers never receive it. That is why there is no account and no bank login — and why you can clear everything with one button. Read the <a href="#/privacy">Privacy Policy</a>.</p>
          <ul><li>No upload, no server copy</li><li>No account or bank login</li><li>No advertising or analytics cookies</li><li>One-button data clear</li></ul></div>
        </div>
      </div></section>

      <section className="section alt"><div className="wrap">
        <div className="section-head"><h2>Everything January asks for, nothing it doesn’t</h2>
        <p className="lede">No invoicing suite, no payroll module, no year-long subscription. One job, done carefully.</p></div>
        <div className="features">
          {[['Categorisation','Transparent rules, learned corrections','Stripe payouts, software, travel and the supermarket shop sort themselves. Ambiguous items are flagged for your judgement — never guessed.'],
            ['Review queue','You decide the grey areas','Mixed-use purchases land in “needs review” with totals kept separate, so nothing dubious inflates your expenses.'],
            ['Sanity checks','Duplicates and missing months','Repeated rows and gaps in the tax year are flagged before they become wrong figures on a return.'],
            ['Allowances','Mileage and home office','GOV.UK simplified-expenses rates with the formula shown: 45p a mile, home-office bands by hours.'],
            ['Cash flow','Payment-on-account explainer','See the two payments HMRC expects on top of your bill — and the under-£1,000 exception.'],
            ['Filing pack','Figures ready to type in','Income, expenses by category and a categorised CSV, formatted for HMRC Self Assessment or your accountant.'],
          ].map(([tag,title,body])=><article className="feature" key={title}><p className="f-tag">{tag}</p><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </div></section>

      <section id="sort" className="section"><div className="wrap">
        <div className="section-head"><h2>Sort your transactions</h2><p className="lede">Your file is parsed on this device. Nothing is uploaded.</p></div>
        {txns.length===0?<div className="empty">
          <p>Import a CSV to begin, or run the sample to see categorisation working. The free preview shows {FREE_ROWS} rows; the season pass unlocks every row and the filing-pack export.</p>
          <div className="cta"><button className="primary" onClick={()=>fileRef.current?.click()}>Import bank CSV</button>
          <button onClick={()=>ingest(SAMPLE_CSV)}>Try the sample</button></div>
        </div>:<>
          <dl className="stats">
            <div><dt>Trading income</dt><dd>{gbp(t.income)}</dd></div>
            <div><dt>Allowable expenses</dt><dd>{gbp(t.expenses)}</dd></div>
            <div><dt>Profit so far</dt><dd>{gbp(t.profit)}</dd></div>
            <div className="warn"><dt>Needs review</dt><dd>{t.reviewCount} · {gbp(t.review)}</dd></div>
          </dl>
          {issues.map(i=><p key={i} className="issue">{i}</p>)}
          <div className="filters" role="group" aria-label="Filter transactions">{(['all','income','expense','personal','review'] as const).map(f=>
            <button key={f} className={filter===f?'active':''} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='all'?'All':f==='review'?'Needs review':f[0].toUpperCase()+f.slice(1)}</button>)}</div>
          <div className="tablewrap"><table className="ledger"><thead><tr><th>Date</th><th>Description</th><th className="num">Amount</th><th>Category</th></tr></thead>
          <tbody>{visible.map(x=><tr key={x.id}><td className="p-date">{x.date}</td><td>{x.description}</td>
            <td className={`num ${x.amount>0?'pos':''}`}>{gbp(x.amount)}</td>
            <td><select aria-label={`Category for ${x.description}`} value={`${x.bucket}|${x.category}`} onChange={e=>recategorise(x,e.target.value)}>
              <option value="income|Trading income">Income</option>
              {EXPENSE_CATEGORIES.map(c=><option key={c} value={`expense|${c}`}>Expense · {c}</option>)}
              <option value="personal|Personal">Personal</option><option value="review|Needs review">Needs review</option>
              {!['Trading income','Personal','Needs review',...EXPENSE_CATEGORIES].includes(x.category)&&<option value={`${x.bucket}|${x.category}`}>{x.category}</option>}
            </select></td></tr>)}</tbody></table></div>
          {!unlocked&&txns.length>FREE_ROWS&&<p className="muted">Showing {FREE_ROWS} of {txns.length} rows. <a href="#pricing">Unlock the season pass</a> for all rows and the filing pack.</p>}
          <button className="ghost" onClick={()=>{setTxns([]);save('ss-txns','[]')}}>Clear my data from this browser</button>
        </>}
      </div></section>

      <section id="tools" className="section alt"><div className="wrap">
        <div className="section-head"><h2>Free tools, no sign-up</h2>
        <p className="lede">The calculators sole traders actually search for in January — with the GOV.UK formula shown, not hidden.</p></div>
        <div className="tools">
          <article><h3>Document checklist</h3>
            {checklist.map(c=><label key={c} className="check"><input type="checkbox" checked={checked.includes(c)} onChange={e=>setChecked(e.target.checked?[...checked,c]:checked.filter(x=>x!==c))}/>{c}</label>)}
          </article>
          <article><h3>Mileage &amp; home office</h3>
            <label>Business miles this year<input type="number" min="0" inputMode="numeric" value={miles||''} onChange={e=>setMiles(Math.max(0,+e.target.value))}/></label>
            <p className="result">Mileage claim <strong>{gbp(mileageClaim(miles))}</strong><span>45p/mile for the first 10,000 miles, 25p after</span></p>
            <label>Hours working from home / month<input type="number" min="0" inputMode="numeric" value={hours||''} onChange={e=>setHours(Math.max(0,+e.target.value))}/></label>
            <p className="result">Simplified expenses <strong>{gbp(homeOfficeClaim(hours))}/month</strong><span>{gbp(homeOfficeClaim(hours)*12)} per year</span></p>
            <p className="fine">Rates: <a href="https://www.gov.uk/simpler-income-tax-simplified-expenses" target="_blank" rel="noreferrer">GOV.UK simplified expenses</a>, 2025/26. Verify before filing.</p></article>
          <article><h3>Payment on account</h3>
            <label>Last year’s Self Assessment bill (£)<input type="number" min="0" inputMode="decimal" value={bill||''} onChange={e=>setBill(Math.max(0,+e.target.value))}/></label>
            <p className="result">Two payments of <strong>{gbp(paymentOnAccount(bill).each)}</strong><span>31 January and 31 July, toward next year</span></p>
            <p>Each payment is half last year’s bill, on top of any balancing payment. Not required if last year’s bill was under £1,000, or 80% or more was already taxed at source (GOV.UK).</p></article>
          <article><h3>Making Tax Digital checker</h3>
            <label>Qualifying income — turnover + property (£)<input type="number" min="0" inputMode="decimal" value={income||''} onChange={e=>setIncome(Math.max(0,+e.target.value))}/></label>
            <p>{income>0?mtdStatus(income):'Making Tax Digital for Income Tax phases in by income level from April 2027. Enter yours to see where you land — this January’s return is what HMRC uses to place you.'}</p></article>
        </div>
      </div></section>

      <section id="pricing" className="section"><div className="wrap pricing-grid">
        <div className="pricing-copy">
          <h2>One payment. This season sorted.</h2>
          <p className="lede" style={{marginTop:'var(--s2)'}}>Accounting subscriptions run £10–£19 every month, all year, and ask you to switch banks or connect feeds. An accountant to untangle a year of transactions typically costs several hundred pounds. The late-filing penalty is £100 before you owe a penny of tax.</p>
          <ul className="includes">
            <li>Every transaction row unlocked (free preview: {FREE_ROWS})</li>
            <li>Filing pack: summary + categorised CSV export</li>
            <li>Mileage, home-office and payment-on-account figures in the pack</li>
            <li>Works for the full 2026/27 season, to 31 March 2027</li>
            <li>14-day no-questions refund — see <a href="#/refunds">Refund Policy</a></li>
          </ul>
          <table className="compare"><caption>How the options compare in January</caption>
            <thead><tr><th scope="col">Option</th><th scope="col">Cost</th><th scope="col">What it asks of you</th></tr></thead>
            <tbody>
              <tr><th scope="row" className="us">Shoebox Sorted</th><td className="us">£19 once</td><td className="us">One CSV, one evening. Data stays in your browser.</td></tr>
              <tr><th scope="row">Accounting subscription</th><td>£10–£19 / month</td><td>Bank feed or switch, bookkeeping all year, renews forever.</td></tr>
              <tr><th scope="row">Accountant clean-up</th><td>Several hundred £</td><td>Hand over records and wait — January diaries fill fast.</td></tr>
              <tr><th scope="row">Doing nothing</th><td>£100 penalty</td><td>Late-filing penalty from day one, even if no tax is due.</td></tr>
            </tbody></table>
        </div>
        <div className="price-box">
          <p className="price"><span className="price-now">£19</span><span className="price-per">one-off · inc. VAT</span></p>
          <p className="price-schedule">£14 until 4 January · £19 through January · £24 in deadline week</p>
          {unlocked?<><p className="ok">Season pass active on this browser.</p>
            <button className="primary wide" disabled={!txns.length} onClick={filingPack}>Download filing pack</button>
            {!txns.length&&<p className="fine">Import a CSV above first — the pack is built from your sorted transactions.</p>}</>
          :<><p className="fine">Checkout is handled by our merchant of record, who manages VAT, receipts and refunds. Already bought? Enter the licence key from your receipt:</p>
            <div className="licence"><input placeholder="Licence key" value={licence} onChange={e=>setLicence(e.target.value)} aria-label="Licence key"/>
            <button className="primary" onClick={()=>{if(licence.trim().length>=8){save('ss-licence',licence.trim());setUnlocked(true)}else setError('Enter the licence key from your purchase receipt.')}}>Unlock</button></div></>}
          <p className="fine">No subscription. No renewal. Your key and data stay in your browser.</p>
        </div>
      </div></section>

      <section id="faq" className="section alt"><div className="wrap narrow">
        <div className="section-head"><h2>Questions, answered straight</h2></div>
        {[
          ['Does Shoebox Sorted file my tax return?','No. It organises your figures into a filing pack; you type them into HMRC Self Assessment yourself, or hand the pack to an accountant. It is not filing software and not tax advice.'],
          ['Is my bank data uploaded anywhere?','No. Your CSV is parsed and stored only in your browser on your device. We have no server copy, no account and no bank login. Clear it any time with one button.'],
          ['Which banks work?','Any bank that exports CSV. Column headings for Monzo, Starling, Barclays, HSBC, Lloyds, Nationwide and most others are detected automatically, including separate money-in / money-out columns.'],
          ['How accurate is the categorisation?','Rules are transparent and conservative: anything ambiguous is flagged “needs review” rather than guessed. You correct categories in one click and the tool learns. You must still verify every figure before filing.'],
          ['What if my affairs are complex?','VAT, CIS, foreign income, multiple properties or a limited company are outside scope. Use the sorter to tidy transactions if it helps, but take advice from a qualified accountant.'],
          ['What if it doesn’t work for me?','Full refund within 14 days, no questions — and beyond that if we cannot fix a fault, such as a standard bank CSV we cannot parse. See the Refund Policy.'],
          ['Why pay when some accounting apps are free?','Free tiers usually want a bank switch, a feed connection, or a year of bookkeeping you have not done. Shoebox Sorted is for the January reality: one CSV, one evening, one payment, data never uploaded.'],
        ].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>

      <section className="final"><div className="wrap">
        <h2>{days} days left. One evening is enough.</h2>
        <p>Import your bank CSV, review what needs judgement, and export figures you can file with confidence — before the £100 penalty clock starts.</p>
        <div className="cta">
          <button className="primary" onClick={()=>fileRef.current?.click()}>Import bank CSV</button>
          <button className="ghost-light" onClick={()=>ingest(SAMPLE_CSV)}>Try the sample first</button>
        </div>
        <p className="fine">Free preview · £19 one-off · 14-day refund · Your data never leaves your browser</p>
      </div></section>
    </main>
    <div className="mobile-cta">
      <p className="mc-price"><strong>£19</strong><span>one-off · {days} days left</span></p>
      <button className="primary" onClick={()=>fileRef.current?.click()}>Import bank CSV</button>
    </div>
    {footer}
    {notice&&<div className="notice" role="region" aria-label="Storage notice">
      <p>We use no advertising or analytics cookies. Your transactions and settings are stored only in this browser. <a href="#/cookies">Cookie &amp; Storage Notice</a></p>
      <button onClick={()=>{save('ss-notice','1');setNotice(false)}}>Understood</button>
    </div>}
  </div>
}
