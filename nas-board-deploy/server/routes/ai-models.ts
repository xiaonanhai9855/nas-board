import { Hono } from 'hono'
import { run, get, all } from '../db.js'

export const aiModelsRoutes = new Hono()

aiModelsRoutes.post('/', async (c) => {
  const { baseUrl, apiKey } = await c.req.json<{ baseUrl: string; apiKey: string }>()
  if (!baseUrl) return c.json({ ok: false, error: 'Base URL 为空' }, 400)
  const url = baseUrl.replace(/\/+$/, '') + '/models'
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`
    const res = await fetch(url, { headers })
    if (!res.ok) return c.json({ ok: false, error: `上游返回 ${res.status}` }, 502)
    const json = await res.json() as { data?: Array<{ id: string }> } | Array<{ id: string }>
    const models = Array.isArray(json) ? json : (json.data || [])
    const names = models.map((m: { id: string }) => m.id).filter(Boolean)
    return c.json({ ok: true, data: names })
  } catch (e: unknown) {
    return c.json({ ok: false, error: `请求失败: ${(e as Error).message}` }, 502)
  }
})
