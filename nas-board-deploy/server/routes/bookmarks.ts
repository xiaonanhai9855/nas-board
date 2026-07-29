import { Hono } from 'hono'
import { run, get, all } from '../db.js'
import { resolveFavicon } from '../services/favicon.js'

export const bookmarksRoutes = new Hono()

bookmarksRoutes.get('/', (c) => {
  const bookmarks = all('SELECT * FROM bookmarks ORDER BY sort_order ASC, id ASC')
  return c.json({ ok: true, data: bookmarks })
})

bookmarksRoutes.post('/', async (c) => {
  const body = await c.req.json<{
    group_id: number; title: string; lan_url?: string; wan_url?: string; description?: string; icon_url?: string
  }>()
  if (!body.title?.trim()) return c.json({ ok: false, error: '标题不能为空' }, 400)
  const exists = get('SELECT id FROM groups WHERE id = ?', [body.group_id])
  if (!exists) return c.json({ ok: false, error: '分组不存在' }, 400)
  const urlForIcon = body.lan_url || body.wan_url || ''
  const iconUrl = body.icon_url || (urlForIcon ? await resolveFavicon(urlForIcon) : null)
  const max = get<{ max: number }>('SELECT COALESCE(MAX(sort_order), 0) AS max FROM bookmarks WHERE group_id = ?', [body.group_id])
  const id = run(
    'INSERT INTO bookmarks (group_id, title, lan_url, wan_url, icon_url, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [body.group_id, body.title.trim(), body.lan_url?.trim() || '', body.wan_url?.trim() || '', iconUrl, body.description?.trim() || '', (max?.max || 0) + 1]
  )
  const bookmark = get('SELECT * FROM bookmarks WHERE id = ?', [id])
  return c.json({ ok: true, data: bookmark })
})

bookmarksRoutes.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<{ group_id: number; title: string; lan_url?: string; wan_url?: string; description?: string; icon_url?: string }>()
  run('UPDATE bookmarks SET group_id=?, title=?, lan_url=?, wan_url=?, icon_url=?, description=? WHERE id=?',
    [body.group_id, body.title?.trim() || '未命名服务', body.lan_url?.trim() || '', body.wan_url?.trim() || '', body.icon_url || null, body.description?.trim() || '', id])
  const bookmark = get('SELECT * FROM bookmarks WHERE id = ?', [id])
  return c.json({ ok: true, data: bookmark })
})

bookmarksRoutes.delete('/:id', (c) => {
  run('DELETE FROM bookmarks WHERE id = ?', [Number(c.req.param('id'))])
  return c.json({ ok: true })
})

bookmarksRoutes.post('/sort', async (c) => {
  const body = await c.req.json<{ items: Array<{ id: number; group_id: number; sort_order: number }> }>()
  ;(body.items || []).forEach(item => run('UPDATE bookmarks SET group_id = ?, sort_order = ? WHERE id = ?', [item.group_id, item.sort_order, item.id]))
  return c.json({ ok: true })
})
