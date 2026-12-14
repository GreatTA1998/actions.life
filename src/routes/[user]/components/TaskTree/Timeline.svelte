<script>
  import { DateTime } from 'luxon'

  let { displayedChildren } = $props()

  const todayDotDistanceFromEnds = 6

  let lastDatedIndex = $derived(displayedChildren.findLastIndex(task => Boolean(task.startDateISO)))
  let datedTasks = $derived(displayedChildren.slice(0, lastDatedIndex + 1))

  // Must match the anchor-name that RecursiveTask puts on each timeline checkbox.
  // The browser's layout engine positions the line and the today dot against each checkbox,
  // so they stay exact however tall a row is (notes, subtasks, dropzones).
  function anchorName (task) {
    return `--timeline-checkbox-${task.id}`
  }

  function daysBetween (fromISO, toISO) {
    return DateTime.fromISO(toISO).diff(DateTime.fromISO(fromISO), 'days').days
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
</script>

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
