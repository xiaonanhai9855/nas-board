import { useState, useRef, useEffect } from 'preact/hooks'
import { settings, SEARCH_ENGINE_LABELS, currentEngineUrl } from '../stores/app'

export function SearchBox() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  const engine = settings.value['search_engine'] || 'bing'
  const label = SEARCH_ENGINE_LABELS[engine] || 'Bing'

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const selectEngine = (key: string) => {
    settings.value = { ...settings.value, search_engine: key }
    setOpen(false)
    fetch(`/api/settings/search_engine`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: key }) }).catch(() => {})
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      const q = query.trim()
      if (!q) return
      const url = currentEngineUrl.value.replace('{query}', encodeURIComponent(q))
      window.open(url, '_blank')
    }
  }

  const filteredByQuery = (q: string) => {
    // 本地书签过滤不做了，太占视图
  }

  return (
    <div class="search-box-wrapper" ref={ref}>
      <label class="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input
          placeholder={`搜索书签，或使用 ${label} 搜索网络...`}
          value={query}
          onInput={(e: Event) => setQuery((e.target as HTMLInputElement).value)}
          onKeyDown={handleKeyDown}
        />
        <div class="engine-pill" onClick={(e) => { e.stopPropagation(); setOpen(!open) }}>
          {label} <span style="margin-left:4px;font-size:10px;">▼</span>
        </div>
      </label>
      {open && (
        <div class="engine-dropdown">
          {Object.entries(SEARCH_ENGINE_LABELS).map(([key, name]) => (
            <div class={`engine-option${key === engine ? ' active' : ''}`} onClick={() => selectEngine(key)}>
              {key === engine && <span style="margin-right:6px;color:var(--accent);">✓</span>}
              {key !== engine && <span style="margin-right:6px;opacity:0;">✓</span>}
              {name}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
