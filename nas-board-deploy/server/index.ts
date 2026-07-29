import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import fs from 'node:fs'
import path from 'node:path'
import { bookmarksRoutes } from './routes/bookmarks.js'
import { groupsRoutes } from './routes/groups.js'
import { notesRoutes } from './routes/notes.js'
import { settingsRoutes } from './routes/settings.js'
import { aiRoutes } from './routes/ai.js'
import { aiModelsRoutes } from './routes/ai-models.js'
import { faviconRoutes } from './routes/favicon.js'
import { getDb } from './db.js'

const app = new Hono()

app.use('*', cors())
app.use('*', async (c, next) => {
  await getDb()
  await next()
})

app.route('/api/bookmarks', bookmarksRoutes)
app.route('/api/groups', groupsRoutes)
app.route('/api/notes', notesRoutes)
app.route('/api/settings', settingsRoutes)
app.route('/api/ai', aiRoutes)
app.route('/api/ai/models', aiModelsRoutes)
app.route('/api/favicon', faviconRoutes)

// 静态文件 + SPA fallback
app.use('*', async (c, next) => {
  const p = c.req.path.slice(1) || 'index.html'
  const fp = path.resolve('./dist', p)
  if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
    const cnt = fs.readFileSync(fp)
    const ct: Record<string, string> = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.ico':'image/x-icon' }
    return c.newResponse(cnt, 200, { 'Content-Type': ct[path.extname(p).toLowerCase()] || 'application/octet-stream' })
  }
  // SPA fallback for non-API paths
  if (!c.req.path.startsWith('/api/') && !c.req.path.startsWith('/assets/')) {
    const idx = path.resolve('./dist/index.html')
    if (fs.existsSync(idx)) return c.html(fs.readFileSync(idx, 'utf-8'))
  }
  return c.notFound()
})

app.notFound((c) => c.json({ ok: false, error: c.req.path.startsWith('/api/') ? 'API 不存在' : '页面不存在' }, 404))

const port = Number(process.env.PORT || 3000)

serve({ fetch: app.fetch, port }, (info) => {
  console.log('NAS Board 服务已启动: http://localhost:' + info.port)
})