<script lang="ts">
  import { DateTime } from 'luxon'
  import { anchorName, daysBetween, type LayoutTask } from '$lib/utils/taskLayouts.ts'

  let props: { siblings: LayoutTask[] } = $props()

  const todayDotDistanceFromEnds = 6

  let lastDatedIndex = $derived(props.siblings.findLastIndex(task => Boolean(task.startDateISO)))
  let datedTasks = $derived(props.siblings.slice(0, lastDatedIndex + 1))

  let todayDotTop = $derived.by(() => {
    if (datedTasks.length === 0) return null

    const todayISO = DateTime.now().toFormat('yyyy-MM-dd')
    const nextIndex = datedTasks.findIndex(task => task.startDateISO >= todayISO)

    if (nextIndex === -1) {
      return `calc(anchor(${anchorName(datedTasks[datedTasks.length - 1])} bottom) + ${todayDotDistanceFromEnds}px)`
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
  <div class="pointer-events-none absolute w-px [transform:translateX(-50%)] bg-[rgb(240,240,240)]"
    style:left="anchor({anchorName(task)} center)"
    style:top="anchor({anchorName(datedTasks[i])} bottom)"
    style:bottom="anchor({anchorName(task)} top)"
  ></div>
{/each}

{#if todayDotTop}
  <div class="pointer-events-none absolute z-[2] h-[4px] w-[4px] [transform:translate(-50%,-50%)] rounded-full bg-[var(--location-indicator-color,#ff5722)]"
    style:left="anchor({anchorName(datedTasks[0])} center)"
    style:top={todayDotTop}
  ></div>
{/if}
