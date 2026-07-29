import { Hono } from 'hono'
import { run, get, all } from '../db.js'

export const groupsRoutes = new Hono()

groupsRoutes.get('/', async (c) => {
  const groups = all('SELECT * FROM groups ORDER BY sort_order ASC, id ASC')
  return c.json({ ok: true, data: groups })
})

groupsRoutes.post('/', async (c) => {
  const body = await c.req.json<{ name: string }>()
  if (!body.name?.trim()) return c.json({ ok: false, error: '分组名称不能为空' }, 400)
  const max = get<{ max: number }>('SELECT COALESCE(MAX(sort_order), 0) AS max FROM groups')
  const id = run('INSERT INTO groups (name, sort_order) VALUES (?, ?)', [body.name.trim(), (max?.max || 0) + 1])
  const group = get('SELECT * FROM groups WHERE id = ?', [id])
  return c.json({ ok: true, data: group })
})

groupsRoutes.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<{ name: string }>()
  run('UPDATE groups SET name = ? WHERE id = ?', [body.name?.trim() || '未命名分组', id])
  const group = get('SELECT * FROM groups WHERE id = ?', [id])
  return c.json({ ok: true, data: group })
})

groupsRoutes.delete('/:id', (c) => {
  run('DELETE FROM groups WHERE id = ?', [Number(c.req.param('id'))])
  return c.json({ ok: true })
})

groupsRoutes.post('/sort', async (c) => {
  const body = await c.req.json<{ ids: number[] }>()
  ;(body.ids || []).forEach((id, index) => run('UPDATE groups SET sort_order = ? WHERE id = ?', [index + 1, id]))
  return c.json({ ok: true })
})
