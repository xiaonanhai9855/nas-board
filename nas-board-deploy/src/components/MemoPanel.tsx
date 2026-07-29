import { useRef, useState, useEffect } from 'preact/hooks'
import { gsap } from 'gsap'
import { marked } from 'marked'
import { notes, memoOpen, activeNoteId, activeNoteContent } from '../stores/app'
import { api } from '../api/client'

export function MemoPanel() {
  const [dirty, setDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved')
  const [preview, setPreview] = useState(false)
  const [titleEdit, setTitleEdit] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const saveTimer = useRef<number>(0)
  const panelRef = useRef<HTMLDivElement>(null)

  const activeNote = notes.value.find(n => n.id === activeNoteId.value)

  // 入场动效
  useEffect(() => {
    if (memoOpen.value && panelRef.current) {
      const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!rm) gsap.fromTo(panelRef.current, { x: 32, opacity: 0 }, { x: 0, opacity: 1, duration: .28, ease: 'power2.out' })
    }
  }, [memoOpen.value])

  // 点击空白区域关闭备忘录
  useEffect(() => {
    if (!memoOpen.value) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        if (dirty) {
          if (confirm('当前笔记未保存，是否保存后关闭？')) save(activeNoteContent.value, undefined)
        }
        memoOpen.value = false
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [memoOpen.value, dirty])

  // 保存函数
  const save = (content?: string, title?: string) => {
    if (!activeNoteId.value) return
    setSaveStatus('saving')
    const payload: { content?: string; title?: string } = {}
    if (typeof content === 'string') payload.content = content
    if (typeof title === 'string') payload.title = title
    if (Object.keys(payload).length === 0) return
    api.updateNote(activeNoteId.value, payload)
      .then(d => {
        setDirty(false)
        setSaveStatus('saved')
        activeNoteContent.value = d.content
        notes.value = notes.value.map(n => n.id === d.meta.id ? { ...n, title: d.meta.title, updated_at: d.meta.updated_at } : n)
      })
      .catch(() => setSaveStatus('error'))
  }

  const onContentChange = (val: string) => {
    activeNoteContent.value = val
    setDirty(true)
    setSaveStatus('dirty')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => save(val, undefined), 800)
  }

  const onTitleBlur = (val: string) => {
    if (val.trim() && activeNote) {
      save(undefined, val.trim())
      notes.value = notes.value.map(n => n.id === activeNoteId.value ? { ...n, title: val.trim() } : n)
    }
    setEditingTitle(false)
  }

  const createNote = async () => {
    try {
      const result = await api.createNote('新笔记', '')
      if (result?.meta?.id) {
        notes.value = [result.meta, ...notes.value]
        activeNoteId.value = result.meta.id
        activeNoteContent.value = ''
        setDirty(false)
        setSaveStatus('saved')
        setPreview(false)
      }
    } catch (e) { console.error('创建失败', e) }
  }

  const selectNote = async (id: number) => {
    if (dirty) save(activeNoteContent.value, undefined)
    activeNoteId.value = id
    setPreview(false)
    setDirty(false)
    try {
      const det = await api.noteDetail(id)
      activeNoteContent.value = det.content
      if (panelRef.current) {
        const editor = panelRef.current.querySelector('.memo-editor-area')
        if (editor && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          gsap.fromTo(editor, { opacity: .6, y: 6 }, { opacity: 1, y: 0, duration: .22, ease: 'power2.out' })
      }
    } catch {}
  }

  const deleteNote = async (id: number) => {
    if (!confirm('确定删除此笔记？')) return
    try {
      await api.deleteNote(id)
      notes.value = notes.value.filter(n => n.id !== id)
      if (activeNoteId.value === id) {
        const first = notes.value[0]
        if (first) { activeNoteId.value = first.id; const d = await api.noteDetail(first.id); activeNoteContent.value = d.content }
        else { activeNoteId.value = null; activeNoteContent.value = '' }
      }
    } catch {}
  }

  const close = () => {
    if (dirty && !confirm('当前笔记未保存，是否保存后关闭？')) return
    if (dirty) save(activeNoteContent.value, undefined)
    memoOpen.value = false
  }

  let html = ''
  try { if (activeNoteContent.value) html = marked.parse(activeNoteContent.value) as string } catch {}

  // 不再渲染不可见的面板
  if (!memoOpen.value) return null

  return (
    <div ref={panelRef} class="memo-panel-new open">
      <div class="memo-head">
        <h3>备忘录</h3>
        <div class="memo-head-actions">
          <span class={`save-status status-${saveStatus}`}>
            {saveStatus === 'saving' ? '保存中...' : saveStatus === 'dirty' ? '未保存' : saveStatus === 'error' ? '保存失败' : ''}
          </span>
          <button class="memo-btn save-btn" onClick={() => save(activeNoteContent.value, undefined)} disabled={!dirty}>保存</button>
          <button class="memo-btn close-btn" onClick={close}>✕</button>
        </div>
      </div>
      <div class="memo-body">
        <div class="memo-sidebar">
          <button class="new-note-btn" onClick={createNote}>+ 新建笔记</button>
          <div class="note-list">
            {notes.value.map(n => (
              <div key={n.id} class={`note-item${n.id === activeNoteId.value ? ' active' : ''}`} onClick={() => selectNote(n.id)}>
                <div class="note-item-main">
                  <span class="note-title">{n.title}</span>
                  <span class="note-date">{n.updated_at?.slice(5, 16) || ''}</span>
                </div>
                <button class="note-del" onClick={(e) => { e.stopPropagation(); deleteNote(n.id) }}>✕</button>
              </div>
            ))}
            {notes.value.length === 0 && <div class="note-empty">暂无笔记</div>}
          </div>
        </div>
        <div class="memo-editor-area">
          {activeNote ? (
            <>
              <div class="memo-toolbar">
                {editingTitle ? (
                  <input class="title-input" value={titleEdit}
                    onInput={(e) => setTitleEdit((e.target as HTMLInputElement).value)}
                    onBlur={() => onTitleBlur(titleEdit)}
                    onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                    autoFocus
                  />
                ) : (
                  <span class="memo-title" onClick={() => { setTitleEdit(activeNote.title); setEditingTitle(true) }}>{activeNote.title}</span>
                )}
                <button class="memo-btn preview-btn" onClick={() => setPreview(!preview)}>
                  {preview ? '编辑' : '预览'}
                </button>
              </div>
              {preview ? (
                <div class="memo-preview" dangerouslySetInnerHTML={{ __html: html }} />
              ) : (
                <textarea class="memo-textarea" value={activeNoteContent.value}
                  onInput={(e) => onContentChange((e.target as HTMLTextAreaElement).value)}
                  placeholder="# 在此处编写 Markdown"
                />
              )}
            </>
          ) : (
            <div class="no-note">选择或新建一条笔记开始使用</div>
          )}
        </div>
      </div>
    </div>
  )
}
