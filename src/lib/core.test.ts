import { describe, it, expect } from 'vitest'
import { parseCsv, parseAmount, guessColumns, rowsToTxns, totals, csvCell, exportCsv, mileageClaim, homeOfficeClaim, paymentOnAccount, mtdStatus, SAMPLE_CSV, categorise } from './core'

describe('csv', () => {
  it('parses quoted fields', () => { expect(parseCsv('a,b\n"x,y","he said ""hi"""')).toEqual([['a','b'],['x,y','he said "hi"']]) })
  it('parses amounts', () => { expect(parseAmount('£1,250.00')).toBe(1250); expect(parseAmount('(45.00)')).toBe(-45) })
  it('sample imports and totals', () => {
    const rows = parseCsv(SAMPLE_CSV); const txns = rowsToTxns(rows, guessColumns(rows[0]))
    expect(txns.length).toBe(10); const t = totals(txns)
    expect(t.income).toBe(2630); expect(t.reviewCount).toBeGreaterThan(0)
  })
  it('debit/credit columns', () => {
    const rows = parseCsv('Date,Details,Money Out,Money In\n2025-04-01,Adobe,20,\n2025-04-02,Client,,500')
    const txns = rowsToTxns(rows, guessColumns(rows[0])); expect(txns.map(t=>t.amount)).toEqual([-20,500])
  })
})
describe('categorise', () => {
  it('known merchants', () => { expect(categorise('ADOBE',-10).bucket).toBe('expense'); expect(categorise('TESCO',-10).bucket).toBe('personal') })
  it('unknown goes to review, never silently filed', () => { expect(categorise('MYSTERY LTD',-10).bucket).toBe('review') })
  it('learned rule wins', () => { expect(categorise('MYSTERY',-10,{'mystery':'expense|Stock & materials'}).category).toBe('Stock & materials') })
})
describe('export safety', () => {
  it('escapes formula injection', () => { expect(csvCell('=2+5')).toBe("'=2+5"); expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)") })
  it('export has header', () => { expect(exportCsv([])).toContain('Date,Description') })
})
describe('calculators', () => {
  it('mileage', () => { expect(mileageClaim(10000)).toBe(4500); expect(mileageClaim(12000)).toBe(5000); expect(mileageClaim(100,'motorcycle')).toBe(24) })
  it('home office bands', () => { expect(homeOfficeClaim(30)).toBe(10); expect(homeOfficeClaim(60)).toBe(18); expect(homeOfficeClaim(120)).toBe(26); expect(homeOfficeClaim(10)).toBe(0) })
  it('payment on account', () => { expect(paymentOnAccount(2000)).toEqual({each:1000,total:2000}) })
  it('mtd thresholds', () => { expect(mtdStatus(60000)).toContain('2026'); expect(mtdStatus(40000)).toContain('2027'); expect(mtdStatus(10000)).toContain('Below') })
})
