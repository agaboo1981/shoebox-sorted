import { useEffect, useMemo, useRef, useState } from 'react'
import { parseCsv, guessColumns, rowsToTxns, totals, findIssues, exportCsv, mileageClaim, homeOfficeClaim, paymentOnAccount, mtdStatus, SAMPLE_CSV, gbp, EXPENSE_CATEGORIES, type Txn, type Bucket, type ColumnMap } from './lib/core'

const DEADLINE = new Date('2027-01-31T23:59:00Z')
const FREE_ROWS = 50
function useCountdown(){const[now,setNow]=useState(Date.now());useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(i)},[]);return Math.max(0,Math.ceil((DEADLINE.getTime()-now)/86400000))}
const load=(k:string,d:string)=>{try{return localStorage.getItem(k)??d}catch{return d}}
const save=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{/* private mode */}}

export default function App(){
  const days=useCountdown()
  const [txns,setTxns]=useState<Txn[]>(()=>{try{return JSON.parse(load('ss-txns','[]'))}catch{return[]}})
  const [learned,setLearned]=useState<Record<string,string>>(()=>{try{return JSON.parse(load('ss-learned','{}'))}catch{return{}}})
  const [unlocked,setUnlocked]=useState(load('ss-licence','')!=='')
  const [licence,setLicence]=useState(''); const [filter,setFilter]=useState<'all'|Bucket>('all')
  const [error,setError]=useState(''); const [miles,setMiles]=useState(0); const [hours,setHours]=useState(0)
  const [bill,setBill]=useState(0); const [income,setIncome]=useState(0); const [checked,setChecked]=useState<string[]>([])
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
    setError(''); setTxns(parsed); document.getElementById('sort')?.scrollIntoView({behavior:'smooth'})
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
  return <div>
    <header><a className="logo" href="#">Shoebox<span>Sorted</span></a>
      <nav><a href="#sort">Sort transactions</a><a href="#tools">Free tools</a><a href="#pricing">Pricing</a></nav>
      <span className="deadline">{days} days to 31 Jan</span></header>
    <main>
      <section className="hero">
        <p className="kicker">UK sole traders · Self Assessment deadline 31 January 2027</p>
        <h1>Self Assessment,<br/>sorted in an evening.</h1>
        <p className="lede">Done no bookkeeping all year? Import your bank CSV, we categorise a year of transactions into income, allowable expenses and “needs review” — then export a filing pack to type into HMRC. <strong>Your bank data never leaves your browser.</strong></p>
        <div className="cta">
          <button className="primary" onClick={()=>fileRef.current?.click()}>Import bank CSV</button>
          <button onClick={()=>ingest(SAMPLE_CSV)}>Try the sample</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden aria-label="Upload bank CSV" onChange={e=>onFile(e.target.files?.[0])}/>
        </div>
        <p className="fine">No account. No bank login. No subscription. Organiser only — we don’t file for you and this isn’t tax advice. Pay any tax by <strong>Friday 29 January</strong> (31st is a Sunday).</p>
        {error&&<p className="error" role="alert">{error}</p>}
      </section>

      <section id="sort" className="panel">
        <h2>1 · Sort your transactions</h2>
        {txns.length===0?<p className="muted">Import a CSV above (most UK banks: Statements → Export CSV) or try the sample. Free preview shows {FREE_ROWS} rows; the season pass unlocks everything + export.</p>:<>
          <div className="stats">
            <div><span>Income</span><strong>{gbp(t.income)}</strong></div>
            <div><span>Allowable expenses</span><strong>{gbp(t.expenses)}</strong></div>
            <div><span>Profit so far</span><strong>{gbp(t.profit)}</strong></div>
            <div className="warn"><span>Needs review</span><strong>{t.reviewCount} · {gbp(t.review)}</strong></div>
          </div>
          {issues.map(i=><p key={i} className="issue">⚠ {i}</p>)}
          <div className="filters">{(['all','income','expense','personal','review'] as const).map(f=>
            <button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f==='all'?'All':f==='review'?'Needs review':f[0].toUpperCase()+f.slice(1)}</button>)}</div>
          <div className="tablewrap"><table><thead><tr><th>Date</th><th>Description</th><th className="num">Amount</th><th>Category</th></tr></thead>
          <tbody>{visible.map(x=><tr key={x.id}><td>{x.date}</td><td>{x.description}</td>
            <td className={`num ${x.amount>0?'pos':''}`}>{gbp(x.amount)}</td>
            <td><select aria-label={`Category for ${x.description}`} value={`${x.bucket}|${x.category}`} onChange={e=>recategorise(x,e.target.value)}>
              <option value={`income|Trading income`}>Income</option>
              {EXPENSE_CATEGORIES.map(c=><option key={c} value={`expense|${c}`}>Expense · {c}</option>)}
              <option value="personal|Personal">Personal</option><option value="review|Needs review">Needs review</option>
              {!['Trading income','Personal','Needs review',...EXPENSE_CATEGORIES].includes(x.category)&&<option value={`${x.bucket}|${x.category}`}>{x.category}</option>}
            </select></td></tr>)}</tbody></table></div>
          {!unlocked&&txns.length>FREE_ROWS&&<p className="muted">Showing {FREE_ROWS} of {txns.length} rows. <a href="#pricing">Unlock the season pass</a> for all rows + filing pack export.</p>}
          <button className="ghost" onClick={()=>{setTxns([]);save('ss-txns','[]')}}>Clear my data from this browser</button>
        </>}
      </section>

      <section id="tools" className="grid">
        <article className="panel"><h2>Document checklist</h2>
          {checklist.map(c=><label key={c} className="check"><input type="checkbox" checked={checked.includes(c)} onChange={e=>setChecked(e.target.checked?[...checked,c]:checked.filter(x=>x!==c))}/>{c}</label>)}
        </article>
        <article className="panel"><h2>Mileage & home office</h2>
          <label>Business miles this year<input type="number" min="0" value={miles||''} onChange={e=>setMiles(Math.max(0,+e.target.value))}/></label>
          <p>Mileage claim (45p/mile first 10,000, 25p after): <strong>{gbp(mileageClaim(miles))}</strong></p>
          <label>Hours working from home / month<input type="number" min="0" value={hours||''} onChange={e=>setHours(Math.max(0,+e.target.value))}/></label>
          <p>Simplified expenses: <strong>{gbp(homeOfficeClaim(hours))}/month · {gbp(homeOfficeClaim(hours)*12)}/year</strong></p>
          <p className="fine">Rates: <a href="https://www.gov.uk/simpler-income-tax-simplified-expenses" target="_blank" rel="noreferrer">GOV.UK simplified expenses</a> (2025/26: 45p/mile first 10,000). Verify before filing.</p></article>
        <article className="panel"><h2>Payment on account</h2>
          <label>Last year’s Self Assessment bill (£)<input type="number" min="0" value={bill||''} onChange={e=>setBill(Math.max(0,+e.target.value))}/></label>
          <p>Usually two payments of <strong>{gbp(paymentOnAccount(bill).each)}</strong> (31 Jan + 31 Jul) toward next year, on top of any balancing payment. Formula: half last year’s bill each. Not required if last year’s bill was under £1,000 or 80%+ was already taxed at source (GOV.UK).</p></article>
        <article className="panel"><h2>MTD checker</h2>
          <label>Qualifying income — turnover + property (£)<input type="number" min="0" value={income||''} onChange={e=>setIncome(Math.max(0,+e.target.value))}/></label>
          <p>{income>0?mtdStatus(income):'Making Tax Digital for Income Tax is phasing in by income level. Enter yours to see where you land.'}</p></article>
      </section>

      <section id="pricing" className="panel pricing">
        <h2>Season pass — £19 one-off</h2>
        <p>£14 early (until 4 Jan) · £19 · £24 deadline week. Unlocks all rows, filing pack (PDF-ready summary + categorised CSV), calculators in the pack. 14-day no-questions refund. Cheaper than the £100 late-filing penalty.</p>
        {unlocked?<><p className="ok">✓ Season pass active on this browser.</p>
          <button className="primary" disabled={!txns.length} onClick={filingPack}>Download filing pack</button></>
        :<div className="licence"><input placeholder="Licence key from your receipt" value={licence} onChange={e=>setLicence(e.target.value)} aria-label="Licence key"/>
          <button className="primary" onClick={()=>{if(licence.trim().length>=8){save('ss-licence',licence.trim());setUnlocked(true)}else setError('Enter the licence key from your purchase receipt.')}}>Unlock</button></div>}
        <p className="fine">Checkout via our merchant of record (handles VAT + refunds). Already bought? Paste your key above — it stays in your browser.</p>
      </section>
      <footer><p>Shoebox Sorted is an organiser, not filing software and not tax advice. Complex cases (VAT, CIS, foreign income, multiple properties) — talk to an accountant. Verify figures against GOV.UK before filing. Your data is stored only in this browser; clear it any time above.</p></footer>
    </main></div>
}
