<script lang="ts">
  import DateBadge from './DateBadge.svelte'
  import PopoverMenu from '$lib/components/PopoverMenu.svelte'
  import DatePicker from '$lib/components/DatePicker.svelte'
  import { getContext } from 'svelte'
  import { DateTime } from 'luxon'
  import type { LayoutTask } from '$lib/utils/taskLayouts.ts'

  let props: { task: LayoutTask } = $props()

  const { Task } = getContext<{ Task: typeof import('$lib/db/models/Task.js').default }>('app')
</script>

<PopoverMenu>
  {#snippet activator ({ anchorName, open }: { anchorName: string, open: () => void })}
    {#if props.task.startDateISO}
      <DateBadge iso={props.task.startDateISO} onclick={open} style="anchor-name: {anchorName}"/>
    {:else}
      <button onclick={open} style:anchor-name={anchorName}
        class="shrink-0 w-[28px] h-[20px] rounded-[6px] border border-dashed border-[rgb(190,190,190)]"
      ></button>
    {/if}
  {/snippet}

  {#snippet content ({ close }: { close: () => void })}
    <DatePicker
      valueDT={props.task.startDateISO ? DateTime.fromISO(props.task.startDateISO) : null}
      onChange={(startDateISO: string) => Task.update({ id: props.task.id, kvChanges: { startDateISO } })}
      onclose={close}
    />
  {/snippet}
</PopoverMenu>
