export async function resolveFavicon(url: string): Promise<string | null> {
  try {
    const u = new URL(url.startsWith('http') ? url : `http://${url}`)
    // 尝试解析 <link rel="icon">
    const html = await fetch(u.origin).then(r => r.text()).catch(() => '')
    const match = html.match(/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i)
    if (match) {
      try { return new URL(match[1], u.origin).href } catch { /* fall through */ }
    }
    // 回退到 /favicon.ico
    const icoUrl = `${u.origin}/favicon.ico`
    const res = await fetch(icoUrl, { method: 'HEAD' }).catch(() => null)
    if (res?.ok) return icoUrl
    // 回退到 Google Favicons
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`
  } catch {
    return null
  }
}
