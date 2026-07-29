import { useState, useRef, useEffect, useCallback } from 'preact/hooks'
import { gsap } from 'gsap'
import { settings, page } from '../stores/app'

interface Message { role: string; content: string }

export function AiChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: '你好，我可以帮你查找服务、整理备忘录，或回答关于 NAS 的问题。' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const configured = !!(settings.value['ai_base_url'] && settings.value['ai_api_key'] && settings.value['ai_model'])

  const toggle = useCallback(() => {
    if (open) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOpen(false); return }
      const el = panelRef.current
      if (!el) { setOpen(false); return }
      gsap.to(el, { y: 12, opacity: 0, scale: .96, duration: .22, ease: 'power2.in', onComplete: () => setOpen(false) })
    } else {
      setOpen(true)
    }
  }, [open])

  useEffect(() => {
    if (open && panelRef.current) {
      const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!rm) gsap.fromTo(panelRef.current, { y: 12, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .28, ease: 'power2.out' })
    }
  }, [open])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [messages])

  const send = async () => {
    if (!input.trim() || loading || !configured) return
    const userMsg = { role: 'user' as const, content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })) })
      })
      if (!res.ok) throw new Error((await res.json()).error || '请求失败')
      const reader = res.body?.getReader()
      if (!reader) throw new Error('无响应流')
      const decoder = new TextDecoder()
      let aiContent = ''
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        aiContent += decoder.decode(value, { stream: true })
        setMessages(prev => {
          const next = [...prev]
          next[next.length - 1] = { role: 'assistant', content: aiContent }
          return next
        })
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: `请求失败: ${(e as Error).message}` }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <section class="ai-widget">
      <div ref={panelRef} class="ai-panel" style={{ display: open ? 'block' : 'none' }}>
        <div class="ai-head">
          <strong>NAS Assistant</strong>
          <div class="ai-head-actions">
            <button onClick={() => page.value = "settings"}>⚙ 设置</button>
            <button onClick={toggle}>收起</button>
          </div>
        </div>
        <div class="ai-body" ref={bodyRef}>
          {!configured && !loading && (
            <div class="bubble unconfigured">
              尚未配置 AI 接口<br />
              <button style="background:none;border:0;color:var(--accent);cursor:pointer;padding:0;font:inherit;text-decoration:underline;" onClick={() => page.value = "settings"}>点击配置</button>
            </div>
          )}
          {messages.map((m, i) => (
            <div class={`bubble ${m.role === 'user' ? 'user' : 'ai'}`}>{m.content}</div>
          ))}
        </div>
        <div class="ai-input">
          <input
            placeholder={configured ? '输入消息...' : '请先配置 AI 接口'}
            value={input}
            onInput={(e: Event) => setInput((e.target as HTMLInputElement).value)}
            onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            disabled={!configured || loading}
          />
          <button class="send" disabled={!configured || loading || !input.trim()} onClick={send}>
            {loading ? '...' : '发送'}
          </button>
        </div>
      </div>
      <button class="ai-button" aria-label="AI 聊天" onClick={toggle}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a7 7 0 0 0-7 7v2a7 7 0 0 0 7 7h6l3 2v-8a10 10 0 0 0-9-10z"/></svg>
      </button>
    </section>
  )
}
