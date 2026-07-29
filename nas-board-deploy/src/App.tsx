import { useEffect, useCallback, useRef } from 'preact/hooks'
import { gsap } from 'gsap'
import { groups, bookmarks, notes, activeNoteId, activeNoteContent, netMode, selectedGroupId, memoOpen, dockOpen, settings, addDialogOpen, page } from './stores/app'
import { api } from './api/client'
import { SearchBox } from './components/SearchBox'
import { NetToggle } from './components/NetToggle'
import { BookmarkGrid } from './components/BookmarkGrid'
import { AddBookmarkDialog } from './components/AddBookmarkDialog'
import { Dock } from './components/Dock'
import { MemoPanel } from './components/MemoPanel'
import { AiChatWidget } from './components/AiChatWidget'
import { Settings } from './components/Settings'
import { useGsap } from './hooks/useGSAP'

function useDockHotZone() {
  useEffect(() => {
    let timer = 0
    const onMove = (e: MouseEvent) => {
      if (dockOpen.value) { if (timer) { clearTimeout(timer); timer = 0 }; return }
      if (e.clientX >= window.innerWidth - 28) {
        if (!timer) timer = window.setTimeout(() => { dockOpen.value = true; timer = 0 }, 160)
      } else {
        if (timer) { clearTimeout(timer); timer = 0 }
      }
    }
    addEventListener('mousemove', onMove)
    return () => removeEventListener('mousemove', onMove)
  }, [])
}

export function App() {
  useDockHotZone()
  const mainRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([
      api.groups().then(d => groups.value = d),
      api.bookmarks().then(d => bookmarks.value = d),
      api.notes().then(async d => { notes.value = d; if (d[0]) { activeNoteId.value = d[0].id; const detail = await api.noteDetail(d[0].id); activeNoteContent.value = detail.content } }),
      api.settings().then(d => {
        settings.value = { ...settings.value, ...d }
        if (d['default_net_mode']) netMode.value = d['default_net_mode'] as 'lan' | 'wan'
      })
    ]).catch(console.error)
  }, [])

  useGsap(() => {
    if (page.value !== 'home') return
    const tl = gsap.timeline({ defaults: { ease: 'power2.out', duration: .55 } })
    tl.from('.brand', { y: 14, opacity: 0 })
      .from('.search-box-wrapper', { y: 14, opacity: 0 }, '-=.35')
      .from('.net-toggle', { y: 14, opacity: 0, scale: .96 }, '-=.25')
      .from('.hero-meta', { y: 12, opacity: 0 }, '-=.25')
      .from('.card', { y: 16, opacity: 0, scale: .98, duration: .42, stagger: .04 }, '-=.15')
      .from('.ai-button', { y: 16, opacity: 0, scale: .92, duration: .42, ease: 'back.out(1.5)' }, '-=.25')
  }, [page.value])

  const openAddDialog = useCallback(() => { addDialogOpen.value = true }, [])

  if (page.value === 'settings') {
    return (
      <div class="app settings-page-root">
        <div class="main-wrap settings-main-wrap" ref={mainRef}>
          <Settings />
        </div>
      </div>
    )
  }

  return (
    <div class="app">
      <main ref={mainRef} class={`main-wrap${dockOpen.value ? ' is-blurred' : ''}`}>
        <section class="topbar">
          <div class="brand">
            <div class="brand-mark">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 17V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10"/>
                <path d="M8 9h8M8 13h5"/><path d="M3 19h18"/>
              </svg>
            </div>
            <div><h1>NAS Board</h1><p>轻量级家庭服务导航</p></div>
          </div>
          <SearchBox />
          <NetToggle />
          <button class="btn-settings" onClick={() => page.value = 'settings'} title="设置">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5z"/>
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1A2 2 0 1 1 4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.1a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1z"/>
            </svg>
          </button>
        </section>

        <section class="hero-meta">
          <div><h2>{
            selectedGroupId.value === 'all' ? '全部服务'
            : groups.value.find(g => g.id === selectedGroupId.value)?.name || '全部服务'
          }</h2></div>
          <div class="actions">
            <span class="info">
              {bookmarks.value.length} 个服务 · {netMode.value === 'lan' ? '内网' : '外网'}地址
            </span>
            <button class="btn-add" onClick={openAddDialog}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
              添加网址
            </button>
          </div>
        </section>

        <BookmarkGrid />
      </main>

      <Dock />
      <MemoPanel />
      <AiChatWidget />
      {addDialogOpen.value && <AddBookmarkDialog />}
    </div>
  )
}



