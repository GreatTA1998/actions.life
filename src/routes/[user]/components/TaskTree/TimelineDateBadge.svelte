<script lang="ts">
  import DateBadge from './DateBadge.svelte'
  import type { LayoutTask } from '$lib/utils/taskLayouts.ts'

  let props: { task: LayoutTask, onOpenTask: () => void } = $props()
</script>

{#if props.task.startDateISO}
  <DateBadge iso={props.task.startDateISO} onclick={props.onOpenTask} />
{/if}
