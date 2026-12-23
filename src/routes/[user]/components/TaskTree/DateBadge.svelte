<script>
  import { DateTime } from 'luxon'
  import { ui } from '$lib/lang.svelte.ts'

  let { iso, onclick, style } = $props()

  function isPast (iso) {
    const dt = DateTime.fromISO(iso)
    return dt.diff(DateTime.now()).as('days') < 0
  }

  function isToday (iso) {
    const dt = DateTime.fromISO(iso)
    return dt.toFormat('yyyy-MM-dd') === DateTime.now().toFormat('yyyy-MM-dd')
  }

  function formatRelativeTime (dateStr) {
    const today = DateTime.now().startOf('day')
    const target = DateTime.fromISO(dateStr).startOf('day')
    const days = Math.round(target.diff(today, 'days').days)

    if (days === 0) return 'today'
    if (days === 1) return 'tomorrow'

    const d = Math.abs(days)
    if (d >= 28) {
      const localizedDate = target.setLocale(ui.lang)
      if (target.year !== today.year) return localizedDate.toLocaleString({ year: 'numeric', month: 'short', day: 'numeric' })
      return localizedDate.toLocaleString({ month: 'short', day: 'numeric' })
    }
    const amount = `${d}d`

    return days < 0 ? `${amount} ago` : `in ${amount}`
  } 
</script>

<button {onclick} {style} 
  class={[
    'text-xs whitespace-nowrap shrink-0 py-[2px] px-[4px] rounded-[6px]',
    'text-center flex items-center',
    isPast(iso) && !isToday(iso)
      ? 'bg-[rgb(231,231,231)] text-[grey]'
      : 'bg-[hsla(0,100%,0%,0.6)] text-white'
  ]}
>
  {formatRelativeTime(iso)}
</button>
