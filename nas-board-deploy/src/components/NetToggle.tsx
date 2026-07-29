import { netMode } from '../stores/app'

export function NetToggle() {
  return (
    <div class="net-toggle">
      <span class={`pill${netMode.value === 'lan' ? ' active' : ''}`} onClick={() => netMode.value = 'lan'}>内网</span>
      <span class={`pill${netMode.value === 'wan' ? ' active' : ''}`} onClick={() => netMode.value = 'wan'}>外网</span>
    </div>
  )
}
