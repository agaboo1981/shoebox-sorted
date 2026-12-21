import { describe, it, expect } from 'vitest'
import { LEGAL_PAGES, legalPage } from './legal'

describe('legal pages', () => {
  it('includes terms, privacy, refunds, cookies and about', () => {
    expect(LEGAL_PAGES.map(p => p.slug)).toEqual(['terms', 'privacy', 'refunds', 'cookies', 'about'])
  })
  it('every page has dated, substantive content', () => {
    for (const p of LEGAL_PAGES) {
      expect(p.updated).toMatch(/2026/)
      expect(p.sections.length).toBeGreaterThanOrEqual(3)
      expect(p.sections.every(s => s.body.join(' ').length > 80)).toBe(true)
    }
  })
  it('privacy states data never leaves the browser; terms disclaim tax advice', () => {
    expect(JSON.stringify(legalPage('privacy'))).toMatch(/never leaves your browser/)
    expect(JSON.stringify(legalPage('terms'))).toMatch(/not.*tax.*advice/i)
    expect(JSON.stringify(legalPage('refunds'))).toMatch(/14 days/)
  })
  it('unknown slug returns undefined', () => {
    expect(legalPage('nope')).toBeUndefined()
  })
})
