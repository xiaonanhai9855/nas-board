import { useState, useEffect, useCallback, useRef } from 'preact/hooks'
import { gsap } from 'gsap'
import { groups, bookmarks, settings, page, SEARCH_ENGINE_LABELS } from '../stores/app'
import { api } from '../api/client'

export function Settings() {
  const containerRef = useRef<HTMLDivElement>(null)
  const addGroupRef = useRef<HTMLDivElement>(null)

  const [aiBaseUrl, setAiBaseUrl] = useState(settings.value['ai_base_url'] || '')
  const [aiApiKey, setAiApiKey] = useState(settings.value['ai_api_key'] || '')
  const [aiModel, setAiModel] = useState(settings.value['ai_model'] || '')
  const [models, setModels] = useState<string[]>([])
  const [syncing, setSyncing] = useState(false)
  const [customMode, setCustomMode] = useState(false)

  const [searchEngine, setSearchEngine] = useState(settings.value['search_engine'] || 'bing')
  const [customUrl, setCustomUrl] = useState(settings.value['search_custom_url'] || '')

  const [defaultNet, setDefaultNet] = useState(settings.value['default_net_mode'] || 'lan')
  const [autoMemo, setAutoMemo] = useState(settings.value['auto_open_memo'] === 'true')

  const [addGroupOpen, setAddGroupOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [addingGroup, setAddingGroup] = useState(false)
  const [editingGroup, setEditingGroup] = useState<number | null>(null)
  const [editName, setEditName] = useState('')

  useEffect(() => {
    if (containerRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.settings-section'),
        { y: 18, opacity: 0, scale: .985 },
        { y: 0, opacity: 1, scale: 1, duration: .34, ease: 'power2.out', stagger: .045 }
      )
    }
  }, [])

  useEffect(() => {
    if (addGroupOpen && addGroupRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(addGroupRef.current, { y: -8, opacity: 0, height: 0 }, { y: 0, opacity: 1, height: 'auto', duration: .22, ease: 'power2.out' })
    }
  }, [addGroupOpen])

  const saveSetting = useCallback(async (key: string, value: string) => {
    settings.value = { ...settings.value, [key]: value }
    try { await api.saveSetting(key, value) } catch {}
  }, [])

  const syncModels = async () => {
    if (!aiBaseUrl.trim()) return
    setSyncing(true)
    try {
      const list = await api.syncModels(aiBaseUrl.trim(), aiApiKey.trim())
      setModels(list)
      setCustomMode(false)
      if (list.length > 0 && !aiModel) setAiModel(list[0])
    } catch {
      setCustomMode(true)
    } finally {
      setSyncing(false)
    }
  }

  const saveAi = async () => {
    await Promise.all([
      saveSetting('ai_base_url', aiBaseUrl.trim()),
      saveSetting('ai_api_key', aiApiKey.trim()),
      saveSetting('ai_model', aiModel.trim())
    ])
  }

  const createGroup = async () => {
    const name = newGroupName.trim()
    if (!name || addingGroup) return
    setAddingGroup(true)
    try {
      const group = await api.createGroup(name)
      groups.value = [...groups.value, group]
      setNewGroupName('')
      setAddGroupOpen(false)
      requestAnimationFrame(() => {
        const row = document.querySelector('[data-group-id="' + group.id + '"]')
        if (row && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          gsap.fromTo(row, { y: 10, opacity: 0, scale: .98 }, { y: 0, opacity: 1, scale: 1, duration: .24, ease: 'power2.out' })
        }
      })
    } finally {
      setAddingGroup(false)
    }
  }

  const renameGroup = async (id: number) => {
    const name = editName.trim()
    if (!name) return
    const group = await api.updateGroup(id, name)
    groups.value = groups.value.map(item => item.id === id ? group : item)
    setEditingGroup(null)
    setEditName('')
  }

  const deleteGroup = async (id: number) => {
    const group = groups.value.find(item => item.id === id)
    if (!group) return
    const count = bookmarks.value.filter(bookmark => bookmark.group_id === id).length
    const message = count > 0
      ? '删除分组「' + group.name + '」？该分组下有 ' + count + ' 个网址，网址不会被删除。'
      : '删除分组「' + group.name + '」？'
    if (!confirm(message)) return
    await api.deleteGroup(id)
    groups.value = groups.value.filter(item => item.id !== id)
  }

  return (
    <div class="settings-page settings-waterfall" ref={containerRef}>
      <div class="settings-header settings-waterfall-header">
        <div>
          <h2>设置</h2>
          <p>所有配置集中管理</p>
        </div>
        <button class="btn-done" onClick={() => { saveAi(); page.value = 'home' }}>← 返回主页</button>
      </div>

      <div class="settings-masonry-grid">
        <section class="settings-section settings-card-ai">
          <h3>AI 聊天设置</h3>
          <div class="field">
            <label>接口地址（Base URL）</label>
            <input type="text" placeholder="例如：https://api.openai.com/v1" value={aiBaseUrl} onInput={(event: Event) => setAiBaseUrl((event.target as HTMLInputElement).value)} onBlur={saveAi} />
            <div class="hint">留空时 AI 聊天功能不可用</div>
          </div>
          <div class="field">
            <label>API Key</label>
            <input type="password" placeholder="可选，留空表示不需要鉴权" value={aiApiKey} onInput={(event: Event) => setAiApiKey((event.target as HTMLInputElement).value)} onBlur={saveAi} />
          </div>
          <div class="field">
            <label>模型名称</label>
            <div class="field-row">
              {(models.length > 0 && !customMode) ? (
                <select value={aiModel} onChange={(event: Event) => { const value = (event.target as HTMLSelectElement).value; setAiModel(value); saveSetting('ai_model', value) }}>
                  {models.map(model => <option value={model}>{model}</option>)}
                </select>
              ) : (
                <input type="text" placeholder="手动输入模型名称" value={aiModel} onInput={(event: Event) => setAiModel((event.target as HTMLInputElement).value)} onBlur={saveAi} />
              )}
              <button class="btn-secondary" onClick={syncModels} disabled={syncing || !aiBaseUrl.trim()}>{syncing ? '同步中...' : '🔄 同步模型'}</button>
            </div>
            <div class="hint">
              {models.length > 0 && <button class="hint-link" onClick={() => setCustomMode(true)}>切换为手动输入</button>}
              {customMode && models.length === 0 && '同步失败，可手动输入'}
              {!(settings.value['ai_base_url'] && settings.value['ai_api_key'] && settings.value['ai_model']) && <span style="color:var(--accent);">当前 AI 未配置，聊天组件将显示提示</span>}
            </div>
          </div>
        </section>

        <section class="settings-section settings-card-general">
          <h3>通用设置</h3>
          <div class="field">
            <label>默认网络模式</label>
            <div class="engine-grid compact">
              <label class={`engine-radio ${defaultNet === 'lan' ? 'active' : ''}`}><input type="radio" name="netMode" checked={defaultNet === 'lan'} onClick={() => { setDefaultNet('lan'); saveSetting('default_net_mode', 'lan') }} /> 内网</label>
              <label class={`engine-radio ${defaultNet === 'wan' ? 'active' : ''}`}><input type="radio" name="netMode" checked={defaultNet === 'wan'} onClick={() => { setDefaultNet('wan'); saveSetting('default_net_mode', 'wan') }} /> 外网</label>
            </div>
          </div>
          <div class="field">
            <label class="checkbox-line">
              <input type="checkbox" checked={autoMemo} onClick={() => { const next = !autoMemo; setAutoMemo(next); saveSetting('auto_open_memo', String(next)) }} />
              启动时自动展开备忘录
            </label>
          </div>
          <div class="field">
            <label>数据文件</label>
            <div class="hint">数据库位置：./data/nas-board.db</div>
            <div class="hint">备忘录路径：./data/notes/*.md</div>
          </div>
        </section>

        <section class="settings-section settings-card-groups">
          <div class="settings-section-title">
            <h3>分组管理</h3>
            <button class="btn-add-sm" onClick={() => setAddGroupOpen(true)}>+ 新增分组</button>
          </div>
          {addGroupOpen && (
            <div class="group-create-box" ref={addGroupRef}>
              <input
                class="group-create-input"
                value={newGroupName}
                placeholder="输入新的分组名称"
                onInput={(event: Event) => setNewGroupName((event.target as HTMLInputElement).value)}
                onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter') createGroup(); if (event.key === 'Escape') { setAddGroupOpen(false); setNewGroupName('') } }}
                autoFocus
              />
              <button class="group-confirm-btn" onClick={createGroup} disabled={!newGroupName.trim() || addingGroup}>{addingGroup ? '添加中' : '确定'}</button>
              <button class="group-cancel-btn" onClick={() => { setAddGroupOpen(false); setNewGroupName('') }}>取消</button>
            </div>
          )}
          <div class="group-list">
            <div class="group-item readonly">
              <span class="group-name">全部服务</span>
              <span class="group-count">{bookmarks.value.length}</span>
            </div>
            {groups.value.map(group => (
              <div class="group-item" data-group-id={group.id} key={group.id}>
                {editingGroup === group.id ? (
                  <div class="group-edit-row">
                    <input class="group-edit-input" value={editName} onInput={(event: Event) => setEditName((event.target as HTMLInputElement).value)} onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter') renameGroup(group.id); if (event.key === 'Escape') setEditingGroup(null) }} autoFocus />
                    <button class="group-confirm-btn" onClick={() => renameGroup(group.id)}>确定</button>
                    <button class="group-cancel-btn" onClick={() => setEditingGroup(null)}>取消</button>
                  </div>
                ) : (
                  <>
                    <span class="group-name">{group.name}</span>
                    <div class="group-actions">
                      <span class="group-count">{bookmarks.value.filter(bookmark => bookmark.group_id === group.id).length}</span>
                      <button class="icon-btn" onClick={() => { setEditingGroup(group.id); setEditName(group.name) }} title="编辑">✏️</button>
                      <button class="icon-btn" onClick={() => deleteGroup(group.id)} title="删除">🗑️</button>
                    </div>
                  </>
                )}
              </div>
            ))}
            <div class="hint group-hint">在首页 Dock 中点击分组可快速切换</div>
          </div>
        </section>

        <section class="settings-section settings-card-search search-settings-section">
          <h3>搜索引擎设置</h3>
          <div class="engine-grid search-engine-grid">
            {['bing', 'google', 'baidu', 'duckduckgo', 'custom'].map(key => (
              <label class={`engine-radio ${searchEngine === key ? 'active' : ''}`} key={key}>
                <input type="radio" name="engine" checked={searchEngine === key} onClick={() => { setSearchEngine(key); saveSetting('search_engine', key) }} />
                <span>{SEARCH_ENGINE_LABELS[key] || key}</span>
              </label>
            ))}
          </div>
          {searchEngine === 'custom' && (
            <div class="field custom-search-field">
              <label>自定义搜索 URL（用 {`{query}`} 代替关键词）</label>
              <input type="text" placeholder="例如：https://www.example.com/search?q={query}" value={customUrl} onInput={(event: Event) => setCustomUrl((event.target as HTMLInputElement).value)} onBlur={() => saveSetting('search_custom_url', customUrl.trim())} />
            </div>
          )}
          <div class="hint">首页搜索框会显示所选引擎，回车时跳转搜索</div>
        </section>
      </div>
    </div>
  )
}