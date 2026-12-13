<script>
  import RecursiveTask from './RecursiveTask.svelte'
  import Dropzone from './Dropzone.svelte'
  import DateBadge from './DateBadge.svelte'
  import TimelineRendererVisuals from './TimelineRendererVisuals.svelte'
  import { trackHeight } from '$lib/utils/svelteActions.js'
  import { getRandomColor } from '$lib/utils/core.js'
  import { DateTime } from 'luxon'
  import { getContext } from 'svelte'

  let {
    children = [],
    depth,
    parentID
  } = $props()

  const { openTaskPopup } = getContext('task-popup')

  const pxPerDay = 0.4
  const dropzoneHeight = 16
  const stemHeight = 6
  const debugColor = getRandomColor()

  let allSorted = $derived([...children].sort(chronologically))
  let lastDatedIndex = $derived(allSorted.findLastIndex(task => Boolean(task.startDateISO)))
  let contentHeights = $state({})

  function daysBetween (fromISO, toISO) {
    return DateTime.fromISO(toISO).diff(DateTime.fromISO(fromISO), 'days').days
  }

  let layout = $derived.by(() => {
    const margins = []
    const lineHeights = []

    for (let i = 0; i < allSorted.length; i++) {
      if (i < lastDatedIndex) {
        const days = Math.max(0, daysBetween(allSorted[i].startDateISO, allSorted[i + 1].startDateISO))
        const margin = days * pxPerDay
        margins[i] = margin
        lineHeights[i] = (contentHeights[allSorted[i].id] ?? 0) + dropzoneHeight + margin
      } else {
        margins[i] = 0
        lineHeights[i] = 0
      }
    }

    return { margins, lineHeights }
  })

  function markerTopFor (index) {
    if (lastDatedIndex < 0 || index > lastDatedIndex) return null

    const todayISO = DateTime.now().toFormat('yyyy-MM-dd')
    const taskISO = allSorted[index].startDateISO

    if (index === 0 && todayISO < taskISO) return `-${stemHeight}px`
    if (index === lastDatedIndex && todayISO > taskISO) return `calc(100% + ${stemHeight}px)`
    if (todayISO === taskISO && (index === 0 || allSorted[index - 1].startDateISO !== todayISO)) return '50%'

    if (index < lastDatedIndex) {
      const nextISO = allSorted[index + 1].startDateISO
      if (todayISO > taskISO && todayISO < nextISO) {
        const fraction = daysBetween(taskISO, todayISO) / daysBetween(taskISO, nextISO)
        return `calc(50% + ${fraction * layout.lineHeights[index]}px)`
      }
    }

    return null
  }

  function chronologically (a, b) {
    if (a.startDateISO && b.startDateISO) return a.startDateISO.localeCompare(b.startDateISO)
    else if (a.startDateISO) return -1
    else if (b.startDateISO) return 1
    else return 0
  }

  function dzProps (i) {
    return {
      idxInThisLevel: i,
      roomsInThisLevel: allSorted,
      parentID: parentID,
      debugColor,
    }
  }

  function renderTask (node, depth) {
    return {
      task: node,
      depth
    }
  }
</script>

{#each allSorted as child, i (child.id)}
  <Dropzone {...dzProps(i)} />

  <div style:margin-bottom="{layout.margins[i]}px" use:trackHeight={height => contentHeights[child.id] = height}>
    <RecursiveTask {...renderTask(child, depth + 1) }>
      {#snippet infoBadge ()}
        <DateBadge iso={child.startDateISO} onclick={() => {
          openTaskPopup(child)
        }}/>
      {/snippet}

      {#snippet verticalTimeline ()}
        <TimelineRendererVisuals
          isFirst={i === 0 && lastDatedIndex >= 0}
          isLast={i === lastDatedIndex}
          lineHeight={layout.lineHeights[i]}
          markerTop={markerTopFor(i)}
        />
      {/snippet}
    </RecursiveTask>
  </div>
{/each}
