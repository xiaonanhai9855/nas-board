import { bookmarks, groups, netMode, selectedGroupId } from '../stores/app'
import { BookmarkCard } from './BookmarkCard'

export function BookmarkGrid() {
  const list = selectedGroupId.value === 'all'
    ? bookmarks.value
    : bookmarks.value.filter(b => b.group_id === selectedGroupId.value)

  return (
    <section class="grid">
      {list.map(b => <BookmarkCard bookmark={b} key={b.id} />)}
      {list.length === 0 && <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)', fontSize: '14px' }}>暂无书签，点击右上角添加</div>}
    </section>
  )
}
