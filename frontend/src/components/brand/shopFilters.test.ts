import { describe, expect, it } from 'vitest'
import {
  EMPTY_FILTERS, countActiveFilters, filtersToParams, filtersToQuery, parsePage, parseShopFilters, sortSizes,
} from './shopFilters'
import type { ShopFilters } from './shopFilters'

const params = (query: string) => new URLSearchParams(query)

const FULL: ShopFilters = { category: 'women', minPrice: 100, maxPrice: 1000, colors: ['Black', 'Ivory'], sizes: ['S'] }

describe('shopFilters', () => {
  it('parses every shop parameter', () => {
    expect(parseShopFilters(params('category=women&min_price=100&max_price=500&color=Black,Ivory&size=S'))).toEqual({
      category: 'women', minPrice: 100, maxPrice: 500, colors: ['Black', 'Ivory'], sizes: ['S'],
    })
  })

  it('falls back to no filter for missing or invalid values', () => {
    expect(parseShopFilters(params(''))).toEqual(EMPTY_FILTERS)
    expect(parseShopFilters(params('category=&min_price=abc&max_price=5000&color=&size=,'))).toEqual(EMPTY_FILTERS)
  })

  it('never returns an inverted price range and merges repeated list keys', () => {
    expect(parseShopFilters(params('min_price=500&max_price=100'))).toMatchObject({ minPrice: 100, maxPrice: 500 })
    expect(parseShopFilters(params('size=S&size=M&color=Black&color=Ivory,Beige'))).toMatchObject({
      sizes: ['S', 'M'], colors: ['Black', 'Ivory', 'Beige'],
    })
  })

  it('parsePage accepts positive integers only', () => {
    expect(['', 'page=3', 'page=0', 'page=x', 'page=2.5'].map((q) => parsePage(params(q)))).toEqual([1, 3, 1, 1, 1])
  })

  it('filtersToParams omits defaults and round-trips through the URL', () => {
    const filters: ShopFilters = { category: 'men', minPrice: 0, maxPrice: 300, colors: ['Black'], sizes: ['M', 'L'] }
    expect(filtersToParams(filters)).toEqual({ category: 'men', max_price: '300', color: 'Black', size: 'M,L' })
    expect(parseShopFilters(new URLSearchParams(filtersToParams(filters)))).toEqual(filters)
  })

  it('countActiveFilters counts category, price, colours and sizes once each', () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0)
    expect(countActiveFilters(FULL)).toBe(4)
    expect(countActiveFilters({ ...EMPTY_FILTERS, maxPrice: 900 })).toBe(1)
  })

  it('sortSizes orders sizes by rank, case-insensitively, with unknown sizes last in their original order', () => {
    expect(sortSizes(['L', 'S', 'M', 'One Size'])).toEqual(['S', 'M', 'L', 'One Size'])
    expect(sortSizes(['Kids', 'xl', 'Free', 'XXS', 'm', 'XXL', 'xs'])).toEqual(['XXS', 'xs', 'm', 'xl', 'XXL', 'Kids', 'Free'])
    const input = ['L', 'S']
    sortSizes(input)
    expect(input).toEqual(['L', 'S'])
  })

  it('filtersToQuery maps to getProducts parameters', () => {
    expect(filtersToQuery(FULL)).toEqual({ category: 'women', min_price: 100, max_price: undefined, color: 'Black,Ivory', size: 'S' })
    expect(filtersToQuery(EMPTY_FILTERS)).toEqual({
      category: undefined, min_price: undefined, max_price: undefined, color: undefined, size: undefined,
    })
  })
})
