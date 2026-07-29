import { Hono } from 'hono'
import { resolveFavicon } from '../services/favicon.js'

export const faviconRoutes = new Hono()

faviconRoutes.get('/resolve', async (c) => {
  const url = c.req.query('url')
  if (!url) return c.json({ ok: false, error: '缺少 url 参数' }, 400)
  const icon = await resolveFavicon(url)
  return c.json({ ok: true, data: icon })
})
