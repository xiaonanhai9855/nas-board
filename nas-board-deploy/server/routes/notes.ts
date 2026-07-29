import { Hono } from 'hono'
import { all, get, run, readNoteFile, writeNoteFile, deleteNoteFile } from '../db.js'
import type { NoteDetail, NoteMeta } from '../types.js'

export const notesRoutes = new Hono()

notesRoutes.get('/', (c) => {
  const notes = all<NoteMeta>('SELECT * FROM notes ORDER BY sort_order ASC, updated_at DESC, id ASC')
  return c.json({ ok: true, data: notes })
})

notesRoutes.get('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const meta = get<NoteMeta>('SELECT * FROM notes WHERE id = ?', [id])
  if (!meta) return c.json({ ok: false, error: '笔记不存在' }, 404)
  const content = readNoteFile(id)
  return c.json({ ok: true, data: { meta, content } })
})

notesRoutes.post('/', async (c) => {
  const body: { title?: string; content?: string } = await c.req.json().catch(() => ({}))
  const max = get<{ max: number }>('SELECT COALESCE(MAX(sort_order), 0) AS max FROM notes')
  const title = body.title?.trim() || '无标题笔记'
  const id = run('INSERT INTO notes (title, sort_order) VALUES (?, ?)', [title, (max?.max || 0) + 1])
  const content = body.content || ''
  writeNoteFile(id, content)
  const meta = get<NoteMeta>('SELECT * FROM notes WHERE id = ?', [id])!
  return c.json({ ok: true, data: { meta, content } })
})

notesRoutes.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body: { title?: string; content?: string } = await c.req.json()
  const exists = get('SELECT id FROM notes WHERE id = ?', [id])
  if (!exists) return c.json({ ok: false, error: '笔记不存在' }, 404)
  if (typeof body.title === 'string') {
    run("UPDATE notes SET title = ?, updated_at = datetime('now') WHERE id = ?", [body.title.trim() || '无标题笔记', id])
  } else {
    run("UPDATE notes SET updated_at = datetime('now') WHERE id = ?", [id])
  }
  if (typeof body.content === 'string') writeNoteFile(id, body.content)
  const meta = get<NoteMeta>('SELECT * FROM notes WHERE id = ?', [id])!
  return c.json({ ok: true, data: { meta, content: readNoteFile(id) } })
})

notesRoutes.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  run('DELETE FROM notes WHERE id = ?', [id])
  deleteNoteFile(id)
  return c.json({ ok: true })
})

notesRoutes.post('/sort', async (c) => {
  const body: { ids: number[] } = await c.req.json()
  ;(body.ids || []).forEach((id, index) => run('UPDATE notes SET sort_order = ? WHERE id = ?', [index + 1, id]))
  return c.json({ ok: true })
})
