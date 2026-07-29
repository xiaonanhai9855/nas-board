import { Hono } from 'hono'
import { get, all, run } from '../db.js'

export const settingsRoutes = new Hono()

settingsRoutes.get('/:key', (c) => {
  const key = c.req.param('key')
  const row = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key])
  return c.json({ ok: true, data: row?.value || '' })
})

settingsRoutes.get('/', (c) => {
  const rows = all<{ key: string; value: string }>('SELECT * FROM settings')
  const map: Record<string, string> = {}
  for (const r of rows) map[r.key] = r.value
  return c.json({ ok: true, data: map })
})

settingsRoutes.post('/:key', async (c) => {
  const key = c.req.param('key')
  const body = await c.req.json<{ value: string }>()
  run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, body.value ?? ''])
  return c.json({ ok: true, data: body.value })
})
