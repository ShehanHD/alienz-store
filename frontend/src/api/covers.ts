import { z } from 'zod'
import { getApiClient } from './client'
import { CoverSchema, CoversListSchema } from './schemas/covers'
import type { Cover } from '../types'

export type CoverPayload = Omit<Cover, 'id' | 'created_at'>

export async function getCovers(): Promise<Cover[]> {
  const res = await getApiClient().get('/covers')
  return CoversListSchema.parse(res.data)
}

export async function createCover(data: CoverPayload): Promise<Cover> {
  const res = await getApiClient().post('/covers', data)
  return CoverSchema.parse(res.data)
}

export async function updateCover(id: string, data: CoverPayload): Promise<Cover> {
  const res = await getApiClient().put(`/covers/${id}`, data)
  return CoverSchema.parse(res.data)
}

export async function deleteCover(id: string): Promise<void> {
  await getApiClient().delete(`/covers/${id}`)
}

export async function reorderCovers(items: Array<{ id: string; display_order: number }>): Promise<void> {
  await getApiClient().patch('/covers/reorder', items)
}

export async function uploadCoverImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await getApiClient().post('/admin/covers/upload-image', formData, {
    headers: { 'Content-Type': undefined },
  })
  return z.object({ url: z.string() }).parse(res.data).url
}
