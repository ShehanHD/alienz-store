import { describe, it, expect } from 'vitest'
import { UserSchema } from './auth'
import { AdminDashboardSchema } from './admin'
import { ProductSchema } from './products'
import { AddressSchema } from './account'

describe('Schemas', () => {
  it('UserSchema parses valid user', () => {
    const result = UserSchema.safeParse({
      id: '00000000-0000-0000-0000-000000000001',
      email: 'test@example.com',
      role: 'client',
      first_name: 'Alice',
      last_name: 'Smith',
      is_active: true,
      created_at: '2024-01-01T00:00:00Z',
    })
    expect(result.success).toBe(true)
  })

  it('AdminDashboardSchema parses nested backend response', () => {
    const result = AdminDashboardSchema.safeParse({
      products: { total: 10, active: 8, max: 100 },
      enquiries: { total: 5, new: 2 },
      clients: { total: 20 },
      storage: { quota_mb: 500 },
    })
    expect(result.success).toBe(true)
  })

  it('AdminDashboardSchema rejects flat (wrong) structure', () => {
    const result = AdminDashboardSchema.safeParse({
      product_count: 10,
      enquiry_count: 5,
      storage_used_mb: 100,
      storage_quota_mb: 500,
      new_enquiries: 2,
    })
    expect(result.success).toBe(false)
  })

  it('ProductSchema keeps the category of a product detail response', () => {
    const result = ProductSchema.parse({
      id: 'p1', name: 'Silk Dress', slug: 'silk-dress', price: 89,
      category: { id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 0, show_in_navbar: false },
    })
    expect(result.category).toEqual({ id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 0, show_in_navbar: false })
  })

  it('ProductSchema leaves category undefined when the response omits it', () => {
    const result = ProductSchema.parse({ id: 'p1', name: 'Plain Tee', slug: 'plain-tee', price: 20 })
    expect(result.category).toBeUndefined()
  })

  it('AddressSchema parses the address the API actually returns (no user_id)', () => {
    const result = AddressSchema.safeParse({
      id: '00000000-0000-0000-0000-000000000002',
      street: '1 Via Roma',
      city: 'Milan',
      country: 'Italy',
      postal_code: '20121',
      is_default: true,
    })
    expect(result.success).toBe(true)
  })
})
