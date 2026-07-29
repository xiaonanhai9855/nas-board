import { netMode } from '../stores/app'
import type { Bookmark } from '../../../server/types'

interface Props { bookmark: Bookmark }

export function BookmarkCard({ bookmark }: Props) {
  const isWan = netMode.value === 'wan'
  const url = isWan ? bookmark.wan_url : bookmark.lan_url
  const label = isWan ? 'WAN' : 'LAN'
  const cls = isWan ? 'wan' : 'lan'

  const open = () => {
    if (!url) return
    window.open(url.startsWith('http') ? url : `http://${url}`, '_blank')
  }

  return (
    <article class="card" onClick={open}>
      <div class="card-head">
        <div class="card-icon">
          {bookmark.icon_url
            ? <img src={bookmark.icon_url} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
            : <span>{bookmark.title.charAt(0).toUpperCase()}</span>
          }
        </div>
        <div>
          <h3>{bookmark.title}</h3>
          {url && <div class={`url ${cls}`}><span class="url-label">{label}</span>{url}</div>}
        </div>
      </div>
      {bookmark.description && <p>{bookmark.description}</p>}
    </article>
  )
}
