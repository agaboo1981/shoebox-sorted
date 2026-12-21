export type Bucket = 'income' | 'expense' | 'personal' | 'review'
export interface Txn { id: string; date: string; description: string; amount: number; bucket: Bucket; category: string }
export const EXPENSE_CATEGORIES = ['Office & software','Travel & mileage','Phone & internet','Marketing','Professional fees','Equipment','Stock & materials','Insurance','Training','Bank charges','Other allowable'] as const

const RULES: [RegExp, Bucket, string][] = [
  [/hmrc|tax credit|vat repayment/i,'review','Tax — check manually'],
  [/salary|payroll|wages/i,'review','Payroll — check manually'],
  [/transfer (to|from)|internal transfer|savings/i,'personal','Transfers'],
  [/tesco|sainsbury|asda|morrisons|waitrose|lidl|aldi|co-op food/i,'personal','Groceries'],
  [/netflix|spotify|disney|amazon prime|gym|cinema/i,'personal','Subscriptions & leisure'],
  [/rent|mortgage|council tax|energy|water bill/i,'review','Home — may be part-allowable'],
  [/adobe|microsoft|google workspace|notion|slack|zoom|github|canva|dropbox|1password/i,'expense','Office & software'],
  [/trainline|national rail|tfl|uber|bolt|petrol|shell|bp |esso|parking/i,'expense','Travel & mileage'],
  [/vodafone|ee |o2 |three|virgin media|bt |sky broadband/i,'expense','Phone & internet'],
  [/facebook ads|google ads|meta ads|mailchimp|convertkit/i,'expense','Marketing'],
  [/accountant|solicitor|legal|consult/i,'expense','Professional fees'],
  [/amazon|argos|currys|apple store|dell|lenovo/i,'review','Equipment? — check'],
  [/insurance|hiscox|direct line/i,'expense','Insurance'],
  [/udemy|coursera|training|course/i,'expense','Training'],
  [/bank fee|account fee|overdraft|interest charge/i,'expense','Bank charges'],
  [/stripe|paypal|sumup|square|invoice|payment received|client/i,'income','Trading income'],
]
export function categorise(description: string, amount: number, learned: Record<string,string> = {}): {bucket:Bucket;category:string} {
  const key = description.trim().toLowerCase().slice(0,60)
  if (learned[key]) { const [b,c] = learned[key].split('|'); return {bucket:b as Bucket, category:c} }
  for (const [re,b,c] of RULES) if (re.test(description)) {
    if (b==='income' && amount<0) return {bucket:'review',category:'Refund/fee? — check'}
    return {bucket:b,category:c}
  }
  return amount>0 ? {bucket:'review',category:'Money in — income?'} : {bucket:'review',category:'Uncategorised'}
}

