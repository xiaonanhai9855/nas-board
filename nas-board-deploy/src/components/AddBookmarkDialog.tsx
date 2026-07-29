import { useState } from 'preact/hooks'
import { useRef } from 'preact/hooks'
import { gsap } from 'gsap'
import { groups, bookmarks, addDialogOpen } from '../stores/app'
import { api } from '../api/client'

export function AddBookmarkDialog() {
  const [title, setTitle] = useState('')
  const [lanUrl, setLanUrl] = useState('')
  const [wanUrl, setWanUrl] = useState('')
  const [description, setDescription] = useState('')
  const [groupId, setGroupId] = useState(groups.value[0]?.id || 0)
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  const animateIn = (el: HTMLElement) => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(el, { y: 20, opacity: 0, scale: .95 }, { y: 0, opacity: 1, scale: 1, duration: .3, ease: 'power2.out' })
    }
  }

  const animateOut = () => {
    const el = dialogRef.current
    if (!el) return addDialogOpen.value = false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return addDialogOpen.value = false
    gsap.to(el, { y: 16, opacity: 0, scale: .96, duration: .2, ease: 'power2.in', onComplete: () => addDialogOpen.value = false })
  }

  const save = async () => {
    if (!title.trim()) return
    setSaving(true)
    try {
      const bookmark = await api.createBookmark({ title: title.trim(), lan_url: lanUrl.trim(), wan_url: wanUrl.trim(), description: description.trim(), group_id: groupId || groups.value[0]?.id })
      bookmarks.value = [...bookmarks.value, bookmark]
      animateOut()
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div class="overlay open" onClick={(e) => { if (e.target === e.currentTarget) animateOut() }}>
      <div class="dialog" ref={dialogRef}>
        <h2>添加网址</h2>

        <div class="field"><label>服务名称</label><input type="text" placeholder="例如：Jellyfin" value={title} onInput={(e: Event) => setTitle((e.target as HTMLInputElement).value)} /></div>

        <div class="field">
          <label>所属分组</label>
          <select value={groupId} onChange={(e: Event) => setGroupId(Number((e.target as HTMLSelectElement).value))}>
            {groups.value.map(g => <option value={g.id}>{g.name}</option>)}
          </select>
        </div>

        <div class="url-group">
          <div class="url-group-title"><span class="dot lan"></span> 内网地址（LAN）</div>
          <div class="field"><input type="text" placeholder="例如：192.168.1.10:8096" value={lanUrl} onInput={(e: Event) => setLanUrl((e.target as HTMLInputElement).value)} /></div>
        </div>

        <div class="url-group">
          <div class="url-group-title"><span class="dot wan"></span> 外网地址（WAN）</div>
          <div class="field"><input type="text" placeholder="例如：jellyfin.yun.com" value={wanUrl} onInput={(e: Event) => setWanUrl((e.target as HTMLInputElement).value)} /></div>
        </div>

        <div class="field"><label>备注（可选）</label><input type="text" placeholder="自定义备注" value={description} onInput={(e: Event) => setDescription((e.target as HTMLInputElement).value)} /></div>

        <div class="dialog-actions">
          <button class="btn-cancel" onClick={animateOut}>取消</button>
          <button class="btn-save" disabled={saving || !title.trim()} onClick={save}>{saving ? '保存中...' : '保存'}</button>
        </div>
      </div>
    </div>
  )
}
