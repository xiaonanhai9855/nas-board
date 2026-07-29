import { Hono } from 'hono'
import { get } from '../db.js'

export const aiRoutes = new Hono()

aiRoutes.post('/chat', async (c) => {
  const baseUrl = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['ai_base_url'])?.value || ''
  const apiKey = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['ai_api_key'])?.value || ''
  const model = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['ai_model'])?.value || ''
  if (!baseUrl || !apiKey || !model) return c.json({ ok: false, error: '请先在设置中配置 AI 接口' }, 400)

  const { messages } = await c.req.json<{ messages: Array<{ role: string; content: string }> }>()
  try {
    const res = await fetch(baseUrl.replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, stream: true })
    })
    if (!res.ok) return c.json({ ok: false, error: `上游错误 ${res.status}` }, 502)
    return c.body(res.body as ReadableStream)
  } catch (e: unknown) {
    return c.json({ ok: false, error: `请求失败: ${(e as Error).message}` }, 502)
  }
})
