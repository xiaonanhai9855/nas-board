import { useRef, useEffect } from 'preact/hooks'
import { groups, bookmarks, notes, selectedGroupId, memoOpen, dockOpen, addDialogOpen, page } from '../stores/app'
import { api } from '../api/client'

export function Dock() {
  const closeTimer = useRef<number | null>(null)
  const closeLockUntil = useRef(0)
  const dockRef = useRef<HTMLDivElement>(null)

  const clearTimer = () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); closeTimer.current = null }

  const openDock = () => {
    if (Date.now() < closeLockUntil.current) return
    clearTimer()
    dockOpen.value = true
  }

  const closeDock = () => {
    clearTimer()
    dockOpen.value = false
  }

  const closeDockSoon = () => { clearTimer(); closeTimer.current = window.setTimeout(closeDock, 450) }

  // 全局点击处理：点击 Dock 外 → 关闭 Dock；点击备忘外面 → 关闭备忘（由 MemoPanel 自己处理）
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!dockOpen.value) return
      // 只处理 Dock 关闭：如果点击在 Dock 外面，关 Dock
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        // 除非点到了备忘录（备忘录由自己控制关闭）
        const memo = document.querySelector('.memo-panel-new')
        if (memo && memo.contains(e.target as Node)) return
        closeDock()
      }
    }
    document.addEventListener('mouseup', handler)
    return () => document.removeEventListener('mouseup', handler)
  }, [])

  const addGroup = async () => {
    const name = window.prompt('请输入分组名称')
    if (!name?.trim()) return
    const group = await api.createGroup(name.trim())
    groups.value = [...groups.value, group]
  }

  return (
    <>
      <button class="dock-tab" aria-label="打开 Dock" onMouseEnter={openDock} onClick={openDock}>
        <span />
      </button>
      <aside ref={dockRef} id="dock" class={`dock${dockOpen.value ? ' dock-visible' : ''}`} onMouseEnter={openDock} onMouseLeave={closeDockSoon}>
        <div class="dock-header dock-content">
          <div class="dock-title"><strong>分组 Dock</strong><span>悬停呼出 · 点击切换</span></div>
          <button class="dock-close" aria-label="收回 Dock" onClick={(e) => { e.stopPropagation(); closeLockUntil.current = Date.now() + 900; closeDock() }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/><path d="M20 12H9"/></svg>
          </button>
        </div>
        <div class="dock-list">
          <DockItem active={selectedGroupId.value === 'all'} label="全部服务" count={bookmarks.value.length} icon="plus" onClick={() => { selectedGroupId.value = 'all'; closeDock() }} />
          {groups.value.map(g => <DockItem key={g.id} active={selectedGroupId.value === g.id} label={g.name} count={bookmarks.value.filter(b => b.group_id === g.id).length} icon="star" onClick={() => { selectedGroupId.value = g.id; closeDock() }} />)}
          <DockItem label="备忘录" count={notes.value.length} icon="note" onClick={() => { memoOpen.value = !memoOpen.value; if (memoOpen.value) dockOpen.value = true }} />
        </div>
        <div class="dock-spacer" />
        <DockItem label="新增分组" icon="plus" onClick={addGroup} />
        <DockItem label="设置" icon="settings" onClick={() => { page.value = 'settings'; closeDock() }} />
        <DockItem label="添加网址" icon="plus" onClick={() => addDialogOpen.value = true} />
      </aside>
    </>
  )
}

function DockItem({ label, count, active, icon, onClick }: { label: string; count?: number; active?: boolean; icon: string; onClick: () => void }) {
  return (
    <div class={`dock-item${active ? ' active' : ''}`} onMouseDown={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
      {typeof count === 'number' && <em class="dock-count">{count}</em>}
    </div>
  )
}

function Icon({ name }: { name: string }) {
  if (name === 'note') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>
  if (name === 'settings') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1A2 2 0 1 1 4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.1a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1z"/></svg>
  if (name === 'star') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3z"/></svg>
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
}

