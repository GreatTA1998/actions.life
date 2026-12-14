<script>
  import RecursiveTask from './RecursiveTask.svelte'
  import Dropzone from './Dropzone.svelte'
  import DateBadge from './DateBadge.svelte'
  import PopoverMenu from '$lib/components/PopoverMenu.svelte'
  import DatePicker from '$lib/components/DatePicker.svelte'
  import { getRandomColor } from '$lib/utils/core.js'
  import { DateTime } from 'luxon'
  import { getContext } from 'svelte'

  let {
    children = [],
    depth,
    parentID
  } = $props()

  const { Task } = getContext('app')
  const { computeOrderValue } = getContext('drag-drop')
  const { indent } = getContext('list-config')

  const pxPerDay = 0.4
  const todayDotDistanceFromEnds = 6
  const debugColor = getRandomColor()

  let allSorted = $derived([...children].sort(chronologically))
  let lastDatedIndex = $derived(allSorted.findLastIndex(task => Boolean(task.startDateISO)))
  let datedTasks = $derived(allSorted.slice(0, lastDatedIndex + 1))

  // The browser's layout engine positions the line and the today dot against each checkbox,
  // so they stay exact however tall a row is (notes, subtasks, dropzones).
  function anchorName (task) {
    return `--timeline-checkbox-${task.id}`
  }

  function daysBetween (fromISO, toISO) {
    return DateTime.fromISO(toISO).diff(DateTime.fromISO(fromISO), 'days').days
  }

  function marginBelow (index) {
    if (index >= lastDatedIndex) return 0
    return Math.max(0, daysBetween(allSorted[index].startDateISO, allSorted[index + 1].startDateISO)) * pxPerDay
  }

  let todayDotTop = $derived.by(() => {
    if (datedTasks.length === 0) return null

    const todayISO = DateTime.now().toFormat('yyyy-MM-dd')
    const nextIndex = datedTasks.findIndex(task => task.startDateISO >= todayISO)

    if (nextIndex === -1) {
      return `calc(anchor(${anchorName(datedTasks.at(-1))} bottom) + ${todayDotDistanceFromEnds}px)`
    }

    const nextTask = datedTasks[nextIndex]
    if (nextTask.startDateISO === todayISO) return `anchor(${anchorName(nextTask)} center)`
    if (nextIndex === 0) return `calc(anchor(${anchorName(nextTask)} top) - ${todayDotDistanceFromEnds}px)`

    const previousTask = datedTasks[nextIndex - 1]
    const fraction = daysBetween(previousTask.startDateISO, todayISO) / daysBetween(previousTask.startDateISO, nextTask.startDateISO)
    const previousBottom = `anchor(${anchorName(previousTask)} bottom)`
    const nextTop = `anchor(${anchorName(nextTask)} top)`
    return `calc(${previousBottom} + (${nextTop} - ${previousBottom}) * ${fraction})`
  })

  function chronologically (a, b) {
    if (a.startDateISO && b.startDateISO) return a.startDateISO.localeCompare(b.startDateISO) || (a.orderValue - b.orderValue)
    else if (a.startDateISO) return -1
    else if (b.startDateISO) return 1
    else return a.orderValue - b.orderValue
  }

  function startDateISOForDrop (i) {
    const next = allSorted[i]
    if (next) {
      if (next.startDateISO) return DateTime.fromISO(next.startDateISO).minus({ days: 1 }).toISODate()
      return ''
    }
    const last = allSorted.at(-1)
    if (last?.startDateISO) return DateTime.fromISO(last.startDateISO).plus({ days: 1 }).toISODate()
    return ''
  }

  function dropOnTimeline (i) {
    return (draggedID) => {
      if (allSorted[i]?.id === draggedID || allSorted[i - 1]?.id === draggedID) return
      return Task.update({
        id: draggedID,
        kvChanges: {
          parentID,
          orderValue: computeOrderValue(i, allSorted),
          startDateISO: startDateISOForDrop(i),
          startTime: '',
          onList: true
        }
      })
    }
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
  <Dropzone {...dzProps(i)} onDrop={dropOnTimeline(i)} />

  <div style:margin-bottom="{marginBelow(i)}px">
    <RecursiveTask {...renderTask(child, depth + 1) }>
      {#snippet infoBadge ()}
        <PopoverMenu>
          {#snippet activator ({ anchorName, open })}
            {#if child.startDateISO}
              <DateBadge iso={child.startDateISO} onclick={open} style="anchor-name: {anchorName}"/>
            {:else}
              <button onclick={open} style:anchor-name={anchorName}
                class="shrink-0 w-[28px] h-[20px] rounded-[6px] border border-dashed border-[rgb(190,190,190)]"
              ></button>
            {/if}
          {/snippet}

          {#snippet content ({ close })}
            <DatePicker
              valueDT={child.startDateISO ? DateTime.fromISO(child.startDateISO) : null}
              onChange={startDateISO => Task.update({ id: child.id, kvChanges: { startDateISO } })}
              onclose={close}
            />
          {/snippet}
        </PopoverMenu>
      {/snippet}

      {#snippet verticalTimeline ()}
        <div class="absolute inset-0 pointer-events-none" style:anchor-name={anchorName(child)}></div>
      {/snippet}
    </RecursiveTask>
  </div>
{/each}

<Dropzone {...dzProps(allSorted.length)} onDrop={dropOnTimeline(allSorted.length)}
  extraClass="ghost-negative"
  extraStyle="left: {indent()}; right: 0; z-index: {depth}"
/>

{#each datedTasks.slice(1) as task, i (task.id)}
  <div class="timeline-line"
    style:left="anchor({anchorName(task)} center)"
    style:top="anchor({anchorName(datedTasks[i])} bottom)"
    style:bottom="anchor({anchorName(task)} top)"
  ></div>
{/each}

{#if todayDotTop}
  <div class="today-dot"
    style:left="anchor({anchorName(datedTasks[0])} center)"
    style:top={todayDotTop}
  ></div>
{/if}

<style>
  .timeline-line {
    pointer-events: none;
    position: absolute;
    transform: translateX(-50%);
    width: 1px;
    background-color: rgb(240, 240, 240);
  }

  .today-dot {
    pointer-events: none;
    position: absolute;
    z-index: 2;
    transform: translate(-50%, -50%);
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background-color: var(--location-indicator-color, #ff5722);
  }
</style>
