import { describe, expect, it } from 'vitest'
import { returnPathFrom } from './returnPath'

function from(pathname: string, search = '', hash = '') {
  return { from: { pathname, search, hash } }
}

describe('returnPathFrom', () => {
  it('returns the path with its query and hash', () => {
    expect(returnPathFrom(from('/shop', '?category=dresses', '#top'))).toBe('/shop?category=dresses#top')
    expect(returnPathFrom({ from: { pathname: '/shop/blue-dress' } })).toBe('/shop/blue-dress')
  })

  it('falls back to /account without state', () => {
    expect(returnPathFrom(undefined)).toBe('/account')
    expect(returnPathFrom(null)).toBe('/account')
  })

  it('falls back to /account for a state that is not an object', () => {
    expect(returnPathFrom('/shop')).toBe('/account')
  })

  it('falls back to /account when the pathname is missing', () => {
    expect(returnPathFrom({ from: { search: '?page=2' } })).toBe('/account')
  })

  it('never returns to another site', () => {
    expect(returnPathFrom(from('//evil.example'))).toBe('/account')
    expect(returnPathFrom(from('/\\evil.example'))).toBe('/account')
    expect(returnPathFrom(from('https://evil.example/'))).toBe('/account')
  })

  it('never returns to a page under /auth', () => {
    expect(returnPathFrom(from('/auth/login'))).toBe('/account')
  })

  it('never returns to /auth itself', () => {
    expect(returnPathFrom(from('/auth'))).toBe('/account')
  })
})