/** Minimal RFC4180 CSV parser (quoted fields, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], field = '', quoted = false
  const s = text.replace(/^\uFEFF/,'')
  for (let i=0;i<s.length;i++) {
    const ch = s[i]
    if (quoted) { if (ch==='"') { if (s[i+1]==='"'){field+='"';i++} else quoted=false } else field+=ch }
    else if (ch==='"') quoted = true
    else if (ch===',') { row.push(field); field='' }
    else if (ch==='\n') { row.push(field); rows.push(row); row=[]; field='' }
    else if (ch!=='\r') field+=ch
  }
  if (field!==''||row.length){row.push(field);rows.push(row)}
  return rows.filter(r=>r.some(c=>c.trim()!==''))
}
export function parseAmount(raw: string): number {
  const t = raw.replace(/[£$€,\s]/g,'').replace(/^\((.*)\)$/,'-$1')
  const n = Number(t); return Number.isFinite(n)?n:NaN
}
export interface ColumnMap { date:number; description:number; amount:number; debit:number; credit:number }
export function guessColumns(header: string[]): ColumnMap {
  const find=(...words:string[])=>header.findIndex(h=>words.some(w=>h.toLowerCase().includes(w)))
  return { date:find('date'), description:find('description','details','narrative','reference','name'),
    amount:find('amount','value'), debit:find('debit','money out','paid out','withdrawal'), credit:find('credit','money in','paid in','deposit') }
}
export function rowsToTxns(rows: string[][], map: ColumnMap, learned={}): Txn[] {
  const out: Txn[] = []
  rows.slice(1, 20001).forEach((r,i)=>{
    let amount = map.amount>=0 ? parseAmount(r[map.amount]??'') : NaN
    if (!Number.isFinite(amount) && (map.debit>=0||map.credit>=0)) {
      const d=parseAmount(r[map.debit]??''), c=parseAmount(r[map.credit]??'')
      amount = (Number.isFinite(c)?Math.abs(c):0) - (Number.isFinite(d)?Math.abs(d):0)
    }
    const description=(r[map.description]??'').trim().slice(0,200)
    if (!Number.isFinite(amount)||amount===0||!description) return
    const {bucket,category}=categorise(description,amount,learned)
    out.push({id:`${i}-${description}-${amount}`,date:(r[map.date]??'').trim(),description,amount,bucket,category})
  })
  return out
}
export function totals(txns: Txn[]) {
  const byCat = new Map<string,number>(); let income=0, expenses=0, personal=0, review=0, reviewCount=0
  for (const t of txns) {
    if (t.bucket==='income') income+=t.amount
    else if (t.bucket==='expense'){expenses+=Math.abs(t.amount);byCat.set(t.category,(byCat.get(t.category)??0)+Math.abs(t.amount))}
    else if (t.bucket==='personal') personal+=Math.abs(t.amount)
    else {review+=Math.abs(t.amount);reviewCount++}
  }
  return {income,expenses,personal,review,reviewCount,profit:income-expenses,byCategory:[...byCat].sort((a,b)=>b[1]-a[1])}
}
export function findIssues(txns: Txn[]): string[] {
  const issues:string[]=[]; const seen=new Map<string,number>(); const months=new Set<string>()
  for(const t of txns){const k=`${t.date}|${t.description}|${t.amount}`;seen.set(k,(seen.get(k)??0)+1)
    const m=t.date.match(/(\d{4})[-/](\d{1,2})/)||t.date.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
    if(m) months.add(m[0])}
  const dup=[...seen.values()].filter(n=>n>1).length
  if(dup) issues.push(`${dup} possible duplicate transaction(s) — check before filing.`)
  if(txns.length&&months.size<10) issues.push(`Transactions span only ${months.size} month(s) — a full tax year is usually 12. Missing statements?`)
  return issues
}
/** Escape CSV formula injection. */
export function csvCell(v: string|number): string {
  let s=String(v); if(/^[=+\-@\t\r]/.test(s)) s="'"+s
  return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s
}
export function exportCsv(txns: Txn[]): string {
  return ['Date,Description,Amount,Bucket,Category',...txns.map(t=>[t.date,t.description,t.amount.toFixed(2),t.bucket,t.category].map(csvCell).join(','))].join('\n')
}
// Calculators — rates verified against GOV.UK (see docs); user can override mileage rate.
export function mileageClaim(miles:number, vehicle:'car'|'motorcycle'='car'):number{
  if(vehicle==='motorcycle') return miles*0.24
  return Math.min(miles,10000)*0.45 + Math.max(0,miles-10000)*0.25
}
export function homeOfficeClaim(hoursPerMonth:number):number{ // simplified expenses flat rate /month
  if(hoursPerMonth>=101) return 26; if(hoursPerMonth>=51) return 18; if(hoursPerMonth>=25) return 10; return 0
}
export function paymentOnAccount(lastYearBill:number):{each:number;total:number}{
  const each=Math.max(0,lastYearBill/2); return {each,total:each*2}
}
export function mtdStatus(qualifyingIncome:number):string{
  if(qualifyingIncome>50000) return 'Making Tax Digital for Income Tax applies from 6 April 2026 for qualifying income over £50,000 — check GOV.UK for your start date.'
  if(qualifyingIncome>30000) return 'You are in the cohort joining Making Tax Digital for Income Tax from 6 April 2027 (qualifying income over £30,000).'
  if(qualifyingIncome>20000) return 'Not yet in MTD, but income over £20,000 is scheduled to join from April 2028 — verify on GOV.UK.'
  return 'Below current MTD thresholds — keep digital records anyway, thresholds are falling.'
}
export const SAMPLE_CSV = `Date,Description,Amount
2025-04-14,STRIPE PAYOUT CLIENT INVOICE,1250.00
2025-04-18,ADOBE CREATIVE CLOUD,-54.99
2025-04-21,TESCO STORES,-62.40
2025-05-02,PAYPAL PAYMENT RECEIVED,480.00
2025-05-09,TRAINLINE,-38.50
2025-05-15,VODAFONE,-25.00
2025-06-03,AMAZON,-189.99
2025-06-20,CLIENT INVOICE 1042,900.00
2025-07-11,NETFLIX,-12.99
2025-08-05,GOOGLE WORKSPACE,-11.50`
export const gbp=(n:number)=>'£'+n.toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})
